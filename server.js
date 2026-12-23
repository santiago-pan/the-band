#!/usr/bin/env node
// Tiny static server for development (ES modules need http, not file://).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { page } from './pages.js';
import { SONGS } from './src/shelf.js';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const port = Number(process.env.PORT ?? 4180);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

createServer(async (req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  const song = Object.hasOwn(SONGS, path.slice(1)) && path.slice(1);
  const file = normalize(join(root, path === '/' || song ? 'index.html' : path));
  const hidden = path.split('/').some((part) => part.startsWith('.')); // never serve .git, .env, ...
  if (hidden || !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
  try {
    const data = await readFile(file), body = song ? page(String(data), song) : data;
    res.writeHead(200, { 'content-type': `${types[extname(file)] ?? 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`The Band: http://localhost:${port}`));
