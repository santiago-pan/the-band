#!/usr/bin/env node
// Draws the picture a shared link shows, share/<song>.jpg, for the songs that have none yet (or `node share.js <song>`).
// It needs macOS with Chrome.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SONGS } from './src/shelf.js';
import { POSTERS } from './src/posters.js';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out = join(import.meta.dirname, 'share'), temp = mkdtempSync(join(tmpdir(), 'the-band-'));
const asked = process.argv.slice(2), ids = asked.length ? asked : Object.keys(SONGS).filter((id) => !existsSync(join(out, `${id}.jpg`)));
mkdirSync(out, { recursive: true });
for (const id of ids) {
  const { title, kind } = SONGS[id], { paper, print, art } = POSTERS[id], html = join(temp, `${id}.html`), png = join(temp, `${id}.png`);
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=block"><style>
body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; font-family: Archivo, sans-serif; color: #F6EBD6; background: repeating-linear-gradient(90deg, #224469 0 44px, #18324F 44px 53px, #1D3A5F 53px 96px); }
div { position: absolute; left: 90px; top: 56px; width: 366px; height: 512px; box-sizing: border-box; padding: 28px; display: flex; flex-direction: column; border-radius: 6px; rotate: -2deg; background: ${paper}; color: ${print}; }
div::before { content: ''; position: absolute; left: 60px; right: 60px; bottom: calc(100% - 8px); height: 120px; border: solid #F6EBD6; border-width: 0 3px; opacity: .55; }
svg { flex: 1; min-height: 0; } b { font-size: 56px; line-height: .98; font-weight: 900; letter-spacing: -.02em; } span { margin-top: 12px; font-size: 26px; font-weight: 600; }
h1 { position: absolute; left: 540px; top: 208px; margin: 0; font-size: 108px; line-height: 1; font-weight: 900; font-stretch: 125%; letter-spacing: -.02em; } p { position: absolute; left: 546px; top: 446px; width: 520px; margin: 0; font-size: 34px; line-height: 1.25; font-weight: 600; }
</style><div><svg viewBox="0 0 200 170">${art}</svg><b>${title}</b><span>${kind}</span></div><h1>The<br>Band</h1><p>A paper jazz quartet. Every sound is made with code.</p>`);
  execFileSync(CHROME, ['--headless=new', `--user-data-dir=${join(temp, 'profile')}`, '--hide-scrollbars', '--window-size=1200,630', '--virtual-time-budget=5000', `--screenshot=${png}`, `file://${html}`], { stdio: 'ignore', timeout: 30000 });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '88', png, '--out', join(out, `${id}.jpg`)], { stdio: 'ignore' });
  console.log(`share/${id}.jpg`);
}
rmSync(temp, { recursive: true, force: true });
