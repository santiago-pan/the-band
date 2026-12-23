import { arrange, PLAYERS } from './song.js';
import { Engine } from './engine.js';
import { createStage } from './stage.js';
import { encodeWav } from './core.js';
import { SONGS, last, remember, download } from './shelf.js';
import { POSTERS } from './posters.js';

const NAMES = { keys: 'Piano', bass: 'Bass', drums: 'Drums', sax: 'Sax', crowd: 'Crowd' };
const $ = (id) => document.getElementById(id);
const ICONS = { play: 'M8 5l11 7-11 7z', pause: 'M6 5h4v14H6zM14 5h4v14h-4z' };
const SAVE = 'Save audio';
const say = (text) => { $('status').textContent = text; };

const asked = () => { const id = location.pathname.slice(1); return Object.hasOwn(SONGS, id) ? id : null; };   // /paper-boats
let now = asked() ?? last(), song = SONGS[now], line = arrange(song), chips = [];
const engine = new Engine(line), { load, draw } = createStage();
load(line);

/** Put another song in front of the band. */
function put(id) {
  if (engine.playing) stop();
  now = id; song = SONGS[id]; line = arrange(song);
  remember(id);
  engine.load(line);
  load(line);
  show();
}

function show() {
  $('title').textContent = song.title;
  document.title = `${song.title} - The Band`;
  $('save-audio').textContent = SAVE;
  for (const poster of $('posters').querySelectorAll('a')) if (poster.dataset.song === now) poster.setAttribute('aria-current', 'true'); else poster.removeAttribute('aria-current');
  const row = $('posters'), item = row.querySelector('[aria-current]').parentElement;
  row.scrollLeft = item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2;      // on a phone, keep the song on stage in view
  chips = line.sections.map((s) => {
    const button = document.createElement('button');
    button.type = 'button'; button.textContent = s.name; button.style.flex = `${s.bars} 1 0`;
    button.addEventListener('click', () => start(s.start));
    return { ...s, button };
  });
  $('sections').replaceChildren(...chips.map((s) => s.button));
  paint();
}

const muters = [...PLAYERS, 'crowd'].map((who) => {
  const button = document.createElement('button'), name = document.createElement('b'), state = document.createElement('span');
  button.type = 'button'; name.textContent = NAMES[who];
  button.append(name, state);
  button.addEventListener('click', () => mute(who));
  $('players').append(button);
  const refresh = () => { button.setAttribute('aria-pressed', String(!engine.muted[who])); state.textContent = who === 'crowd' ? (engine.muted[who] ? 'Away' : 'Here') : engine.muted[who] ? 'Muted' : 'Playing'; };
  refresh();
  return refresh;
});
function mute(who) {
  engine.mute(who, !engine.muted[who]);
  muters.forEach((refresh) => refresh());
  paint();
}

function paint() {
  const beat = engine.beat(), { playing } = engine;
  draw(beat, { playing, muted: engine.muted });
  const chord = playing ? line.chords.findLast((c) => c.t <= beat)?.name ?? '' : '';
  if ($('chord').textContent !== chord) $('chord').textContent = chord;
  const here = beat > 0 || playing ? line.sections.find((s) => beat < s.end)?.id : null;
  for (const s of chips) {
    s.button.style.setProperty('--done', `${(Math.max(0, Math.min(1, (beat - s.start) / (s.end - s.start))) * 100).toFixed(1)}%`);
    if (s.id === here) s.button.setAttribute('aria-current', 'true'); else s.button.removeAttribute('aria-current');
  }
}

let frame = 0, starting = null;
function loop() {
  if (engine.beat() >= line.end) { engine.finished(); return; }
  paint();
  frame = requestAnimationFrame(loop);
}

engine.finished = () => { stop(0.5, true); engine.from = engine.top; paint(); };      // the band stops, the audience claps on

function showButton(playing) {
  $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play');
  $('play-icon').setAttribute('d', playing ? ICONS.pause : ICONS.play);
}

async function start(beat) {
  cancelAnimationFrame(frame);
  const button = $('play'), turn = starting = {}, wait = setTimeout(() => { if (starting === turn) say('The band is getting ready'); }, 700);
  button.setAttribute('aria-busy', 'true');
  try {
    await engine.play(beat);
    if (starting === turn) say('');
  } catch (error) {
    console.error(error);
    say('This browser could not start the sound.');
  }
  clearTimeout(wait);
  if (starting !== turn) return;                         // another start took over
  button.removeAttribute('aria-busy');
  cancelAnimationFrame(frame);
  showButton(engine.playing);
  if (engine.playing) loop();
}

function stop(fade, clapping) {
  cancelAnimationFrame(frame);
  engine.pause(fade, clapping);
  showButton(false);
  paint();
}

$('play').addEventListener('click', () => (engine.playing ? stop() : start(engine.from)));
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || e.target.closest?.('button')) return;
  e.preventDefault();
  $('play').click();
});

// ---- the posters ----

$('posters').append(...Object.entries(SONGS).map(([id, { title, kind }]) => {
  const { paper, print, art } = POSTERS[id], item = document.createElement('li'), poster = document.createElement('a');
  poster.href = `/${id}`; poster.dataset.song = id; poster.style.background = paper; poster.style.color = print;
  poster.innerHTML = `<svg viewBox="0 0 200 170" aria-hidden="true">${art}</svg><b></b><span></span><i>On stage</i>`;
  poster.querySelector('b').textContent = title; poster.querySelector('span').textContent = kind;
  poster.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // open it in a new tab, as any link
    e.preventDefault();
    if (asked() !== id) history.pushState(null, '', `/${id}`);
    if (id !== now) put(id);
    if (!engine.playing) start(engine.from);
  });
  item.append(poster);
  return item;
}));
$('posters').style.setProperty('--n', Object.keys(SONGS).length);
setTimeout(() => $('posters').getAnimations({ subtree: true }).forEach((drop) => drop.finish()), 1500);   // a page that is not being drawn never finishes the drop
addEventListener('popstate', () => { const id = asked(); if (id && id !== now) put(id); });

$('save-audio').addEventListener('click', async () => {
  const button = $('save-audio'), { title } = song;
  button.disabled = true; button.textContent = 'Recording';
  try {
    const sound = await engine.render();
    download(`${title}.wav`, 'audio/wav', encodeWav(sound.getChannelData(0), sound.getChannelData(1)));
    button.textContent = song.title === title ? 'Saved' : SAVE;
  } catch (error) { console.error(error); button.textContent = 'Try again'; }
  button.disabled = false;
});

show();
engine.prepare().catch(() => {});   // get the sounds ready while the visitor looks around; Play tries again if this fails
