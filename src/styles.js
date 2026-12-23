// How each musician can play a bar. A style gets `at(beat)`, the chord sounding at that beat of
// the bar (at(4) is the next bar's chord), `bar`, which bar of the section this is, and `luck(n)`,
// a number from 0 to 1 that is always the same for this bar, so players vary from bar to bar
// without ever changing their minds.
// Off-beats are written on the half beat and triplets as 0, .25, .5; swing moves them into place.
import { above, closest, BASS_LOW } from './chords.js';

const hits = (k, times, vel = 1) => times.map((t) => ({ t, dur: 0.25, k, vel }));
const eighths = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
const press = (notes, t, dur, vel, hand, more) => notes.map((m) => ({ t, dur, m, vel, hand, ...more }));
const choose = (list, x) => list[Math.min(list.length - 1, Math.floor(x * list.length))];

// ---- drums ----

/** "Ting, ting-a-ting": the ride keeps time, the foot closes the hi-hat on two and four. */
const ride = (soft = 1) => [0, 1, 1.5, 2, 3, 3.5].map((t) => ({ t, dur: 0.25, k: 'ride', vel: (t % 1 ? 0.5 : t % 2 ? 0.92 : 0.74) * soft }));
const foot = (soft = 1) => hits('foot', [1, 3], 0.8 * soft);
const feather = () => hits('kick', [0, 1, 2, 3], 0.2);        // felt more than heard
/** The left hand's brush goes round and round without lifting, leaning into two and four. */
const sweep = (soft = 1) => [0, 1, 2, 3].map((t) => ({ t, dur: 1, k: 'swish', vel: (t % 2 ? 0.85 : 0.6) * soft }));
/** Slower still: two and four are the strokes, one and three only the hand coming back around. */
const circle = () => [0, 1, 2, 3].map((t) => ({ t, dur: 1, k: 'swish', vel: t % 2 ? 0.75 : 0.4 }));
/**
 * Bossa nova takes two bars to say its sentence: three clicks on the rim, then two that answer.
 * The other hand whispers eighths on the hi-hat or the ride, and the kick follows the bass.
 */
const clave = (k, soft) => ({ bar = 0 }) => [...eighths.map((t) => ({ t, dur: 0.25, k, vel: (t % 1 ? 0.34 : t % 2 ? 0.5 : 0.44) * soft })), ...hits('rim', bar % 2 ? [1, 2.5] : [0, 1.5, 3], 0.8), ...hits('kick', [0, 2], 0.42), ...hits('kick', [1.5, 3.5], 0.28), ...foot(0.75)];
/** Three in a bar: the ride says "ting, ting-a-ting", the foot answers on two, and the kick only breathes on one. */
const WALTZ = [hits('snare', [2.5], 0.28), [...hits('kick', [1.5], 0.42), ...hits('snare', [2.5], 0.26)], hits('snare', [1.5], 0.26), [], hits('rim', [2], 0.42)];
const three = (k, soft) => [...[0, 1, 1.5, 2].map((t, i) => ({ t, dur: 0.25, k, vel: [0.72, 0.9, 0.48, 0.7][i] * soft })), ...hits('foot', [1], 0.7), ...hits('kick', [0], 0.3)];
/** A last touch of the cymbals, left to fade. */
const letRing = () => [...hits('crash', [0], 0.35), ...hits('ride', [0], 0.45), ...hits('kick', [0], 0.3)];
const COMPING = [
  [...hits('snare', [1.5], 0.25)], [...hits('snare', [3.5], 0.35)], [...hits('snare', [0.5], 0.22), ...hits('snare', [2.5], 0.4)], [],
  [...hits('snare', [2.5], 0.3), ...hits('kick', [3.5], 0.55)], [...hits('snare', [1.5, 1.75], 0.24), ...hits('kick', [2.5], 0.5)], [...hits('rim', [3], 0.5)],
];
const SOLO = [
  [...hits('snare', [0, 0.5, 1.5], 0.7), ...hits('snare', [1, 2.25], 0.35), ...hits('tom', [2, 2.5], 0.8), ...hits('snare', [3, 3.25, 3.5], 0.6), ...hits('kick', [0, 2.5], 0.6)],
  [...hits('snare', [0.5, 1.5], 0.85), ...hits('tom', [0.75, 1.75, 2, 2.25, 2.5], 0.7), ...hits('kick', [1, 3], 0.7), ...hits('snare', [3, 3.5], 0.9)],
  [...hits('tom', [0, 0.25, 0.5], 0.75), ...hits('snare', [1, 1.25, 1.5], 0.65), ...hits('tom', [2, 2.25, 2.5], 0.85), ...hits('snare', [3, 3.25, 3.5], 0.9), ...hits('kick', [0, 2], 0.7)],
  [...hits('snare', [0, 1.5, 2.5], 0.9), ...hits('snare', [0.5, 1, 2], 0.28), ...hits('kick', [0.5, 2, 3.5], 0.7), ...hits('crash', [3.5], 0.6)],
];
/** Rock: straight eighths, a hard backbeat on two and four, and a kick that lands with the riff. */
const STOMPS = [[0, 1.5, 2], [0, 0.5, 2.5]];
const rock = (k, soft) => ({ bar = 0 }) => [...eighths.map((t) => ({ t, dur: 0.25, k, vel: (t % 1 ? 0.38 : 0.7) * soft })), ...hits('crack', [1, 3], 0.92), ...hits('stomp', STOMPS[bar % 2], 0.85)];
/** Soul: the same backbeat, but round and unhurried, with the kick answering the bass. The tambourine sits on the hi-hat and leans on two and four. */
const SOULKICK = [[0, 1.5, 2.5], [0, 2, 2.5]];
const soul = (time) => ({ bar = 0 }) => [...time, ...hits('crack', [1, 3], 0.66), ...hits('stomp', SOULKICK[bar % 2], 0.6)];
const softhat = eighths.map((t) => ({ t, dur: 0.25, k: 'hat', vel: t % 1 ? 0.46 : 0.78 }));
const shake = eighths.map((t) => ({ t, dur: 0.25, k: 'tamb', vel: t % 1 ? 0.36 : t % 2 ? 0.85 : 0.5 }));
const ROCKSOLO = [
  [...hits('stomp', [0, 1, 2, 3], 0.7), ...hits('crack', [0.5, 1.5], 0.8), ...hits('tom', [1, 1.25, 2, 2.25, 2.5], 0.8), ...hits('crack', [3, 3.25, 3.5, 3.75], 0.7)],
  [...hits('tom', [0, 0.25, 0.75, 1, 1.5, 1.75], 0.85), ...hits('stomp', [0.5, 1.25, 2, 3.5], 0.8), ...hits('crack', [2.5, 3], 0.92), ...hits('crack', [2.75, 3.25], 0.35)],
  [...hits('crack', [0, 0.25, 0.5, 0.75], 0.62), ...hits('crack', [1, 1.25, 1.5, 1.75], 0.75), ...hits('tom', [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75], 0.88), ...hits('stomp', [0, 1, 2, 3], 0.75)],
];

// ---- bass ----

/** Where the bassist lands a chord's root in this bar: low or high, but always the same place. */
const land = (chord, x) => (chord.low + 12 <= 45 && x > 0.45 ? chord.low + 12 : chord.low);
/** The note that leads into `goal`: a half step either side, or its dominant. */
const lead = (goal, from, x) => { const ways = [goal + 1, goal - 1, goal + 7, goal - 5].filter((m) => m >= BASS_LOW && m <= 50 && m !== from); return choose(ways.sort((a, b) => Math.abs(a - from - (goal - from) * 0.7) - Math.abs(b - from - (goal - from) * 0.7)).slice(0, 2), x); };
/** A note of the chord near `goal`, avoiding the notes around it. */
function pass(chord, goal, avoid) {
  const notes = [];
  for (let m = BASS_LOW; m <= 50; m++) if (chord.pcs.includes(m % 12) && !avoid.includes(m)) notes.push(m);
  return notes.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a));
}

// ---- piano ----

/** The low end of a rock piano: root and fifth, nothing else. */
const power = (c) => [above(48, c.root), above(48, c.fifth)].sort((a, b) => a - b);
// Where the pianist drops a chord: beat, length. 'on' borrows the next bar's chord, half a beat early.
const COMP = [[[0, 0.9], [1.5, 0.35]], [[1.5, 1.1]], [[0.5, 0.3], [2.5, 0.5]], [[0, 0.35], [2.5, 0.8]], [[1.5, 0.35], [3.5, 0.45, 'on']], [[1, 0.3], [2.5, 0.35]], [[2.5, 0.3], [3.5, 0.45, 'on']]];
const comping = ({ at, luck }, play, ways = COMP, beats = 4) => choose(ways, luck(3)).flatMap(([t, dur, on], i) => play(on ? at(beats) : at(t), t, dur, (i ? 0.46 : 0.54) + 0.1 * (luck(4 + i) - 0.5)));
/** The same two-bar sentence at the piano, with the chords held a little so they sway instead of poking. */
const SWAY = [[[[0, 1.2], [1.5, 1.2], [3, 0.8]], [[0, 0.4], [1.5, 1.3], [3, 0.8]]], [[[0.5, 0.4], [1, 1.2], [2.5, 1.2]], [[1, 1.2], [2.5, 1.3]]]];
/** In three, chords land across the beat: two to a bar, evenly, lift the waltz off the ground. */
const LILT = [[[0, 1.2], [1.5, 1.1]], [[1, 0.4], [2.5, 0.45, 'on']], [[1.5, 1.2]], [[1, 1.6]], [[0, 0.4], [1.5, 0.9]]];
const DRY = { dry: true };                      // no pedal: short chords leave room for the bass and drums

// The riff takes two bars: beat, length, steps above the root. Bass and piano play it together, octaves apart.
const RIFF = [[[0, 0.45, 0], [0.5, 0.45, 0], [1.5, 0.45, 3], [2, 0.9, 5], [3, 0.45, 3], [3.5, 0.45, 0]], [[0, 0.45, 0], [0.5, 0.45, 0], [1.5, 0.45, 10], [2, 0.9, 12], [3, 0.45, 10], [3.5, 0.45, 7]]];
const riff = (bar, from, vel, more) => RIFF[bar % 2].map(([t, dur, step]) => ({ t, dur, m: from + step, vel: t % 1 ? vel * 0.88 : vel, ...more }));
/** "Rock, paper, scissors..." three hits together, and on four everybody throws. */
const THROW = [[0, 0.4], [1, 0.4], [2, 0.4], [3, 0.9]];

export const STYLES = {
  drums: {
    rest: () => [],
    swing: ({ luck }) => [...ride(), ...foot(), ...feather(), ...choose(COMPING, luck(1))],
    softride: () => [...ride(0.8), ...foot()],
    brushes: ({ luck }) => [...hits('tap', [0, 1, 1.5, 2, 3], 0.62).map((n) => ({ ...n, vel: n.t % 2 === 1 ? 0.85 : 0.55 })), ...(luck(1) > 0.5 ? hits('tap', [3.5], 0.5) : []), ...sweep(0.75), ...foot(), ...feather()],
    ballad: ({ luck }) => [...circle(), ...hits('tap', luck(1) > 0.5 ? [3] : [1, 3], 0.45), ...foot(0.7)],
    brushfill: () => [...circle(), ...hits('tap', [2.5, 3, 3.5], 0.42), ...hits('tap', [3.25], 0.3), ...hits('kick', [2.5], 0.3), ...foot(0.7)],
    rimfour: () => [...ride(), ...foot(), ...feather(), ...hits('rim', [3], 0.7)],
    shout: ({ luck }) => [...ride(), ...foot(), ...hits('kick', [0, 2.5], 0.7), ...hits('snare', luck(1) > 0.5 ? [1.5, 3] : [1, 3.5], 0.75), ...hits('crash', luck(2) > 0.6 ? [2.5] : [], 0.55)],
    latin: () => [...eighths.map((t) => ({ t, dur: 0.25, k: 'hat', vel: t % 1 ? 0.4 : 0.6 })), ...hits('rim', [0, 1.5, 3], 0.75), ...hits('kick', [0, 1.5, 2, 3.5], 0.5), ...foot()],
    clave: clave('hat', 0.85),
    claveride: clave('ride', 0.9),
    waltz: ({ luck }) => [...three('ride', 0.75), ...choose(WALTZ, luck(1))],
    waltzbrush: ({ luck }) => [...three('tap', 0.62), ...[0, 1.5].map((t) => ({ t, dur: 1.5, k: 'swish', vel: 0.5 })), ...(luck(1) > 0.6 ? hits('tap', [2.5], 0.36) : [])],
    solo: ({ luck }) => [...choose(SOLO, luck(5)), ...foot()],
    rock: rock('hat', 1.2),
    rockcrash: (bar) => [...rock('hat', 1.2)(bar), ...hits('crash', [0], 0.8)],
    rockride: rock('ride', 1),
    stomps: () => [...hits('stomp', [0, 1, 2, 3], 0.7), ...hits('foot', [1, 3], 0.9)],
    rockfill: () => [...rock('hat', 1.2)({}).filter((n) => n.t < 2), ...hits('stomp', [2, 3], 0.75), ...hits('crack', [2, 2.25, 2.5, 2.75], 0.7), ...hits('tom', [3, 3.25, 3.5, 3.75], 0.85)],
    throw: () => [...hits('stomp', [0, 1, 2, 3], 0.95), ...hits('crack', [0, 1, 2], 0.9), ...hits('crash', [3], 0.75)],
    rocksolo: ({ bar = 0 }) => ROCKSOLO[bar % 3],
    rockend: () => [...hits('stomp', [0], 0.95), ...hits('crash', [0], 0.8)],
    soul: soul(softhat),
    soultamb: soul(shake),
    heartbeat: () => [...hits('stomp', [0, 1.5, 2], 0.52), ...hits('crack', [3], 0.55), ...hits('foot', [1, 3], 0.7)],
    soulfill: (bar) => [...soul(softhat)(bar).filter((n) => n.t < 2), ...hits('stomp', [2], 0.7), ...hits('tom', [2, 2.5], 0.6), ...hits('crack', [3, 3.25, 3.5], 0.68)],
    sticks: () => hits('sticks', [0, 1, 2, 3]),
    end: () => [...hits('crash', [0], 0.6), ...hits('ride', [0], 0.8), ...hits('kick', [0], 0.7)],
    ring: () => letRing(),
    hush: () => [...letRing(), { t: 0, dur: 1, k: 'swish', vel: 0.6 }],
  },
  bass: {
    rest: () => [],
    walk: ({ at, luck, after }) => {
      const out = [], split = at(0) !== at(2);
      for (const [t, beats] of split ? [[0, 2], [2, 2]] : [[0, 4]]) {
        const root = land(at(t), luck(10 + t)), goal = t + beats < 4 ? land(at(2), luck(12)) : land(at(4), after(10)), line = [root];
        if (beats === 4) {
          const end = lead(goal, root, luck(20)), away = luck(21) > 0.6 ? (root < 38 ? 5 : -5) : 0;      // sometimes the long way round
          const two = pass(at(1), root + (end - root) / 3 + away, [root, end]), three = pass(at(2), root + ((end - root) * 2) / 3 + away * 0.6, [root, two, end]);
          line.push(two, three, end);
        } else line.push(lead(goal, root, luck(22 + t)));
        line.forEach((m, i) => out.push({ t: t + i, dur: 0.95, m, vel: (t + i) % 2 ? 0.92 : 0.84 }));
      }
      if (luck(24) > 0.72) { const n = out[2]; out[1].dur = 0.45; out.push({ t: 1.5, dur: 0.3, m: out[1].m, vel: 0.45 }); n.vel = 0.9; }   // a skipped note now and then
      return out;
    },
    two: ({ at, luck, after }) => {
      const a = land(at(0), luck(10)), b = at(2) === at(0) ? pass(at(0), a + 6, [a]) : land(at(2), luck(12));
      return [{ t: 0, dur: 1.8, m: a, vel: 0.9 }, { t: 2, dur: luck(20) > 0.5 ? 1.4 : 1.8, m: b, vel: 0.84 }, ...(luck(20) > 0.5 ? [{ t: 3.5, dur: 0.45, m: lead(land(at(4), after(10)), b, 0), vel: 0.6 }] : [])];
    },
    // In three: one long step and a pick-up, or a walk.
    waltz: ({ at, luck, after }) => { const a = land(at(0), luck(10)), goal = land(at(3), after(10)); return [{ t: 0, dur: 1.85, m: a, vel: 0.92 }, { t: 2, dur: 0.9, m: luck(20) > 0.5 ? pass(at(0), (a + goal) / 2 + 3, [a, goal]) : lead(goal, a, luck(21)), vel: 0.74 }]; },
    waltzwalk: ({ at, luck, after }) => { const a = land(at(0), luck(10)), goal = land(at(3), after(10)), end = lead(goal, a, luck(20)); return [a, pass(at(1), a + (end - a) / 2 + (luck(21) > 0.5 ? 4 : -4), [a, end]), end].map((m, t) => ({ t, dur: 0.95, m, vel: t ? 0.8 : 0.92 })); },
    lastlong: ({ at }) => [{ t: 0, dur: 8.4, m: at(0).low, vel: 0.85 }],
    pedal: ({ at }) => [{ t: 0, dur: 1.4, m: at(0).low }, { t: 1.5, dur: 0.4, m: at(0).low, vel: 0.65 }, { t: 2, dur: 1.4, m: at(0).low, vel: 0.85 }, { t: 3.5, dur: 0.4, m: at(0).low, vel: 0.65 }],
    latin: ({ at }) => { const a = at(0), b = at(2), five = above(a.low + 1, a.fifth); return [{ t: 0, dur: 1.4, m: a.low }, { t: 1.5, dur: 0.45, m: five, vel: 0.75 }, { t: 2, dur: 1.4, m: a === b ? five : b.low, vel: 0.9 }, { t: 3.5, dur: 0.45, m: at(4).low, vel: 0.7 }]; },
    riff: ({ at, bar = 0 }) => riff(bar, at(0).low, 0.95),
    drive: ({ at }) => eighths.map((t) => { const now = at(t), next = at(4); return { t, dur: 0.44, m: t === 3.5 && next !== now && next.low !== now.low ? next.low + (next.low > BASS_LOW + 1 ? -2 : 2) : now.low, vel: t % 1 ? 0.78 : 0.92 }; }),
    // Sings under the singer: root, a push, up to the fifth, and on to the next chord by one of this chord's own notes.
    soul: ({ at, luck }) => { const c = at(0), five = above(c.low + 1, c.fifth), goal = at(4).low, top = pass(c, five + 2, [c.low, five]); return [{ t: 0, dur: 1.35, m: c.low, vel: 0.84 }, { t: 1.5, dur: 0.42, m: c.low, vel: 0.62 }, { t: 2, dur: 0.9, m: five, vel: 0.78 }, { t: 3, dur: 0.45, m: luck(20) > 0.5 ? top : five, vel: 0.76 }, { t: 3.5, dur: 0.45, m: pass(c, goal, [goal, five]), vel: 0.7 }]; },
    throw: ({ at }) => THROW.map(([t, dur]) => ({ t, dur, m: at(t).low, vel: 0.95 })),
    long: ({ at }) => (at(0) === at(2) ? [{ t: 0, dur: 3.8, m: at(0).low, vel: 0.85 }] : [{ t: 0, dur: 1.9, m: at(0).low, vel: 0.85 }, { t: 2, dur: 1.9, m: at(2).low, vel: 0.8 }]),
    end: ({ at }) => [{ t: 0, dur: 3.8, m: at(0).low }],
  },
  sax: {
    rest: () => [],
    riff: ({ at, luck }) => { const g = (t) => closest(60, at(t).third), top = (t) => closest(65, at(t).colour); return choose([[[0.5, 0.5, g], [1, 0.5, top], [2.5, 0.5, g]], [[1.5, 0.5, top], [2, 1, g]], [[2.5, 0.5, g], [3, 0.5, top], [3.5, 0.5, g]]], luck(6)).map(([t, len, f]) => ({ t, dur: len * 0.94, m: f(t), vel: 0.55 })); },
    long: ({ at }) => (at(0) === at(2) ? [{ t: 0, dur: 3.6, m: closest(60, at(0).third), vel: 0.5 }] : [{ t: 0, dur: 1.9, m: closest(60, at(0).third), vel: 0.5 }, { t: 2, dur: 1.7, m: closest(60, at(2).colour), vel: 0.5 }]),
    end: ({ at }) => [{ t: 0, dur: 3.6, m: closest(62, at(0).third), vel: 0.75 }],
  },
  keys: {
    rest: () => [],
    comp: (bar) => comping(bar, (c, t, dur, vel) => [...press(c.shell, t, dur, vel, 'left', DRY), ...press(c.hand, t, dur, vel * 0.95, 'right', DRY)]),
    bossa: ({ at, luck, bar = 0 }) => choose(SWAY[bar % 2], luck(3)).flatMap(([t, dur], i) => { const vel = (i ? 0.42 : 0.46) + 0.08 * (luck(4 + i) - 0.5); return [...press(at(t).shell, t, dur, vel, 'left', DRY), ...press(at(t).hand, t, dur, vel * 0.92, 'right', DRY)]; }),
    waltz: (bar) => comping(bar, (c, t, dur, vel) => [...press(c.shell, t, dur, vel * 0.92, 'left', DRY), ...press(c.hand, t, dur, vel * 0.86, 'right', DRY)], LILT, 3),
    waltzhold: ({ at }) => [...press(at(0).shell, 0, 2.85, 0.44, 'left'), ...press(at(0).hand, 0, 2.85, 0.4, 'right')],
    lastlong: ({ at }) => [...press(at(0).shell, 0, 8.4, 0.48, 'left'), ...press(at(0).hand, 0, 8.4, 0.44, 'right')],
    left: (bar) => comping(bar, (c, t, dur, vel) => press(c.shell, t, dur, vel * 0.9, 'left', DRY)),
    sparse: ({ at, luck }) => (luck(3) > 0.4 ? [...press(at(1.5).shell, 1.5, 0.35, 0.42, 'left', DRY), ...press(at(1.5).hand, 1.5, 0.35, 0.46, 'right', DRY)] : []),
    pads: ({ at }) => (at(0) === at(2) ? [0] : [0, 2]).flatMap((t, i, all) => [...press(at(t).shell, t, 4 / all.length - 0.1, 0.46, 'left'), ...press(at(t).hand, t, 4 / all.length - 0.1, 0.4, 'right')]),
    // The left hand lays the chord down and the right hand answers: late, note by note, or twice.
    ballad: ({ at, luck }) => (at(0) === at(2) ? [0] : [0, 2]).flatMap((t, i, all) => {
      const { shell, hand } = at(t), end = t + 4 / all.length - 0.1, answer = (from, to, vel) => press(hand, t + from, to - t - from, vel, 'right'), low = press(shell, t, end - t, 0.46, 'left');
      if (all.length === 2) return [...low, ...answer(luck(3 + i) > 0.5 ? 1 : 0.5, end, 0.36)];
      return [...low, ...choose([answer(1.5, end, 0.38), hand.map((m, k) => ({ t: 1 + k / 2, dur: end - 1 - k / 2, m, vel: 0.34 + 0.04 * k, hand: 'right' })), [...answer(1, 2.6, 0.38), ...answer(3, end, 0.32)]], luck(3))];
    }),
    riff: ({ at, bar = 0 }) => [0, 12].flatMap((up) => riff(bar, above(48, at(0).root) + up, up ? 0.62 : 0.7, { hand: up ? 'right' : 'left', ...DRY })),
    lowriff: ({ at, bar = 0 }) => [...riff(bar, above(48, at(0).root), 0.6, { hand: 'left', ...DRY }), ...[1, 3].flatMap((t) => press(at(t).hand, t, 0.3, 0.46, 'right', DRY))],
    drive: ({ at }) => [...[0, 2].flatMap((t) => press(power(at(t)), t, 1.85, 0.54, 'left')), ...eighths.flatMap((t) => press(at(t).hand, t, 0.4, t % 1 ? 0.38 : 0.5, 'right', DRY))],
    pound: ({ at }) => [...[0, 2].flatMap((t) => press(power(at(t)), t, 1.85, 0.56, 'left')), ...[0, 1, 2, 3].flatMap((t) => press(at(t).hand, t, 0.75, t % 2 ? 0.52 : 0.46, 'right', DRY)), ...press(at(3.5).hand, 3.5, 0.4, 0.34, 'right', DRY)],
    chank: ({ at, luck }) => [...press(power(at(0)), 0, luck(3) > 0.5 ? 1.4 : 0.8, 0.5, 'left', DRY), ...[1, 3].flatMap((t) => press(at(t).hand, t, 0.32, 0.54, 'right', DRY)), ...(luck(4) > 0.55 ? press(power(at(2.5)), 2.5, 0.4, 0.4, 'left', DRY) : [])],
    boogie: ({ at }) => eighths.flatMap((t) => { const c = at(t), root = above(48, c.root); return press([root, root + (Math.floor(t) % 2 ? 9 : 7)], t, 0.42, t % 1 ? 0.42 : 0.52, 'left', DRY); }),
    throw: ({ at }) => THROW.flatMap(([t, dur]) => [...press(power(at(t)), t, dur, 0.74, 'left', DRY), ...press(at(t).hand, t, dur, 0.68, 'right', DRY)]),
    rockend: ({ at }) => [...press(power(at(0)), 0, 8.4, 0.72, 'left'), ...press(at(0).hand, 0, 8.4, 0.64, 'right')],
    fours: ({ at }) => [0, 1, 2, 3].flatMap((t) => press(at(t).shell, t, 0.4, t % 2 ? 0.46 : 0.36, 'left', DRY)),
    end: ({ at }) => [...press(at(0).shell, 0, 3.8, 0.5, 'left'), ...press(at(0).hand, 0, 3.8, 0.46, 'right')],
  },
};

/** Two beats of drums that announce the next section. */
export const FILL = [...hits('snare', [2, 2.25], 0.45), ...hits('snare', [2.5], 0.7), ...hits('tom', [3, 3.25], 0.65), ...hits('snare', [3.5], 0.8), ...hits('kick', [2, 3.5], 0.5), ...hits('foot', [3], 0.8)];
