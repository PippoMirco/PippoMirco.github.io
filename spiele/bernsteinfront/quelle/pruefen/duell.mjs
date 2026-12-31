/* Computer gegen Computer, ohne Bild. Zeigt, ob das Spiel läuft, wie lange eine
   Partie dauert, wer gewinnt und wie viel Rechenzeit ein Schritt braucht.
   Aufruf: node pruefen/duell.mjs [Karte] [Stufe] [Minuten] [Anzahl Partien] */
import { neuesSpiel, schritt, pruefsumme, sichern, laden } from '../sim.js';
import '../ki.js';
import { LISTE, FRAK } from '../regeln.js';
import { KARTEN } from '../karten.js';

export function aufbau(kid, stufen, saat, opt = {}) {
  const k = KARTEN.find(q => q.id === kid), n = opt.n || (k.max > 2 ? 2 : 2);
  const spieler = []; for (let i = 0; i < n; i++) spieler.push({ n: 'KI ' + i, frak: opt.frak ? opt.frak[i] : i % 2, farbe: i, team: opt.team ? opt.team[i] : i, ki: Array.isArray(stufen) ? stufen[i] : stufen, platz: opt.platz ? opt.platz[i] : (k.max > 2 && n === 2 ? i * 2 : i) });
  return { karte: kid, saat, geld: opt.geld || 10000, super: opt.super !== false, kisten: opt.kisten !== false, spieler };
}
export function partie(cfg, minuten, laut) {
  const sp = neuesSpiel(cfg), max = minuten * 1200; let tmax = 0, tsum = 0, lang = 0; const ev = {};
  while (sp.S.t < max && !sp.S.ende) {
    const t0 = performance.now(); schritt(sp, null); const d = performance.now() - t0; tsum += d; if (d > tmax) tmax = d; if (d > 12) lang++;
    for (const e of sp.L.ev) ev[e[0]] = (ev[e[0]] || 0) + 1; sp.L.ev.length = 0;
    if (laut && sp.S.t % (1200 * laut) === 0) console.log(zeile(sp));
  }
  return { sp, tmax, mittel: tsum / sp.S.t, lang, ev };
}
export function zeile(sp) {
  const S = sp.S, a = []; for (const P of S.pl) { let inf = 0, fzg = 0, luft = 0, sam = 0, geb = 0, ab = 0; for (const e of S.e) if (e.p === P.i) { const T = LISTE[e.t]; if (T.art) { if (T.kat === 'abwehr') ab++; else geb++; } else if (T.last) sam++; else if (T.kat === 'inf') inf++; else if (T.kat === 'luft') luft++; else fzg++; } a.push(`${FRAK[P.frak].n.slice(0, 6)}${P.tot ? ' RAUS' : ''} $${P.geld | 0} +${P.st.bern | 0} geb${geb} abw${ab} sam${sam} inf${inf} fzg${fzg} luft${luft} rang${P.rang} strom${P.sp}/${P.sv} k${P.st.kn} v${P.st.vn}`); }
  return `${(S.t / 1200).toFixed(0).padStart(3)} min | ` + a.join(' | ');
}
if (process.argv[1].endsWith('duell.mjs')) {
  const [, , kid = 'sandbank', st = '2', min = '30', anz = '1'] = process.argv; const sieg = [0, 0, 0], platz = [0, 0];
  for (let i = 0; i < +anz; i++) { const cfg = aufbau(kid, st.includes(',') ? st.split(',').map(Number) : +st, 100 + i * 17, { frak: i % 2 ? [1, 0] : [0, 1] }); const r = partie(cfg, +min, +anz === 1 ? 1 : 0), S = r.sp.S; const f = S.sieger >= 0 ? cfg.spieler[S.sieger].frak : 2; sieg[f]++; if (S.sieger >= 0) platz[S.sieger]++; console.log(`Partie ${i + 1}: ${S.ende ? 'Sieger ' + FRAK[f].n + ' (Stufe ' + cfg.spieler[S.sieger]?.ki + ') nach ' + (S.ende / 1200).toFixed(1) + ' min' : 'kein Ende nach ' + min + ' min'} | je Schritt ${r.mittel.toFixed(2)} ms, höchstens ${r.tmax.toFixed(1)} ms, über 12 ms: ${r.lang}`); if (+anz === 1) console.log(JSON.stringify(r.ev)); }
  if (+anz > 1) console.log(`Siege: Lotsenbund ${sieg[0]}, Eisenwerft ${sieg[1]}, offen ${sieg[2]}. Erster Platz ${platz[0]}, zweiter Platz ${platz[1]}`);
}
