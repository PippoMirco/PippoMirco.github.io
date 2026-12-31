/* Baut aus quelle/ die eine Datei ../index.html, in der alles steckt.
   Aufruf: node bauen.mjs            für die Seite
           node bauen.mjs --lesbar   ungekürzt, zum Fehlersuchen
   Die Fassung hängt nur an den Dateien, die auf allen Rechnern gleich sein müssen.
   Wer zusammen spielt, braucht dieselbe Fassung, sonst laufen die Partien auseinander. */
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HIER = dirname(fileURLToPath(import.meta.url)), lies = f => readFileSync(join(HIER, f), 'utf8').replace(/\r\n/g, '\n'), lesbar = process.argv.includes('--lesbar');
export const GLEICH = ['regeln.js', 'karten.js', 'sim.js', 'ki.js', 'takt.js', 'netz.js'];
export const fassung = () => '1.0-' + createHash('sha256').update(GLEICH.map(lies).join('\n')).digest('hex').slice(0, 6);
export async function baue() {
  const js = await build({ entryPoints: [join(HIER, 'haupt.js')], bundle: true, format: 'iife', target: 'es2022', minify: !lesbar, write: false, legalComments: 'eof', charset: 'utf8', define: { __VERSION__: JSON.stringify(fassung()) }, logLevel: 'warning' });
  const schrift = (n, w, d) => `@font-face{font-family:"${n}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${readFileSync(join(HIER, 'node_modules/@fontsource', d)).toString('base64')}) format("woff2")}`, B = w => schrift('Barlow Semi Condensed', w, `barlow-semi-condensed/files/barlow-semi-condensed-latin-${w}-normal.woff2`);
  const css = (await transform(lies('stil.css'), { loader: 'css', minify: !lesbar })).code, code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--').replace(/\u00a0/g, '\\u00a0');
  const html = lies('vorlage.html').replace('/*STIL*/', () => [500, 600, 700].map(B).join('') + schrift('Staatliches', 400, 'staatliches/files/staatliches-latin-400-normal.woff2') + css).replace('/*CODE*/', () => code);
  if (html.includes('\u00a0')) console.warn('Achtung: geschütztes Leerzeichen im Ergebnis'); return html;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1].replace(/\//g, process.platform === 'win32' ? '\\' : '/')) {
  const t = Date.now(), html = await baue(); writeFileSync(join(HIER, '..', 'index.html'), html); const L = '='.repeat(72);
  writeFileSync(join(HIER, '..', 'LIZENZEN.txt'), ['Bernsteinfront benutzt fremde Bausteine. Hier stehen ihre Lizenzen.', L, 'three.js (3D-Grafik)', L, lies('node_modules/three/LICENSE').trim(), L, 'Schrift Barlow Semi Condensed', L, lies('node_modules/@fontsource/barlow-semi-condensed/LICENSE').trim(), L, 'Schrift Staatliches', L, lies('node_modules/@fontsource/staatliches/LICENSE').trim(), ''].join('\n'));
  console.log(`index.html gebaut: ${(html.length / 1024).toFixed(0)} KB, Fassung ${fassung()}, ${Date.now() - t} ms`);
}
