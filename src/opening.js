// What happens before the first bar, as in a small concert hall: people talk, the band is welcomed,
// everybody settles, and somebody counts the song in. All of it lies before beat 0, in negative beats.
const TALK = 1.3, WELCOME = 4.2, BREATH = 2.1;     // seconds: until the first clap, until the count, and the silence when nobody counts
const COUNTERS = { sticks: 'drums', snap: 'keys' };

/** A number from 0 to 1 that belongs to this song. */
const luckOf = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** `home` is the lowest note of the last chord: whatever is tried out before the song belongs to its key. */
export function opening(song, spb, home) {
  const luck = (n) => luckOf(`${song.title}/${n}`), notes = [], { by, beats = '', vel = 0.7 } = song.count ?? {}, steps = beats.split(/\s+/).filter(Boolean);
  if (by && !Object.hasOwn(COUNTERS, by)) throw new Error(`Nobody can count with: ${by}`);
  if (steps.some((s) => s !== 'x' && s !== '-')) throw new Error(`Bad count: ${beats}`);
  const count = steps.length ? -steps.length : 0, top = count - (TALK + WELCOME + (count ? 0 : BREATH)) / spb, at = (seconds) => top + seconds / spb;
  const add = (who, t, note) => notes.push({ who, t, score: t, dur: 0.25, ...note });

  // As the clapping thins out, each player makes sure that everything is where it should be. Softly: nobody plays a tune.
  const settle = {
    bass: (s) => { add('bass', at(s), { m: home, dur: 0.34 / spb, vel: 0.42, take: 0 }); add('bass', at(s + 0.36), { m: home + 7, dur: 0.5 / spb, vel: 0.36, take: 1 }); },
    keys: (s) => { add('keys', at(s), { m: home + 24, dur: 0.5 / spb, ring: 0.3 / spb, vel: 0.36, hand: 'right' }); add('keys', at(s + 0.21), { m: home + 31, dur: 0.3 / spb, ring: 0.3 / spb, vel: 0.3, hand: 'right' }); },
    drums: (s) => { add('drums', at(s), { k: 'kick', vel: 0.45, take: 0 }); add('drums', at(s + 0.3), { k: 'foot', vel: 0.6, take: 0 }); },
  };
  Object.keys(settle).sort((a, b) => luck(a) - luck(b)).forEach((who, i) => settle[who](TALK + 2.2 + i * 0.5 + 0.12 * luck(who + 'when')));

  steps.forEach((step, i) => {
    if (step === '-') return;
    const t = i - steps.length, next = steps.indexOf('x', i + 1);
    add(COUNTERS[by], t + (0.008 * (luck(i) - 0.5)) / spb, { score: t, k: by, vel, take: i % 3, wait: next < 0 ? 0 : next - i });
  });
  return { top, count, notes, welcome: { k: 'welcome', take: Math.floor(luck('welcome') * 3), t: at(TALK), score: at(TALK) } };
}
