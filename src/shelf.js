// The band's book: every song it can play, in the order the posters hang. To add one, write it in
// songs/ and list it here with a poster in posters.js.
import ink from '../songs/ink-after-midnight.js';
import scissors from '../songs/scissors-and-glue.js';
import letter from '../songs/unsent-letter.js';
import boats from '../songs/paper-boats.js';
import kite from '../songs/kite-weather.js';
import rock from '../songs/rock-paper-scissors.js';
import torn from '../songs/torn-in-two.js';

// Each name is also the song's public address (/paper-boats), so do not change it later.
export const SONGS = { 'ink-after-midnight': ink, 'scissors-and-glue': scissors, 'unsent-letter': letter, 'paper-boats': boats, 'kite-weather': kite, 'rock-paper-scissors': rock, 'torn-in-two': torn };

const KEY = 'the-band-song';
/** The song that was on stage last time, or the first one. */
export const last = () => { try { const id = localStorage.getItem(KEY); if (id && Object.hasOwn(SONGS, id)) return id; } catch { /* storage is blocked */ } return Object.keys(SONGS)[0]; };
export const remember = (id) => { try { localStorage.setItem(KEY, id); } catch { /* it will start with the first song next time */ } };

export function download(name, type, data) {
  const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
