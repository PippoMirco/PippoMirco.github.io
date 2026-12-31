/* Zeichnet aus icon.svg die drei Icons der Startseite und des Startbildschirms.
   Aufruf: node symbol/zeichnen.mjs */
import { readFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { chrome } from '../pruefen/browser.mjs';
const hier = dirname(fileURLToPath(import.meta.url)), svg = readFileSync(join(hier, 'icon.svg'), 'utf8'), b = await chrome();
for (const g of [180, 192, 512]) { const p = await b.newPage({ viewport: { width: g, height: g } }); await p.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${g}" height="${g}" style="display:block" `)}</body>`); await p.screenshot({ path: join(hier, '..', '..', `icon-${g}.png`) }); await p.close(); console.log('Icon', g); }
await b.close();
