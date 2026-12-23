// Every song has its own address, such as /paper-boats: the same page, with the song's title and picture for shared links.
// server.js makes them on the fly. For publishing, `node pages.js <folder>` writes one file per song.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SONGS } from './src/shelf.js';

const SITE = 'https://theband.pancarneiro.com/';
const escape = (text) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function page(html, id) {
  const { title, kind } = SONGS[id];
  const about = `${title}, a ${kind.toLowerCase()} played by a paper jazz quartet. Every sound is generated with code.`;
  const put = (from, text) => {
    if (!from.test(html)) throw new Error(`index.html has no ${from}`);
    html = html.replace(from, (_, before, after) => before + escape(text) + after);
  };
  const meta = (key, text) => put(new RegExp(`(<meta (?:name|property)="${key}" content=")[^"]*(")`), text);
  put(/(<title>)[^<]*(<)/, `${title} - The Band`);
  put(/(<link rel="canonical" href=")[^"]*(")/, SITE + id);
  meta('description', about);
  meta('og:url', SITE + id);
  meta('og:title', `${title} - The Band`);
  meta('og:description', about);
  meta('og:image', `${SITE}share/${id}.jpg`);
  meta('og:image:alt', `The poster for ${title}`);
  return html;
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  const html = await readFile(new URL('index.html', import.meta.url), 'utf8');
  for (const id of Object.keys(SONGS)) await writeFile(join(process.argv[2], id), page(html, id));
}
