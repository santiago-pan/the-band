// An original rock song in E minor, written for this quartet: straight eighths and a hard backbeat. Bass and
// piano share one riff, and before every chorus the whole band counts it out like the game: rock, paper,
// scissors, and on four everybody throws. The format is explained in ink-after-midnight.js.
const VERSE = 'Em | Em | Em | Em | Am | Am | C | B7';
const TALK = `-/1 B3/.5 D4/.5 E4/1.5 -/.5 | -/1 G4/.5 E4/.5 D4/.5 E4/1 -/.5 | -/1 B3/.5 D4/.5 E4/1 G4/1 | A4/.5 G4/.5 E4/1 D4/.5 B3/1 -/.5 |
  -/1 E4/.5 G4/.5 A4/1.5 -/.5 | C5/.5 A4/.5 G4/.5 E4/1 G4/.5 A4/.5 -/.5 | G4/1.5 E4/.5 C5/1.5 -/.5 | B4/.5 -/.5 A4/.5 -/.5 F#4/.5 -/.5 B4/1`;
const CHORUS = 'G | D | Em | C | G | D | C | D';
const SHOUT = `B4/1.5 A4/.5 G4/1 B4/1 | A4/2.5 -/.5 F#4/.5 G4/.5 | G4/1 B4/1 E5/2 | D5/.5 C5/.5 G4/2 -/1 |
  B4/1.5 A4/.5 G4/1 D5/1 | D5/.5 A4/2 -/.5 A4/.5 B4/.5 | C5/1 E5/1 D5/.5 C5/.5 B4/.5 A4/.5 | A4/.5 B4/.5 D5/2 -/1`;
const RIFF = 'E4/.5 E4/.5 -/.5 G4/.5 A4/1 G4/.5 E4/.5 | E4/.5 E4/.5 -/.5 D5/.5 E5/1 D5/.5 B4/.5';
const verse = { chords: VERSE, crash: true, parts: { drums: 'rock rock rock rock rock rock rock throw', bass: 'riff riff riff riff riff riff drive throw', sax: 'rest', keys: 'lowriff lowriff lowriff lowriff lowriff lowriff drive throw' }, melody: { by: 'sax', notes: TALK } };
const chorus = { chords: CHORUS, crash: true, parts: { drums: 'rockride rockride rockride rockride rockride rockride rockride rockfill', bass: 'drive', sax: 'rest', keys: 'drive' }, melody: { by: 'sax', notes: SHOUT } };

export default {
  title: 'Rock Paper Scissors',
  kind: 'Rock song',
  key: 'Em',
  bpm: 136,
  swing: 0.5,
  count: { by: 'sticks', beats: 'x - x - x x x x', vel: 0.85 },
  form: ['intro', 'verse', 'chorus', 'second', 'shout', 'piano', 'sax', 'drums', 'last', 'ending'],
  sections: {
    intro: {
      name: 'Intro', chords: 'Em | Em | Em | Em | Em | Em | Em | Em',       // bass and piano show the riff, then everybody joins
      parts: { drums: 'stomps stomps stomps rockfill rockcrash rock rock rockfill', bass: 'riff', sax: 'rest', keys: 'riff' },
      melody: { by: 'sax', notes: `-/4 | -/4 | -/4 | -/4 | ${RIFF} | ${RIFF}` },
    },
    verse: { name: 'Verse', ...verse },
    chorus: { name: 'Chorus', ...chorus },
    second: {
      name: 'Verse 2', chords: `Em | Em | ${VERSE}`, crash: true,
      parts: { drums: `rock rockfill rockcrash ${verse.parts.drums.slice(5)}`, bass: `riff riff ${verse.parts.bass}`, sax: 'rest', keys: `riff riff ${verse.parts.keys}` },
      melody: { by: 'sax', notes: `${RIFF} | ${TALK}` },
    },
    shout: { name: 'Chorus 2', ...chorus },
    piano: {
      name: 'Piano solo', applause: true, crash: true, chords: 'E7 | E7 | E7 | E7 | A7 | A7 | E7 | E7 | B7 | A7 | E7 | B7',
      parts: { drums: 'rock rock rock rock rock rock rock rock rock rock rock rockfill', bass: 'drive', sax: 'rest', keys: 'boogie' },
      melody: { by: 'keys', notes: `-/.5 G5/.5 G#5/.5 B5/.5 G#5/.5 E5/.5 B4/1 | D5/.5 E5/.5 G#5/.5 E5/.5 B5/1 -/1 | B5/.5 B5/.5 B5/.5 B5/.5 A5/.5 G#5/.5 E5/1 | G5/.5 G#5/.5 E5/.5 D5/.5 E5/1 -/1 |
        C#5/.5 E5/.5 G5/.5 A5/.5 G5/.5 E5/.5 C#5/1 | E5/.5 G5/.5 A5/1 G5/.5 E5/.5 -/1 | B5/.5 G#5/.5 E5/.5 B5/.5 G#5/.5 E5/.5 B5/.5 G#5/.5 | E5/.5 D5/.5 B4/1 E5/1 -/1 |
        D#5/.5 F#5/.5 A5/.5 F#5/.5 B5/1 A5/.5 F#5/.5 | E5/.5 G5/.5 A5/.5 G5/.5 C#5/1 E5/.5 G5/.5 | G#5/.5 B5/.5 G#5/.5 E5/.5 D5/.5 E5/.5 G#5/1 | F#5/.5 A5/.5 B5/1.5 -/1.5` },
    },
    sax: {
      name: 'Sax solo', applause: true, crash: true, chords: 'Em | Em | Em | Em | Am | Am | Em | Em | C | D | Em | Em | C | D | B7 | B7',
      parts: { drums: 'rock rock rock rock rock rock rock rockfill rockride rockride rockride rockride rockride rockride rockride throw', bass: 'riff riff riff riff riff riff riff riff drive drive drive drive drive drive drive throw', sax: 'rest', keys: 'lowriff lowriff lowriff lowriff lowriff lowriff lowriff lowriff drive drive drive drive drive drive drive throw' },
      melody: { by: 'sax', notes: `-/.5 B3/.5 D4/.5 E4/.5 G4/1 E4/.5 -/.5 | A4/.5 Bb4/.5 A4/.5 G4/.5 E4/1.5 -/.5 | -/.5 E4/.5 G4/.5 A4/.5 B4/1 D5/.5 B4/.5 | A4/.5 G4/.5 E4/.5 D4/.5 E4/1 -/1 |
        C5/1 A4/.5 G4/.5 A4/1 E4/.5 G4/.5 | A4/.5 C5/.5 D5/.5 C5/.5 E5/1.5 -/.5 | D5/.5 B4/.5 G4/.5 B4/.5 A4/.5 G4/.5 E4/.5 D4/.5 | E4/1.5 G4/.5 B4/1 -/1 |
        C5/.5 E4/.5 G4/.5 C5/.5 E5/1 D5/.5 C5/.5 | A4/.5 D4/.5 F#4/.5 A4/.5 D5/1.5 -/.5 | B4/.5 E5/.5 B4/.5 E5/.5 D5/.5 B4/.5 A4/.5 G4/.5 | B4/2.5 -/1.5 |
        G4/.5 G4/.5 C5/.5 G4/.5 E5/1 C5/1 | A4/.5 A4/.5 D5/.5 A4/.5 F#4/1 A4/1 | B4/.5 D#5/.5 F#4/.5 B4/.5 D#5/1 B4/.5 A4/.5 | B4/.5 -/.5 B4/.5 -/.5 B4/.5 -/.5 D#5/1` },
    },
    drums: { name: 'Drums', chords: 'Em | Em | Em | D', parts: { drums: 'rocksolo rocksolo rocksolo throw', bass: 'rest rest rest throw', sax: 'rest', keys: 'rest rest rest throw' } },
    last: {
      name: 'Last chorus', chords: `${CHORUS} | ${CHORUS}`, crash: true,
      parts: { drums: 'rockride rockride rockride rockride rockride rockride rockride rockfill rockride rockride rockride rockride rockride rockride rockride rockfill', bass: 'drive', sax: 'rest', keys: 'drive' },
      melody: { by: 'sax', notes: `${SHOUT} | ${SHOUT}` },
    },
    ending: {
      name: 'Ending', crash: true, chords: 'Em | Em | Em | B7 | Em | Em | Em',
      parts: { drums: 'rock rock rock throw rockend rest', bass: 'riff riff riff throw lastlong rest', sax: 'rest', keys: 'riff riff riff throw rockend rest' },
      melody: { by: 'sax', notes: `${RIFF} | E4/.5 E4/.5 -/.5 G4/.5 A4/1 G4/.5 E4/.5 | B4/.5 -/.5 A4/.5 -/.5 F#4/.5 -/.5 D#5/1 | E5/4 | ~/2 -/2 | -/4` },
    },
  },
};
