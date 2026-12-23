import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { page } from '../pages.js';
import { SONGS } from '../src/shelf.js';
import { POSTERS } from '../src/posters.js';
import { arrange, parseMelody, PLAYERS } from '../src/song.js';
import { STYLES } from '../src/styles.js';
import { wave } from '../src/sounds.js';

test('every song has a poster, and the band can play all of it', () => {
  assert.deepEqual(Object.keys(POSTERS), Object.keys(SONGS));
  for (const [id, song] of Object.entries(SONGS)) {
    assert.ok(song.title && song.kind && POSTERS[id].art, id);
    const { parts, breaths, spb } = arrange(song);
    for (const [who, low, high] of [['bass', 28, 55], ['keys', 48, 83], ['sax', 44, 76]]) for (const n of parts[who]) assert.ok(n.m >= low && n.m <= high, `${id}: ${who} ${n.m}`);
    for (const b of breaths) assert.ok(b.dur * spb < 9.5, `${id}: a breath of ${(b.dur * spb).toFixed(1)} seconds is too long`);
  }
});

test('the bossa sways over two bars, straight, and nobody picks up a brush', () => {
  const { parts, sections } = arrange(SONGS['paper-boats']), theme = sections.find((s) => s.id === 'theme');
  const clicks = parts.drums.filter((n) => n.k === 'rim' && n.score >= theme.start && n.score < theme.start + 8).map((n) => n.score - theme.start);
  assert.deepEqual(clicks, [0, 1.5, 3, 5, 6.5]);
  assert.ok(parts.drums.filter((n) => n.k === 'hat').every((n) => Math.abs((n.score * 2) % 1) < 1e-6), 'the eighths swing');
  assert.ok(!parts.drums.some((n) => ['tap', 'swish'].includes(n.k)));
});

test('notes can be held over a barline', () => {
  assert.deepEqual(parseMelody('-/3 A4/1 | ~/1.5 -/2.5').notes.map((n) => [n.t, n.len, n.m]), [[3, 2.5, 69]]);
  assert.throws(() => parseMelody('~/4'), /hold/);
});

test('every style works with every other, whoever has the melody', () => {
  const most = Math.max(...PLAYERS.map((who) => Object.keys(STYLES[who]).length));
  for (const by of ['keys', 'sax']) for (let i = 0; i < most; i++) {
    const parts = Object.fromEntries(PLAYERS.map((who) => [who, Object.keys(STYLES[who])[i % Object.keys(STYLES[who]).length]]));
    const line = arrange({ bpm: 180, swing: 0.6, form: ['a'], sections: { a: { name: 'A', chords: 'Am7 D7 | Gmaj7 | Bbsus4 F', parts, melody: { by, notes: 'A4/.25 D4/.75 C5/3 | ~/1 -/3 | D4/4' } } } });
    for (const [who, lane] of [['sax', null], ['bass', null], ['keys', 'm']]) {
      const last = {};
      for (const n of line.parts[who]) { const k = lane ? n[lane] : 0; if (last[k]) assert.ok(last[k].t + last[k].dur + (last[k].ring ?? 0) <= n.t + 0.021, `${who} ${parts[who]} overlaps itself`); last[k] = n; assert.ok(n.dur > 0 && n.t >= 0); }
    }
  }
});

test('the hand with the melody does not also play chords', () => {
  const make = (by) => arrange({ bpm: 100, swing: 0.5, form: ['a'], sections: { a: { name: 'A', chords: 'C | F', parts: { sax: 'long', keys: 'pads' }, melody: { by, notes: 'E4/4 | -/4' } } } });
  const inFirst = (list) => list.filter((n) => n.score < 3.7 && !n.tune);
  assert.equal(inFirst(make('sax').parts.sax).length, 0);
  assert.ok(make('sax').parts.sax.some((n) => n.score >= 4 && !n.tune));
  assert.ok(inFirst(make('keys').parts.keys).some((n) => n.hand === 'left'));
});

test('a mistake in a song says what and where', () => {
  const song = (change) => ({ bpm: 100, swing: 0.5, form: ['a'], sections: { a: { name: 'A', chords: 'C | F', parts: {}, ...change } } });
  assert.throws(() => arrange(song({ chords: 'H7' })), /Unknown chord: H7/);
  assert.throws(() => arrange(song({ parts: { drums: 'constructor' } })), /Unknown drums style/);
  assert.throws(() => arrange(song({ melody: { by: 'sax', notes: 'C4/4' } })), /melody has 1 bars, chords have 2/);
});

test('every song has its own page, with its title and picture for shared links', () => {
  const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [id, { title }] of Object.entries(SONGS)) {
    const html = page(index, id);
    assert.match(id, /^[a-z0-9-]+$/);
    assert.ok(html.includes(`<title>${title} - The Band</title>`) && html.includes(`<link rel="canonical" href="https://theband.pancarneiro.com/${id}">`), id);
    assert.ok(html.includes(`property="og:image" content="https://theband.pancarneiro.com/share/${id}.jpg"`), id);
    assert.ok(existsSync(new URL(`../share/${id}.jpg`, import.meta.url)), `share/${id}.jpg is missing: run node share.js`);
  }
});

test('the audience welcomes the band, and claps after solos and when the song is over', () => {
  for (const [id, song] of Object.entries(SONGS)) {
    const { applause: [welcome, ...applause], top, count, sections, end, spb } = arrange(song), solos = sections.filter((s) => s.plan.applause);
    assert.ok(solos.length, `${id}: nobody gets a hand`);
    assert.equal(welcome.k, 'welcome');
    assert.ok(welcome.t > top && (count - welcome.t) * spb > 3, `${id}: the count cuts off the welcome`);
    assert.deepEqual(applause.map((a) => a.k), [...solos.map(() => 'solo'), 'end']);
    solos.forEach((s, i) => assert.ok(Math.abs(applause[i].t - s.end) * spb < 0.5));
    assert.ok(applause.at(-1).t < end && (end - applause.at(-1).t) * spb < 1);
  }
});

test('every song has an opening: the band settles softly, in key, and is counted in on the beat', () => {
  for (const [id, song] of Object.entries(SONGS)) {
    const { top, count, before, spb, beats, chords, parts } = arrange(song), home = chords.at(-1), counted = before.filter((n) => n.wait !== undefined), settling = before.filter((n) => n.wait === undefined);
    assert.ok(-top * spb > 6 && -top * spb < 10, `${id}: the opening lasts ${(-top * spb).toFixed(1)} s`);
    assert.ok(Number.isInteger(count / beats), `${id}: the count is not a whole number of bars`);
    assert.ok(before.every((n) => n.score >= top && n.score < 0 && n.t < 0));
    assert.ok(counted.every((n) => n.score >= count && Number.isInteger(n.score) && Math.abs(n.t - n.score) * spb < 0.005), `${id}: the count is uneven`);
    assert.equal(counted.length > 0, !!song.count);
    for (const n of settling) {
      assert.ok(n.vel <= 0.6 && (n.t + n.dur) * spb < count * spb, `${id}: somebody is still settling`);
      if (n.m) assert.ok([0, 7].includes((n.m - home.root + 12) % 12) && (n.who === 'bass' ? n.m >= 28 && n.m <= 50 : n.m >= 48 && n.m < 84), `${id}: ${n.who} tries a wrong note`);
    }
    // Whoever counts with a raised hand has time to bring it down.
    if (song.count?.by === 'snap') assert.ok(parts.keys[0].score - counted.at(-1).score >= 1);
  }
  const { title } = SONGS['kite-weather'];
  assert.throws(() => arrange({ ...SONGS['kite-weather'], title, count: { by: 'whistle', beats: 'x x x' } }), /count with: whistle/);
  assert.throws(() => arrange({ ...SONGS['kite-weather'], title, count: { by: 'snap', beats: 'x y x' } }), /Bad count/);
});

test('the sounds of the audience are sound: finite, stereo, never too loud, and the talk loops without a click', () => {
  const steps = {};
  for (const k of ['welcome', 'solo', 'end', 'tables']) {
    const channels = wave('crowd', { k });
    assert.equal(channels.length, 2);
    for (const c of channels) assert.ok(c.every((x) => Number.isFinite(x) && Math.abs(x) < 1.6), k);
    steps[k] = channels.map((c) => [Math.abs(c[0] - c.at(-1)), c.reduce((most, x, i) => (i ? Math.max(most, Math.abs(x - c[i - 1])) : 0), 0)]);
  }
  for (const [seam, biggest] of steps.tables) assert.ok(seam <= biggest);
});

test('the waltz counts in three, and everybody keeps to it', () => {
  const { beats, sections, parts, end } = arrange(SONGS['kite-weather']), theme = sections.find((s) => s.id === 'bridge');
  assert.equal(beats, 3);
  for (const s of sections) assert.equal(s.end - s.start, s.bars * 3);
  const inBar = (who, k) => parts[who].filter((n) => (!k || n.k === k) && n.score >= theme.start && n.score < theme.end - 3).map((n) => (n.score - theme.start) % 3);
  assert.ok(inBar('drums', 'foot').every((t) => Math.abs(t - 1) < 0.01), 'the foot answers on two');
  assert.equal(inBar('bass').filter((t) => t < 0.01).length, theme.bars - 1);
  assert.ok(parts.keys.every((n) => n.score < end));
});

test('the rock song stays straight, hits two and four, and everybody throws together', () => {
  const { sections, parts, spb } = arrange(SONGS['rock-paper-scissors']), verse = sections.find((s) => s.id === 'verse'), from = verse.end - 4;
  const inside = (who, a, b, k) => parts[who].filter((n) => (!k || n.k === k) && n.score >= a && n.score < b).map((n) => n.score - a);
  for (const list of Object.values(parts)) for (const n of list) if (!n.grace) assert.ok(Math.abs((n.score * 4) % 1) < 1e-6 || Math.abs((n.score * 4) % 1) > 1 - 1e-6, 'the eighths swing');
  for (let bar = verse.start; bar < from; bar += 4) assert.deepEqual(inside('drums', bar, bar + 4, 'crack'), [1, 3]);
  for (const who of ['bass', 'sax', 'keys']) assert.deepEqual([...new Set(inside(who, from, verse.end))], [0, 1, 2, 3], `${who} misses the game`);
  for (const beat of [0, 1, 2, 3]) { const hits = Object.values(parts).flat().filter((n) => n.score === from + beat).map((n) => n.t); assert.ok((Math.max(...hits) - Math.min(...hits)) * spb < 0.06, 'the hits are ragged'); }
});

test('the soul singer lands behind the beat, and the band does not wait', () => {
  const { sections, parts, spb } = arrange(SONGS['torn-in-two']), late = (list) => list.reduce((sum, n) => sum + (n.t - n.score) * spb, 0) / list.length;
  assert.ok(late(parts.sax) > 0.035 && late(parts.sax) < 0.06, `the sax is ${late(parts.sax).toFixed(3)} s late`);
  assert.ok(Math.abs(late(parts.drums)) < 0.005);
  const verse = sections.find((s) => s.id === 'verse'), low = parts.sax.filter((n) => n.score >= verse.start && n.score < verse.end);
  assert.ok(Math.max(...low.map((n) => n.m)) <= 68, 'the verse is sung low');
});
