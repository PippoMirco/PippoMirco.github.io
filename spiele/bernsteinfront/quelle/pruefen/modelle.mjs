/* Übersichtsbild aller Modelle. Aufruf: node pruefen/modelle.mjs [Filter] */
import { build } from 'esbuild'; import { mkdirSync } from 'node:fs'; import { join } from 'node:path'; import { server, chrome, QUELLE, HIER } from './browser.mjs';
const js = (await build({ entryPoints: [join(HIER, 'modelle-seite.js')], bundle: true, write: false, format: 'iife', logLevel: 'error' })).outputFiles[0].text;
const s = await server(QUELLE, { '/': '<!doctype html><meta charset=utf-8><body style="margin:0;background:#888"><canvas id=c></canvas><script src="/seite.js"></script>', '/seite.js': js }), b = await chrome(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
p.on('console', m => { if (m.type() !== 'debug') console.log(m.text().slice(0, 400)); }); p.on('pageerror', e => console.log('FEHLER', e.message, (e.stack || '').split('\n').slice(0, 3).join(' | ')));
mkdirSync(join(HIER, 'bilder'), { recursive: true }); await p.goto(s.url + '/'); await p.waitForFunction(() => window.fertig, null, { timeout: 40000 });
for (const g of (process.argv[2] ? process.argv[2].split(',') : ['lotsen', 'werft', 'haus0', 'haus1', 'land'])) { await p.evaluate(g => window.zeig(g), g); await p.waitForTimeout(150); await p.screenshot({ path: join(HIER, 'bilder', 'modelle-' + g + '.png') }); console.log('Bild', g); }
await b.close(); s.zu();
