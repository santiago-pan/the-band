// The people in the club: applause, low talk at the tables and now and then a glass. All of it is made here, like the band.
import { SR, rand, filter } from './core.js';

const between = (a, b) => a + rand() * (b - a);
const silence = (seconds) => [new Float32Array(Math.round(seconds * SR)), new Float32Array(Math.round(seconds * SR))];
const ease = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

/** Add a mono sound to a stereo one, from a place left (-1) to right (1). The far ear hears it a little later. */
function place(out, sound, at, gain, side) {
  const start = Math.round(at * SR), lag = Math.round(Math.abs(side) * 0.0005 * SR);
  out.forEach((channel, ear) => {
    const near = ear ? side : -side, i0 = start + (near < 0 ? lag : 0), g = gain * Math.sqrt((1 + near * 0.75) / 2);
    for (let i = Math.max(0, -i0); i < sound.length && i0 + i < channel.length; i++) channel[i0 + i] += sound[i] * g;
  });
}

/** One clap. The hollow between the palms rings for a moment: cupped hands low, flat hands high. */
function clap(pitch, far) {
  const out = new Float32Array(Math.round(0.09 * SR)), ring = between(0.013, 0.022), size = (x) => Math.sqrt(x.reduce((sum, v) => sum + v * v, 0));
  for (let i = 0; i < out.length; i++) out[i] = (rand() * 2 - 1) * Math.exp(-i / SR / ring) * Math.min(1, i / SR / 0.0012);
  const hollow = filter(Float32Array.from(out), { type: 'bp', cutoff: pitch, q: 6 }), air = filter(filter(out, { type: 'hp', cutoff: 900 }), { type: 'lp', cutoff: 9000 - 5000 * far });
  const a = 1 / size(hollow), b = 0.15 / size(air);
  return out.map((_, i) => hollow[i] * a + air[i] * b);
}

/** A room of people clapping. Everyone has their own hands, pace and patience. */
function applause({ people, seconds, swell }) {
  const out = silence(seconds + 0.3);
  for (let p = 0; p < people; p++) {
    const pitch = 850 * 2 ** between(0, 1.4), far = rand(), side = between(-1, 1), pace = between(0.18, 0.3), keen = rand() ** 1.6;
    const hands = Array.from({ length: 5 }, () => clap(pitch * between(0.92, 1.08), far)), loud = between(0.35, 1) ** 2.5 * (1 - 0.4 * far);
    const from = p < 2 ? between(0, 0.12) : swell * between(0.15, 1.25), until = seconds * (0.42 + 0.56 * keen);
    for (let t = from; t < until; t += pace * between(0.9, 1.1) * (1 + 0.35 * ease((t - until + 1.2) / 1.2))) {
      place(out, hands[Math.floor(rand() * 5)], t, loud * between(0.65, 1) * (0.55 + 0.45 * ease((t - from) / 0.5)) * (1 - 0.65 * ease((t - until + 1.4) / 1.4)), side);
    }
  }
  return level(out, 0.12);
}

// Rough mouth shapes: the first three resonances of a few vowels.
const VOWELS = [[700, 1200, 2500], [500, 1750, 2450], [320, 2200, 2900], [480, 900, 2400], [350, 800, 2300], [600, 1500, 2450]];

/** Somebody talking at a table: syllables whose tune never stands still, breaks for breath, never words. */
function talker(seconds) {
  const n = Math.round(seconds * SR), low = rand() < 0.55, base = low ? between(92, 130) : between(165, 215), size = low ? 1 : 1.16;
  const loud = new Float32Array(n), hiss = new Float32Array(n), pitch = [], shape = [];
  let t = between(0, 1.5);
  while (t < seconds - 0.5) {
    const words = 4 + Math.floor(rand() * 11), high = between(1, 1.3);
    for (let s = 0; s < words && t < seconds - 0.5; s++) {
      const last = s === words - 1, long = between(0.07, 0.17) * (last ? 1.7 : 1), strong = rand() < 0.35 ? 1 : between(0.25, 0.6), start = Math.round(t * SR), len = Math.round(long * SR);
      pitch.push([t, base * (high - 0.3 * (s / words)) * (strong === 1 ? between(1.05, 1.3) : between(0.88, 1.02))], [t + long * 0.8, base * (high - 0.32 * (s / words)) * between(0.8, 0.95)]);
      shape.push([t, VOWELS[Math.floor(rand() * VOWELS.length)]], [t + long * 0.6, VOWELS[Math.floor(rand() * VOWELS.length)]]);
      for (let i = 0; i < len && start + i < n; i++) loud[start + i] = Math.max(loud[start + i], strong * Math.min(1, i / (0.02 * SR), (len - i) / (0.035 * SR)));
      if (rand() < 0.4) for (let i = 0, m = Math.round(between(0.03, 0.09) * SR); i < m && start - m + i >= 0; i++) hiss[start - m + i] += (rand() * 2 - 1) * 0.12 * Math.sin((Math.PI * i) / m);
      t += long + (rand() < 0.25 ? between(0.03, 0.08) : 0);
    }
    t += rand() < 0.3 ? between(1, 2.6) : between(0.2, 0.7);
  }
  // The voice: a buzz that wavers a little, with breath in it.
  const voice = new Float32Array(n), glide = follow(pitch, 0.0011);
  let phase = 0, waver = 0, before = 0;
  for (let i = 0; i < n; i++) {
    waver += ((rand() * 2 - 1) * 0.12 - waver) * 0.004;
    phase += (glide(i / SR) * (1 + waver)) / SR; if (phase >= 1) phase -= 1;
    const flow = phase < 0.45 ? 0.5 - 0.5 * Math.cos((Math.PI * phase) / 0.45) : phase < 0.62 ? Math.cos((Math.PI / 2) * ((phase - 0.45) / 0.17)) : 0;
    voice[i] = ((flow - before) * 9 + (rand() * 2 - 1) * 0.05) * loud[i]; before = flow;
  }
  const out = new Float32Array(n);
  [0, 1, 2].forEach((k) => {
    const mouth = follow(shape.map(([at, vowel]) => [at, vowel[k] * size]), 0.02);
    const band = filter(Float32Array.from(voice), { type: 'bp', cutoff: mouth, q: [4, 7, 9][k] });     // the filter asks every 16 samples
    for (let j = 0; j < n; j++) out[j] += band[j] * [1, 0.7, 0.4][k];
  });
  filter(hiss, { type: 'bp', cutoff: 4500, q: 0.8 });
  for (let j = 0; j < n; j++) out[j] += hiss[j];
  return out;
}

/** Glide from one [time, value] to the next, never jumping. */
function follow(points, speed) {
  let i = 0, now = points[0][1];
  return (time) => { while (i + 1 < points.length && points[i + 1][0] <= time) i++; now += (points[i][1] - now) * speed; return now; };
}

/** A glass set down or touched by another: a few high notes that do not belong together. */
function glass() {
  const out = new Float32Array(Math.round(0.7 * SR)), base = between(1900, 3300);
  for (const [ratio, gain, ring] of [[1, 1, 0.16], [2.32, 0.6, 0.09], [4.25, 0.3, 0.045], [1.013, 0.5, 0.13]]) for (let i = 0; i < out.length; i++) out[i] += Math.sin((2 * Math.PI * base * ratio * i) / SR) * gain * Math.exp(-i / SR / ring) * Math.min(1, i / 30);
  return out;
}

/** Low talk and the odd glass, joined end to start so that it can go round and round. */
function tables() {
  const seconds = 24, turn = 2, out = silence(seconds + turn);
  for (let p = 0; p < 14; p++) { const far = between(0.3, 1); place(out, filter(talker(seconds + turn), { type: 'lp', cutoff: 3600 - 2200 * far }), 0, (1 - 0.55 * far) * between(0.6, 1), between(-1, 1)); }
  level(out, 0.05);
  for (let t = between(1, 5); t < seconds - 1; t += between(3, 8)) { const side = between(-1, 1), soft = between(0.012, 0.035); place(out, glass(), t, soft, side); if (rand() < 0.4) place(out, glass(), t + between(0.07, 0.2), soft * 0.6, side); }
  const n = Math.round(seconds * SR), m = Math.round(turn * SR);
  return out.map((c) => { for (let i = 0; i < m; i++) { const x = i / m; c[i] = c[i] * Math.sqrt(x) + c[n + i] * Math.sqrt(1 - x); } return c.slice(0, n); });
}

/** Bring a sound to a given average loudness, measured where it is loudest. */
function level(out, target) {
  const window = Math.round(0.4 * SR);
  let most = 0;
  for (let i = 0; i + window <= out[0].length; i += window) { let sum = 0; for (const c of out) for (let k = i; k < i + window; k++) sum += c[k] ** 2; most = Math.max(most, Math.sqrt(sum / window / 2)); }
  for (const c of out) for (let i = 0; i < c.length; i++) c[i] *= target / (most || 1);
  return out;
}

export const crowd = {
  tables,
  welcome: () => applause({ people: 110, seconds: 6, swell: 0.9 }),  // the band walks on
  solo: () => applause({ people: 80, seconds: 3.8, swell: 0.5 }),      // a hand for a solo, while the band plays on
  end: () => applause({ people: 170, seconds: 8.5, swell: 0.8 }),
};
