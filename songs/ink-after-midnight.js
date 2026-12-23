// An original twelve-bar blues in F, written for this quartet: a head, a sax chorus, a piano
// chorus, sax and drums trading twos, and the head again.
// Chords: one or two per bar, bars split by |. Parts: a style from src/styles.js, for the whole
// section or bar by bar. Melody: note/beats, '-' for a rest, '~' to hold, bars split by |;
// `octave` moves all of it. Count: who brings the band in, 'sticks' or 'snap', and on which beats
// ('x', or '-' for silence); without one the first player just begins.
// The sax plays low until the last head, then goes up.
const BLUES = 'F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | Am7b5 D7 | Gm7 | C7 | F7 D7 | Gm7 C7';
const HEAD = `-/.5 A4/.5 C5/.5 D5/1 C5/.5 A4/.5 F4/.5 | Ab4/1.5 F4/.5 -/2 | -/.5 A4/.5 C5/.5 D5/1 C5/.5 Eb5/.5 D5/.5 | C5/2.5 -/1.5 |
  -/.5 F4/.5 Bb4/.5 D5/1 Bb4/.5 Ab4/.5 F4/.5 | B4/1.5 Ab4/.5 -/2 | A4/.5 C5/.5 D5/.5 C5/.5 A4/.5 F4/.5 G4/.5 A4/.5 | C5/1.5 Eb5/.5 D5/.5 C5/.5 A4/.5 F#4/.5 |
  D5/.5 C5/.5 Bb4/.5 G4/1 Bb4/.5 D5/1 | C5/1.5 Bb4/.5 G4/.5 E4/.5 C4/1 | F4/.5 A4/.5 C5/.5 D5/.5 -/.5 C5/.5 A4/1 | Bb4/.5 A4/.5 G4/.5 F4/.5 -/2`;

export default {
  title: 'Ink After Midnight',
  kind: 'Blues',
  key: 'F',
  bpm: 138,
  swing: 0.64,
  count: { by: 'snap', beats: '- x - x - x - x' },
  form: ['intro', 'head', 'sax', 'piano', 'twos', 'out', 'tag'],
  sections: {
    intro: {
      name: 'Intro', chords: 'Gm7 | C7 | F7 D7 | Gm7 C7',
      parts: { drums: 'softride', bass: 'walk', sax: 'rest', keys: 'rest sparse sparse comp' },
    },
    head: {
      name: 'Head', chords: BLUES, fill: true,
      parts: { drums: 'brushes', bass: 'two two two walk walk walk two', sax: 'rest', keys: 'comp' },
      melody: { by: 'sax', octave: -1, notes: HEAD },
    },
    sax: {
      name: 'Sax solo', applause: true, chords: BLUES, crash: true, fill: true,
      parts: { drums: 'swing', bass: 'walk', sax: 'rest', keys: 'comp' },
      melody: { by: 'sax', octave: -1, notes: `C5/.5 D5/.5 Eb5/.5 C5/.5 A4/.5 F4/.5 -/1 | -/.5 F4/.5 Ab4/.5 Bb4/.5 D5/.25 C5/.25 Bb4/.5 Ab4/1 | A4/.5 C5/.5 -/.5 D5/.5 C5/.5 A4/.5 G4/.25 Ab4/.25 A4/.5 | Eb5/1.5 D5/.5 C5/.5 Bb4/.5 A4/.5 G4/.5 |
        F4/2 -/.5 Ab4/.5 Bb4/.5 D5/.5 | D5/.5 B4/.5 Ab4/.5 F4/.5 D4/.5 F4/.5 Ab4/.5 B4/.5 | C5/2.5 -/.5 A4/.5 C5/.5 | Eb5/.5 D5/.5 C5/.5 A4/.5 F#4/.5 Eb4/.5 D4/1 |
        G4/.5 A4/.5 Bb4/.5 D5/.5 C5/.25 Bb4/.25 A4/.5 G4/1 | -/.5 E4/.5 G4/.5 Bb4/.5 Db5/.5 C5/.5 Bb4/.5 G4/.5 | A4/1 F4/.5 D5/.5 C5/1 A4/.5 F#4/.5 | G4/.5 Bb4/.5 A4/.5 F4/.5 -/2` },
    },
    piano: {
      name: 'Piano solo', applause: true, chords: BLUES, fill: true,
      parts: { drums: 'softride softride softride softride swing', bass: 'walk', sax: 'rest', keys: 'left' },
      melody: { by: 'keys', notes: `F5/.5 Ab5/.25 A5/.25 F5/.5 D5/.5 C5/1 -/1 | D5/.5 F5/.5 Ab5/.5 G5/.5 F5/.5 D5/.5 Bb4/1 | -/1 C5/.5 D5/.5 F5/.5 A5/.5 G5/.25 F5/.25 D5/.5 | Eb5/.5 G5/.5 Bb5/1 A5/.5 G5/.5 Eb5/.5 C5/.5 |
        D5/1.5 F5/.5 Ab5/.5 F5/.5 D5/.5 Bb4/.5 | B4/.5 D5/.5 F5/.5 Ab5/1 F5/.5 D5/1 | C5/.5 C5/.5 D5/.25 Eb5/.25 D5/.5 C5/1 -/1 | A5/.5 F#5/.5 Eb5/.5 D5/.5 C5/.5 Bb4/.5 A4/.5 F#4/.5 |
        G4/.5 Bb4/.5 D5/.5 F5/.5 A5/1 G5/.5 F5/.5 | E5/.5 Db5/.5 Bb4/.5 G4/.5 Bb4/.5 C5/.5 E5/.5 G5/.5 | F5/1 D5/.5 C5/.5 A5/1 F#5/1 | G5/.5 F5/.5 D5/.5 Bb4/.5 A4/.5 F4/.5 -/1` },
    },
    twos: {
      name: 'Trading', applause: true, chords: 'F7 | Bb7 | F7 | F7 | Gm7 | C7 | F7 D7 | Gm7 C7', crash: true,
      parts: { drums: 'swing swing solo solo swing swing solo solo', bass: 'walk walk rest rest walk walk rest rest', sax: 'rest', keys: 'comp comp rest rest comp comp rest rest' },
      melody: { by: 'sax', octave: -1, notes: `-/.5 C5/.5 D5/.5 Eb5/.5 E5/.5 C5/.5 A4/1 | Bb4/.5 Ab4/.5 F4/.5 D4/.5 F4/1 -/1 | -/4 | -/4 |
        D5/.5 C5/.5 Bb4/.5 A4/.5 G4/.5 Bb4/.5 D5/1 | E5/.5 Db5/.5 Bb4/.5 G4/.5 E4/1 -/1 | -/4 | -/4` },
    },
    out: {
      name: 'Head out', chords: BLUES, crash: true,
      parts: { drums: 'shout shout swing swing shout shout swing', bass: 'walk', sax: 'rest', keys: 'comp' },
      melody: { by: 'sax', notes: HEAD },
    },
    tag: {
      name: 'Tag', chords: 'Gm7 | C7 | F7 D7 | Gm7 C7 | F6',
      parts: { drums: 'swing swing swing brushes end', bass: 'walk walk walk walk end', sax: 'rest', keys: 'comp comp comp sparse end' },
      melody: { by: 'sax', notes: 'D5/.5 C5/.5 Bb4/.5 G4/1 Bb4/.5 D5/1 | C5/1.5 Bb4/.5 G4/.5 E4/.5 C4/1 | F4/.5 A4/.5 C5/.5 D5/.5 -/.5 C5/.5 A4/1 | Bb4/.5 A4/.5 G4/.5 F4/1 E4/.5 G4/1 | A4/3.5 -/.5' },
    },
  },
};
