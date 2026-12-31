/* Das gebaute Spiel auf diesem PC ausprobieren, bevor es online geht. Aufruf: npm run probe, dann http://localhost:8137 öffnen.
   Ausgeliefert wird nur Bernsteinfront. Die anderen Spiele bleiben draußen, denn die schreiben auch von hier in den echten Online-Speicher. */
import { createServer } from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { join, extname, dirname, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
const SPIELE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'), PORT = +process.argv[2] || 8137, ART = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
createServer((q, a) => {
  const p = normalize(decodeURIComponent(q.url.split('?')[0])).replaceAll('\\', '/'); if (p === '/' || p === '/bernsteinfront') { a.writeHead(302, { location: '/bernsteinfront/' }); return a.end(); }
  const f = join(SPIELE, p.endsWith('/') ? p + 'index.html' : p); if (!/^\/(bernsteinfront|gemeinsam)\//.test(p) || p.includes('/quelle/') || !existsSync(f) || !statSync(f).isFile()) { a.writeHead(404, { 'content-type': ART['.txt'] }); return a.end('Das gibt es hier nicht.'); }
  a.writeHead(200, { 'content-type': ART[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(readFileSync(f));
}).listen(PORT, '127.0.0.1', () => console.log(`Bernsteinfront läuft auf http://localhost:${PORT}/bernsteinfront/  (Strg+C beendet)`));
