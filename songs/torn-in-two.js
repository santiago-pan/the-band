// An original soul song in C minor, written for this quartet, in the manner of the sixties: a pounding piano, a
// tambourine and a heavy backbeat. The sax is the singer: it stays low, says more than it sings, and with
// `behind` it lands every word a little late. The format is explained in ink-after-midnight.js.
const VERSE = 'Cm | Cm | Fm7 | Fm7 | Dm7b5 | G7 | Cm | G7';
const CHORUS = 'Ab | Eb | Fm | Cm | Ab | Eb | Dm7b5 | G7';
const WORDS = `-/.5 G3/.5 C4/.5 Eb4/1 D4/.5 C4/1 | -/1 Eb4/.5 D4/.5 C4/.5 Bb3/.5 G3/1 | -/.5 Ab3/.5 C4/.5 F4/1 Eb4/.5 C4/1 | -/1 G4/.5 F4/.5 Eb4/.5 C4/1 -/.5 |
  -/.5 D4/.5 F4/.5 Ab4/1.5 G4/.5 F4/.5 | F4/.5 D4/.5 B3/1 -/1 G3/.5 B3/.5 | C4/2.5 Eb4/.5 D4/.5 C4/.5 | B3/1.5 -/2.5`;
const PLEA = `Eb5/1.5 C5/.5 Ab4/1 C5/1 | Bb4/2 G4/.5 Bb4/.5 -/1 | C5/1 Ab4/.5 F4/1 G4/.5 Ab4/1 | G4/2.5 -/1.5 |
  Eb5/1.5 C5/.5 Ab4/1 Eb5/1 | D5/.5 Bb4/1.5 G4/1 -/1 | F4/.5 Ab4/.5 C5/1 Bb4/.5 Ab4/.5 F4/1 | G4/.5 B4/1 D5/1 -/1.5`;
const chorus = { chords: CHORUS, crash: true, parts: { drums: 'soultamb soultamb soultamb soultamb soultamb soultamb soultamb soulfill', bass: 'soul', sax: 'rest', keys: 'pound' }, melody: { by: 'sax', notes: PLEA } };

export default {
  title: 'Torn in Two',
  kind: 'Soul song',
  key: 'Cm',
  bpm: 112,
  swing: 0.57,
  count: { by: 'sticks', beats: 'x x x x', vel: 0.65 },
  behind: 0.025,
  form: ['intro', 'verse', 'chorus', 'second', 'again', 'bridge', 'piano', 'sax', 'last', 'ending'],
  sections: {
    intro: { name: 'Intro', chords: 'Cm | Fm | Cm | G7', parts: { drums: 'heartbeat heartbeat heartbeat soulfill', bass: 'rest rest soul', sax: 'rest', keys: 'pound' } },
    verse: { name: 'Verse', chords: VERSE, parts: { drums: 'soul soul soul soul soul soul soul soulfill', bass: 'soul', sax: 'rest', keys: 'chank' }, melody: { by: 'sax', notes: WORDS } },
    chorus: { name: 'Chorus', ...chorus },
    second: {
      name: 'Verse 2', chords: VERSE, parts: { drums: 'soul soul soul soul soul soul soul soulfill', bass: 'soul', sax: 'rest', keys: 'chank chank chank chank pound pound pound' },
      melody: { by: 'sax', notes: `-/.5 G3/.5 C4/.5 Eb4/1 F4/.5 Eb4/1 | -/1 G4/.5 F4/.5 Eb4/.5 C4/.5 Bb3/1 | -/.5 Ab3/.5 C4/.5 F4/1 G4/.5 Ab4/1 | -/1 C5/.5 Ab4/.5 F4/.5 Eb4/1 -/.5 |
        -/.5 D4/.5 F4/.5 Ab4/1.5 G4/.5 F4/.5 | F4/.5 D4/.5 B3/1 -/1 G4/.5 F4/.5 | Eb4/2.5 D4/.5 C4/1 | B3/.5 D4/.5 G4/1.5 -/1.5` },
    },
    again: { name: 'Chorus 2', ...chorus },
    bridge: {
      name: 'Bridge', chords: 'Fm7 | Bb7 | Ebmaj7 | Abmaj7 | Dm7b5 | G7 | Cm | G7',        // the beat drops to a heartbeat, and the piano only holds on
      parts: { drums: 'heartbeat heartbeat heartbeat heartbeat heartbeat heartbeat heartbeat soulfill', bass: 'long long long long long long soul', sax: 'rest', keys: 'pads pads pads pads pads pads pound' },
      melody: { by: 'sax', notes: `-/1 C5/1 Ab4/.5 G4/.5 F4/1 | D4/.5 F4/.5 Ab4/2 -/1 | -/1 Bb4/1 G4/.5 F4/.5 Eb4/1 | C4/.5 Eb4/.5 G4/2 -/1 |
        -/.5 Ab4/.5 Ab4/.5 Ab4/.5 G4/.5 F4/.5 D4/1 | B3/.5 D4/.5 F4/1 Ab4/1 G4/.5 F4/.5 | Eb4/3 -/1 | D4/.5 G4/.5 B4/1.5 -/1.5` },
    },
    piano: {
      name: 'Piano solo', applause: true, crash: true, chords: VERSE, parts: { drums: 'soul soul soul soul soul soul soul soulfill', bass: 'soul', sax: 'rest', keys: 'pound' },
      melody: { by: 'keys', notes: `-/.5 G5/.5 Gb5/.5 F5/.5 Eb5/.5 C5/.5 Eb5/1 | G5/1 Bb5/.5 G5/.5 C5/1 -/1 | -/.5 Ab5/.5 G5/.5 F5/.5 Eb5/.5 C5/.5 F5/1 | Ab5/.5 G5/.5 Eb5/.5 F5/1.5 -/1 |
        D5/.5 F5/.5 Ab5/1 F5/.5 D5/.5 C5/1 | B4/.5 D5/.5 F5/.5 Ab5/.5 G5/.5 F5/.5 D5/1 | Eb5/.5 G5/.5 C5/.5 Eb5/.5 G5/1 F5/.5 Eb5/.5 | D5/.5 B4/.5 G5/1.5 -/1.5` },
    },
    sax: {
      name: 'Sax solo', applause: true, chords: VERSE, parts: { drums: 'soultamb soultamb soultamb soultamb soultamb soultamb soultamb soulfill', bass: 'soul', sax: 'rest', keys: 'chank' },
      melody: { by: 'sax', notes: `G4/.5 Bb4/.5 C5/1.5 Bb4/.5 G4/.5 F4/.5 | Eb4/.5 F4/.5 Gb4/.5 F4/.5 Eb4/.5 C4/1 -/.5 | Ab4/.5 C5/.5 Eb5/1.5 C5/.5 Ab4/.5 F4/.5 | G4/.5 Ab4/.5 F4/.5 Eb4/.5 C4/1 -/1 |
        -/.5 F4/.5 Ab4/.5 C5/.5 D5/1 C5/.5 Ab4/.5 | B4/.5 D5/.5 F4/.5 Ab4/.5 G4/1 F4/.5 D4/.5 | Eb4/.5 G4/.5 C5/2 -/1 | B4/.5 C5/.5 D5/1.5 -/1.5` },
    },
    last: { name: 'Last chorus', ...chorus },
    ending: {
      name: 'Ending', chords: 'Fm7 | G7 | Fm7 | G7 | Cm | Cm | Cm',
      parts: { drums: 'soultamb soultamb heartbeat heartbeat ring rest', bass: 'soul soul long long lastlong rest', sax: 'rest', keys: 'pound pound pads pads lastlong rest' },
      melody: { by: 'sax', notes: `-/.5 C5/.5 Ab4/.5 F4/.5 Eb4/.5 C4/1 -/.5 | B3/.5 D4/.5 F4/1 D4/.5 B3/.5 -/1 | -/.5 C5/.5 Ab4/.5 F4/.5 G4/1 Ab4/1 | G4/2 F4/.5 D4/.5 B3/1 | C4/4 | ~/2 -/2 | -/4` },
    },
  },
};
