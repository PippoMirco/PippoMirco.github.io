/* Turnier Computer gegen Computer auf allen Karten, mehrere Partien gleichzeitig.
   Zeigt, ob eine Fraktion oder ein Startplatz im Vorteil ist. Nach jeder Änderung
   an den Werten in regeln.js laufen lassen.
   Aufruf: node pruefen/turnier.mjs [Partien je Karte] [gleichzeitig] [Stufen, etwa 2,3] */
import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
if (!isMainThread) {
  const { aufbau, partie } = await import('./duell.mjs');
  parentPort.on('message', g => { const cfg = aufbau(g.karte, g.st, g.saat, { frak: g.frak }), S = partie(cfg, 35, 0).sp.S; parentPort.postMessage({ ...g, platz: S.sieger, f: S.sieger >= 0 ? g.frak[S.sieger] : -1, min: S.t / 1200 }); });
} else {
  const { KARTEN } = await import('../karten.js'), [, , je = '12', viele = '8', stufen = '2,3'] = process.argv, st = stufen.split(',').map(Number), los = [], erg = [];
  for (let i = 0; i < +je; i++) KARTEN.forEach((k, n) => los.push({ karte: k.id, st: st[(i >> 1) % st.length], saat: 100 + i * 17 + n * 1000, frak: i % 2 ? [1, 0] : [0, 1] })); const gesamt = los.length;
  await new Promise(fertig => { for (let i = 0; i < +viele; i++) { const w = new Worker(fileURLToPath(import.meta.url)); const gib = () => { const g = los.shift(); if (g) w.postMessage(g); else w.terminate(); }; w.on('message', r => { erg.push(r); if (erg.length === gesamt) fertig(); gib(); }); w.on('error', e => { console.log('FEHLER', e.stack); process.exit(1); }); gib(); } });
  const zaehl = (l, fn) => l.filter(fn).length, zeile = (n, l) => console.log(`${n.padEnd(16)} Lotsenbund ${String(zaehl(l, r => r.f === 0)).padStart(3)}  Eisenwerft ${String(zaehl(l, r => r.f === 1)).padStart(3)}  offen ${zaehl(l, r => r.f < 0)}  |  Platz 1 ${String(zaehl(l, r => r.platz === 0)).padStart(3)}  Platz 2 ${String(zaehl(l, r => r.platz === 1)).padStart(3)}  |  ${(l.reduce((a, r) => a + r.min, 0) / l.length).toFixed(1)} min`);
  for (const k of KARTEN) zeile(k.id, erg.filter(r => r.karte === k.id)); for (const s of st) zeile('Stufe ' + s, erg.filter(r => r.st === s)); zeile('zusammen', erg); process.exit(0);
}
