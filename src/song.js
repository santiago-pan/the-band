// Turns a song (plain data, see songs/) into a timeline: every note of every musician, in beats.
// The timeline drives both the sound and the drawing, so they cannot drift apart.
import { midi } from './core.js';
import { parseChord, voice } from './chords.js';
import { STYLES, FILL } from './styles.js';
import { perform, breaths } from './perform.js';
import { opening } from './opening.js';

export const PLAYERS = ['keys', 'bass', 'drums', 'sax'];

/** 'E5/1 C5/.5 -/2.5 | ...' -> notes. Each bar must add up to `BAR` beats; '-' is a rest, '~' holds the last note on. */
export function parseMelody(text, BAR = 4) {
  const notes = [], bars = text.split('|');
  bars.forEach((bar, i) => {
    let t = 0;
    for (const word of bar.trim().split(/\s+/)) {
      const [name, length] = word.split('/'), dur = Number(length);
      if (!(dur > 0)) throw new Error(`Bad length in melody: ${word}`);
      const held = notes.at(-1);
      if (name === '~') {
        if (!held || Math.abs(held.t + held.len - i * BAR - t) > 1e-6) throw new Error(`Nothing to hold in melody bar ${i + 1}`);
        held.len += dur;
      } else if (name !== '-') notes.push({ t: i * BAR + t, len: dur, m: midi(name) });
      t += dur;
    }
    if (Math.abs(t - BAR) > 1e-6) throw new Error(`Melody bar ${i + 1} has ${t} beats: ${bar.trim()}`);
  });
  return { notes: notes.map((n) => ({ ...n, dur: n.len * 0.94 })), bars: bars.length };
}

/** Move off-beats later. amount 0.5 is straight, 0.67 is a full triplet swing. */
export const swing = (t, amount) => {
  const beat = Math.floor(t + 1e-9), part = t - beat;
  return beat + (part < 0.5 ? part * 2 * amount : amount + (part - 0.5) * 2 * (1 - amount));
};

/** A number from 0 to 1 that depends only on where we are, so nothing changes when another bar is edited. */
const luckOf = (text, bar, n) => { let h = 2166136261; for (const c of `${text}/${bar}/${n}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** What a pianist's right hand adds under a melody: chord notes beneath the long notes, and a few crushed grace notes. */
function support(tune, chordAt, strong) {
  const extra = [];
  tune.forEach((n, i) => {
    const long = n.dur > 1.3;
    if (!long && (n.dur < 0.9 || n.t % strong)) return;                 // short notes only on the strong beats
    const chord = chordAt(n.t), below = [];
    for (let m = n.m - 3; m >= Math.max(63, n.m - 10) && below.length < (n.dur > 1.8 ? 2 : 1); m--) if (chord.pcs.includes(m % 12) && (below.at(-1) ?? 99) - m > 2) below.push(m);
    for (const m of below) extra.push({ t: n.t, dur: n.dur, m, vel: long ? 0.5 : 0.4, hand: 'right' });
    const before = tune[i - 1];
    if (long && before && before.m !== n.m - 1 && n.t - before.t > 0.4) extra.push({ t: n.t - 0.11, dur: 0.1, m: n.m - 1, vel: 0.4, hand: 'right', grace: true });
  });
  return extra;
}

/** The pianist listens: a held chord note a half step from a held note of the tune moves to another note of the chord, or stays out. */
function giveWay(notes, tune, chordAt, long) {
  const together = (a, b) => Math.min(a.t + a.dur, b.t + b.dur) - Math.max(a.t, b.t), rubs = (m, n) => tune.some((k) => together(k, n) > long && [1, 13].includes(Math.abs(k.m - m)));
  return notes.filter((n) => {
    if (n.tune || !rubs(n.m, n)) return true;
    const { pcs } = chordAt(n.t), taken = (m) => notes.some((k) => k !== n && k.m === m && together(k, n) > 0) || tune.some((k) => k.m === m && together(k, n) > 0);
    const free = [-1, -2, -3, 1, 2, 3].map((step) => n.m + step).find((m) => pcs.includes(m % 12) && !taken(m) && !rubs(m, n));
    if (free) n.m = free;
    return !!free;
  });
}

export function arrange(song) {
  const BAR = song.beats ?? 4;                  // 3 for a waltz
  const sections = [], spans = [];
  let start = 0;
  for (const id of song.form) {
    const plan = song.sections[id];
    if (!plan) throw new Error(`Unknown section: ${id}`);
    const bars = plan.chords.split('|').map((b) => b.trim().split(/\s+/));
    bars.forEach((names, i) => names.forEach((name, k) => spans.push({ t: start + i * BAR + (k * BAR) / names.length, ...parseChord(name) })));
    sections.push({ id, name: plan.name, start, bars: bars.length, end: start + bars.length * BAR, lead: /[A-G]/.test(plan.melody?.notes ?? '') ? plan.melody.by : null, plan });
    start += bars.length * BAR;
  }
  const chords = voice(spans), end = start;
  const chordAt = (t) => chords.findLast((c) => c.t <= t + 1e-6);
  const parts = Object.fromEntries(PLAYERS.map((p) => [p, []])), solos = [];     // solos: the bars that belong to the drummer

  for (const s of sections) {
    for (let bar = 0; bar < s.bars; bar++) {
      const from = s.start + bar * BAR, at = (beat) => chordAt(Math.min(from + beat, end - 1e-3));
      for (const who of PLAYERS) {
        // A part is one style for the section, or one per bar with the last one repeating.
        const names = (s.plan.parts[who] ?? 'rest').split(/\s+/), name = names[Math.min(bar, names.length - 1)];
        const style = Object.hasOwn(STYLES[who], name) && STYLES[who][name];
        if (!style) throw new Error(`Unknown ${who} style: ${name}`);
        const bars = { at, bar, luck: (n) => luckOf(s.id + who, bar, n), after: (n) => (bar + 1 < s.bars ? luckOf(s.id + who, bar + 1, n) : luckOf(sections[sections.indexOf(s) + 1]?.id + who, 0, n)) };
        let notes = style(bars);
        if (who === 'drums' && s.plan.fill && bar === s.bars - 1) notes = [...notes.filter((n) => n.t < BAR - 2), ...FILL.map((n) => ({ ...n, t: n.t + BAR - 4 }))];
        if (who === 'drums' && s.plan.crash && bar === 0) notes = [...notes, { t: 0, dur: 0.25, k: 'crash', vel: 0.8 }];
        if (who === 'drums' && name.endsWith('solo')) solos.push(from);
        for (const n of notes) parts[who].push({ vel: 1, ...n, t: from + n.t });
      }
    }
    if (s.plan.melody) {
      const { by, notes: text, octave = 0 } = s.plan.melody, tune = parseMelody(text, BAR);
      if (tune.bars !== s.bars) throw new Error(`${s.id}: melody has ${tune.bars} bars, chords have ${s.bars}`);
      for (const n of tune.notes) {
        parts[by].push({ ...n, t: s.start + n.t, m: n.m + octave * 12, vel: 1, tune: true, hand: 'right' });
      }
      // One player, one pair of hands: chords the melody hand would play wait for a gap in the tune.
      const melody = parts[by].filter((n) => n.tune && n.t >= s.start), busy = (n) => melody.some((k) => n.t < k.t + k.dur && n.t + n.dur > k.t);
      parts[by] = parts[by].filter((n) => n.tune || n.t < s.start || n.hand === 'left' || !busy(n));
      parts.keys = [...parts.keys.filter((n) => n.t < s.start), ...giveWay(parts.keys.filter((n) => n.t >= s.start), melody, chordAt, Math.min(0.7, (0.18 * song.bpm) / 60))];       // from about a fifth of a second, the ear has time to mind
      if (by === 'keys') parts.keys.push(...support(parts.keys.filter((n) => n.tune && n.t >= s.start), chordAt, BAR === 4 ? 2 : BAR));
    }
  }
  for (const who of PLAYERS) {
    for (const n of parts[who]) { const feel = n.tune || who === 'sax' ? 0.5 + (song.swing - 0.5) * 0.75 : song.swing, off = swing(n.t + n.dur, feel); n.t = swing(n.t, feel);   // soloists swing a little straighter than the drums
      n.dur = off - n.t; }
    parts[who].sort((a, b) => a.t - b.t || (a.m ?? 0) - (b.m ?? 0));
  }
  perform(parts, 60 / song.bpm, chords, BAR, song.behind);
  // The audience: a welcome, a hand for every section marked `applause`, just as it ends, and a longer one when the last chord fades.
  const spb = 60 / song.bpm, applause = sections.filter((s) => s.plan.applause && s.end < end).map((s, i) => ({ k: 'solo', take: i % 2 ? 6 : 3, t: s.end - 0.35 / spb }));
  applause.push({ k: 'end', take: 1, t: end - 0.6 / spb });
  for (const a of applause) a.score = a.t;
  const { top, count, notes: before, welcome } = opening(song, spb, chords.at(-1).low);
  applause.unshift(welcome);
  return { title: song.title, bpm: song.bpm, beats: BAR, spb, top, count, end, before, applause, parts, sections, chords, solos, breaths: breaths(parts.sax, spb, sections) };
}
