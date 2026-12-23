// An original bossa nova in D, written for this quartet. The tune rocks between two chords a half
// step apart, D and E flat, and carries the same little phrase up and down with them.
// The format is explained in ink-after-midnight.js.
const ROCK = 'Dmaj7 | Dmaj7 | Ebmaj7 | Ebmaj7 | Em7 | A7';
const BRIDGE = 'Gmaj7 | Gm6 | F#m7 | B7b9 | Em7 | Gm6 | F#m7 Fdim7 | Em7 A7';
const HIGH = `B4/.5 D5/2.5 -/.5 D5/.5 | E5/1.5 D5/.5 Bb4/1.5 -/.5 | A4/.5 C#5/2.5 -/.5 C#5/.5 | D#5/1.5 B4/.5 A4/1.5 -/.5 |
  G4/.5 B4/1 D5/1.5 B4/.5 G4/.5 | Bb4/1.5 D5/.5 E5/1.5 -/.5 | C#5/1.5 A4/.5 B4/1 Ab4/1 | G4/1 B4/1 C#5/1 -/1`;

export default {
  title: 'Paper Boats',
  kind: 'Bossa nova',
  key: 'D',
  bpm: 132,
  swing: 0.5,
  count: { by: 'sticks', beats: 'x x x x', vel: 0.5 },
  form: ['intro', 'theme', 'bridge', 'home', 'piano', 'sax', 'back', 'last', 'ending'],
  sections: {
    intro: {
      name: 'Intro', chords: 'Dmaj7 | Ebmaj7 | Dmaj7 | Ebmaj7',
      parts: { drums: 'rest rest clave', bass: 'latin', sax: 'rest', keys: 'bossa' },
    },
    theme: {
      name: 'Theme', chords: `${ROCK} | F#m7 B7b9 | Em7 A7 | ${ROCK} | Dmaj7 | Am7 D7`,
      parts: { drums: 'clave', bass: 'latin', sax: 'rest', keys: 'bossa' },
      melody: { by: 'sax', notes: `A4/1.5 F#4/.5 -/.5 A4/.5 F#4/.5 E4/.5 | F#4/2.5 -/1.5 | Bb4/1.5 G4/.5 -/.5 Bb4/.5 G4/.5 F4/.5 | G4/2.5 -/.5 G4/.5 A4/.5 |
        B4/1.5 G4/.5 -/.5 B4/.5 D5/.5 B4/.5 | C#5/1.5 A4/.5 -/.5 G4/.5 A4/.5 E4/.5 | F#4/1.5 A4/.5 -/.5 D#4/.5 F#4/.5 A4/.5 | G4/1.5 F#4/.5 E4/1 -/1 |
        A4/1.5 F#4/.5 -/.5 A4/.5 B4/.5 C#5/.5 | D5/2 C#5/.5 A4/.5 -/1 | D5/1.5 Bb4/.5 -/.5 Bb4/.5 G4/.5 F4/.5 | G4/2.5 -/.5 G4/.5 A4/.5 |
        B4/1.5 D5/.5 -/.5 D5/.5 C#5/.5 B4/.5 | A4/1.5 G4/.5 -/.5 E4/.5 F#4/.5 G4/.5 | A4/.5 F#4/3 -/.5 | -/1.5 E4/.5 F#4/.5 A4/.5 C5/.5 D5/.5` },
    },
    bridge: {
      name: 'Bridge', chords: BRIDGE,
      parts: { drums: 'claveride', bass: 'latin', sax: 'rest', keys: 'bossa' },
      melody: { by: 'sax', notes: HIGH },
    },
    home: {
      name: 'Home', chords: `${ROCK} | Dmaj7 | Em7 A7`, fill: true,
      parts: { drums: 'clave', bass: 'latin', sax: 'rest', keys: 'bossa' },
      melody: { by: 'sax', notes: `A4/1.5 F#4/.5 -/.5 A4/.5 F#4/.5 E4/.5 | F#4/2.5 -/1.5 | Bb4/1.5 G4/.5 -/.5 Bb4/.5 G4/.5 F4/.5 | G4/2.5 -/.5 G4/.5 A4/.5 |
        B4/1.5 D5/.5 -/.5 C#5/.5 B4/.5 G4/.5 | A4/1.5 E4/.5 -/.5 G4/.5 F#4/.5 E4/.5 | F#4/3.5 -/.5 | -/4` },
    },
    piano: {
      name: 'Piano solo', applause: true, chords: `${ROCK} | F#m7 B7b9 | Em7 A7 | ${ROCK} | Dmaj7 | Em7 A7`,
      parts: { drums: 'clave', bass: 'latin', sax: 'rest', keys: 'bossa' },
      melody: { by: 'keys', notes: `-/.5 F#5/.5 A5/.5 F#5/.5 E5/.5 D5/.5 A4/1 | -/.5 A4/.5 D5/.5 E5/.5 F#5/1.5 -/.5 | -/.5 G5/.5 Bb5/.5 G5/.5 F5/.5 D5/.5 Bb4/1 | -/.5 Bb4/.5 D5/.5 F5/.5 G5/1.5 -/.5 |
        B5/1 G5/.5 E5/.5 -/.5 D5/.5 E5/.5 G5/.5 | F#5/.5 E5/.5 C#5/.5 A4/1.5 C#5/.5 E5/.5 | A5/1.5 F#5/.5 D#5/.5 F#5/.5 A5/.5 B5/.5 | G5/1.5 E5/.5 C#5/1 -/1 |
        A5/1 F#5/.5 A5/1 F#5/.5 E5/.5 D5/.5 | C#5/.5 D5/.5 F#5/.5 A5/1.5 -/1 | Bb5/1 G5/.5 Bb5/1 G5/.5 F5/.5 Eb5/.5 | D5/.5 F5/.5 G5/.5 Bb5/1.5 -/1 |
        B5/.5 A5/.5 G5/.5 E5/.5 D5/.5 B4/.5 D5/.5 E5/.5 | G5/1.5 E5/.5 C#5/.5 E5/.5 B4/.5 C#5/.5 | D5/.5 F#5/.5 A5/3 | -/1 G5/.5 F#5/.5 E5/1 -/1` },
    },
    sax: {
      name: 'Sax solo', applause: true, chords: `${ROCK} | F#m7 B7b9 | Em7 A7`,
      parts: { drums: 'claveride', bass: 'latin', sax: 'rest', keys: 'bossa' },
      melody: { by: 'sax', notes: `-/.5 D4/.5 F#4/.5 A4/.5 C#5/1 B4/.5 A4/.5 | F#4/1.5 E4/.5 F#4/.5 A4/.5 -/1 | -/.5 Eb4/.5 G4/.5 Bb4/.5 D5/1 C5/.5 Bb4/.5 | G4/1.5 F4/.5 G4/.5 Bb4/.5 -/1 |
        B4/.5 D5/.5 E5/1 D5/.5 B4/.5 G4/.5 E4/.5 | C#4/.5 E4/.5 G4/.5 B4/1.5 -/1 | A4/.5 C#5/.5 E5/.5 C#5/.5 D#5/1 C5/.5 A4/.5 | B4/1.5 G4/.5 A4/.5 G4/.5 E4/.5 -/.5` },
    },
    back: {
      name: 'Bridge again', chords: BRIDGE, fill: true,
      parts: { drums: 'claveride', bass: 'latin', sax: 'rest', keys: 'bossa' },
      melody: { by: 'sax', notes: HIGH },
    },
    last: {
      name: 'Last theme', chords: `${ROCK} | Dmaj7 | Dmaj7`,
      parts: { drums: 'clave', bass: 'latin', sax: 'rest', keys: 'bossa' },
      melody: { by: 'sax', notes: `A4/1.5 F#4/.5 -/.5 A4/.5 B4/.5 C#5/.5 | D5/2 C#5/.5 A4/.5 -/1 | D5/1.5 Bb4/.5 -/.5 Bb4/.5 G4/.5 F4/.5 | G4/2.5 -/.5 G4/.5 A4/.5 |
        B4/1.5 D5/.5 -/.5 D5/.5 C#5/.5 B4/.5 | A4/1.5 G4/.5 -/.5 E4/.5 F#4/.5 G4/.5 | A4/.5 F#4/3 -/.5 | -/2.5 A4/.5 F#4/.5 E4/.5` },
    },
    ending: {
      name: 'Ending', chords: 'Dmaj7 | Ebmaj7 | Dmaj7 | Ebmaj7 | Dmaj7 | D6',        // the boats rock, then drift off
      parts: { drums: 'clave clave clave clave clave ring', bass: 'latin latin latin latin latin end', sax: 'rest', keys: 'bossa bossa bossa bossa bossa end' },
      melody: { by: 'sax', notes: `F#4/2 -/.5 A4/.5 F#4/.5 E4/.5 | G4/2 -/.5 Bb4/.5 G4/.5 F4/.5 | F#4/2 -/.5 A4/.5 F#4/.5 E4/.5 | G4/2 -/.5 Bb4/.5 D5/1 |
        C#5/1 A4/1 F#4/1 E4/1 | F#4/3 -/1` },
    },
  },
};
