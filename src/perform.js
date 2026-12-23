// Turns a perfect score into a performance: small timing differences, accents, strum
// directions and phrasing. Seeded, so a song is always played the same way.
import { rand, reseed } from './core.js';

const LOOSE = { drums: 0.0035, bass: 0.005, sax: 0.007, keys: 0.007 };   // seconds a player drifts
const LATE = { drums: 0, bass: -0.002, sax: 0.018, keys: 0.005 };           // the bass pushes, the horn lies back
const TAKES = { ride: 4, hat: 4, tamb: 4, snare: 3, kick: 2, stomp: 2, crack: 3, tom: 2, tap: 4, swish: 3, foot: 2, rim: 2, crash: 1, sticks: 3, bass: 3 };
const wander = () => (rand() + rand() + rand()) / 1.5 - 1;                   // -1 to 1, mostly near 0
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Each bar gets its own luck, so editing one bar does not change how the others are played. */
function luck(who, salt, beats = 4) {
  let bar = -1;
  return (score) => { const now = Math.floor(score / beats + 1e-6); if (now !== bar) reseed(2024 + (bar = now) * 101 + who.charCodeAt(0) * 7 + salt); };
}

/** `behind`: how many seconds later still the saxophonist places the tune, like a singer who will not be hurried. */
export function perform(parts, spb, chords, beats = 4, behind = 0) {
  for (const [who, notes] of Object.entries(parts)) {
    // Notes written together stay one gesture, except drums, where each limb is its own.
    const shift = new Map(), takes = {}, roll = luck(who, 0, beats);
    for (const n of notes) {
      roll(n.t);
      const gesture = `${n.t.toFixed(4)}${who === 'drums' ? n.k : ''}${n.tune ? 'tune' : ''}`;
      if (!shift.has(gesture)) shift.set(gesture, { time: ((n.tune ? Math.max(0.01, LATE[who]) + (who === 'sax' ? behind : 0) : LATE[who]) + LOOSE[who] * wander()) / spb, force: 0.06 * wander() });
      const { time, force } = shift.get(gesture), score = n.t;
      n.vel = clamp(n.vel + force, 0.12, 1);
      n.t = Math.max(0, score + time);
      const many = TAKES[n.k ?? who];                       // repeated notes take turns between a few versions of the sound
      if (many) takes[n.k ?? who] = n.take = ((takes[n.k ?? who] ?? 0) + 1 + Math.floor(rand() * (many - 1))) % many;
      n.score = score;
    }
    phrase(notes.filter((n) => n.tune));
    if (who === 'keys') spread(notes);
    notes.sort((a, b) => a.t - b.t || (a.m ?? 0) - (b.m ?? 0));
    if (who === 'keys') pedal(notes, chords, beats === 4 ? 2 : beats);
    release(who, notes);
  }
}

/** Ten fingers never land at exactly the same moment. Long last chords are rolled from the bottom up. */
function spread(notes) {
  const chords = new Map(), roll = luck('keys', 1);
  for (const n of notes) if (!n.tune && !n.grace) (chords.get(n.score) ?? chords.set(n.score, []).get(n.score)).push(n);
  for (const [score, chord] of chords) {
    roll(score);
    const slow = chord[0].dur > 3 && chord.length > 4 ? 0.028 : 0;
    chord.sort((a, b) => a.m - b.m).forEach((n, i) => { n.roll = i * slow + 0.005 * rand(); });
  }
}

/** A jazz line leans into its high points and off-beats, swallows the low notes in between, and eases off at the end. */
function phrase(tune) {
  const roll = luck('tune', 2);
  tune.forEach((n, i) => {
    roll(n.score);
    const before = tune[i - 1], after = tune[i + 1], rise = before ? clamp((n.m - before.m) / 12, -0.5, 0.5) : 0;
    const near = (x) => x && Math.abs(x.score - n.score) < 1.1, peak = near(before) && near(after) && n.m > before.m && n.m >= after.m, ghost = near(before) && near(after) && n.dur < 0.6 && n.m < before.m && n.m < after.m;
    const last = !after || after.score - n.score > 2.2;
    n.vel = clamp(0.76 + (n.score % 1 > 0.2 ? 0.03 : 0) + (peak ? 0.12 : 0) - (ghost ? 0.2 : 0) + rise * 0.2 + (n.m - 68) * 0.005 - (last ? 0.05 : 0) + 0.05 * wander(), 0.35, 1);
  });
}

/**
 * How the saxophonist breathes: notes close together become one breath. Off-beats are tongued and
 * slurred into the beat, long notes get vibrato, and some are scooped into or dropped. The slower
 * the song, the softer the horn: a long note blown as hard as a short one would bury the band.
 */
export function breaths(notes, spb, sections) {
  const out = [], roll = luck('sax', 4), calm = clamp((spb - 0.6) / 0.3, 0, 1);      // 0 down to 100 beats a minute, 1 from 67
  let s = 0;
  notes.forEach((n, i) => {
    roll(n.score);
    const [a, b, c, d] = [rand(), rand(), rand(), rand()], before = notes[i - 1], after = notes[i + 1];
    const start = s; while (s < sections.length - 1 && n.score >= sections[s].end - 0.05) s++;
    const gap = before ? (n.t - before.t - before.dur) * spb : Infinity, joined = gap < 0.12 && start === s, seconds = n.dur * spb;
    if (!joined && (gap > 0.24 || start !== s) || !out.length || (n.t - out.at(-1).t) * spb > 7) out.push({ t: n.t, score: n.score, vel: 1 - 0.3 * calm, notes: [] });
    const breath = out.at(-1), at = (n.t - breath.t) * spb, first = !breath.notes.length, rest = after ? (after.t - n.t - n.dur) * spb : 9, onBeat = n.score % 1 < 0.02;
    const slur = joined && !first && before.m !== n.m && (onBeat || n.dur < 0.35 || a < 0.4);
    if (slur) breath.notes.at(-1).dur = at - breath.notes.at(-1).at;             // hold on until the next note takes over
    breath.notes.push({
      at, dur: rest > 0.12 && seconds < 0.3 ? seconds * 0.8 : seconds, m: n.m, vel: n.vel - 0.08 * calm, slur,
      scoop: !slur && seconds > 0.3 && b < 0.55 ? 0.5 + 0.7 * c : 0, fall: rest > 0.5 && seconds > 0.15 && seconds < 0.75 && n.m > 62 && d < 0.3, shake: seconds > 0.42 ? 0.65 + 0.45 * c : 0,
    });
    breath.dur = n.t + n.dur - breath.t + 0.25 / spb;
  });
  return out;
}

/** The sustain pedal: strings ring on until it lifts, with each new chord. It also lifts mid-bar under the tune, to keep it clear. */
function pedal(notes, chords, often) {
  for (const n of notes) {
    const next = chords.find((c) => c.t > n.score + 0.01)?.t ?? Infinity, half = (Math.floor(n.score / often + 0.01) + 1) * often;
    const lift = n.hand === 'left' ? next : Math.min(next, half);
    n.ring = n.grace ? 0 : n.dry ? 0.04 : Math.max(0.12, Math.min(2.5, lift + 0.06 - n.t - n.dur));
  }
}

/** When each note is let go. A string or an open hi-hat stops when it is played again. */
function release(who, notes) {
  const latest = new Map();
  for (const n of notes) {
    const lane = who === 'sax' || who === 'bass' ? 0 : who === 'keys' ? n.m : n.k;
    const held = latest.get(lane);
    if (held?.ring) held.ring = Math.max(0, Math.min(held.ring, n.t - held.t - held.dur));
    if (held && who !== 'drums') held.dur = Math.min(held.dur, Math.max(0.02, n.t - held.t));
    if (held?.open && n.k === 'hat') held.dur = n.t - held.t;
    latest.set(lane, n);
  }
}
