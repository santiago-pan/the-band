// An original slow ballad in E flat, written for this quartet. The sax tells the story low and close,
// the piano answers in the middle, the sax comes back higher, and the last bar is the first one again.
// The format is explained in ink-after-midnight.js.
const THEME = 'Ebmaj7 | Dm7b5 G7b9 | Cm7 | Abm6 | Gm7 Gbdim7 | Fm7 | Bb7sus4 Bb7';
const BRIDGE = 'Abmaj7 | Abm7 Db7 | Gm7 | C7b9 | Fm7 | Am7b5 D7b9 | Gm7 C7 | Fm7 Bb7';

export default {
  title: 'Unsent Letter',
  kind: 'Ballad',
  key: 'Eb',
  bpm: 66,
  swing: 0.6,
  form: ['intro', 'theme', 'again', 'bridge', 'piano', 'back', 'last', 'ending'],
  sections: {
    intro: {
      name: 'Intro', chords: 'Ebmaj7 | Abm6 | Fm7 | Bb7sus4 Bb7',
      parts: { drums: 'rest rest ballad brushfill', bass: 'long', sax: 'rest', keys: 'ballad' },
      melody: { by: 'keys', notes: '-/1 Bb4/.5 C5/.5 G5/2 | F5/2 Eb5/1 B4/1 | C5/1.5 Eb5/.5 Ab5/2 | G5/1 F5/1 D5/1 -/1' },
    },
    theme: {
      name: 'Theme', chords: `${THEME} | Ebmaj7 Bb7`,
      parts: { drums: 'ballad', bass: 'long two two two long two two two', sax: 'rest', keys: 'ballad' },
      melody: { by: 'sax', notes: `-/1 Bb3/.5 C4/.5 G4/2 | F4/1.5 Eb4/.5 D4/1 B3/.5 -/.5 | C4/2.5 Eb4/.5 G4/.5 Bb4/.5 | B4/2 Bb4/.5 Ab4/.5 F4/.5 -/.5 |
        G4/2 Gb4/1 Eb4/1 | C4/2 -/.5 Eb4/.5 F4/.5 Ab4/.5 | G4/1.5 F4/.5 D4/1 C4/1 | Bb3/3 -/1` },
    },
    again: {
      name: 'Again', chords: `${THEME} | Eb6 Eb7`,
      parts: { drums: 'ballad ballad ballad ballad ballad ballad ballad brushfill', bass: 'two', sax: 'rest', keys: 'ballad' },
      melody: { by: 'sax', notes: `-/.5 Bb3/.5 C4/.5 D4/.5 G4/2 | Ab4/.5 F4/1 Eb4/.5 D4/.5 F4/.5 B3/.5 -/.5 | C4/2 D4/.5 Eb4/.5 G4/.5 Bb4/.5 | B4/2.5 Ab4/.5 F4/.5 -/.5 |
        G4/1 Bb4/1 C5/1 Eb4/1 | F4/.5 Eb4/.5 C4/1 -/.5 Eb4/.5 Ab4/.5 C5/.5 | Bb4/1.5 Ab4/.5 F4/1 D4/1 | Eb4/3 -/1` },
    },
    bridge: {
      name: 'Bridge', chords: BRIDGE,
      parts: { drums: 'brushes brushes brushes brushes brushes brushes brushes brushfill', bass: 'two', sax: 'rest', keys: 'ballad' },
      melody: { by: 'sax', notes: `-/1 Eb4/.5 Ab4/.5 C5/2 | B4/1.5 Ab4/.5 F4/1 -/1 | -/1 D4/.5 G4/.5 Bb4/2 | G4/1.5 Ab4/.5 Bb4/1 E4/.5 -/.5 |
        -/1 F4/.5 Ab4/.5 Eb5/2 | C5/1.5 Bb4/.5 A4/1 F#4/.5 -/.5 | G4/1.5 Bb4/.5 E5/1 D5/1 | C5/1 Ab4/.5 F4/.5 D4/1 -/1` },
    },
    piano: {
      name: 'Piano', applause: true, chords: `${THEME} | Ebmaj7 Eb7`,
      parts: { drums: 'brushes brushes brushes brushes brushes brushes brushes brushfill', bass: 'two', sax: 'rest', keys: 'ballad' },
      melody: { by: 'keys', notes: `-/1 G5/.5 Bb5/.5 D5/1.5 Eb5/.5 | F5/.5 Ab5/.5 C5/1 B4/.5 D5/.5 F5/.5 Ab5/.5 | G5/1.5 Eb5/.5 D5/.25 Eb5/.25 D5/.5 C5/1 | -/.5 B4/.5 Eb5/.5 F5/.5 Ab5/1 F5/.5 Eb5/.5 |
        D5/1 F5/.5 Bb5/.5 A5/1 Gb5/.5 Eb5/.5 | C5/.5 Eb5/.5 Ab5/.5 G5/1.5 -/1 | -/.5 F5/.5 Eb5/.5 C5/.5 D5/.5 F5/.5 Ab4/.5 C5/.5 | Bb4/2 -/.5 Bb4/.5 Db5/.5 Eb5/.5` },
    },
    back: {
      name: 'Return', chords: BRIDGE,
      parts: { drums: 'softride softride softride softride softride softride ballad brushfill', bass: 'two two two two walk walk walk two', sax: 'rest', keys: 'ballad' },
      melody: { by: 'sax', notes: `-/.5 Eb4/.5 Ab4/.5 C5/.5 Eb5/2 | Db5/.5 B4/1 Ab4/.5 F4/1 -/1 | -/.5 D4/.5 G4/.5 Bb4/.5 D5/2 | Bb4/1 G4/.5 E4/.5 G4/.5 Bb4/.5 E4/.5 -/.5 |
        -/.5 F4/.5 Ab4/.5 C5/.5 Eb5/1.5 D5/.5 | C5/1 Eb5/.5 C5/.5 A4/1 F#4/.5 -/.5 | G4/.5 Bb4/.5 D5/.5 Bb4/.5 E5/1.5 D5/.5 | C5/1 Ab4/.5 F4/.5 D4/1 -/1` },
    },
    last: {
      name: 'Home', chords: `${THEME} | Gm7 C7b9`,          // not home yet: one more turn before the end
      parts: { drums: 'ballad', bass: 'two two two two long two two long', sax: 'rest', keys: 'ballad' },
      melody: { by: 'sax', notes: `-/1 Bb3/.5 C4/.5 G4/2 | F4/1.5 Eb4/.5 D4/1 B3/.5 -/.5 | C4/2.5 Eb4/.5 G4/.5 Bb4/.5 | B4/2 Bb4/.5 Ab4/.5 F4/.5 -/.5 |
        G4/1.5 Bb4/.5 C5/2 | Ab4/2 -/.5 C5/.5 Bb4/.5 Ab4/.5 | F4/1.5 G4/.5 D4/1 F4/1 | G4/2 E4/1 -/1` },
    },
    ending: {
      name: 'Ending', chords: 'Fm7 | Bb7sus4 Bb7 | Ebmaj7 Abm6 | Ebmaj7 | Eb6',
      parts: { drums: 'ballad ballad ballad ballad hush', bass: 'long', sax: 'rest', keys: 'ballad ballad ballad ballad end' },
      melody: { by: 'sax', notes: '-/.5 C4/.5 Eb4/.5 Ab4/.5 C5/2 | Bb4/1.5 Ab4/.5 F4/1 D4/.5 -/.5 | G4/2 B4/1 Ab4/.5 -/.5 | Bb3/.5 C4/.5 G4/3 | ~/1 -/3' },
    },
  },
};
