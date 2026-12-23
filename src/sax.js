// Tenor saxophone. One wave is one breath: a whole phrase, because what makes a sax sound blown is
// how each note grows out of the last. The numbers come from measuring real players.
import { SR, rand, freq } from './core.js';

const between = (a, b) => a + (b - a) * rand();
const db = (x) => 10 ** (x / 20);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const BLOCK = 64, STEP = BLOCK / SR, PARTIALS = 44;

// How loud each part of the spectrum is, blown softly and hard: [Hz, soft dB, hard dB]. The rise near 3400 Hz is the ring of the horn.
const TONE = [[90, -5, -7], [160, -3, -5], [260, -2, -2], [360, -1, 0], [480, -3, -2], [640, -7, -3], [850, -16, -8], [1150, -17, -12], [1700, -22, -13], [2400, -28, -19], [3400, -29, -14], [4800, -42, -27], [7000, -50, -40], [11000, -58, -48]];
function tone(f, push) {
  let i = 1;
  while (i < TONE.length - 1 && f > TONE[i][0]) i++;
  const [a, s0, h0] = TONE[i - 1], [b, s1, h1] = TONE[i], x = Math.max(0, Math.log(f / a) / Math.log(b / a));
  const soft = s0 + (s1 - s0) * x, hard = h0 + (h1 - h0) * x;
  return soft + (hard - soft) * push;
}

/** How much a harmonic follows the player's throat: the low ones hardly, everything above 1 kHz fully. */
const follows = (f) => ease(Math.log2(f / 420) / 1.5) * (1 + 0.12 * Math.max(0, Math.log2(f / 1200)));

/** A value that wanders: a new random target every so often, reached smoothly. */
function wander(size, seconds) {
  let now = 0, goal = 0;
  const pull = 1 - Math.exp(-STEP / seconds), jump = STEP / seconds;
  return () => { if (rand() < jump) goal = (rand() + rand() - 1) * size * 1.7; return (now += (goal - now) * pull); };
}

/**
 * notes: { at, dur, m, vel, slur, scoop, fall, shake }, in seconds from the start of the breath.
 * slur: joined to the note before without the tongue. scoop: slides up into the note, in semitones.
 * fall: drops away at the end. shake: how much vibrato a held note gets.
 */
export function sax(notes) {
  const last = notes.at(-1), length = last.at + last.dur + (last.fall ? 0.22 : 0.12), size = Math.ceil(length * SR / BLOCK) + 1, out = new Float32Array(size * BLOCK);
  const drift = wander(20, 0.22), jitter = wander(13, 0.012), swell = wander(1.6, 0.16), flutter = wander(0.7, 0.02), colour = wander(0.09, 0.12), throat = wander(5, 0.09);
  const wobble = Array.from({ length: PARTIALS }, () => wander(6.5, 0.055)), sines = Array.from({ length: PARTIALS }, () => between(-0.4, 0.4));
  // Some notes are played dark and some open, whatever their loudness: part the player's choice, part the fingering.
  const mood = notes.map((n) => (rand() + rand() + rand() - 1.5) * 9 + Math.sin(n.m * 2.4) * 2.5);
  const shape = new Map(), rate = between(5, 5.5);
  /** Each fingering has its own mix of harmonics, the same every time it is played. */
  const fingering = (m) => { if (!shape.has(m)) shape.set(m, Array.from({ length: PARTIALS }, (_, k) => { const x = Math.sin(m * 127.1 + k * 311.7) * 43758.5453; return ((x - Math.floor(x)) * 2 - 1) * (k < 2 ? 1.5 : 5.5); })); return shape.get(m); };
  const re = new Float32Array(PARTIALS), im = new Float32Array(PARTIALS), re1 = new Float32Array(PARTIALS), im1 = new Float32Array(PARTIALS);
  let restless = 1, i = 0, phase = 0, air = 0, air1 = 0, husk = 0, husk1 = 0, lp = 0, lp2 = 0, hp = 0, low = 0;

  for (let block = 0; block < size; block++) {
    const t = block * STEP;
    while (i < notes.length - 1 && t >= notes[i + 1].at) i++;
    const n = notes[i], before = notes[i - 1], after = notes[i + 1], since = t - n.at, left = n.at + n.dur - t, tongued = !n.slur, sluredOn = after?.slur;

    // Pitch
    let pitch = n.m;
    if (before && n.slur) pitch += (before.m - n.m) * (1 - ease((since + 0.004) / (0.016 + 0.0015 * Math.abs(before.m - n.m))));
    if (tongued) pitch -= 0.32 * Math.exp(-since / 0.03);
    if (n.scoop) pitch -= n.scoop * (1 - ease(since / (0.07 + 0.03 * n.scoop)));
    // A held note settles: the tone stops wandering, and vibrato only warms its later part. Without this, long notes waver.
    restless += ((n.dur > 0.42 ? 1 - 0.7 * ease((since - 0.1) / 0.3) : 1) - restless) * (1 - Math.exp(-STEP / 0.03));
    const straight = Math.max(0.24, 0.4 * n.dur), late = ease((since - straight) / 0.6) * (n.dur > 0.42 ? 1 : 0), vibrato = Math.sin(2 * Math.PI * rate * (since - straight)) * late * (n.shake ?? 0);
    if (n.fall && left < 0.16) pitch -= 5 * ease((0.16 - left) / 0.36) ** 1.2;
    // Quick notes land where they land. On a longer one the player hears the band and tunes to it.
    const listens = 1 - 0.75 * ease((n.dur - 0.22) / 0.16);
    pitch += (drift() * listens + jitter() * restless) / 100 + 0.14 * vibrato;

    // Breath: loudness in dB, and how hard the reed is pushed, which is what makes it bright
    let loud = -17 * (1 - n.vel);
    loud += tongued ? -34 * Math.exp(-Math.max(0, since) / 0.011) + 2.2 * Math.exp(-(((since - 0.05) / 0.035) ** 2)) : -4.5 * Math.exp(-(((since - 0.004) / 0.012) ** 2));
    if (n.dur > 0.3) loud += -3.5 * ease(since / n.dur / 0.55) + 2 * ease((since / n.dur - 0.5) / 0.4) * (n.shake ? 1 : 0);   // lean in, back off, then let it bloom
    if (!sluredOn && left < 0.085) loud -= 40 * ease((0.085 - left) / 0.12) ** 1.4;
    if (left < 0) loud -= 260 * -left;
    if (!after && n.dur > 0.5) loud -= 9 * ease((since / n.dur - 0.6) / 0.4);
    loud += (swell() + flutter()) * restless + 0.6 * vibrato;
    // Blown gently: most of the reed's edge stays away, and the round low part of the horn carries the tune.
    const push = Math.max(0, Math.min(0.9, 0.8 + loud / 21 + colour() * restless + 0.12 * Math.exp(-since / 0.06)));

    // How open the sound is, in dB. A note starts dark, blooms, then closes as the breath runs out.
    const life = Math.min(1, Math.max(0, since / n.dur)), long = ease((n.dur - 0.1) / 0.4);
    const moodNow = before && n.slur ? mood[i - 1] + (mood[i] - mood[i - 1]) * ease(since / 0.03) : mood[i];
    const open = 4 + moodNow + throat() * restless - (tongued ? 25 : 12) * Math.exp(-Math.max(0, since) / 0.022) - (4 + 10 * long) * ease(life / 0.95) - (sluredOn ? 0 : 12 * ease((0.07 - left) / 0.09)) + 0.7 * vibrato;

    const hz = freq(69) * 2 ** ((pitch - 69) / 12), set = fingering(n.m), old = before && n.slur && since < 0.02 ? fingering(before.m) : null, mixed = old ? ease(since / 0.02) : 1;
    let power = 1e-9;
    for (let k = 0; k < PARTIALS; k++) {
      const f = hz * (k + 1), w = wobble[k]();
      const level = f > 12000 ? 0 : db(tone(f, push) + open * follows(f) + (old ? old[k] * (1 - mixed) + set[k] * mixed : set[k]) + w * restless * (k ? 1 : 0.25) * (1.2 - 0.6 * push));
      re1[k] = level * Math.cos(sines[k]); im1[k] = level * Math.sin(sines[k]);
      power += level * level;
    }
    const gain = db(loud) / Math.sqrt(power);
    for (let k = 0; k < PARTIALS; k++) { re1[k] *= gain; im1[k] *= gain; }
    // Breath: it follows the note only half way, so soft notes are the airy ones. Every note starts rough, before the reed settles.
    const breath = db(-25 + 0.45 * Math.max(-45, loud)) * (left < 0 ? db(left * 260) : 1), rough = Math.exp(-Math.max(0, since) / 0.035) * (loud > -30 ? 1 : 0.5);
    air1 = breath * db((tongued ? 22 : 15) * rough); husk1 = breath * (db((tongued ? 30 : 25) * rough) - 1);
    if (!block) { re.set(re1); im.set(im1); air = husk = 0; }

    // One period after another: every harmonic follows the same phase, so the sum stays a reed and not a choir.
    const turn = (2 * Math.PI * hz) / SR, top = Math.min(PARTIALS, Math.floor(12000 / hz));
    for (let j = 0; j < BLOCK; j++) {
      phase += turn;
      if (phase > 2 * Math.PI) phase -= 2 * Math.PI;
      const c = Math.cos(phase), x = j / BLOCK;
      let s0 = 0, s1 = Math.sin(phase), c0 = 1, c1 = c, sum = 0;
      for (let k = 0; k < top; k++) {
        sum += s1 * (re[k] + (re1[k] - re[k]) * x) + c1 * (im[k] + (im1[k] - im[k]) * x);
        const s2 = 2 * c * s1 - s0, c2 = 2 * c * c1 - c0;
        s0 = s1; s1 = s2; c0 = c1; c1 = c2;
      }
      // Breath noise, hardly pulsing with the reed: that is why the ear hears it as air
      const white = rand() * 2 - 1;
      lp += (white - lp) * 0.42; lp2 += (lp - lp2) * 0.42; hp += (lp2 - hp) * 0.045; low += (lp2 - hp - low) * 0.12;
      out[block * BLOCK + j] = sum + ((lp2 - hp) * (air + (air1 - air) * x) + low * (husk + (husk1 - husk) * x)) * (1 + 0.12 * c);
    }
    re.set(re1); im.set(im1); air = air1; husk = husk1;
  }
  const edge = Math.round(0.004 * SR);
  for (let k = 0; k < edge; k++) { out[k] *= k / edge; out[out.length - 1 - k] *= k / edge; }
  return [out.map((x) => x * 0.5)];
}
