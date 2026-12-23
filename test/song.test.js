import test from 'node:test';
import assert from 'node:assert/strict';
import song from '../songs/ink-after-midnight.js';
import scissors from '../songs/scissors-and-glue.js';
import letter from '../songs/unsent-letter.js';
import boats from '../songs/paper-boats.js';
import kite from '../songs/kite-weather.js';
import rock from '../songs/rock-paper-scissors.js';
import torn from '../songs/torn-in-two.js';
import { arrange, parseMelody, swing, PLAYERS } from '../src/song.js';
import { parseChord, voice } from '../src/chords.js';
import { wave } from '../src/sounds.js';
import { SR, freq, filter } from '../src/core.js';

const line = arrange(song);

test('all songs are complete and every note is inside them', () => {
  assert.equal(line.end, 65 * 4);
  for (const line of [song, scissors, letter, boats, kite, rock, torn].map(arrange)) for (const who of PLAYERS) {
    assert.ok(line.parts[who].length > 50, who);
    for (const n of line.parts[who]) assert.ok(n.t >= 0 && n.dur > 0 && n.t + n.dur <= line.end + 1e-6, `${who} ${JSON.stringify(n)}`);
  }
});

test('nobody is asked to play a note their instrument does not have', () => {
  for (const n of line.parts.bass) assert.ok(n.m >= 28 && n.m <= 55, `bass ${n.m}`);
  for (const n of line.parts.keys) assert.ok(n.m >= 48 && n.m <= 83, `keys ${n.m}`);
  for (const n of line.parts.sax) assert.ok(n.m >= 44 && n.m <= 76, `sax ${n.m}`);
});

test('one bass string, sax or piano key never plays two notes at once', () => {
  for (const [who, lane] of [['sax', null], ['bass', null], ['keys', 'm']]) {
    const last = {};
    for (const n of line.parts[who]) {
      const k = lane ? n[lane] : 0;
      if (last[k]) assert.ok(last[k].t + last[k].dur <= n.t + 1e-6, `${who} overlaps at beat ${n.t}`);
      last[k] = n;
    }
  }
});

test('chords contain the right notes', () => {
  const [am, e7, a] = voice(['Am7', 'E7', 'Am7'].map(parseChord)), pcs = (notes) => notes.map((m) => m % 12);
  assert.deepEqual(am.pcs, [9, 0, 4, 7]);
  assert.ok([0, 7].every((pc) => pcs(am.shell).includes(pc)) && !pcs(am.shell).includes(9), 'the left hand has the third and seventh, and leaves the root to the bass');
  assert.ok(pcs(e7.hand).includes(0), 'a dominant going home to minor gets a flat thirteen');
  assert.ok(a.hand.length === 3);
  assert.throws(() => parseChord('H7'));
});

test('melodies are checked bar by bar', () => {
  assert.equal(parseMelody('E5/2 -/2 | A4/4').notes.length, 2);
  assert.throws(() => parseMelody('E5/2 A4/1'), /3 beats/);
});

test('swing delays only the off-beats', () => {
  assert.equal(swing(3, 0.6), 3);
  assert.ok(Math.abs(swing(3.5, 0.6) - 3.6) < 1e-9);
});

test('pitched instruments are in tune', () => {
  for (const [who, notes] of [['bass', [28, 36, 45]], ['keys', [52, 69, 81]]]) for (const m of notes) {
    const [w] = wave(who, { m, vel: 0.75 }), period = SR / freq(m), n = 12, from = 8000;
    const match = (lag) => { let s = 0; for (let i = from; i < from + 14000; i++) s += w[i] * w[i + lag]; return s; };
    let best = Math.round(period * n), top = -Infinity;
    for (let lag = Math.floor(period * (n - 0.4)); lag < period * (n + 0.4); lag++) { const v = match(lag); if (v > top) { top = v; best = lag; } }
    const [a, b, c] = [match(best - 1), top, match(best + 1)], exact = best + (a - c) / (2 * (a - 2 * b + c));
    const cents = 1200 * Math.log2(period * n / exact);
    assert.ok(Math.abs(cents) < 3, `${who} ${m} is ${cents.toFixed(1)} cents off`);
  }
});

test('every sound is finite, audible and ends quietly', () => {
  const events = [...['kick', 'snare', 'hat', 'crash', 'tom', 'sticks', 'ride', 'foot', 'rim', 'tap', 'swish', 'stomp', 'crack', 'tamb'].map((k) => ['drums', { k }]), ['drums', { k: 'hat', open: true }], ['bass', { m: 33 }], ['sax', { notes: [{ at: 0, dur: 0.5, m: 60, vel: 0.8 }] }], ['keys', { m: 72 }]];
  for (const [who, e] of events) for (const w of wave(who, e)) {
    const name = `${who} ${e.k ?? e.m}`;
    assert.ok(w.every(Number.isFinite), name); assert.ok(w.some((x) => x > 0.2), name); assert.ok(Math.abs(w.at(-1)) < 0.001, `${name} clicks`);
  }
});

test('soft notes are darker than loud ones, and repeated hits differ', () => {
  const edge = ([w]) => { let d = 0, s = 0; for (let i = 1; i < 4000; i++) { d += (w[i] - w[i - 1]) ** 2; s += w[i] ** 2; } return d / s; };
  for (const [who, e] of [['keys', { m: 52 }], ['bass', { m: 33 }], ['drums', { k: 'snare' }]]) assert.ok(edge(wave(who, { ...e, vel: 1 })) > edge(wave(who, { ...e, vel: 0.25 })), who);
  assert.notDeepEqual(wave('drums', { k: 'hat', take: 0 })[0], wave('drums', { k: 'hat', take: 1 })[0]);
});

test('the performance is loose but never sloppy, and always the same', () => {
  const again = arrange(song);
  for (const who of PLAYERS) {
    assert.deepEqual(again.parts[who], line.parts[who]);
    for (const n of line.parts[who]) { assert.ok(Math.abs(n.t - n.score) * line.spb < 0.045, `${who} is off by too much`); assert.ok(n.vel > 0 && n.vel <= 1); }
  }
});

test('the saxophonist breathes, slurs and shapes the notes', () => {
  const { breaths, parts, sections, spb } = line, notes = breaths.flatMap((b) => b.notes);
  assert.equal(notes.length, parts.sax.length);
  for (const trait of ['slur', 'scoop', 'fall', 'shake']) assert.ok(notes.some((n) => n[trait]), trait);
  breaths.forEach((b, i) => {
    assert.ok(b.dur * spb < 9.5, `a breath of ${(b.dur * spb).toFixed(1)} seconds is too long`);
    assert.ok(!breaths[i + 1] || b.t + b.dur <= breaths[i + 1].t + 0.6, 'two breaths at once');
    assert.ok(!sections.some((s) => s.start > b.score + 0.01 && b.t + b.notes.at(-1).at / spb > s.start + 0.2), 'a breath runs into the next section');
    b.notes.forEach((n, k) => assert.ok(n.dur > 0 && (!k || n.at >= b.notes[k - 1].at + b.notes[k - 1].dur - 1e-6), 'notes overlap'));
  });
});

test('the sax is in tune', () => {
  for (const m of [48, 60, 72]) {
    const [w] = wave('sax', { notes: [{ at: 0, dur: 1.2, m, vel: 0.8 }] }), hz = freq(m);
    const power = (f) => { let a = 0, b = 0; for (let i = 0; i < 26000; i++) { const p = (2 * Math.PI * f * i) / SR, h = 1 - Math.cos((2 * Math.PI * i) / 26000); a += w[9000 + i] * h * Math.cos(p); b += w[9000 + i] * h * Math.sin(p); } return a * a + b * b; };
    const near = [...Array(41).keys()].map((i) => (i - 20) * 2), all = near.map((c) => [1, 2, 3].reduce((sum, k) => sum + power(hz * k * 2 ** (c / 1200)), 0));
    const total = all.reduce((x, y) => x + y), cents = near.reduce((sum, c, i) => sum + c * all[i], 0) / total;
    assert.ok(Math.abs(cents) < 12, `sax ${m} is ${cents.toFixed(1)} cents off`);
  }
});

test('the bass walks: a note on every beat, arriving by step or by fifth', () => {
  const at = line.sections[2], walk = line.parts.bass.filter((n) => n.score >= at.start && n.score < at.end);
  for (let b = at.start; b < at.end; b++) assert.ok(walk.some((n) => n.score === b), `no bass on beat ${b}`);
  const roots = line.chords.filter((c) => c.t > at.start && c.t < at.end && c.t % 4 === 0);
  for (const c of roots) { const to = walk.find((n) => n.score === c.t), from = walk.findLast((n) => n.score < c.t); assert.equal(to.m % 12, c.root); assert.ok([1, 5, 7].includes(Math.abs(to.m - from.m)), `${c.name}: ${from.m} to ${to.m}`); }
});

test('the keys play with two full hands and a pedal', () => {
  const { keys } = arrange(scissors).parts;
  assert.ok(keys.some((n) => n.grace) && keys.every((n) => n.ring >= 0));
  for (const chord of line.chords) assert.equal(new Set(chord.shell).size, 3, chord.name);
  const left = Math.max(...keys.filter((n) => n.hand === 'left').map((n) => n.m)), right = Math.min(...keys.filter((n) => n.hand === 'right').map((n) => n.m));
  assert.ok(right > left, `hands cross: left reaches ${left}, right starts at ${right}`);
  const last = {};
  for (const n of keys) { if (last[n.m]) assert.ok(last[n.m].t + last[n.m].dur + last[n.m].ring <= n.t + 1e-6, `key ${n.m} rings into itself`); last[n.m] = n; }
});

test('high keys are not plain tones', () => {
  const [w] = wave('keys', { m: 74, vel: 1 }), hz = freq(74), from = 2000, n = 8192;
  const strength = (f) => { let a = 0, b = 0; for (let i = 0; i < n; i++) { const p = (2 * Math.PI * f * i) / SR, h = 1 - Math.cos((2 * Math.PI * i) / n); a += w[from + i] * h * Math.cos(p); b += w[from + i] * h * Math.sin(p); } return Math.hypot(a, b); };
  assert.ok(20 * Math.log10(strength(hz * 3) / strength(hz)) > -30);
});

test('a piano note drops fast, then rings on, in stereo', () => {
  const [left, right] = wave('keys', { m: 60, vel: 1 });
  const loud = (from, to) => { let s = 0; for (let i = Math.round(from * SR); i < to * SR; i++) s += left[i] ** 2; return 10 * Math.log10(s / ((to - from) * SR)); };
  const early = (loud(0.05, 0.15) - loud(0.65, 0.75)) / 0.6, late = (loud(2, 2.3) - loud(3.7, 4)) / 1.7;
  assert.ok(early > 12 && late < 9 && early > late * 1.8, `fades ${early.toFixed(1)} then ${late.toFixed(1)} dB per second`);
  assert.ok(right && left.some((x, i) => Math.abs(x - right[i]) > 0.05), 'both microphones hear the same thing');
});

test('two hits on a cymbal are the same cymbal, but never the same hit', () => {
  // Compare the fine detail of both spectra, tone by tone, between 1000 and 1400 Hz.
  const detail = (k, take) => {
    const [w] = wave('drums', { k, take, vel: 0.75 }), n = 32768, out = [];
    for (let f = 1000; f < 1400; f += 1.35) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const p = (2 * Math.PI * f * i) / SR, h = 1 - Math.cos((2 * Math.PI * i) / n); a += w[1500 + i] * h * Math.cos(p); b += w[1500 + i] * h * Math.sin(p); } out.push(Math.log(a * a + b * b + 1e-12)); }
    const mean = out.reduce((x, y) => x + y) / out.length;
    return out.map((x) => x - mean);
  };
  const alike = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / Math.sqrt(a.reduce((s, x) => s + x * x, 0) * b.reduce((s, x) => s + x * x, 0));
  for (const k of ['ride', 'crash']) { const same = alike(detail(k, 0), detail(k, 1)); assert.ok(same > 0.25 && same < 0.99, `${k} hits are ${same.toFixed(2)} alike`); }
});

test('a brush sweep leans on the beat, then glides until the next one', () => {
  const level = (w, from, to) => { let s = 0; for (let i = Math.round(from * SR); i < to * SR; i++) s += w[i] ** 2; return 10 * Math.log10(s / ((to - from) * SR)); };
  for (const take of [0, 1, 2]) {
    const [w] = wave('drums', { k: 'swish', vel: 0.6, take }), beat = level(w, 0.01, 0.07), later = level(w, 0.25, 0.4);
    assert.ok(beat > later + 4, `the stroke swells after the beat: ${beat.toFixed(1)} then ${later.toFixed(1)} dB`);
    assert.ok(later > beat - 25, 'the brush leaves the drum between strokes');
  }
  const strokes = line.parts.drums.filter((n) => n.k === 'swish' && n.score >= 16 && n.score < 60);
  strokes.slice(1).forEach((n, i) => assert.ok(Math.abs(strokes[i].score + strokes[i].dur - n.score) < 0.05, 'a gap between strokes'));
});

test('a piano key keeps its character however hard it is played', () => {
  // How loud each of the first harmonics is, in dB, measured just after the hammer.
  const harmonics = (m, vel) => {
    const [w] = wave('keys', { m, vel }), hz = 440 * 2 ** ((m - 69) / 12), stiff = 2.9e-4 * 2 ** ((m - 60) / 9), n = 8192;
    return Array.from({ length: 7 }, (_, i) => {
      const k = i + 1, f = hz * k * Math.sqrt((1 + stiff * k * k) / (1 + stiff));
      let re = 0, im = 0;
      for (let t = 0; t < n; t++) { const x = w[t + 1000] * (1 - Math.cos((2 * Math.PI * t) / n)), a = (2 * Math.PI * f * t) / SR; re += x * Math.cos(a); im += x * Math.sin(a); }
      return 20 * Math.log10(Math.hypot(re, im) + 1e-9);
    });
  };
  for (const m of [52, 60, 67]) {
    const soft = harmonics(m, 0.5), hard = harmonics(m, 0.75), change = hard.map((x, i) => x - soft[i]), step = change.slice(1).map((x, i) => Math.abs(x - change[i]));
    assert.ok(Math.max(...step) < 6, `key ${m} turns into another piano: ${change.map((x) => x.toFixed(0))}`);
    assert.ok(hard[6] - hard[0] > soft[6] - soft[0], `key ${m} does not brighten when played harder`);
  }
});

test('no piano key drops away or jumps out next to its neighbours', () => {
  const level = (m) => { let s = 0; for (const c of wave('keys', { m, vel: 0.75 })) for (let i = 0; i < 0.4 * SR; i++) s += c[i] ** 2; return 10 * Math.log10(s); };
  let last = level(47);
  for (let m = 48; m <= 84; m++) { const now = level(m); assert.ok(Math.abs(now - last) < 3, `key ${m} is ${(now - last).toFixed(1)} dB from the key below`); last = now; }
});

test('a held sax note blooms open, then closes again', () => {
  // How much louder the sound is above 1 kHz than below it, in dB, over a stretch of the wave.
  const split = (w, type) => { const out = Float32Array.from(w); for (let i = 0; i < 3; i++) filter(out, { type, cutoff: 1000 }); return out; };
  const power = (w, from, to) => { let sum = 1e-9; for (let i = Math.round(from * SR); i < to * SR; i++) sum += w[i] ** 2; return 10 * Math.log10(sum); };
  const middle = (list) => [...list].sort((a, b) => a - b)[2], swings = [], closes = [];
  for (const m of [55, 60, 64, 67, 72]) {
    const [w] = wave('sax', { notes: [{ at: 0, dur: 1.2, m, vel: 0.85, slur: false, scoop: 0, fall: false, shake: 0.8 }] });
    const high = split(w, 'hp'), low = split(w, 'lp'), steps = Array.from({ length: 21 }, (_, i) => power(high, 0.03 + i * 0.05, 0.08 + i * 0.05) - power(low, 0.03 + i * 0.05, 0.08 + i * 0.05));
    swings.push(Math.max(...steps) - Math.min(...steps)); closes.push(Math.max(...steps.slice(0, 8)) - steps.at(-1));
  }
  // The usual note, not every note: real players hold some of them open to the end.
  assert.ok(middle(swings) > 11, `the tone is frozen: it moves only ${swings.map((x) => x.toFixed(1))} dB`);
  assert.ok(middle(closes) > 10, `the tone does not close as the breath runs out: ${closes.map((x) => x.toFixed(1))} dB`);
});

test('a bass string keeps singing after the pluck, and its lowest notes speak through the octave', () => {
  const band = (w, lo, hi) => { const out = Float32Array.from(w); for (let i = 0; i < 3; i++) { filter(out, { type: 'hp', cutoff: lo }); filter(out, { type: 'lp', cutoff: hi }); } return out; };
  const power = (w, from, to) => { let sum = 1e-9; for (let i = Math.round(from * SR); i < to * SR; i++) sum += w[i] ** 2; return 10 * Math.log10(sum / (to - from)); };
  const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
  // After the pluck, the harmonics above the hum hardly fade: they are what sings.
  const lost = [];
  for (let m = 29; m <= 45; m += 2) for (const take of [0, 1]) { const high = band(wave('bass', { m, vel: 0.85, take })[0], 200, 500); lost.push(power(high, 0.2, 0.3) - power(high, 0.7, 0.8)); }
  assert.ok(middle(lost) < 8, `the string dies away into a hum: it loses ${middle(lost).toFixed(1)} dB in half a second`);
  for (const m of [28, 29, 30]) { const [w] = wave('bass', { m, vel: 0.85, take: 0 }), hz = freq(m); assert.ok(power(band(w, hz * 1.6, hz * 2.4), 0.1, 0.5) > power(band(w, hz * 0.7, hz * 1.25), 0.1, 0.5), `bass ${m} is only a low hum`); }
});

test('the ballad is slow, stays within reach and leaves room to breathe', () => {
  const slow = arrange(letter), { parts, breaths, spb } = slow, minutes = (slow.end * spb) / 60;
  assert.ok(minutes > 3 && minutes < 4, `${minutes.toFixed(1)} minutes`);
  for (const [who, low, high] of [['bass', 28, 55], ['keys', 48, 83], ['sax', 46, 76]]) for (const n of parts[who]) assert.ok(n.m >= low && n.m <= high, `${who} ${n.m}`);
  for (const b of breaths) assert.ok(b.dur * spb < 9.5, `a breath of ${(b.dur * spb).toFixed(1)} seconds is too long`);
  const last = {};
  for (const n of parts.keys) { if (last[n.m]) assert.ok(last[n.m].t + last[n.m].dur + last[n.m].ring <= n.t + 1e-6, `key ${n.m} rings into itself`); last[n.m] = n; }
  assert.ok(!parts.drums.some((n) => ['snare', 'tom'].includes(n.k)), 'somebody put the brushes down');
});

test('the pianist gives way: no held chord note rubs against a held note of the tune', () => {
  for (const line of [song, scissors, letter, boats, kite, rock, torn].map(arrange)) for (const a of [...line.parts.sax, ...line.parts.keys].filter((n) => n.tune)) for (const k of line.parts.keys) {
    if (k.tune || k.grace || Math.min(a.t + a.dur, k.t + k.dur) - Math.max(a.t, k.t) < Math.min(0.8, 0.24 / line.spb)) continue;
    assert.ok(![1, 13].includes(Math.abs(k.m - a.m)), `${line.title}, beat ${a.score}: the tune has ${a.m}, the piano ${k.m}`);
  }
});

test('a slow brush stroke lets go: it breathes out instead of hissing on under the band', () => {
  const level = (w, from, to) => { let s = 0; for (let i = Math.round(from * SR); i < to * SR; i++) s += w[i] ** 2; return 10 * Math.log10(s / ((to - from) * SR)); };
  for (const vel of [0.4, 0.75]) for (const take of [0, 1, 2]) {
    const [w] = wave('drums', { k: 'swish', vel, take }), falls = level(w, 0.02, 0.12) - level(w, 0.5, 0.8);
    assert.ok(falls > 15, `the sweep only falls ${falls.toFixed(1)} dB`);
  }
  const strokes = arrange(letter).parts.drums.filter((n) => n.k === 'swish' && n.score >= 16 && n.score < 48), force = (odd) => { const some = strokes.filter((n) => Math.round(n.score) % 2 === odd); return some.reduce((sum, n) => sum + n.vel, 0) / some.length; };
  assert.ok(force(1) > force(0) + 0.2, 'every beat weighs the same');
});

test('the saxophonist tunes the longer notes to the band', () => {
  // Pitch over the last part of a note, in cents away from the written one, from how the first harmonics turn.
  const cents = (w, at, dur, m) => {
    const from = Math.round((at + dur * 0.4) * SR), n = Math.round(dur * 0.5 * SR), hz = freq(m), half = Math.floor(n / 2);
    const turn = (f, start) => { let re = 0, im = 0; for (let i = 0; i < half; i++) { const a = (2 * Math.PI * f * (start + i)) / SR, x = w[from + start + i] * (1 - Math.cos((2 * Math.PI * i) / half)); re += x * Math.cos(a); im -= x * Math.sin(a); } return [Math.atan2(im, re), Math.hypot(re, im)]; };
    let sum = 0, all = 0;
    for (const k of [1, 2, 3]) { const [a, p] = turn(hz * k, 0), [b, q] = turn(hz * k, half), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); sum += (p * q * d * SR) / (half * 2 * Math.PI * k); all += p * q; }
    return 1200 * Math.log2(1 + sum / all / hz);
  };
  const off = [];
  for (const b of arrange(letter).breaths.slice(0, 8)) { const [w] = wave('sax', b); for (const n of b.notes) if (n.dur > 0.38 && n.dur < 0.6) off.push(Math.abs(cents(w, n.at, n.dur, n.m))); }
  off.sort((a, b) => a - b);
  assert.ok(off[Math.floor(off.length * 0.9)] < 12, `one note in ten is over ${off[Math.floor(off.length * 0.9)].toFixed(0)} cents out`);
});
