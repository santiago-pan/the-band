// Plays a timeline with Web Audio. Waves are rendered once and reused; notes are scheduled a
// little ahead of time, so the music stays steady even when the page is busy.
import { SR } from './core.js';
import { waveName } from './sounds.js';
import { studio } from './room.js';
import { PLAYERS } from './song.js';

const AHEAD = 1.6;      // seconds of music scheduled in advance (background tabs only wake once a second)
// How loud each drum is, and where it stands. Cymbals and brushes sit well under the band: they are heard through it, not over it.
const DRUMS = { kick: { gain: 0.5 }, snare: { gain: 0.5, pan: 0.12 }, stomp: { gain: 0.6 }, crack: { gain: 0.5, pan: 0.08 }, hat: { gain: 0.18, pan: 0.34 }, tamb: { gain: 0.25, pan: 0.3 }, foot: { gain: 0.15, pan: 0.34 }, ride: { gain: 0.18, pan: -0.3 }, crash: { gain: 0.18, pan: -0.38 }, tom: { gain: 0.6, pan: -0.2 }, rim: { gain: 0.34, pan: 0.12 }, tap: { gain: 0.225, pan: 0.1 }, swish: { gain: 0.18, pan: 0.16 }, sticks: { gain: 0.35 }, snap: { gain: 0.22 } };
const RELEASE = { keys: 0.06, bass: 0.045, sax: 0.03, drums: 0.012 };   // how quickly a note stops once let go

// The audience stays behind the music: people talk until the band walks on, then listen.
const CROWD = { welcome: 0.7, solo: 0.5, end: 1 }, TALK = 0.5, HUSH = 0.1, TABLES = { k: 'tables' };
const isBand = (name) => !name.startsWith('crowd:'), opens = (name) => isBand(name) || /:(tables|welcome):/.test(name);     // what must be ready to play from a bar, and from the top

const loudness = (who, e) => (who === 'crowd' ? CROWD[e.k] : e.k ? DRUMS[e.k].gain * e.vel ** 1.5 : who === 'bass' ? 0.8 * e.vel : who === 'sax' ? 0.65 * (e.vel ?? 1) : (e.tune ? 0.6 : 0.37) * e.vel ** 1.2);

export class Engine {
  constructor(timeline) {
    this.buffers = new Map();
    this.muted = {};
    this.playing = false;
    this.live = new Set();     // notes handed to Web Audio
    this.origin = 0;           // when beat 0 would have been
    this.late = [];            // notes waiting for a wave that is still being made
    this.queue = []; this.making = new Map(); this.waiting = [];
    this.use(timeline);
  }

  use(timeline) {
    this.line = timeline;
    this.from = this.top;
    this.events = PLAYERS.flatMap((who) => (who === 'sax' ? timeline.breaths : timeline.parts[who]).map((e) => ({ who, e, at: e.t * timeline.spb + (e.roll ?? 0), seconds: (e.dur + (e.ring ?? 0)) * timeline.spb })))
      .concat(timeline.before.map((e) => ({ who: e.who, e, at: e.t * timeline.spb, seconds: (e.dur + (e.ring ?? 0)) * timeline.spb })))
      .concat(timeline.applause.map((e) => ({ who: 'crowd', e, at: e.t * timeline.spb, seconds: Infinity })))
      .sort((a, b) => a.at - b.at);
  }

  /** Where a performance starts: with the audience, or with the count when nobody is there. */
  get top() { return this.muted.crowd ? this.line.count : this.line.top; }

  // ---- making waves ----

  /** Render every wave the song still needs, the soonest first, on a few background threads. Done once the `needed` ones are there. */
  prepare(needed = isBand) {
    const here = this.beat(), jobs = new Map();
    for (const later of [true, false]) for (const { who, e } of this.events) if (e.score >= here === later) {
      const name = waveName(who, e);
      if (!this.buffers.has(name) && !this.making.has(name)) jobs.set(name, { name, who, e });
    }
    const all = [...jobs.values()], tables = waveName('crowd', TABLES);
    if (!this.buffers.has(tables) && !this.making.has(tables)) all.push({ name: tables, who: 'crowd', e: TABLES });
    const turn = ({ name }) => (isBand(name) ? 1 : here < 0 && opens(name) ? 0 : 2);      // once it plays, the music never waits for the audience
    this.queue = all.sort((a, b) => turn(a) - turn(b));
    if (!this.queue.length && !this.making.size) return Promise.resolve();
    return new Promise((resolve, reject) => { this.waiting.push({ resolve, reject, needed }); this.work(); });
  }

  work() {
    this.crew ??= Array.from({ length: Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) }, () => {
      const worker = new Worker(new URL('./soundworker.js', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }) => { this.making.delete(data.name); this.made(data); this.work(); };
      worker.onerror = (error) => this.fail(new Error(error.message || 'A sound could not be made'));
      return worker;
    });
    const busy = new Set(this.making.values());
    for (const worker of this.crew) if (!busy.has(worker) && this.queue.length) {
      const job = this.queue.shift();
      this.making.set(job.name, worker);
      worker.postMessage(job);
    }
    const left = [...this.making.keys(), ...this.queue.map((job) => job.name)], ready = this.waiting.filter(({ needed }) => !left.some(needed));
    this.waiting = this.waiting.filter((w) => !ready.includes(w));
    for (const { resolve } of ready) resolve();
  }

  made({ name, channels }) {
    const buffer = new AudioBuffer({ length: channels[0].length, numberOfChannels: channels.length, sampleRate: SR });
    channels.forEach((c, i) => buffer.copyToChannel(c, i));
    this.buffers.set(name, buffer);
    if (this.playing && name === waveName('crowd', TABLES)) this.talk();
    const ready = this.late.filter((n) => n.name === name);
    this.late = this.late.filter((n) => n.name !== name);
    for (const { x, when } of ready) this.cue(x, when);
  }

  fail(error) {
    this.crew?.forEach((worker) => worker.terminate());
    this.crew = null; this.queue = []; this.making.clear();
    for (const { reject } of this.waiting.splice(0)) reject(error);
  }

  // ---- playing ----

  open() {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';   // an iPhone on silent still plays, as it does for music
    if (!this.desk) { const ctx = new AudioContext({ latencyHint: 'interactive' }); this.desk = { ctx, ...studio(ctx, this.muted) }; }
    return this.desk;
  }

  schedule(desk, { who, e, seconds }, when, skip = 0) {
    const { ctx } = desk, buffer = this.buffers.get(waveName(who, e)), source = new AudioBufferSourceNode(ctx, { buffer }), gain = new GainNode(ctx, { gain: loudness(who, e) });
    source.connect(gain);
    const pan = DRUMS[e.k]?.pan;
    (pan ? gain.connect(new StereoPannerNode(ctx, { pan })) : gain).connect(desk.inputs[who]);
    if (skip) { gain.gain.setValueAtTime(0, when); gain.gain.linearRampToValueAtTime(loudness(who, e), when + 0.02); }
    source.start(when, skip);
    // Struck drums ring out by themselves. A brush stroke lasts until the next one takes over.
    const release = e.k === 'swish' ? 0.04 : RELEASE[who];
    if ((who !== 'drums' || e.open || e.k === 'swish') && seconds < buffer.duration) {
      gain.gain.setTargetAtTime(0, when + seconds - skip, release);
      source.stop(when + seconds - skip + release * 9);
    }
    return { source, gain: gain.gain };
  }

  /** Play from a beat. The opening is never joined half way: before beat 0, it starts again from the top. */
  async play(beat = this.from) {
    const { ctx } = this.open();
    if (beat < 0) beat = this.top;
    this.silence();
    this.playing = false;
    this.from = beat;
    const turn = this.turn = {};
    await Promise.all([ctx.resume(), this.prepare(beat < 0 && !this.muted.crowd ? opens : isBand)]);
    if (this.turn !== turn) return;                        // paused or restarted while loading
    const { spb } = this.line;
    this.origin = ctx.currentTime + 0.1 - beat * spb;
    this.next = this.first((x) => x.e.score >= beat - 1e-6);
    this.playing = true;
    this.join(beat * spb);
    this.fill();
    this.talk();
    this.timer = setInterval(() => this.fill(), 200);
  }

  first(test) { const i = this.events.findIndex(test); return i < 0 ? this.events.length : i; }

  fill() {
    if (this.playing && this.beat() >= this.line.end) { this.finished?.(); return; }      // also when the page is in the background
    const now = this.desk.ctx.currentTime;
    for (; this.next < this.events.length && this.origin + this.events[this.next].at < now + AHEAD; this.next++) {
      const x = this.events[this.next];
      if (x.e.score >= this.from - 1e-6) this.cue(x, Math.max(now, this.origin + x.at));
    }
  }

  /** Start a note, or join it part way if it should already be sounding and lasts long enough to matter. */
  cue(x, when) {
    const name = waveName(x.who, x.e), now = this.desk.ctx.currentTime, skip = Math.max(0, now + 0.005 - when);
    if (!this.buffers.has(name)) { this.late.push({ name, x, when }); return; }
    if (skip > 0.03 && (x.who !== 'sax' || skip > x.seconds - 0.15)) return;
    const note = this.schedule(this.desk, x, when + skip, skip > 0.006 ? skip : 0);
    note.crowd = x.who === 'crowd';
    this.live.add(note);
    note.source.onended = () => this.live.delete(note);
  }

  /** Pick up the breath the saxophonist is in the middle of. */
  join(from) {
    for (const x of this.events) if (x.who === 'sax' && x.e.score < this.from - 1e-6 && x.at < from - 1e-3 && x.at + x.seconds > from + 0.15) this.cue(x, this.origin + x.at);
  }

  /** Put another song on the stands. */
  load(timeline) {
    this.turn = null;
    this.use(timeline);
    if (this.buffers.size > 900) {                          // forget the waves only other songs need
      const used = new Set(this.events.map((x) => waveName(x.who, x.e)));
      for (const name of this.buffers.keys()) if (!used.has(name) && isBand(name)) this.buffers.delete(name);
    }
    this.prepare().catch(() => {});
  }

  /** The tables: talking until the band walks on, then listening. */
  tables(desk, listening, when) {
    const buffer = this.buffers.get(waveName('crowd', TABLES)), { ctx } = desk;
    if (!buffer) return null;
    const source = new AudioBufferSourceNode(ctx, { buffer, loop: true }), gain = new GainNode(ctx, { gain: 0 });
    source.connect(gain).connect(desk.inputs.crowd);
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(listening ? HUSH : TALK, when + 0.5);
    if (!listening) gain.gain.setTargetAtTime(HUSH, when + 1.6, 1.1);
    source.start(when, 0);
    return { source, gain: gain.gain, crowd: true };
  }
  talk() {
    const note = this.tables(this.desk, this.beat() > this.line.top + 4, this.desk.ctx.currentTime);
    if (note) this.live.add(note);
  }

  /** Stop every sound, or only the band: at the end of a song the audience goes on clapping. */
  silence(fade = 0.012, clapping = false) {
    clearInterval(this.timer);
    this.turn = null;
    this.late = [];
    if (!this.desk) return;
    const now = this.desk.ctx.currentTime;
    for (const note of this.live) {
      const { source, gain, crowd } = note, slow = crowd ? Math.max(fade, 0.12) : fade;
      if (crowd && clapping) { if (source.loop) { gain.setTargetAtTime(0, now + 6, 0.9); source.stop(now + 13); } continue; }
      gain.cancelScheduledValues(now); gain.setTargetAtTime(0, now, slow); source.stop(now + slow * 7);
      this.live.delete(note);
    }
  }

  /** Stop. A longer fade lets the last chord ring out. */
  pause(fade, clapping) {
    this.from = this.beat();
    this.playing = false;
    this.silence(fade, clapping);
  }

  /** The beat being heard right now (sound leaves the speakers slightly after it is made). */
  beat() {
    if (!this.playing) return this.from;
    const { ctx } = this.desk;
    return Math.min(this.line.end, Math.max(this.from, (ctx.currentTime - (ctx.outputLatency || 0) - this.origin) / this.line.spb));
  }

  mute(who, off) {
    this.muted[who] = off;
    if (this.desk) { const { gain, open } = this.desk.faders[who]; gain.setTargetAtTime(off ? 0 : open, this.desk.ctx.currentTime, 0.02); }
  }

  /** Part of the song as an AudioBuffer, for checking the mix or exporting it. */
  async render(fromBeat = this.top, toBeat = this.line.end) {
    await this.prepare(() => true);
    const start = fromBeat * this.line.spb, after = !this.muted.crowd && toBeat >= this.line.end ? 9.5 : 2, ctx = new OfflineAudioContext(2, Math.ceil(((toBeat - fromBeat) * this.line.spb + after) * SR), SR), desk = { ctx, ...studio(ctx, this.muted) };
    for (const x of this.events) if (x.e.score >= fromBeat - 1e-6 && x.e.score < toBeat) this.schedule(desk, x, Math.max(0, x.at - start));
    if (!this.muted.crowd) this.tables(desk, fromBeat > this.line.top + 4, 0)?.gain.setTargetAtTime(0, (toBeat - fromBeat) * this.line.spb + after - 3, 0.7);
    return ctx.startRendering();
  }
}
