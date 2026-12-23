// The band's instruments, as small physical models. Note in, wave out: [left, right] or [mono].
// Nothing here is a recording. The numbers (how fast each harmonic fades, where a drum
// shell rings) were chosen by measuring how real instruments behave.
import { crowd } from './crowd.js';
import { SR, rand, reseed, filter, freq } from './core.js';
import { sax } from './sax.js';

const samples = (seconds) => new Float32Array(Math.ceil(seconds * SR));
const between = (a, b) => a + (b - a) * rand();
const db = (x) => 10 ** (x / 20);
const add = (out, other, gain = 1) => { const n = Math.min(out.length, other.length); for (let i = 0; i < n; i++) out[i] += other[i] * gain; return out; };
const each = (buf, fn) => { for (let i = 0; i < buf.length; i++) buf[i] = fn(buf[i], i / SR); return buf; };

/** One ringing tone, added into `out`. fade: dB lost per second. rise: seconds to bloom. */
function ringing(out, hz, amp, fade, { phase = 0, rise = 0, bloom = 1, floor = -100 } = {}) {
  if (hz > 19000 || hz < 15 || Math.abs(amp) < 1e-6) return;
  const w = (2 * Math.PI * hz) / SR, r = 10 ** (-fade / 20 / SR);
  const n = Math.min(out.length, Math.ceil(((floor < -99 ? 100 : Math.max(1, 20 * Math.log10(Math.abs(amp)) - floor)) / Math.max(1, fade)) * SR));
  const c = 2 * r * Math.cos(w), r2 = r * r, up = rise ? Math.exp(-1 / (rise * SR)) : 0;
  let b = Math.sin(phase - w) / r, a = Math.sin(phase), gap = rise ? bloom : 0;   // a = now, b = one sample ago
  for (let i = 0; i < n; i++) { out[i] += amp * a * (1 - gap); gap *= up; const next = c * a - r2 * b; b = a; a = next; }
}

/** Filtered noise with a two-part fade: a quick burst, then a longer tail. */
function hiss(out, low, high, { burst = 0, quick = 0.004, tail = 0, slow = 0.05, rise = 0 }) {
  const n = Math.min(out.length, Math.ceil(Math.max(quick, slow) * 9 * SR)), buf = new Float32Array(n);
  for (let i = 0; i < n; i++) buf[i] = rand() * 2 - 1;
  for (let k = 0; k < 2; k++) { if (low) filter(buf, { type: 'hp', cutoff: low }); if (high) filter(buf, { type: 'lp', cutoff: high }); }
  let sum = 0;
  for (const x of buf) sum += x * x;
  const norm = 1 / Math.sqrt(sum / n);
  for (let i = 0; i < n; i++) { const t = i / SR; out[i] += buf[i] * norm * (burst * Math.exp(-t / quick) + tail * Math.exp(-t / slow)) * (rise ? 1 - Math.exp(-t / rise) : 1); }
}

/** A string goes slightly sharp when struck hard, then settles. */
function settle(buf, cents, seconds) {
  const out = new Float32Array(buf.length), e = 2 ** (cents / 1200) - 1;
  let at = 0;
  for (let i = 0; i < out.length; i++) {
    const k = Math.floor(at), f = at - k;
    if (k + 2 >= buf.length) break;
    const a = buf[Math.max(0, k - 1)], b = buf[k], c = buf[k + 1], d = buf[k + 2];
    out[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    at += 1 + e * Math.exp(-i / SR / seconds);
  }
  return out;
}

/** Bring every channel to a peak, and fade the last moments so nothing clicks. */
function finish(channels, peak, tail = 0.03) {
  let top = 1e-9;
  for (const c of channels) for (const x of c) top = Math.max(top, Math.abs(x));
  const n = Math.round(tail * SR);
  for (const c of channels) {
    for (let i = 0; i < c.length; i++) c[i] *= peak / top;
    for (let i = 0; i < n && i < c.length; i++) c[c.length - 1 - i] *= i / n;
  }
  return channels;
}

// ------------------------------------------------------------------ strings

const BODY = [[62, 26, 5], [104, 30, 6], [172, 50, 4], [225, 60, 3.5], [390, 160, 2], [780, 320, 2.5]];   // where the bass's wood resonates: Hz, width, lift
const KNOCK = [...BODY, [138, 0, 4], [290, 0, 2.5], [505, 0, 1.2]];                                         // and what it sounds like when knocked
/**
 * Upright bass, plucked with the side of a finger. Two things make it a big wooden instrument and
 * not a bass guitar: the pluck knocks the body, which answers with tones of its own, and the string
 * swings two ways at slightly different speeds, so each harmonic fades, returns and fades again.
 */
function bass(m, force) {
  const out = samples(3), hz = freq(m), own = fingerprint(m * 131), high = Math.max(0, (m - 34) / 12);
  for (let k = 1; k <= 60; k++) {
    const f = hz * k * Math.sqrt(1 + 1.1e-4 * k * k), kHz = f / 1000;
    if (f > 4500) break;
    const wood = (f < 82 ? (f / 82) ** 4.5 : 1) * db(6 / (1 + ((f - 90) / 22) ** 2));                                     // the wood booms near 90 Hz and cannot push the lowest notes: there, the octave above carries the tone
    const bell = () => (own() + own() + own() + own() - 2) * 1.73, mine = bell() * (k === 1 ? 1.5 : 4), hold = bell();     // each note has its own mix of harmonics...
    const amp = db(-14.5 * (k - 1) ** 0.52 - (1 - force) * 0.9 * k + mine + between(-2.5, 2.5)) * wood;             // ...and no two plucks are quite the same
    // The string gives part of a harmonic away at once. What is left stays in the string and sings on: that is the growl of an upright.
    // How much is left differs wildly from one harmonic to the next. A few hardly drop at all, and those carry the note.
    const left = k === 1 ? -5 + hold : k === 2 ? -10 + 3 * hold : k < 12 ? -8 + 7 * hold : Math.max(-22, -8 - 1.2 * (k - 12)) + 8 * hold;
    const stays = db(Math.min(-0.5, left + between(-1.5, 1.5))), quick = (k === 1 ? 60 : 190) * between(0.8, 1.25);
    const slow = Math.max(3, (k === 1 ? 9 : 2 + 34 * Math.min(0.9, kHz) ** 1.15) * Math.exp(0.35 * hold + 0.45 * bell()) + (k === 1 ? 14 : 7) * high);
    const apart = Math.min(4, 0.3 + f / 250) * between(0.5, 1), phase = between(-0.6, 0.6), rise = k === 1 ? 0.014 : 0.008;
    ringing(out, f, amp * (1 - stays), quick, { phase, rise });
    ringing(out, f, amp * stays, slow, { phase, rise });
    ringing(out, f + apart * (rand() < 0.5 ? -1 : 1), amp * stays * between(0.15, 0.4), slow * 1.1, { phase: between(-3, 3), rise });
  }
  const body = finish([settle(out, 16 * (0.5 + force), 0.035)], 0.8)[0], hard = 0.5 + 0.5 * force;
  for (const [at, , lift] of KNOCK) for (let i = 0; i < 2; i++) ringing(body, at * between(0.94, 1.06), 0.027 * lift * between(0.5, 1.2) * hard, 110 * (0.6 + at / 500) * between(0.7, 1.3), { phase: rand() * 6.28, rise: 0.003 });
  hiss(body, 70, 330, { burst: 0.05, quick: 0.045, rise: 0.004 });                  // the finger pushing the wood
  hiss(body, 450, 1500, { burst: 0.018 * hard, quick: 0.03, rise: 0.002 });         // skin sliding off the string
  hiss(body, 2200, 9000, { burst: 0.03 * hard, quick: 0.0035, tail: 0.0015, slow: 0.03 });
  each(body, (x, t) => x * Math.min(1, t / 0.0015));
  return finish([body], 0.8);
}

/** A private stream of random numbers: whatever is drawn from it belongs to one key, or one cymbal, for life. */
const fingerprint = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/**
 * Grand piano, heard by two microphones over the strings. Each key's hammer hits up to three strings
 * tuned a hair apart. Together they push the soundboard hard and die away quickly; what is left are the
 * parts that pull against each other, which ring on quietly for seconds. That double fade is the piano.
 *
 * Every key has its own character, some harmonics strong and others nearly missing, and it keeps it
 * however hard it is played. Playing harder only opens up the top.
 */
function keys(m, force) {
  const ch = [samples(4.1), samples(4.1)], hz = freq(m), stiff = 2.9e-4 * 2 ** ((m - 60) / 9), up = (m - 50) / 12, drift = Math.max(0.3, Math.min(1, 0.3 + 0.45 * up));
  const own = fingerprint(m * 2675), of = (a, b) => a + (b - a) * own(), bell = () => (own() + own() + own() + own() - 2) * 1.73;
  for (let k = 1; k <= 60; k++) {
    const f = hz * k * Math.sqrt((1 + stiff * k * k) / (1 + stiff)), over = Math.min(6.3, (f - hz) / 1000);
    if (f > 11000) break;
    const loud = -6.3 * Math.sqrt(k - 1) - 1.1 * over - 0.52 * over * over - (k > 1 ? 5 * Math.max(0, Math.min(1.5, up - 1)) : 0) - (1 - force) ** 1.5 * (11 * over - 0.85 * over * over) + bell() * (k === 1 ? 2 : k < 4 ? 4.5 : 6) + between(-2, 2);
    const quick = Math.min(80, Math.max(9, 9 + 8 * up + 3 * over)) * of(0.6, 1.5), slow = (6 + 1.2 * up) * of(0.6, 1.4), rest = db(-(9 + 5 * Math.max(0, up)) + bell() * 4);
    // Never perfectly in tune with each other, so every harmonic slowly beats in its own way.
    const strings = [[f, 1, quick], [f * (1 + of(0.0001, 0.0005)) + of(0.1, 0.5) * drift, 0.45, quick * 0.7], [f * (1 - of(0.0001, 0.0003)) - of(0.1, 0.4) * drift, rest, slow]];
    let turn = of(-3.1, 3.1);
    for (const c of ch) {
      const near = db(loud + of(-5, 5));
      for (const [at, size, fade] of strings) ringing(c, at, near * size, fade, { phase: turn + of(-0.6, 0.6), floor: -84 });
      turn += of(-2.4, 2.4);                                                        // the harmonic reaches the second microphone a little later
    }
  }
  const felt = 0.0011 + 0.0009 * (1 - force) + 0.0012 * Math.max(0, (60 - m) / 12);
  for (const c of ch) each(c, (x, t) => x * (1 - Math.exp(-((t / felt) ** 1.5))));
  finish(ch, 0.8);
  const knock = 0.6 + 0.4 * force;
  for (const at of [52, 68, 84, 97, 113, 131, 152, 178, 201, 224, 256, 287, 322, 356, 398, 440, 498, 562, 640, 735, 850, 980]) {   // the soundboard and case, knocked by the hammer
    const tone = at * of(0.96, 1.04), size = (at < 140 ? 0.03 : 0.022) * of(0.4, 1.4) * knock, fade = 60 + at / 12;
    for (const c of ch) ringing(c, tone, size * of(0.6, 1.3), fade, { phase: of(0, 6.28), rise: 0.002 });
  }
  for (const c of ch) {
    hiss(c, 200, 1500, { burst: 0.035 * knock, quick: 0.018, tail: 0.007, slow: 0.085, rise: 0.001 });
    hiss(c, 1500, 6000, { burst: 0.014 * knock * force, quick: 0.007, tail: 0.0015, slow: 0.1 });
  }
  finish(ch, 0.8, 0.2);
  // Even out the keys, as a piano technician would, so no note in a tune drops away or jumps out.
  let sum = 0;
  for (const c of ch) for (let i = 0; i < 0.4 * SR; i++) sum += c[i] * c[i];
  const even = (0.21 / Math.sqrt(sum / (0.8 * SR))) ** 0.7;
  for (const c of ch) each(c, (x) => x * even);
  return ch;
}

// ------------------------------------------------------------------ drums (stereo)

const pair = (seconds) => [samples(seconds), samples(seconds)];
/** The same strike heard by two microphones: tones are shared, noise differs left and right. */
const both = (channels, fn) => channels.forEach((c, i) => fn(c, i));

/** Read a curve given as [hz, value] points, evenly in pitch. */
const curve = (points, f) => {
  if (f <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) if (f <= points[i][0]) { const [a, x] = points[i - 1], [b, y] = points[i]; return x + (y - x) * Math.log(f / a) / Math.log(b / a); }
  return points.at(-1)[1];
};

// ---- cymbals ----

// How each cymbal sounds, by frequency: [Hz, loudness in dB, dB lost per second, seconds to bloom].
const RIDE = [[180, -52, 8, 0.01], [250, -39, 8, 0.006], [360, -44, 8, 0.003], [510, -49, 5, 0], [710, -45, 5.5, 0], [1000, -46, 5, 0], [1430, -43, 4.5, 0], [2020, -35.5, 8, 0.002], [2860, -29.5, 13, 0.003], [4040, -27, 16, 0.002], [5710, -25.5, 28, 0.001], [8080, -22.5, 41, 0], [11200, -26, 46, 0], [15100, -26, 75, 0], [18000, -38, 90, 0]];
const CRASH = [[180, -66, 14, 0], [230, -57, 16, 0], [360, -39, 22, 0], [510, -34, 20, 0], [710, -31, 18, 0], [1010, -33, 19, 0], [1430, -31, 15, 0.004], [2020, -25.5, 17, 0.013], [2860, -19, 18, 0.022], [4040, -13.5, 20, 0.03], [5710, -13, 22, 0.03], [8080, -16.5, 23.5, 0.028], [11200, -23, 28, 0.026], [15100, -26.5, 35, 0.016], [18000, -37, 50, 0.01]];
const CLOSED = [[180, -50, 80, 0], [250, -37, 65, 0.002], [360, -35, 95, 0.002], [510, -36, 118, 0], [710, -36, 125, 0], [1010, -39, 122, 0], [1430, -39, 130, 0], [2020, -36, 140, 0], [2860, -34, 150, 0], [4040, -25.5, 172, 0], [5710, -21, 200, 0], [8080, -17.5, 240, 0], [11200, -20, 255, 0], [15100, -19.5, 290, 0], [18500, -25, 320, 0]];
const OPEN = [[180, -58, 40, 0], [250, -48, 36, 0.002], [360, -31, 38, 0.012], [510, -28, 38, 0.004], [710, -31, 36, 0], [1010, -36, 22, 0], [1430, -36, 25, 0], [2020, -35, 20, 0], [2860, -33, 18, 0], [4040, -25, 20, 0.004], [5710, -23, 24, 0.003], [8080, -20, 31, 0.002], [11200, -21, 34, 0.001], [15100, -22, 36, 0], [18500, -27, 40, 0]];
const FOOT = CLOSED.map(([f, level, fade]) => [f, level - curve([[300, 8], [1500, 5], [4000, 0], [9000, 2], [14000, 6]], f), fade * 0.8, 0.004]);

/** A cymbal has thousands of tones, the same ones for its whole life. One in `every` Hz, never evenly spaced. */
function cast(seed, every) {
  const own = fingerprint(seed);
  const bell = () => Math.sqrt(-Math.log(1 - own() * 0.9999)) * Math.cos(6.2832 * own()), tones = [];
  for (let f = 180; f < 18500; f += -every * Math.log(1 - own() * 0.999)) {
    const tone = { f, a: bell(), b: bell(), fade: 0.6 + 0.8 * own(), left: own() * 6.2832, right: own() * 6.2832 };
    tones.push(tone);
    // Metal is never perfectly round, so many tones are really two, a hair apart. Their slow beating is the shimmer.
    if (own() < 0.6) tones.push({ ...tone, f: f + 0.4 + 2.6 * own(), a: tone.b, b: -tone.a, right: own() * 6.2832 });
  }
  return tones;
}
const cymbals = {};

/**
 * Strike a cymbal. `same`: how much this hit excites the tones as every other hit does (0 to 1);
 * no stick lands twice in one place. At 0 every hit gets tones of its own, which sounds like noise.
 * `wide`: how differently the two microphones hear it. `gain`: dB louder or softer than the table.
 */
function strike(channels, name, table, { every, same, wide, softer = 0, gain = 0 }) {
  const tones = cymbals[name] ??= cast(name.length * 7919 + name.charCodeAt(0), every), column = (k) => table.map((row) => [row[0], row[k]]);
  const [levels, fades, rises] = [1, 2, 3].map(column), [left, right] = channels, other = Math.sqrt(1 - same * same);
  const bell = () => Math.sqrt(-Math.log(1 - rand() * 0.9999)) * Math.cos(6.2832 * rand());
  for (const tone of tones) {
    const f = tone.f + (same ? 0 : every * 3 * between(-1, 1)), level = curve(levels, f) - softer * curve([[1200, 0], [4000, 6], [6000, 11], [12000, 16]], f);
    const x = same * tone.a + other * bell(), y = same * tone.b + other * bell(), size = db(level + gain + 22) * Math.sqrt(every / f), loud = size * Math.hypot(x, y), at = Math.atan2(y, x);
    const fade = curve(fades, f) * tone.fade, rise = curve(rises, f), w = (2 * Math.PI * f) / SR, r = 10 ** (-fade / 20 / SR), c = 2 * r * Math.cos(w), r2 = r * r;
    const n = Math.min(left.length, Math.ceil((Math.max(0, 20 * Math.log10(loud) + 57) / fade) * SR)), up = rise ? Math.exp(-1 / (rise * SR)) : 0;
    // One tone, heard at two places on the metal: the same swing, shifted.
    const shift = (tone.right - tone.left) * wide, l0 = Math.sin(at), r0 = Math.sin(at + shift);
    let a = l0, b = (l0 * Math.cos(w) - Math.cos(at) * Math.sin(w)) / r, p = r0, q = (r0 * Math.cos(w) - Math.cos(at + shift) * Math.sin(w)) / r, gap = rise ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const g = loud * (1 - gap); gap *= up;
      left[i] += g * a; right[i] += g * p;
      const a1 = c * a - r2 * b, p1 = c * p - r2 * q; b = a; a = a1; q = p; p = p1;
    }
  }
}

// How the head of the snare drum rings: [Hz, loudness, dB lost per second].
const HEAD = [[199, 0.55, 62], [206, 0.35, 74], [318, 0.28, 80], [432, 0.2, 90], [523, 0.2, 100], [640, 0.14, 110], [868, 0.18, 115], [1003, 0.15, 120], [1420, 0.1, 130]];

const drums = {
  /** A small jazz bass drum with both heads on: it sings a note instead of thumping. */
  kick(force) {
    const ch = pair(0.8), core = samples(0.8);
    let phase = 0;
    each(core, (_, t) => { phase += (2 * Math.PI * (56 + 14 * Math.exp(-t / 0.03))) / SR; return Math.sin(phase) * (0.85 * Math.exp(-t / 0.055) + 0.15 * Math.exp(-t / 0.17)) * (1 - Math.exp(-t / 0.002)); });
    for (const [f, a, fade] of [[104, 0.24, 130], [150, 0.13, 110], [174, 0.08, 115], [208, 0.07, 115], [289, 0.04, 130], [430, 0.03, 150]]) ringing(core, f * between(0.99, 1.01), a * (0.6 + 0.4 * force), fade, { rise: 0.002 });
    hiss(core, 300, 1800, { burst: 0.07 * force, quick: 0.012, tail: 0.03 * force, slow: 0.05 });   // a soft felt beater
    both(ch, (c) => { add(c, core); hiss(c, 250, 4000, { tail: 0.004, slow: 0.07 }); });
    return finish(ch, 0.9);
  },
  /** Tuned high and left to ring. */
  snare(force) {
    const ch = pair(0.75), head = samples(0.75), tight = 0.7 + 0.3 * force;
    for (const [f, a, fade] of [[199, 0.9, 58], [206, 0.4, 70], [318, 0.3, 75], [432, 0.24, 85], [523, 0.22, 95], [640, 0.18, 105], [868, 0.26, 110], [1003, 0.22, 115], [1420, 0.16, 125]])
      ringing(head, f * between(0.99, 1.01), a * (f > 400 ? tight : 1), fade * between(0.9, 1.15), { phase: between(0, 1) });
    both(ch, (c) => {
      add(c, head, 0.55);
      hiss(c, 900, 9000, { burst: 1.0 * force, quick: 0.002 });                                          // the stick
      hiss(c, 1300, 8500, { burst: 0.3 * tight, quick: 0.022, tail: 0.3 * (0.5 + 0.5 * force), slow: 0.085, rise: 0.002 });  // wires against the head
      for (let k = 0; k < 2; k++) filter(c, { type: 'hp', cutoff: 110 });
    });
    return finish(ch, 0.85);
  },
  /** A bigger bass drum with a pillow inside and a hard beater: a knock and a punch, and then it is gone. */
  stomp(force) {
    const ch = pair(0.6), core = samples(0.6);
    let phase = 0;
    each(core, (_, t) => { phase += (2 * Math.PI * (51 + 62 * Math.exp(-t / 0.016))) / SR; return Math.sin(phase) * (0.9 * Math.exp(-t / 0.075) + 0.1 * Math.exp(-t / 0.15)) * (1 - Math.exp(-t / 0.0012)); });
    for (const [f, a, fade] of [[92, 0.2, 120], [138, 0.12, 150], [215, 0.08, 190], [340, 0.06, 240]]) ringing(core, f * between(0.99, 1.01), a * (0.6 + 0.4 * force), fade, { rise: 0.001 });
    hiss(core, 1400, 4500, { burst: 0.16 * force, quick: 0.004 });                                       // the beater
    hiss(core, 250, 1200, { burst: 0.08 * force, quick: 0.012 });
    both(ch, (c) => { add(c, core); hiss(c, 250, 3000, { tail: 0.003, slow: 0.05 }); });
    return finish(ch, 0.9);
  },
  /** The backbeat: the snare tuned lower, hit in the middle and on the rim with the same stroke. */
  crack(force) {
    const ch = pair(0.6), head = samples(0.6);
    for (const [f, a, fade] of [[178, 1, 66], [186, 0.45, 80], [286, 0.34, 95], [392, 0.24, 110], [518, 0.24, 150], [876, 0.3, 190], [1010, 0.32, 210], [1590, 0.16, 260]])
      ringing(head, f * between(0.99, 1.01), a, fade * between(0.9, 1.15), { phase: between(0, 1) });
    both(ch, (c) => {
      add(c, head, 0.62);
      hiss(c, 900, 8000, { burst: 0.9 * force, quick: 0.002 });
      hiss(c, 1100, 7000, { burst: 0.34, quick: 0.026, tail: 0.24 * (0.5 + 0.5 * force), slow: 0.075, rise: 0.001 });
      for (let k = 0; k < 2; k++) filter(c, { type: 'hp', cutoff: 95 });
    });
    return finish(ch, 0.85);
  },
  /** A tambourine: five pairs of little brass plates that never land together, then rattle once more. */
  tamb(force) {
    const ch = pair(0.4);
    for (let i = 0; i < 5; i++) {
      const at = Math.floor(between(0, 0.009) * SR), again = at + Math.floor(between(0.028, 0.045) * SR), base = between(3300, 5200);
      const plates = [1, 1.37, 1.83, 2.29].map((k, n) => [base * k * between(0.98, 1.02), [0.7, 1, 0.6, 0.3][n] * between(0.6, 1.2)]);
      both(ch, (c) => { for (const [f, a] of plates) { ringing(c.subarray(at), f, a, between(130, 190), { phase: rand() * 6.28 }); ringing(c.subarray(again), f, a * 0.3 * force, between(150, 210), { phase: rand() * 6.28 }); } });
    }
    both(ch, (c) => { hiss(c, 3000, 11000, { burst: 0.5 * force, quick: 0.004, tail: 0.35, slow: 0.03, rise: 0.001 }); });
    return finish(ch, 0.6);
  },
  /** The stick laid across the drum and tapped on the rim. */
  rim(force) {
    const ch = pair(0.3), wood = samples(0.3);
    for (const [f, a, fade] of [[205, 0.12, 120], [518, 0.5, 260], [876, 0.8, 330], [1010, 1, 360], [1590, 0.5, 480], [2590, 0.6, 600], [3900, 0.25, 800]]) ringing(wood, f * between(0.985, 1.015), a, fade);
    both(ch, (c) => { add(c, wood); hiss(c, 1500, 8000, { burst: 0.4 * force, quick: 0.0015 }); hiss(c, 900, 5000, { tail: 0.03, slow: 0.04 }); });
    return finish(ch, 0.75);
  },
  /** A brush slapped flat on the snare: a fan of thin wires, landing within a few thousandths of a second. */
  tap(force) {
    const ch = pair(0.5), head = samples(0.5), hard = 0.5 + 0.5 * force;
    for (const [f, a, fade] of HEAD) ringing(head, f * between(0.99, 1.01), a * (f > 400 ? hard : 1), fade, { rise: 0.0025, phase: between(0, 1) });
    both(ch, (c) => {
      add(c, head, 0.5);
      for (let i = 0; i < 16; i++) { const wire = samples(0.014); hiss(wire, 1200, 6500, { burst: between(0.12, 0.45) * hard, quick: 0.0016 }); add(c.subarray(Math.floor((rand() + rand()) * 0.0035 * SR)), wire); }
      hiss(c, 1200, 6000, { burst: 0.26 * hard, quick: 0.014, tail: 0.09 * hard, slow: 0.05, rise: 0.003 });      // the snares underneath answer
      filter(c, { type: 'hp', cutoff: 120 });
    });
    return finish(ch, 0.7);
  },
  /**
   * A brush pulled around the head. Its wires catch and slip on the rough skin thousands of times a
   * second: the faster the hand, the louder and brighter. It leans into the beat, slows down and all
   * but stops, so every stroke breathes and leaves the band room before the next one.
   */
  swish(force) {
    const seconds = 1.1, ch = pair(seconds), slips = samples(seconds), soft = 1 - force, glide = between(0.13, 0.18) * (1 + 1.1 * soft), lean = between(0.03, 0.045) * (1 + 1.0 * soft);   // a gentle stroke is rounder and longer
    const speed = (t) => (1 - Math.exp(-t / lean)) * (0.06 + 0.94 * Math.exp(-((t / glide) ** 1.15))) * Math.min(1, (seconds - t) / 0.3);
    each(slips, (_, t) => (rand() < 0.15 + 0.35 * speed(t) ? (rand() - 0.5) * rand() * speed(t) ** 1.25 : 0));
    both(ch, (c, side) => {
      for (const [f, a, width] of [[320, 0.6, 4], [520, 0.7, 4], [870, 0.8, 3], [1420, 0.8, 2]]) { const drum = slips.slice(); filter(drum, { type: 'bp', cutoff: f * (side ? 1.01 : 0.99), q: width }); add(c, drum, a); }
      const skin = slips.slice(); each(skin, (x) => x * between(0.75, 1.25));
      filter(skin, { type: 'hp', cutoff: 900 }); filter(skin, { type: 'lp', cutoff: (t) => 1500 + 3300 * speed(t) }); filter(skin, { type: 'lp', cutoff: 6000 });
      add(c, skin, 1);
    });
    return finish(ch, 0.42 + 0.1 * force, 0.1);
  },
  /** The ride cymbal, played with the tip of the stick: a clear "ting" over a wash of tones. */
  ride(force) {
    const ch = pair(3);
    strike(ch, 'ride', RIDE, { every: 14, same: 0.4, wide: 1, softer: (1 - force) * 0.5, gain: -1 });
    strike(ch, 'ride wash', RIDE, { every: 10, same: 0, wide: 1, softer: (1 - force) * 0.5, gain: -10 });   // the stir of the metal, new every time
    both(ch, (c) => { hiss(c, 3500, 15000, { burst: 1.4 * (0.4 + 0.6 * force), quick: 0.004 }); hiss(c, 500, 3000, { burst: 0.12, quick: 0.004 }); });
    return finish(ch, 0.75, 0.5);
  },
  /** The hi-hat closed with the foot: no stick, just two plates clapping shut. */
  foot(force) {
    const ch = pair(0.4);
    strike(ch, 'foot', FOOT, { every: 9, same: 0, wide: 0.5, softer: (1 - force) * 0.6 });
    return finish(ch, 0.6);
  },
  /** Played with the stick. Closed, the plates rattle against each other, so no two hits are alike. */
  hat(force, open) {
    const ch = pair(open ? 1.3 : 0.45);
    if (open) strike(ch, 'open wash', OPEN, { every: 9, same: 0, wide: 0.4, softer: (1 - force) * 0.7, gain: -8 });
    strike(ch, open ? 'open hat' : 'hat', open ? OPEN : CLOSED, { every: open ? 14 : 9, same: open ? 0.5 : 0, wide: 0.4, softer: (1 - force) * 0.7 });
    both(ch, (c) => hiss(c, 3000, 16000, { burst: (open ? 0.7 : 0.35) * force, quick: open ? 0.004 : 0.002 }));
    return finish(ch, 0.6);
  },
  /** Struck on the edge: the low tones speak first and shake the high ones awake. */
  crash(force) {
    const ch = pair(3.4);
    strike(ch, 'crash', CRASH, { every: 9, same: 0.6, wide: 0.45, softer: (1 - force) * 0.8 });
    both(ch, (c) => { hiss(c, 2500, 14000, { burst: 0.7 * force, quick: 0.005 }); hiss(c, 400, 1800, { burst: 0.3 * force, quick: 0.012 }); });
    return finish(ch, 0.75, 0.4);
  },
  tom(force) {
    const ch = pair(1), core = samples(1);
    let phase = 0;
    each(core, (_, t) => { phase += (2 * Math.PI * (128 + 26 * Math.exp(-t / 0.035))) / SR; return Math.sin(phase) * (0.72 * Math.exp(-t / 0.05) + 0.28 * Math.exp(-t / 0.17)); });
    for (const [f, a, fade] of [[64, 0.14, 30], [207, 0.24, 150], [276, 0.2, 170], [348, 0.14, 190], [520, 0.2, 190], [760, 0.14, 210], [1040, 0.09, 230]]) ringing(core, f * between(0.99, 1.01), a, fade);
    both(ch, (c) => { add(c, core); hiss(c, 900, 7500, { burst: 0.7 * force, quick: 0.004, tail: 0.075, slow: 0.045 }); hiss(c, 250, 1500, { burst: 0.10, quick: 0.03 }); });
    return finish(ch, 0.88);
  },
  /** Two fingers: the slip off the thumb, then the slap on the palm and the small hollow of the hand ringing. */
  snap(force) {
    const ch = pair(0.25), hand = samples(0.25), late = Math.round(0.011 * SR);
    hiss(hand, 1500, 5000, { burst: 0.1, quick: 0.004 });
    const palm = hand.subarray(late);
    for (const [f, a, fade] of [[1480, 0.5, 210], [2150, 1, 260], [2900, 0.5, 330]]) ringing(palm, f * between(0.96, 1.04), a, fade, { phase: rand() * 6.28 });
    hiss(palm, 1100, 5200, { burst: 1.1 * (0.5 + 0.5 * force), quick: 0.0045 });
    both(ch, (c) => { add(c, hand); hiss(c.subarray(late), 1200, 4000, { tail: 0.05, slow: 0.02 }); });
    return finish(ch, 0.7);
  },
  sticks(force) {
    const ch = pair(0.2), wood = samples(0.2);
    for (const [f, a, fade] of [[1180, 0.35, 700], [1890, 1, 620], [2740, 0.7, 760], [3950, 0.4, 950], [5600, 0.25, 1300]]) ringing(wood, f * between(0.975, 1.025), a, fade);
    both(ch, (c) => { add(c, wood); hiss(c, 1500, 9000, { burst: 0.35 * force, quick: 0.0012 }); });
    return finish(ch, 0.7);
  },
};

const pitched = { bass, keys };
const LAYERS = 4;
/** How hard a note is struck, in steps, so soft and loud notes differ in colour and not just volume. */
const layer = (vel) => Math.max(1, Math.min(LAYERS, Math.round(vel * LAYERS)));

/** Which wave an event needs. Events with the same name share one wave. The sax plays whole breaths, so its name is the phrase. */
export const waveName = (who, e) => who === 'crowd' ? `crowd:${e.k}:${e.take ?? 0}`
  : e.k ? `drums:${e.k}${e.open ? '+' : ''}:${layer(e.vel ?? 1)}:${e.take ?? 0}`
  : who === 'sax' ? (e.name ??= `sax:${e.notes.map((n) => [n.at, n.dur, n.m, n.vel, n.slur ? 1 : 0, n.scoop ?? 0, n.fall ? 1 : 0, n.shake ?? 0].map((x) => Math.round(x * 1000)).join()).join(';')}`)
  : `${who}:${e.m}:${layer(e.vel ?? 1)}:${e.take ?? 0}`;

/** Render the wave for one event. The same event always gives the same wave. */
export function wave(who, e) {
  const name = waveName(who, e), force = layer(e.vel ?? 1) / LAYERS;
  let seed = 7;
  for (const c of name) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  reseed(seed);
  return who === 'crowd' ? crowd[e.k]() : e.k ? drums[e.k](force, e.open) : who === 'sax' ? sax(e.notes) : pitched[who](e.m, force);
}
