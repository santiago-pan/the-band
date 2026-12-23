// Turns chord names into the notes each musician needs.
import { pitchClass } from './core.js';

// Each type: root, third, fifth, seventh (or sixth), then what a jazz player adds on top.
const QUALITIES = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
  dim: [0, 3, 6], aug: [0, 4, 8], sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus4': [0, 5, 7, 10], add9: [0, 4, 7, 2], '7b9': [0, 4, 7, 10], '7#5': [0, 4, 8, 10], mmaj7: [0, 3, 7, 11],
};
const TENSIONS = { 7: [2, 9], maj7: [2, 7], m7: [2, 7], m7b5: [5, 8], 6: [2, 7], m6: [2, 7], '7sus4': [2, 9], '7b9': [1, 9], '7#5': [2, 8], mmaj7: [2, 7] };
export const BASS_LOW = 28;                     // low E of an upright bass

/** The octave of pitch class `pc` that lies in [low, low + 12). */
export const above = (low, pc) => low + ((pc - low) % 12 + 12) % 12;

/** The octave of pitch class `pc` closest to `target`. */
export const closest = (target, pc) => above(target - 6, pc);

export function parseChord(name) {
  const m = /^([A-G][#b]?)(.*)$/.exec(name), shape = m && Object.hasOwn(QUALITIES, m[2]) && QUALITIES[m[2]];
  if (!shape) throw new Error(`Unknown chord: ${name}`);
  const root = pitchClass(m[1]), pcs = shape.map((i) => (root + i) % 12);
  return { name, type: m[2], root, pcs, third: pcs[1], fifth: pcs[2], colour: pcs[3] ?? pcs[0] };
}

/** Voice a whole progression, so the pianist's hands move as little as possible between chords. */
export function voice(chords) {
  let left = 55, right = 68;                    // the hands keep to separate stretches of the keyboard
  return chords.map((c, i) => {
    const next = chords[i + 1], home = next && next.root === (c.root + 5) % 12 && (next.third - next.root + 12) % 12 === 3;
    const added = (c.type === '7' && home ? [1, 8] : TENSIONS[c.type] ?? []).map((x) => (c.root + x) % 12);   // a dominant going home to minor gets darker
    // No root: the bass has it. Third and seventh say what the chord is, the rest is colour.
    const shell = [c.third, c.colour, added[0] ?? c.fifth].map((pc) => closest(left, pc)).sort((a, b) => a - b);
    left = Math.min(56, Math.max(55, shell[1]));
    const hand = [...new Set(added.length ? [added[1], added[0], c.third] : [c.third, c.fifth, c.colour])].map((pc) => closest(right, pc)).sort((a, b) => a - b);
    right = Math.min(70, Math.max(68, hand[1]));
    return { ...c, low: above(BASS_LOW, c.root), shell, hand };
  });
}
