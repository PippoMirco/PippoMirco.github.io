/* Hakt es mitten in der Schlacht? Farbprogramme übersetzt die Grafikkarte beim ersten Gebrauch, das dauert je bis zu einer Zehntelsekunde.
   Deshalb macht das Spiel alles schon hinter dem Ladebild (waerme() in bild.js). Hier wird nachgesehen, dass danach wirklich keins mehr dazukommt.
   Aufruf: node pruefen/ruckler.mjs [Grafikstufe 0..2] [Karte] [Runden] */
import { chrome, spielServer, auf, spule } from './spiel.mjs';
const [stufe = '1', karte = 'korallenring', runden = '14'] = process.argv.slice(2), s = await spielServer(), b = await chrome(), p = await auf(b, s.url + '/', 'ruckler ' + stufe, { width: 1280, height: 800 }), n = ['sandbank', 'krabbenwatt', 'graben'].includes(karte) ? 2 : 4; let gut = false;
try {
  await p.evaluate(g => window.bernsteinfront.setze('stufe', g), +stufe); await p.evaluate(([k, n]) => void window.bernsteinfront.gefecht({ karte: k, saat: 11, geld: 20000, super: true, kisten: true, tempo: 1, spieler: Array.from({ length: n }, (_, j) => ({ n: 'Spieler ' + j, frak: j % 2, farbe: j, team: j, ki: j ? 3 : -1, platz: j })) }), [karte, n]);
  await p.waitForFunction(k => { const q = window.bernsteinfront.partie; return q && !q.demo && q.cfg.karte === k && document.querySelector('#lade').hidden; }, karte, { timeout: 60000 });
  await p.evaluate(() => { const a = window.bernsteinfront, gl = a.bild.re.getContext(), alt = gl.linkProgram.bind(gl), q = a.partie; window.spaet = []; gl.linkProgram = x => { window.spaet.push('Zug ' + q.takt.zug); alt(x); }; q.S.pl[0].ki = 3; q.bild.sichtSetzen(-1); });
  /* vorspulen und immer wieder da hinschauen, wo gerade etwas los ist */
  for (let i = 0; i < +runden; i++) { await p.evaluate(async () => { const q = window.bernsteinfront.partie; for (let i = 0; i < 4; i++) { const e = q.S.e.filter(e => e.hp > 0 && e.p >= 0), f = e[(Math.random() * e.length) | 0]; if (f) q.schau(f.x, f.y, true); await new Promise(r => setTimeout(r, 450)); } }); await spule(p, 900); }
  const l = await p.evaluate(() => window.spaet), da = await p.evaluate(() => window.bernsteinfront.bild.re.info.programs.length); gut = !l.length && da > 8; console.log(gut ? '  ok   ' : '  FEHLT', `Grafikstufe ${stufe}, ${karte}: ${da} Farbprogramme beim Laden übersetzt, danach ${l.length}${l.length ? ' (' + l.join(', ') + ')' : ''}`);
} catch (e) { gut = false; console.log('ABBRUCH', e.message.slice(0, 600)); }
if (p.pannen.length) gut = false; await b.close(); s.zu(); console.log(gut ? 'BESTANDEN' : 'NICHT BESTANDEN'); process.exit(gut ? 0 : 1);
