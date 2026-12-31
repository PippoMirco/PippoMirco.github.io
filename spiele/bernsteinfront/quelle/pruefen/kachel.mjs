/* Macht das Bild für die Kachel auf der Spieleseite: spiele/bilder/bernsteinfront.jpg (800 x 500).
   Eine gestellte Schlacht auf der höchsten Grafikstufe, doppelt so groß gezeichnet und verkleinert.
   Aufruf: node pruefen/kachel.mjs            nur Entwürfe nach pruefen/bilder/kachel-1.jpg und so weiter
           node pruefen/kachel.mjs 3          Entwurf 3 zusätzlich auf die Spieleseite legen */
import { build } from 'esbuild'; import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { server, chrome, QUELLE, HIER, SPIELE } from './browser.mjs';
const nimm = +(process.argv[2] || 0), js = (await build({ entryPoints: [join(HIER, 'szene-seite.js')], bundle: true, write: false, format: 'iife', logLevel: 'error' })).outputFiles[0].text;
const s = await server(QUELLE, { '/': '<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><body style="margin:0;background:#888;overflow:hidden"><canvas id=c></canvas><script src="/seite.js"></script>', '/seite.js': js }), b = await chrome(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
p.on('pageerror', e => console.log('FEHLER', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | '))); mkdirSync(join(HIER, 'bilder'), { recursive: true }); await p.goto(s.url + '/'); await p.waitForFunction(() => window.fertig, null, { timeout: 40000 });
await p.evaluate(() => {
  window.lade('sandbank', 2, -1, 60, [0, 1], [0, 1], -1); const P = sp.S.pl[0], x = P.x0, y = P.y0, a = [], c = [], R = -.35, L = Math.PI - .35;
  /* Lotsenbund hält von links dagegen, Eisenwerft kommt von rechts */
  for (const [id, u, v] of [['rochen', 4.6, 6.2], ['rochen', 3.9, 7.9], ['feuer', 5.7, 8.9], ['igel', 2.6, 6.6], ['rochen', 5.2, 4.4], ['wache', 6.4, 5.7], ['wache', 6.6, 6.7], ['signal', 5.9, 7.3], ['wache', 6.9, 7.8], ['signal', 4.4, 9.4], ['krabbe', 3.1, 9.6]]) a.push(window.setz(id, 0, x + u, y + v, R));
  for (const [id, u, v] of [['walross', 12.6, 5.4], ['walross', 12.2, 7.6], ['kreuzer', 14.8, 6.3], ['ofen', 11.6, 9.3], ['nieter', 11.1, 6.4], ['nieter', 10.9, 5.2], ['harpunier', 11.3, 8.4], ['nieter', 10.7, 7.4], ['kessel', 14.2, 9.2]]) c.push(window.setz(id, 1, x + u, y + v, L));
  for (const [u, v] of [[6.4, 2.6], [4.2, 3]]) a.push(window.setz('schwalbe', 0, x + u, y + v, R)); window.mitte = [x + 9.5, y + 6.5]; window.hin(...window.mitte, .1); window.befehl([[0, ['m', a, x + 12, y + 7, 1, 0]], [1, ['m', c, x + 5, y + 6.8, 1, 0]]]);
});
const wie = [[34, .1], [16, .06], [14, .12], [16, .04], [16, .1], [18, .08]]; let n = 0;
for (const [dauer, nah] of wie) {
  await p.evaluate(([d, z]) => { window.hin(...window.mitte, z); window.lauf(d); }, [dauer, nah]); const roh = (await p.screenshot({ type: 'png' })).toString('base64');
  const jpg = await p.evaluate(async r => { const i = new Image(); i.src = 'data:image/png;base64,' + r; await i.decode(); const c = document.createElement('canvas'); c.width = 800; c.height = 500; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 800, 500); return c.toDataURL('image/jpeg', .86).split(',')[1]; }, roh); const d = Buffer.from(jpg, 'base64'); writeFileSync(join(HIER, 'bilder', `kachel-${++n}.jpg`), d);
  console.log(`Entwurf ${n}: ${(d.length / 1024).toFixed(0)} KB`); if (n === nimm) { writeFileSync(join(SPIELE, 'bilder', 'bernsteinfront.jpg'), d); console.log('  liegt jetzt in spiele/bilder/bernsteinfront.jpg'); }
}
await b.close(); s.zu();
