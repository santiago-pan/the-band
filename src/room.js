// The air and the amplifiers: everything between the instruments and your ears.
import { rand, reseed, filter } from './core.js';

/** A small jazz club, heard from a table near the stage: quick echoes off the walls and the low ceiling, then a warm tail. The people and the curtain soak up the highs. */
export function club(rate) {
  const n = Math.round(1.15 * rate), out = [new Float32Array(n), new Float32Array(n)];
  const size = [10.5, 8.2, 3.1], from = [5, 1.5, 1.2], ears = [[4.6, 5.6, 1.2], [5.6, 5.6, 1.2]];
  ears.forEach((ear, side) => {
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -2; z <= 2; z++) {
      if (!x && !y && !z) continue;                                    // the direct sound is already in the mix
      const image = [x, y, z].map((k, i) => k * size[i] + (k % 2 ? size[i] - from[i] : from[i]));
      const bounces = Math.abs(x) + Math.abs(y) + Math.abs(z), far = Math.hypot(...image.map((v, i) => v - ear[i])) + (rand() - 0.5) * 0.5 * bounces, i = Math.floor((far / 343) * rate);      // tables and pillars break up the pattern
      const loud = (0.7 ** bounces / far) * (rand() < 0.5 ? -1 : 1), dull = Math.min(0.86, 0.56 + 0.07 * bounces);
      for (let k = 0; k < 24 && i + k < n; k++) out[side][i + k] += loud * 1.5 * (1 - dull) * dull ** k;      // walls dull each echo
    }
  });
  tail(out, rate, [[110, 500, 0.85, 0.017], [500, 2200, 0.72, 0.0145], [2200, 7000, 0.4, 0.007]], 0.016);
  return out;
}

/** A plate: long, smooth and bright, used sparingly on the melody instruments. */
function plate(rate) {
  const n = Math.round(1.9 * rate), out = [new Float32Array(n), new Float32Array(n)];
  tail(out, rate, [[220, 900, 1.25, 0.05], [900, 3200, 1.35, 0.05], [3200, 8500, 0.8, 0.032]], 0.022);
  return out;
}

/** Fading noise in several bands, because high notes die away sooner than low ones. */
function tail(out, rate, bands, wait) {
  for (const channel of out) for (const [low, high, seconds, level] of bands) {
    const noise = Float32Array.from(channel, () => rand() * 2 - 1);
    filter(noise, { type: 'hp', cutoff: low }); filter(noise, { type: 'lp', cutoff: high });
    for (let i = Math.round(wait * rate); i < noise.length; i++) {
      const t = i / rate - wait;
      channel[i] += noise[i] * level * Math.min(1, t / 0.015) * 10 ** ((-3 * t) / seconds);
    }
  }
}

function impulse(ctx, make) {
  reseed(42);
  const channels = make(ctx.sampleRate), buffer = ctx.createBuffer(2, channels[0].length, ctx.sampleRate);
  channels.forEach((c, i) => buffer.copyToChannel(c, i));
  return new ConvolverNode(ctx, { buffer });
}

/** Valve-style saturation. Uneven, so it adds warmth and not just edge. */
function valve(ctx, drive, lean = 0.12) {
  const curve = new Float32Array(4097), rest = Math.tanh(lean * drive), at = (x) => Math.tanh((x + lean) * drive) - rest;
  const scale = 1 / Math.max(at(1), -at(-1));
  for (let i = 0; i < curve.length; i++) curve[i] = at(i / 2048 - 1) * scale;
  return new WaveShaperNode(ctx, { curve, oversample: '2x' });
}
const eq = (ctx, type, frequency, gain = 0, Q = 0.7) => new BiquadFilterNode(ctx, { type, frequency, gain, Q });
const squeeze = (ctx, threshold, ratio, attack, release, knee = 8) => new DynamicsCompressorNode(ctx, { threshold, ratio, attack, release, knee });
const level = (ctx, gain) => new GainNode(ctx, { gain });
const chain = (...nodes) => { nodes.reduce((a, b) => a.connect(b)); return [nodes[0], nodes.at(-1)]; };

const CHANNELS = {
  drums: { gain: 1.25, pan: 0, room: 0.48, plate: 0.03, build: (ctx) => chain(eq(ctx, 'highpass', 36), squeeze(ctx, -14, 1.8, 0.02, 0.14), eq(ctx, 'highshelf', 9500, -2)) },
  bass: { gain: 0.36, pan: -0.08, room: 0.09, plate: 0, build: (ctx) => chain(eq(ctx, 'highpass', 34), eq(ctx, 'peaking', 160, -1, 0.8), squeeze(ctx, -18, 2, 0.02, 0.16), valve(ctx, 0.6)) },
  sax: { gain: 0.52, pan: 0.22, room: 0.34, plate: 0.1, build: (ctx) => chain(eq(ctx, 'highpass', 90), eq(ctx, 'peaking', 300, 2, 0.7), squeeze(ctx, -20, 2, 0.015, 0.18), valve(ctx, 0.7, 0.06), eq(ctx, 'highshelf', 2200, -2.5)) },
  crowd: { gain: 1, pan: 0, room: 0.4, plate: 0, build: (ctx) => chain(eq(ctx, 'highpass', 110), eq(ctx, 'highshelf', 5000, -3)) },
  keys: { gain: 1, pan: -0.28, room: 0.38, plate: 0.1, build: (ctx) => chain(eq(ctx, 'highpass', 60), eq(ctx, 'peaking', 320, -2, 0.8), squeeze(ctx, -18, 1.8, 0.02, 0.2)) },
};

/** Wire up the whole studio. Returns where each player plugs in, and a fader for each. */
export function studio(ctx, muted = {}) {
  const [mixIn, mixOut] = chain(level(ctx, 1.15), eq(ctx, 'highpass', 28), squeeze(ctx, -15, 2, 0.022, 0.2), valve(ctx, 0.75, 0.03), level(ctx, 0.93));
  mixOut.connect(ctx.destination);
  const room = impulse(ctx, club), shine = impulse(ctx, plate);
  room.connect(mixIn); shine.connect(mixIn);
  const inputs = {}, faders = {};
  for (const [who, c] of Object.entries(CHANNELS)) {
    const [input, output] = c.build(ctx), fader = level(ctx, muted[who] ? 0 : c.gain);
    output.connect(fader);
    const placed = fader.connect(new StereoPannerNode(ctx, { pan: c.pan }));
    placed.connect(mixIn); placed.connect(level(ctx, c.room)).connect(room);
    if (c.plate) placed.connect(level(ctx, c.plate)).connect(shine);
    inputs[who] = input; faders[who] = { gain: fader.gain, open: c.gain };
  }
  return { inputs, faders };
}
