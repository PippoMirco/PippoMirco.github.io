/* Wie hart trifft es jemanden, der nur dasitzt? Spieler 1 baut eine kleine Basis
   und tut sonst nichts. Gezeigt wird, wann welche Welle kommt und wann er raus ist.
   Aufruf: node pruefen/anfaenger.mjs [Stufe] [Karte] [Minuten] */
import { neuesSpiel, schritt } from '../sim.js'; import '../ki.js'; import { LISTE } from '../regeln.js'; import { aufbau } from './duell.mjs';
const [, , st = '0', karte = 'sandbank', min = '30'] = process.argv, cfg = aufbau(karte, [1, +st], 77, { frak: [0, 1] }), sp = neuesSpiel(cfg), S = sp.S; let alt = '', nah = 0;
while (S.t < +min * 1200 && !S.ende) {
  if (S.t === 4 * 1200) { S.pl[0].ki = -1; for (const e of S.e) if (e.p === 0 && LISTE[e.t].W && !LISTE[e.t].art) e.o = 0; } schritt(sp, null); sp.L.ev.length = 0;
  const g = S.pl[1].g, w = g && g.w.length ? g.wn + ':' + g.w.length : ''; if (w && w.split(':')[0] !== alt) { alt = w.split(':')[0]; console.log(`  ${(S.t / 1200).toFixed(1)} min: Welle ${g.wn} mit ${g.w.length}, Truppen insgesamt ${S.e.filter(e => e.p === 1 && !LISTE[e.t].art && LISTE[e.t].W).length}`); }
  if (!nah && S.t > 4800 && S.e.some(e => e.p === 0 && LISTE[e.t].art && e.tt > 0 && e.tv && S.t - e.tt < 5)) { nah = S.t; console.log(`  ${(S.t / 1200).toFixed(1)} min: erster Treffer auf ein Gebäude`); }
}
const eigene = S.e.filter(e => e.p === 0 && LISTE[e.t].art).length; console.log(`Stufe ${st}: ${S.ende ? 'raus nach ' + (S.ende / 1200).toFixed(1) + ' min' : 'steht nach ' + min + ' min noch, ' + eigene + ' Gebäude'}, Gegner hat ${S.pl[1].geld | 0} Bernstein übrig`);
