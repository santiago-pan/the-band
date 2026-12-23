// Core building blocks: pitch, oscillators, filter, envelope, WAV.
// Everything works on plain Float32Array buffers of samples at SR Hz.

export const SR = 44100;

// ---- deterministic randomness (so a song renders the same every time) ----
let seed = 1;
export function reseed(s = 1) { seed = s >>> 0; }
export function rand() {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- pitch ----
const SEMIS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Pitch class 0-11 from a name like "Eb" or "F#". */
export function pitchClass(name) {
  const m = /^([A-G])([#b]?)$/.exec(name);
  if (!m) throw new Error(`Bad pitch name: ${name}`);
  return (SEMIS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
}

/** MIDI number from "C4", "Eb3", "F#5" (or a number, passed through). */
export function midi(note) {
  if (typeof note === 'number') return note;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(note);
  if (!m) throw new Error(`Bad note: ${note}`);
  const pc = SEMIS[m[1][0]] + (m[1][1] === '#' ? 1 : m[1][1] === 'b' ? -1 : 0);
  return 12 * (Number(m[2]) + 1) + pc;
}

/** Frequency in Hz of a note name or MIDI number. */
export const freq = (note) => 440 * 2 ** ((midi(note) - 69) / 12);

// ---- wave shapes: functions of phase p in [0,1) (dp = phase step, for anti-aliasing) ----
function blep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
export const waves = {
  sine: (p) => Math.sin(2 * Math.PI * p),
  tri: (p) => 1 - 4 * Math.abs(p - 0.5),
  saw: (p, dp) => 2 * p - 1 - blep(p, dp),
  square: (p, dp) => (p < 0.5 ? 1 : -1) + blep(p, dp) - blep((p + 0.5) % 1, dp),
};

/**
 * Add an oscillator into `out`. `hz` is a number, or a function of time (seconds)
 * for pitch sweeps. `wave` is a name from `waves` or your own (phase, dp) => sample.
 */
export function osc(out, wave, hz, { gain = 1, phase = 0 } = {}) {
  const fn = typeof wave === 'function' ? wave : waves[wave];
  if (!fn) throw new Error(`Unknown wave: ${wave}`);
  const sweep = typeof hz === 'function';
  let p = phase % 1;
  let dp = sweep ? 0 : hz / SR;
  for (let i = 0; i < out.length; i++) {
    if (sweep) dp = hz(i / SR) / SR;
    out[i] += fn(p, dp) * gain;
    p += dp;
    if (p >= 1) p -= 1;
  }
  return out;
}

/** Fill-add white noise. */
export function noise(out, gain = 1) {
  for (let i = 0; i < out.length; i++) out[i] += (rand() * 2 - 1) * gain;
  return out;
}

/**
 * State-variable filter, in place. type: 'lp' | 'hp' | 'bp'.
 * cutoff: Hz, or a function of time (seconds) for sweeps/envelopes.
 */
export function filter(buf, { type = 'lp', cutoff = 1000, q = 0.707 } = {}) {
  const moving = typeof cutoff === 'function';
  const k = 1 / q;
  let ic1 = 0, ic2 = 0, a1 = 0, a2 = 0, a3 = 0;
  const set = (fc) => {
    const g = Math.tan(Math.PI * Math.min(Math.max(fc, 20), SR * 0.45) / SR);
    a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2;
  };
  if (!moving) set(cutoff);
  for (let i = 0; i < buf.length; i++) {
    if (moving && (i & 15) === 0) set(cutoff(i / SR));
    const x = buf[i];
    const v3 = x - ic2;
    const v1 = a1 * ic1 + a2 * v3;
    const v2 = ic2 + a2 * ic1 + a3 * v3;
    ic1 = 2 * v1 - ic1;
    ic2 = 2 * v2 - ic2;
    buf[i] = type === 'lp' ? v2 : type === 'bp' ? v1 : x - k * v1 - v2;
  }
  return buf;
}

/** Multiply `buf` by an ADSR envelope. The note is held for `dur` seconds, then released. */
export function adsr(buf, dur, { attack = 0.005, decay = 0.1, sustain = 1, release = 0.1 } = {}) {
  for (let i = 0; i < buf.length; i++) {
    const t = i / SR;
    let e;
    if (t < attack) e = t / attack;
    else if (t < attack + decay) e = 1 - (1 - sustain) * ((t - attack) / decay);
    else e = sustain;
    if (t > dur) e *= Math.max(0, 1 - (t - dur) / release);
    buf[i] *= e;
  }
  return buf;
}

/** Soft saturation, in place. drive 0 = clean. */
export function saturate(buf, drive) {
  if (!drive) return buf;
  const d = 1 + drive, norm = 1 / Math.tanh(d);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.tanh(buf[i] * d) * norm;
  return buf;
}

/** Encode stereo float buffers as a 16-bit WAV file (ArrayBuffer). */
export function encodeWav(left, right, sampleRate = SR) {
  const n = left.length;
  const ab = new ArrayBuffer(44 + n * 4);
  const v = new DataView(ab);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 4, true);
  v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, left[i])) * 32767, true);
    v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, right[i])) * 32767, true);
  }
  return ab;
}

/** Decode a 16-bit PCM WAV file (ArrayBuffer or Node Buffer) to mono Float32Array. */
export function decodeWav(data) {
  const v = data instanceof ArrayBuffer ? new DataView(data) : new DataView(data.buffer, data.byteOffset, data.byteLength);
  const tag = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('Not a WAV file');
  let channels = 1, bits = 16, rate = SR;
  for (let o = 12; o + 8 <= v.byteLength;) {
    const id = tag(o), size = v.getUint32(o + 4, true);
    if (id === 'fmt ') { channels = v.getUint16(o + 10, true); rate = v.getUint32(o + 12, true); bits = v.getUint16(o + 22, true); }
    if (id === 'data') {
      if (bits !== 16) throw new Error(`Only 16-bit WAV is supported (got ${bits})`);
      if (rate !== SR) throw new Error(`WAV must be ${SR} Hz (got ${rate})`);
      const n = Math.floor(Math.min(size, v.byteLength - o - 8) / (2 * channels));
      const out = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let c = 0; c < channels; c++) s += v.getInt16(o + 8 + (i * channels + c) * 2, true);
        out[i] = s / channels / 32768;
      }
      return out;
    }
    o += 8 + size + (size & 1);
  }
  throw new Error('WAV has no data chunk');
}
