/* Gemeinsames für alle Prüfungen im Browser: bündeln, kleiner Server, Chrome.
   WICHTIG: Chrome läuft hier immer mit totem Proxy, damit nie etwas in den echten
   Online-Speicher oder zu fremden Servern geht (siehe README der Spieleseite). */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
export const HIER = dirname(fileURLToPath(import.meta.url)), QUELLE = join(HIER, '..'), SPIELE = join(HIER, '..', '..', '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
export function server(wurzel, extra = {}) { return new Promise(r => { const s = createServer((q, a) => { const p = decodeURIComponent(q.url.split('?')[0]); if (extra[p] !== undefined) { a.writeHead(200, { 'content-type': MIME[extname(p)] || 'text/html; charset=utf-8' }); return a.end(typeof extra[p] === 'function' ? extra[p]() : extra[p]); } let f = join(wurzel, p); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { a.writeHead(404); return a.end('nicht da'); } a.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(readFileSync(f)); }); s.listen(0, '127.0.0.1', () => r({ s, url: `http://localhost:${s.address().port}`, zu: () => s.close() })); }); }
/* WEICH=1 davor gesetzt rechnet die Grafik auf dem Prozessor statt auf der Grafikkarte. Langsamer, stört dafür nichts, was gerade läuft */
const GRAFIK = process.env.WEICH ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'];
export const chrome = (opt = {}) => chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, proxy: { server: 'http://127.0.0.1:9', bypass: 'localhost,127.0.0.1' }, args: [...GRAFIK, '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns', '--mute-audio'], ...opt });
