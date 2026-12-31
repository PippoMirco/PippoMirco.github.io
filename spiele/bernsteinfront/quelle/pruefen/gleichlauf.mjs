/* Das Wichtigste fürs Zusammenspielen: Gleiche Befehle müssen überall exakt
   dasselbe Ergebnis bringen. Geprüft wird
   1. dass im Rechenkern keine Funktion steckt, die je nach Browser anders rechnet,
   2. zwei Läufe mit denselben Befehlen,
   3. sichern, laden und weiterspielen,
   4. dass Unsinnsbefehle nichts zum Absturz bringen.
   Aufruf: node pruefen/gleichlauf.mjs [Karte], ohne Karte alle nacheinander */
import { readFileSync } from 'node:fs';
import { neuesSpiel, schritt, pruefsumme, sichern, laden } from '../sim.js';
import '../ki.js';
import { LISTE, VERB, KRAFT, TYP } from '../regeln.js';
import { KARTEN } from '../karten.js';
import { aufbau } from './duell.mjs';
let fehler = 0; const ok = (b, t) => { console.log((b ? '  ok     ' : '  FEHLER ') + t); if (!b) fehler++; };

console.log('Verbotenes im Rechenkern');
for (const d of ['sim.js', 'ki.js', 'karten.js', 'regeln.js']) {
  const t = readFileSync(new URL('../' + d, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const m = t.match(/Math\.(sin|cos|tan|atan2?|asin|acos|exp|log\w*|pow|hypot|random|cbrt|sinh|cosh|tanh)|\*\*|Date\.|performance\.|localeCompare|toLocale/g); ok(!m, d + (m ? ' enthält ' + [...new Set(m)].join(', ') : ''));
}

/* Zufällige Befehle, darunter absichtlich unsinnige */
let r = 12345; const z = () => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return r / 0x7fffffff; }, g = n => Math.floor(z() * n);
function wirr(sp, viel) {
  const S = sp.S, n = sp.K.n, b = []; for (let i = 0; i < viel; i++) {
    const p = g(S.pl.length), mein = S.e.filter(e => e.p === p), e = () => mein.length ? mein[g(mein.length)].id : 0, ids = () => Array.from({ length: 1 + g(12) }, e), irg = () => S.e.length ? S.e[g(S.e.length)].id : 0, x = () => z() * n;
    const w = [['m', ids(), x(), x(), g(2), g(2)], ['m', ids(), x(), x(), 1, 0], ['a', ids(), irg(), g(2)], ['g', ids(), x(), x()], ['s', ids()], ['h', ids()], ['e', ids(), -1], ['r', ids(), irg()], ['k', ids(), irg(), 0], ['b', g(LISTE.length), g(n), g(n)], ['p', g(LISTE.length), 1 + g(5)], ['pc', g(LISTE.length)], ['f', g(VERB.length)], ['fc', g(6)], ['sp', irg(), x(), x()], ['haupt', irg()], ['d', ids()], ['kp', KRAFT[g(KRAFT.length)].id], ['kr', KRAFT[g(KRAFT.length)].id, x(), x(), x(), x()], ['su', x(), x(), x(), x()], ['rep', irg()]];
    const mist = [['m', null, 1, 2], ['m', [1, 'a', -5, 1e9], NaN, 3], ['b', -1, 0, 0], ['b', 9999, 1e9, -3], ['zz'], [], null, ['kr', 'gibtsnicht', 1, 1], ['a', [1], {}, 0], ['p', 'x', 'y'], ['g', 'abc', 1, 1], ['sp', 1e9, 1, 1], ['x', -4], ['x', irg()], ['kp', 7], ['m', ids(), Infinity, 2, 0, 0]];
    b.push([p, z() < .08 ? mist[g(mist.length)] : w[g(w.length)]]);
  } return b;
}
let geprueft = 0; for (const [kid, n, teams] of [['sandbank', 2], ['krabbenwatt', 2], ['graben', 2], ['wrackfriedhof', 4], ['treibeis', 4], ['tangwald', 4, [0, 1, 0, 1]], ['korallenring', 3]]) {
  if (process.argv[2] && process.argv[2] !== kid) continue; geprueft++;
  console.log('Karte ' + kid + ', ' + n + ' Spieler');
  const cfg = aufbau(kid, [2, 3, 1, 2].slice(0, n), 4242, { n, team: teams, frak: [0, 1, 1, 0], platz: [0, 1, 2, 3] }); const A = neuesSpiel(JSON.parse(JSON.stringify(cfg))); let B = neuesSpiel(JSON.parse(JSON.stringify(cfg))), C = null, gleich = true, gleichC = true, wo = 0, groesse = 0;
  try {
    for (let t = 0; t < 9000 && gleich && gleichC; t++) {
      const b = t % 4 === 0 ? wirr(A, 1 + g(3)) : null; schritt(A, b); schritt(B, b); if (C) schritt(C, b); A.L.ev.length = B.L.ev.length = 0; if (C) C.L.ev.length = 0;
      if (t === 2500 || t === 5000 || t === 7000) { const text = sichern(A); groesse = text.length; C = laden(text); }
      if (t % 25 === 0) { const a = pruefsumme(A); if (a !== pruefsumme(B)) { gleich = false; wo = t; } if (C && a !== pruefsumme(C)) { gleichC = false; wo = t; } }
    }
    ok(gleich, 'zwei Läufe gleich' + (gleich ? '' : ', auseinander bei ' + wo)); ok(gleichC, 'nach sichern und laden gleich' + (gleichC ? '' : ', auseinander bei ' + wo) + `, Sicherung ${(groesse / 1024).toFixed(0)} KB`);
    let kaputt = 0; for (const e of A.S.e) if (!(e.x >= 0 && e.x <= A.K.n && e.y >= 0 && e.y <= A.K.n) || e.hp !== e.hp || e.a !== e.a || e.v !== e.v) kaputt++; ok(!kaputt, 'keine kaputten Zahlen' + (kaputt ? ': ' + kaputt : '')); for (const P of A.S.pl) if (!(P.geld >= 0)) ok(false, 'Geld von ' + P.n + ': ' + P.geld);
  } catch (e) { ok(false, e.stack.split('\n').slice(0, 4).join(' ')); }
}
ok(geprueft > 0, geprueft + ' Karten geprüft'); console.log(fehler ? fehler + ' FEHLER' : 'Gleichlauf in Ordnung'); process.exit(fehler ? 1 : 0);
