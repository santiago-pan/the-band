// The band's first tune, now played by the quartet. The format is explained in ink-after-midnight.js.
const VERSE = 'Am7 | Fmaj7 | Dm7 | E7 | Am7 | Fmaj7 | Bm7b5 E7 | Am7';

export default {
  title: 'Scissors and Glue',
  kind: 'Minor swing',
  key: 'Am',
  bpm: 116,
  swing: 0.62,
  count: { by: 'sticks', beats: 'x x x x', vel: 0.55 },
  form: ['intro', 'verse', 'sax', 'bridge', 'last', 'outro'],
  sections: {
    intro: {
      name: 'Intro', chords: 'Am7 | Fmaj7 | Bm7b5 | E7',
      parts: { drums: 'ballad ballad brushes', bass: 'pedal pedal two walk', sax: 'rest', keys: 'pads' },
    },
    verse: {
      name: 'Verse', chords: VERSE, fill: true,
      parts: { drums: 'brushes', bass: 'two', sax: 'rest', keys: 'left' },
      melody: { by: 'keys', notes: `E5/1 C5/.5 D5/1 C5/.5 A4/1 | A4/.5 C5/.5 E5/1.5 D5/.5 C5/1 | F5/1 D5/.5 E5/1 D5/.5 A4/1 | B4/1.5 D5/.5 G#4/2 |
        E5/1 C5/.5 D5/1 C5/.5 A4/1 | A4/.5 C5/.5 E5/1.5 G5/.5 E5/1 | F5/1 D5/1 G#4/1 B4/1 | A4/2.5 -/1.5` },
    },
    sax: {
      name: 'Sax solo', applause: true, chords: VERSE, crash: true, fill: true,
      parts: { drums: 'swing', bass: 'walk', sax: 'rest', keys: 'comp' },
      melody: { by: 'sax', octave: -1, notes: `E4/.5 A4/1 G4/.5 E4/1 C4/1 | A4/.5 C5/.5 E5/1 D5/.5 C5/.5 A4/1 | D4/.5 F4/.5 A4/1.5 F4/.5 D4/1 | E4/1 D4/.5 B4/.5 G#4/2 |
        A4/1.5 G4/.5 E4/.5 G4/.5 A4/1 | C5/1 A4/.5 G4/.5 E4/1 C5/1 | D5/.5 F4/.5 A4/1 G#4/.5 F4/.5 D4/.5 B4/.5 | A4/3 -/1` },
    },
    bridge: {
      name: 'Bridge', chords: 'Dm7 | G7 | Cmaj7 | Am7 | Dm7 | G7 | E7 | E7', fill: true,
      parts: { drums: 'latin latin latin latin swing', bass: 'latin latin latin latin walk', sax: 'riff', keys: 'left' },
      melody: { by: 'keys', notes: `F5/2 E5/.5 D5/1.5 | B4/1 D5/1 F5/2 | E5/2 D5/.5 C5/1.5 | A4/1 C5/1 E5/2 |
        A5/1.5 G5/.5 F5/1 D5/1 | G5/1.5 F5/.5 D5/1 B4/1 | E5/1 D5/.5 C5/.5 B4/1 G#4/1 | B4/3 -/1` },
    },
    last: {
      name: 'Last verse', chords: VERSE, crash: true, fill: true,
      parts: { drums: 'shout shout swing', bass: 'walk', sax: 'rest', keys: 'comp' },
      melody: { by: 'sax', octave: -1, notes: `E5/1 C5/.5 D5/1 C5/.5 A4/1 | A4/.5 C5/.5 E5/1 D5/.5 C5/.5 A4/1 | D5/.5 C5/.5 A4/1.5 F4/.5 D4/1 | E4/1 D5/.5 B4/.5 G#4/2 |
        E5/1 C5/.5 D5/1 C5/.5 A4/1 | A4/.5 C5/.5 E5/1.5 D5/.5 C5/1 | D5/.5 C5/.5 B4/1 A4/.5 G#4/.5 B4/1 | A4/3 -/1` },
    },
    outro: {
      name: 'Outro', chords: 'Am7 | Fmaj7 | Bm7b5 E7 | Am6',
      parts: { drums: 'brushes brushes ballad end', bass: 'two two long end', sax: 'rest', keys: 'comp comp pads end' },
      melody: { by: 'sax', octave: -1, notes: 'E5/1 C5/.5 D5/1 C5/.5 A4/1 | A4/.5 C5/.5 E5/2 C5/1 | D5/1 C5/1 B4/1 G#4/1 | A4/3.5 -/.5' },
    },
  },
};
