// An original jazz waltz in G, written for this quartet: three beats to the bar. The tune is one small
// figure that climbs a step with every chord, like string being let out, until the wind takes it in the bridge.
// The format is explained in ink-after-midnight.js; `beats: 3` makes it a waltz.
const CLIMB = 'Gmaj7 | Am7 | Bm7 | Am7 | Gmaj7 | Am7 | Bm7 | E7';
const LIFT = 'Am7 | Bm7 | Cmaj7 | Cm6 | Bm7 | E7b9 | Am7 | D7';
const LAND = 'Am7 | D7 | Bm7 | E7b9 | Am7 | D7 | G6 | G6';
const WIND = 'Cmaj7 | Cmaj7 | Cm6 | F7 | Bm7 | Bm7 | Bbm7 | Eb7 | Am7 | Am7 | Cm6 | Cm6 | Bm7 | E7b9 | Am7 | D7';
const FIGURE = `D4/1 G4/.5 B4/1.5 | E4/1 A4/.5 C5/1.5 | F#4/1 B4/.5 D5/1.5 | C5/1 A4/.5 E4/1 -/.5 |
  D4/1 G4/.5 B4/1.5 | E4/1 A4/.5 C5/1.5 | F#4/.5 A4/.5 B4/.5 D5/1.5 | E5/1 D5/.5 B4/1 -/.5`;
const GUST = `B4/2 G4/.5 B4/.5 | E5/2.5 -/.5 | Eb5/1.5 D5/.5 C5/.5 A4/.5 | G4/1 A4/.5 C5/1 -/.5 |
  A4/2 F#4/.5 A4/.5 | D5/2.5 -/.5 | Db5/1.5 C5/.5 Bb4/.5 Ab4/.5 | G4/1 Bb4/.5 Db5/1 -/.5 |
  C5/1 B4/.5 C5/1 E4/.5 | G4/1.5 E4/.5 G4/.5 C5/.5 | Eb5/1 D5/.5 Eb5/1 C5/.5 | A4/1 G4/.5 A4/1 -/.5 |
  D5/1 F#4/.5 A4/1 B4/.5 | D5/1 B4/.5 G#4/1 -/.5 | C5/.5 B4/.5 A4/.5 E4/1 A4/.5 | C5/1 A4/.5 F#4/1 -/.5`;

export default {
  title: 'Kite Weather',
  kind: 'Jazz waltz',
  key: 'G',
  beats: 3,
  bpm: 168,
  swing: 0.62,
  count: { by: 'snap', beats: 'x - - x - -' },
  form: ['intro', 'theme', 'bridge', 'home', 'piano', 'sax', 'back', 'last', 'ending'],
  sections: {
    intro: {
      name: 'Intro', chords: 'Gmaj7 | Am7 | Bm7 | Am7 | Gmaj7 | Am7 | Bm7 | D7',
      parts: { drums: 'rest rest rest rest waltzbrush', bass: 'rest rest rest rest waltz', sax: 'rest', keys: 'waltz' },
    },
    theme: {
      name: 'Theme', chords: `${CLIMB} | ${LIFT}`,
      parts: { drums: 'waltzbrush', bass: 'waltz', sax: 'rest', keys: 'waltz' },
      melody: { by: 'sax', notes: `${FIGURE} |
        C5/1 E5/.5 D5/1 C5/.5 | D5/1.5 B4/.5 A4/.5 F#4/.5 | G4/1 B4/.5 E5/1.5 | Eb5/2 D5/.5 C5/.5 |
        D5/1 B4/.5 F#4/1 -/.5 | G#4/1 B4/.5 D5/1 C5/.5 | C5/1 A4/.5 E4/1 G4/.5 | F#4/2 -/1` },
    },
    bridge: {
      name: 'Bridge', chords: WIND, fill: true,
      parts: { drums: 'waltz', bass: 'waltz waltz waltz waltz waltz waltz waltz waltz waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltz waltzwalk', sax: 'rest', keys: 'waltz' },
      melody: { by: 'sax', notes: GUST },
    },
    home: {
      name: 'Home', chords: `${CLIMB} | ${LAND}`, fill: true,
      parts: { drums: 'waltz', bass: 'waltz waltz waltz waltz waltzwalk waltz', sax: 'rest', keys: 'waltz' },
      melody: { by: 'sax', notes: `${FIGURE} |
        C5/1 E5/.5 D5/1 C5/.5 | B4/1 A4/.5 F#4/1 -/.5 | D5/1 B4/.5 A4/1 F#4/.5 | G#4/1 B4/.5 D5/1 -/.5 |
        C5/1 B4/.5 A4/1 E4/.5 | F#4/1 A4/.5 C5/1 B4/.5 | A4/.5 G4/2.5 | -/3` },
    },
    piano: {
      name: 'Piano solo', applause: true, chords: `${CLIMB} | ${LIFT}`,
      parts: { drums: 'waltz', bass: 'waltzwalk waltzwalk waltz waltzwalk', sax: 'rest', keys: 'waltz' },
      melody: { by: 'keys', notes: `-/.5 D5/.5 F#5/.5 A5/1 F#5/.5 | G5/1 E5/.5 C5/1 -/.5 | -/.5 D5/.5 F#5/.5 A5/1 F#5/.5 | E5/1 G5/.5 C5/1 -/.5 |
        B5/1 A5/.5 F#5/1 D5/.5 | A5/.5 G5/.5 E5/.5 C5/.5 E5/.5 G5/.5 | A5/1 F#5/.5 D5/1 -/.5 | G#5/1 F5/.5 D5/1 B4/.5 |
        C5/.5 E5/.5 G5/.5 B5/1 G5/.5 | A5/.5 F#5/.5 D5/.5 B4/1 -/.5 | E5/.5 G5/.5 B5/1 G5/.5 E5/.5 | Eb5/1 G5/.5 A5/1 -/.5 |
        D5/.5 F#5/.5 A5/.5 F#5/.5 D5/.5 B4/.5 | G#5/1 B5/.5 G#5/1 F5/.5 | E5/1 C5/.5 G5/1 E5/.5 | F#5/1 A5/.5 B5/1 -/.5` },
    },
    sax: {
      name: 'Sax solo', applause: true, chords: `${CLIMB} | ${LIFT}`, crash: true, fill: true,
      parts: { drums: 'waltz', bass: 'waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltz', sax: 'rest', keys: 'waltz' },
      melody: { by: 'sax', notes: `B4/1 D5/.5 B4/.5 A4/.5 F#4/.5 | G4/.5 A4/.5 C5/.5 E5/1 -/.5 | D5/.5 F#4/.5 A4/.5 D5/1 B4/.5 | C5/1 A4/.5 G4/.5 E4/.5 -/.5 |
        -/.5 D4/.5 G4/.5 A4/.5 B4/.5 D5/.5 | E5/1.5 D5/.5 C5/.5 A4/.5 | B4/.5 D5/.5 B4/.5 A4/.5 F#4/.5 D4/.5 | G#4/1 B4/.5 D5/1 -/.5 |
        E5/.5 C5/.5 A4/.5 G4/1 A4/.5 | B4/1 D5/.5 F#4/1 -/.5 | G4/.5 B4/.5 D5/.5 E5/1 D5/.5 | Eb5/1 C5/.5 A4/.5 G4/.5 -/.5 |
        D4/.5 F#4/.5 A4/.5 B4/.5 D5/.5 A4/.5 | G#4/.5 B4/.5 D5/.5 E5/1 D5/.5 | C5/1 B4/.5 A4/1 G4/.5 | F#4/1 A4/.5 C5/1 -/.5` },
    },
    back: {
      name: 'Bridge again', chords: WIND, fill: true,
      parts: { drums: 'waltz', bass: 'waltz waltz waltz waltz waltz waltz waltz waltz waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltzwalk waltz waltzwalk', sax: 'rest', keys: 'waltz' },
      melody: { by: 'sax', notes: GUST },
    },
    last: {
      name: 'Last theme', chords: `${CLIMB} | ${LAND}`, crash: true,
      parts: { drums: 'waltz waltz waltz waltz waltz waltz waltz waltz waltz waltz waltz waltz waltzbrush', bass: 'waltz', sax: 'rest', keys: 'waltz' },
      melody: { by: 'sax', notes: `${FIGURE} |
        C5/1 E5/.5 D5/1 C5/.5 | B4/1 A4/.5 F#4/1 -/.5 | D5/1 B4/.5 A4/1 F#4/.5 | G#4/1 B4/.5 E5/1 -/.5 |
        C5/1 B4/.5 A4/1 E4/.5 | F#4/1 A4/.5 C5/1 B4/.5 | A4/.5 G4/2.5 | -/3` },
    },
    ending: {
      name: 'Ending', chords: 'Gmaj7 | Am7 | Bm7 | Cmaj7 | Cm6 | Cm6 | G6 | G6 | G6',        // one last climb, and the string slips away
      parts: { drums: 'waltzbrush waltzbrush waltzbrush waltzbrush waltzbrush rest ring rest', bass: 'waltz waltz waltz waltz waltz long lastlong rest', sax: 'rest', keys: 'waltz waltz waltz waltz waltzhold waltzhold lastlong rest' },
      melody: { by: 'sax', notes: `D4/1 G4/.5 B4/1.5 | E4/1 A4/.5 C5/1.5 | F#4/1 B4/.5 D5/1.5 | G4/1 B4/.5 E5/1.5 | Eb5/3 | -/.5 D5/.5 C5/.5 A4/1 -/.5 | D5/3 | ~/3 | ~/1 -/2` },
    },
  },
};
