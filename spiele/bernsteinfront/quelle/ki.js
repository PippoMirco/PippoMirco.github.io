/* =====================================================================
   Der Computergegner. Er läuft mitten im Rechenkern, auf jedem Gerät gleich,
   und kostet deshalb im Netzspiel keine einzige zusätzliche Nachricht.

   Er gibt dieselben Befehle wie ein Mensch und hält sich an dieselben Regeln.
   Einzige Ausnahme: Er weiß, wo die Startplätze sind, und das Seeungeheuer
   bekommt beim Sammeln 30 % extra (steht so auch im Menü).
   Merken darf er sich nur etwas in P.g, denn das wird mitgesichert.
   ===================================================================== */
import { LISTE, TYP, VERB, KRAFT, SUPER, MAX_EINHEITEN, kraftVon, sammlerVon } from './regeln.js';
import { setzeKI, sSpiel, lSpiel, kSpiel, spielerListe, befehl, zufall, platzFrei, darf, feind, superBereit, kraftFrei, naheFrei, kennt, sn, cs, at2 } from './sim.js';

const SQ = Math.sqrt, FL = Math.floor, MI = Math.min, MA = Math.max;
const TAKT = [50, 32, 18, 10];
const ERSTE = [8.5, 5.5, 3.8, 2.8].map(m => FL(m * 1200)); // erster Angriff in Minuten
const PAUSE = [4.2, 2.8, 1.7, 1.1].map(m => FL(m * 1200));
const GROSS = [[4, 9], [7, 16], [10, 26], [11, 40]];       // Größe der Wellen: am Anfang, höchstens
const HEER = [12, 30, 74, 110];                            // so viele Kämpfer hält er höchstens
/* Was der Reihe nach stehen soll: Gebäude, Anzahl, frühestens in Minute */
const PLAN = [
  [['kraft', 1, 0], ['schmelze', 1, 0], ['kaserne', 1, 1], ['fabrik', 1, 2], ['turm', 1, 4], ['schmelze', 2, 6], ['funk', 1, 8], ['turm', 2, 9], ['flak', 1, 11], ['labor', 1, 15], ['gross', 1, 17], ['schmelze', 3, 18], ['turm', 3, 20]],
  [['kraft', 1, 0], ['schmelze', 1, 0], ['kaserne', 1, 0], ['fabrik', 1, 0], ['turm', 1, 2], ['schmelze', 2, 3], ['funk', 1, 5], ['turm', 2, 6], ['flak', 1, 7], ['gross', 1, 8], ['dock', 1, 9], ['labor', 1, 10], ['fabrik', 2, 11], ['flugfeld', 1, 12], ['turm', 3, 13], ['schmelze', 3, 13], ['flak', 2, 15], ['gross', 2, 15], ['super', 1, 18], ['turm', 4, 20]],
  [['kraft', 1, 0], ['schmelze', 1, 0], ['kaserne', 1, 0], ['fabrik', 1, 0], ['schmelze', 2, 0], ['turm', 1, 1], ['funk', 1, 3], ['fabrik', 2, 4], ['flak', 1, 5], ['gross', 1, 5], ['schmelze', 3, 6], ['labor', 1, 7], ['dock', 1, 7], ['turm', 3, 8], ['flugfeld', 1, 9], ['gross', 2, 9], ['flak', 2, 10], ['super', 1, 11], ['schmelze', 4, 12], ['kaserne', 2, 12], ['gross', 3, 13], ['turm', 5, 14], ['flak', 3, 14], ['fabrik', 3, 15], ['gross', 5, 18]],
  [['kraft', 1, 0], ['schmelze', 1, 0], ['kaserne', 1, 0], ['fabrik', 1, 0], ['schmelze', 2, 0], ['turm', 1, 1], ['funk', 1, 2], ['fabrik', 2, 2.5], ['schmelze', 3, 3.5], ['gross', 1, 4], ['flak', 1, 4], ['labor', 1, 5], ['dock', 1, 6], ['turm', 3, 6], ['flugfeld', 1, 7], ['super', 1, 8], ['gross', 2, 8], ['flak', 2, 8], ['schmelze', 4, 9], ['fabrik', 3, 10], ['kaserne', 2, 10], ['gross', 4, 12], ['turm', 6, 12], ['flak', 4, 13], ['schmelze', 5, 14], ['gross', 6, 17]]
];
/* Grundvorlieben. Dazu kommt, was gerade gegen den Gegner hilft. */
const LUST = [
  { wache: 3, signal: 3, krabbe: 1, rochen: 6, igel: 1.5, reiher: 2, feuer: 5, schwalbe: 4 },
  { nieter: 3, harpunier: 3, buggy: 1, walross: 6, kessel: 1.5, moerser: 2, ofen: 2.5, kreuzer: 4, brummer: 4 }
];
const KAUF = [['fernrohr', 'schwarm', 'hagel', 'sprung', 'nebel'], ['moewe', 'dampf', 'bomben', 'fracht', 'minen']];

let S, L, K, PL, N, P, p, g, st;
const tu = c => befehl(p, c);
const weit = (a, b, c, d) => SQ((a - c) * (a - c) + (b - d) * (b - d));

/* ---------- Überblick verschaffen ---------- */
function lage() {
  const D = { h: {}, z: {}, off: 0, strom: 0, sammler: [], technik: [], truppe: [], kutter: [], brueck: [], feind: [0, 0, 0, 0, 0], frisch: null, nahFeind: null };
  for (const T of LISTE) { D.h[T.id] = []; D.z[T.id] = 0; }
  let nd = 1e9;
  for (const e of S.e) {
    if (e.hp <= 0) continue; const T = LISTE[e.t];
    if (e.p === p) {
      D.z[T.id]++;
      if (T.art) { if (T.f !== 3) D.strom += T.strom || 0; if (e.bau >= 1) { D.h[T.id].push(e); if (T.id === 'hq') D.brueck.push(e); } else D.off++; if (S.t - e.tt < 60 && e.tv && (!D.frisch || e.tt > D.frisch.tt)) D.frisch = e; }
      else if (T.last) { D.sammler.push(e); if (S.t - e.tt < 40 && e.tv && !D.frisch) D.frisch = e; } else if (T.technik) D.technik.push(e); else if (T.wird) D.kutter.push(e); else D.truppe.push(e);
    } else if (feind(p, e.p) && !T.art) { D.feind[T.pzi] += T.kost; const d = weit(e.x, e.y, g.bx, g.by); if (d < nd && T.W) { nd = d; D.nahFeind = e; } }
  }
  D.nd = nd; const b = D.brueck[0] || D.h.schmelze[0] || D.h.fabrik[0]; if (b) { g.bx = b.x; g.by = b.y; } return D;
}
/* Gegen wen geht es? Der nächste, der noch lebt. */
function gegner() { let best = -1, bd = 1e9; for (const q of PL) { if (q.tot || q.team === P.team) continue; let d = weit(q.x0, q.y0, g.bx, g.by); if (q.i === g.fp) d *= .8; if (d < bd) { bd = d; best = q.i; } } return best; }

/* ---------- Bauen ---------- */
function suchePlatz(T, ax, ay, um, streu) {
  const w = T.gr[0], h = T.gr[1], l = []; for (let j = -um; j <= um; j++) for (let i = -um; i <= um; i++) { const x = FL(ax) + i - (w >> 1), y = FL(ay) + j - (h >> 1), d = i * i + j * j; if (d <= um * um) l.push([d + zufall() * streu, x, y]); }
  l.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]); for (const [, x, y] of l) if (!platzFrei(p, T, x, y) && luftDrum(T, x, y)) return [x, y]; return null;
}
/* Nicht alles zustellen: vor den Toren und neben Bernstein bleibt Platz */
function luftDrum(T, x, y) {
  const w = T.gr[0], h = T.gr[1]; for (const e of S.e) { if (e.p !== p || e.hp <= 0) continue; const Q = LISTE[e.t]; if (!Q.art || !(Q.macht || Q.id === 'schmelze')) continue; const x0 = e.x - Q.gr[0] / 2, y0 = e.y + Q.gr[1] / 2; if (x < x0 + Q.gr[0] && x + w > x0 && y < y0 + 3 && y + h > y0) return false; if (Q.id === 'schmelze' && x < x0 + Q.gr[0] && x + w > x0 && y < y0 - Q.gr[1] && y + h > y0 - Q.gr[1] - 2) return false; }
  if (T.kat === 'bau' && T.id !== 'schmelze') { let n = 0; for (let j = -2; j < h + 2; j++) for (let i = -2; i < w + 2; i++) if (S.bern[(y + j) * N + x + i]) n++; if (n > 3) return false; } return true;
}
function setze(T, D) {
  let ax = g.bx, ay = g.by, um = 13, streu = 10; const fp = gegner(), F = fp >= 0 ? PL[fp] : null, a = F ? at2(F.y0 - g.by, F.x0 - g.bx) : 0;
  if (D.brueck.length > 1) { const b = D.brueck[FL(zufall() * D.brueck.length)]; ax = b.x; ay = b.y; }
  if (T.id === 'schmelze') { let bd = 1e9, best = null; for (const [cx, cy, r] of K.felder) { let m = 0; for (let j = -4; j <= 4; j += 2) for (let i = -4; i <= 4; i += 2) { const x = FL(cx) + i, y = FL(cy) + j; if (x > 0 && y > 0 && x < N && y < N) m += S.bern[y * N + x]; } if (m < 400) continue; let d = 1e9; for (const b of D.brueck) d = MI(d, weit(b.x, b.y, cx, cy)); let da = 0; for (const s of D.h.schmelze) if (weit(s.x, s.y, cx, cy) < 9) da++; d += da * 7; if (d < bd) { bd = d; best = [cx, cy]; } } if (best) { const q = suchePlatz(T, best[0], best[1], 13, 2); if (q) { tu(['b', T.i, q[0], q[1]]); return true; } } }
  else if (T.kat === 'abwehr') { const w = a + (zufall() - .5) * (T.id === 'flak' ? 4 : 1.7), r = T.id === 'flak' ? 4 : 8.5; ax += cs(w) * r; ay += sn(w) * r; um = 9; streu = 4; }
  else { ax -= cs(a) * 3; ay -= sn(a) * 3; }
  const q = suchePlatz(T, ax, ay, um, streu) || (T.kat === 'bau' ? suchePlatz(T, g.bx, g.by, 22, streu) : null); if (q) { tu(['b', T.i, q[0], q[1]]); return true; } return false; // ist es daheim voll, weiter außen suchen
}
function bauen(D) {
  if (!D.brueck.length || S.t < g.bt) return; const min = S.t / 1200; if (D.off >= (st === 0 ? 1 : st === 1 ? 2 : 2 * D.brueck.length)) return;
  for (const [id, n, m] of PLAN[st]) {
    if (D.z[id] >= n || min < m) continue; let T = TYP[id]; if (darf(p, T)) { if (id === 'super') continue; const f = T.braucht.find(b => !D.h[b].length); if (f && D.z[f]) return; if (f) T = TYP[f]; if (!T || darf(p, T)) continue; }
    if (T.strom < 0 && D.strom + T.strom < 10) { if (D.z.kraft > D.h.kraft.length) return; T = TYP.kraft; }
    if (P.geld < T.kost * [.9, .7, .45, .35][st]) return; if (!setze(T, D)) { g.fehl = (g.fehl || 0) + 1; if (g.fehl > 3) { g.fehl = 0; g.bt = S.t + 200; continue; } } g.bt = S.t + [500, 200, 40, 10][st]; return;
  }
  if (P.geld > 6000 && st >= 2 && D.z.turm + D.z.gross + D.z.flak < 14) { const id = ['turm', 'gross', 'kraft', 'flak', 'gross'][FL(zufall() * 5)], T = TYP[id]; if (!darf(p, T) && D.strom + T.strom > 0) { setze(T, D); g.bt = S.t + 300; } }
}

/* ---------- Einheiten bestellen ---------- */
function waehle(kat, D) {
  const l = [], f = D.feind, sum = f[0] + f[1] + f[2] + f[3] + f[4] + 1; let ges = 0;
  for (const id in LUST[P.frak]) { const T = TYP[id]; if (T.kat !== kat || darf(p, T)) continue; const m = T.W[P.frak].mat; let q = .35; for (let i = 0; i < 5; i++) q += f[i] / sum * m[i]; if (f[4] / sum > .12 && T.W[P.frak].luft) q *= 1.8; const w = LUST[P.frak][id] * q * (st === 0 && T.kost > 1000 ? .25 : 1); l.push([T, w]); ges += w; }
  let r = zufall() * ges; for (const [T, w] of l) if ((r -= w) <= 0) return T; return l.length ? l[0][0] : null;
}
function fertigen(D) {
  const viel = lSpiel().anz[p]; if (viel >= MAX_EINHEITEN - 4) return; const voll = D.truppe.length >= HEER[st], Q = P.q, knapp = [1500, 900, 500, 350][st];
  const inf = D.truppe.reduce((a, e) => a + (LISTE[e.t].kat === 'inf' ? 1 : 0), 0), luft = D.truppe.reduce((a, e) => a + (LISTE[e.t].kat === 'luft' ? 1 : 0), 0);
  if (D.h.fabrik.length && Q.fzg.length < (st > 1 ? 2 : 1)) {
    const s = sammlerVon(P.frak), soll = MI(D.h.schmelze.length * 2, [2, 4, 7, 9][st]), da = D.sammler.length + Q.fzg.filter(q => q[0] === s.i).length;
    if (!D.brueck.length && !D.kutter.length && !darf(p, TYP['kutter' + P.frak])) { if (!Q.fzg.some(q => q[0] === TYP['kutter' + P.frak].i)) tu(['p', TYP['kutter' + P.frak].i, 1]); }
    else if (da < soll && !darf(p, s)) tu(['p', s.i, 1]);
    else if (st >= 2 && P.geld > 5200 && D.brueck.length < 2 + (S.t > 18000 ? 1 : 0) && !D.kutter.length && S.t > 8400 && !darf(p, TYP['kutter' + P.frak]) && neuesFeld() && !Q.fzg.length) tu(['p', TYP['kutter' + P.frak].i, 1]);
    else if (!voll && P.geld > knapp) { const T = waehle('fzg', D); if (T) tu(['p', T.i, 1]); }
  }
  if (D.h.kaserne.length && Q.inf.length < (st > 1 ? 2 : 1) && (D.h.fabrik.length || inf < 3 + st)) {
    if (st >= 1 && D.technik.length < 1 && D.h.fabrik.length && S.t > 3000 && S.e.some(e => e.p < 0 && LISTE[e.t].f === 3)) tu(['p', TYP[P.frak ? 'schweisser' : 'taucher'].i, 1]);
    else if (!voll && P.geld > knapp * .8 && inf < [6, 10, 14, 18][st]) { const T = waehle('inf', D); if (T) tu(['p', T.i, 1]); }
  }
  if (!voll && D.h.flugfeld.length && !Q.luft.length && P.geld > knapp + 700 && luft < [0, 3, 6, 9][st]) { const T = waehle('luft', D); if (T) tu(['p', T.i, 1]); }
  if (D.h.labor.length && !Q.lab.length && P.geld > [9e9, 4000, 2600, 2000][st]) { const i = VERB.findIndex(v => v.f === P.frak && !P.up.includes(v.id)); if (i >= 0) tu(['f', i]); }
}

/* ---------- Kämpfen ---------- */
const ids = l => l.map(e => e.id);
function mitte(l) { let x = 0, y = 0; for (const e of l) { x += e.x; y += e.y; } return [x / l.length, y / l.length]; }
function zielWahl(fp) { // welches Gebäude: am liebsten Schmelzen, Türme zuletzt
  let best = null, bw = 1e9; for (const e of S.e) { if (e.p !== fp || e.hp <= 0) continue; const T = LISTE[e.t]; if (!T.art) continue; let w = weit(e.x, e.y, g.bx, g.by) * .6 + zufall() * 8; if (T.id === 'schmelze') w -= 9; else if (T.macht) w -= 5; else if (T.kat === 'abwehr') w += 14; else if (T.id === 'super') w -= 14; if (w < bw) { bw = w; best = e; } } return best;
}
function angriff(D) {
  const imZug = new Set(g.w), L_ = lSpiel(); let w = []; for (const id of g.w) { const e = L_.id[id]; if (e && e.hp > 0 && e.p === p) w.push(e); } g.w = ids(w); const daheim = D.truppe.filter(e => !imZug.has(e.id));
  /* Verteidigen geht vor */
  let feindDa = null; if (D.frisch) { const a = L_.id[D.frisch.tv]; if (a && a.hp > 0 && feind(p, a.p)) feindDa = a; } if (!feindDa && D.nahFeind && D.nd < 17) feindDa = D.nahFeind;
  if (feindDa && S.t >= g.at) { g.at = S.t + 60; const l = daheim.filter(e => e.o === 0 || e.o === 1 || (e.o === 2 && S.t % 3 === 0)); if (l.length) tu(['m', ids(l), feindDa.x, feindDa.y, 1, 0]); if (w.length && g.wz === 1 && D.nd < 13 && st >= 2) { tu(['m', g.w, feindDa.x, feindDa.y, 1, 0]); g.w = []; g.wt = S.t + 500; return; } }
  if (!w.length) {
    if (g.wn && g.wz) { g.wz = 0; g.wt = MA(g.wt, S.t + FL(PAUSE[st] * .5)); }
    const [a, b] = GROSS[st], soll = MI(b, a + FL(g.wn * (st + 1.5))); if (S.t < g.wt || feindDa) return; if (daheim.length < soll && !(S.t > g.wt + PAUSE[st] * 2 && daheim.length >= a)) return; const fp = gegner(); if (fp < 0) return; g.fp = fp; const z = zielWahl(fp); if (!z) return;
    const l = daheim.filter(e => e.hp > LISTE[e.t].hp * .45).sort((x, y) => x.id - y.id), bleibt = st >= 2 ? MI(4, FL(l.length * .15)) : 1; g.w = ids(st > 1 ? l.slice(bleibt) : l.slice(bleibt, bleibt + soll)); /* die leichten Stufen schicken nie alles auf einmal */ if (!g.w.length) return; g.wn++; g.wt = S.t + PAUSE[st]; g.wv = g.w.length; g.zi = z.id; g.zx = z.x; g.zy = z.y; g.ww = S.t + 700;
    const d = weit(g.bx, g.by, z.x, z.y); if (st >= 1 && d > 34) { const f = 19 / d; g.sx = z.x + (g.bx - z.x) * f; g.sy = z.y + (g.by - z.y) * f; g.wz = 1; tu(['m', g.w, g.sx, g.sy, 1, 0]); } else { g.wz = 2; tu(['m', g.w, z.x, z.y, 1, 0]); } return;
  }
  if (g.wz === 1) { // unterwegs zum Sammelpunkt
    let da = 0; for (const e of w) if (weit(e.x, e.y, g.sx, g.sy) < 9 || e.o === 0) da++; const kampf = w.some(e => S.t - e.tt < 30); if (da > w.length * .7 || S.t > g.ww || (kampf && da > w.length * .4)) { g.wz = 2; tu(['m', g.w, g.zx, g.zy, 1, 0]); } return;
  }
  let z = L_.id[g.zi]; if (!z || z.hp <= 0 || !feind(p, z.p)) { if (g.fp < 0 || PL[g.fp].tot) g.fp = gegner(); if (g.fp < 0) return; z = zielWahl(g.fp); if (!z) { g.fp = gegner(); return; } g.zi = z.id; g.zx = z.x; g.zy = z.y; tu(['m', g.w, z.x, z.y, 1, 0]); return; }
  if (st >= 2 && w.length <= g.wv * .22 && w.some(e => S.t - e.tt < 60)) { tu(['m', g.w, g.rx, g.ry, 0, 0]); g.w = []; g.wz = 0; return; } // geordneter Rückzug
  const faul = w.filter(e => e.o === 0); if (faul.length) tu(['m', ids(faul), z.x, z.y, 1, 0]);
  if (st && daheim.length >= GROSS[st][0] && w.length < GROSS[st][1] && S.t > g.wt - PAUSE[st] * .5 && !feindDa) { const neu = daheim.filter(e => e.hp > LISTE[e.t].hp * .5); if (neu.length > 3) { const l = ids(neu.slice(2)); g.w = g.w.concat(l); g.wv = g.w.length; tu(['m', l, z.x, z.y, 1, 0]); } }
}
function sammelpunkt(D) { // frische Truppen warten zwischen Basis und Gegner
  const fp = gegner(); if (fp < 0) return; const a = at2(PL[fp].y0 - g.by, PL[fp].x0 - g.bx), c = naheFrei(MI(N - 3, MA(2, FL(g.by + sn(a) * 10))) * N + MI(N - 3, MA(2, FL(g.bx + cs(a) * 10))), 0, lSpiel().komp[0][FL(P.y0 + 3) * N + FL(P.x0)], null); if (c < 0) return; g.rx = c % N + .5; g.ry = FL(c / N) + .5;
  for (const id of ['kaserne', 'fabrik', 'flugfeld']) for (const b of D.h[id]) if (b.sx !== g.rx || b.sy !== g.ry) { b.sx = g.rx; b.sy = g.ry; }
}

/* ---------- Kommandobefehle und Superwaffe ---------- */
function wertUm(x, y, r) { let w = 0; for (const e of S.e) if (feind(p, e.p) && e.hp > 0 && weit(e.x, e.y, x, y) < r) w += LISTE[e.t].kost; return w; }
function besterOrt(r, nurKennt) { let bw = 0, b = null; for (const e of S.e) { if (!feind(p, e.p) || e.hp <= 0) continue; if (nurKennt && !kennt(P.team, e.x, e.y)) continue; if (!LISTE[e.t].art && e.id % 3) continue; const w = wertUm(e.x, e.y, r); if (w > bw) { bw = w; b = e; } } return b ? [b.x, b.y, bw] : null; }
function kraefte(D) {
  if (st === 0) return; for (const id of KAUF[P.frak]) if (P.pkt > 0) tu(['kp', id]);
  if (S.t < g.kt) return; g.kt = S.t + [0, 260, 90, 40][st]; const w = g.w.map(i => lSpiel().id[i]).filter(e => e && e.hp > 0), kampf = w.length > 2 && w.some(e => S.t - e.tt < 40), m = w.length ? mitte(w) : null;
  for (const k of KRAFT) {
    if (k.f !== P.frak || !kraftFrei(P, k)) continue; switch (k.id) {
      case 'schwarm': if (kampf) { let hp = 0; for (const e of w) hp += e.hp / LISTE[e.t].hp; if (hp / w.length < .72) { tu(['kr', k.id, m[0], m[1]]); return; } } break;
      case 'nebel': case 'dampf': if (kampf) { tu(['kr', k.id, m[0], m[1]]); return; } break;
      case 'fernrohr': case 'moewe': if (g.wz === 2 && w.length) { tu(['kr', k.id, g.zx, g.zy]); return; } break;
      case 'hagel': { const b = D.frisch && D.nahFeind && D.nd < 16 ? [D.nahFeind.x, D.nahFeind.y, 2000] : besterOrt(4, 1); if (b && b[2] > 1500) { tu(['kr', k.id, b[0], b[1]]); return; } break; }
      case 'bomben': { const b = besterOrt(5, 1); if (b && b[2] > 1500) { const a = at2(b[1] - g.by, b[0] - g.bx); tu(['kr', k.id, b[0] - cs(a) * 6, b[1] - sn(a) * 6, b[0], b[1]]); return; } break; }
      case 'sprung': case 'fracht': if (g.wz === 2 && kampf) { tu(['kr', k.id, m[0], m[1]]); return; } if (D.frisch && D.nd < 15) { tu(['kr', k.id, g.bx, g.by + 5]); return; } break;
      case 'minen': if (D.nahFeind && D.nd < 26) { tu(['kr', k.id, (g.bx + D.nahFeind.x) / 2, (g.by + D.nahFeind.y) / 2]); return; } break;
    }
  }
}
function superwaffe(D) {
  const b = D.h.super[0]; if (!b || !superBereit(b, P)) { g.su = 0; return; } if (!g.su) { g.su = S.t + [0, 900, 300, 60][st]; return; } if (S.t < g.su) return; const o = besterOrt(6.5, 0); if (!o) return;
  if (P.frak === 0) { let bw = -1, ba = 0; for (let i = 0; i < 12; i++) { const a = i * .5236, x = cs(a), y = sn(a); let w = 0; for (const e of S.e) { if (e.p < 0 || e.hp <= 0) continue; const rx = e.x - o[0], ry = e.y - o[1], v = rx * x + ry * y + 10, q = -rx * y + ry * x; if (v < 0 || v > 34 || q > 6.5 || q < -6.5) continue; w += feind(p, e.p) ? LISTE[e.t].kost : -2 * LISTE[e.t].kost; } if (w > bw) { bw = w; ba = a; } } tu(['su', o[0] - cs(ba) * 10, o[1] - sn(ba) * 10, o[0], o[1]]); }
  else tu(['su', o[0], o[1]]);
}

/* ---------- Kleinkram: Technik, Kisten, neue Stützpunkte ---------- */
function neuesFeld() { // ein Bernsteinfeld, an dem noch niemand sitzt
  let best = null, bd = 1e9; for (const [cx, cy] of K.felder) { let frei = true; for (const e of S.e) if (e.hp > 0 && LISTE[e.t].id === 'hq' && weit(e.x, e.y, cx, cy) < 20) { frei = false; break; } if (!frei) continue; const x = FL(cx), y = FL(cy); let m = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const c = (y + j) * N + x + i; if (c >= 0 && c < N * N) m += S.bern[c]; } if (m < 1500) continue; const d = weit(cx, cy, g.bx, g.by); let fd = 1e9; for (const q of PL) if (q.team !== P.team && !q.tot) fd = MI(fd, weit(cx, cy, q.x0, q.y0)); if (d > fd) continue; if (d < bd) { bd = d; best = [cx, cy]; } } return best;
}
function kleinkram(D) {
  for (const e of D.sammler) if (e.o === 0) tu(['e', [e.id], -1]);
  for (const id in D.h) for (const b of D.h[id]) if (!b.rep && b.hp < LISTE[b.t].hp * .75 && P.geld > 400 && st > 0) tu(['rep', b.id]);
  for (const e of D.technik) if (e.o === 0) { let best = null, bd = 1e9; for (const b of S.e) { if (b.p >= 0 || b.hp <= 0 || LISTE[b.t].f !== 3) continue; const d = weit(e.x, e.y, b.x, b.y) - (LISTE[b.t].foerdert ? 20 : 0); if (d < bd && d < 75) { bd = d; best = b; } } if (best) tu(['k', [e.id], best.id, 0]); }
  for (const e of D.kutter) {
    const Z = TYP.hq, x = FL(e.x - 1.5), y = FL(e.y - 1.5); if (!D.brueck.length) { if (e.o === 0 || S.t % 4 === 0) { if (!platzFrei(p, Z, x, y, 1)) tu(['d', [e.id]]); else tu(['m', [e.id], e.x + (zufall() - .5) * 12, e.y + (zufall() - .5) * 12, 0, 0]); } continue; }
    if (!g.ex) { const f = neuesFeld(); if (!f) { if (!platzFrei(p, Z, x, y, 1)) tu(['d', [e.id]]); continue; } g.ex = [f[0], f[1], S.t]; tu(['m', [e.id], f[0], f[1], 0, 0]); continue; }
    if (weit(e.x, e.y, g.ex[0], g.ex[1]) < 9 || S.t - g.ex[2] > 2400) { if (!platzFrei(p, Z, x, y, 1)) { tu(['d', [e.id]]); g.ex = 0; } else if (e.o === 0 || S.t % 3 === 0) tu(['m', [e.id], g.ex[0] + (zufall() - .5) * 16, g.ex[1] + (zufall() - .5) * 16, 0, 0]); } else if (e.o === 0) tu(['m', [e.id], g.ex[0], g.ex[1], 0, 0]);
  }
  if (!D.kutter.length) g.ex = 0;
  if (st >= 1 && S.k.length) { const im = new Set(g.w); for (const k of S.k) { let best = null, bd = 40; for (const e of D.truppe) { if (e.o !== 0 || im.has(e.id) || LISTE[e.t].kl === 2) continue; const d = weit(e.x, e.y, k.x, k.y) - LISTE[e.t].v * 4; if (d < bd) { bd = d; best = e; } } if (best) { tu(['m', [best.id], k.x, k.y, 0, 0]); break; } } }
  if (st >= 2 && D.h.dock.length) { const d = D.h.dock[0]; for (const e of D.truppe) if (e.o === 0 && LISTE[e.t].kat !== 'inf' && e.hp < LISTE[e.t].hp * .6 && weit(e.x, e.y, d.x, d.y) > 4) tu(['m', [e.id], d.x, d.y + 2.8, 0, 0]); }
}

export function computer(Q) {
  P = Q; p = P.i; st = P.ki; S = sSpiel(); if ((S.t + p * 7) % TAKT[st]) return; L = lSpiel(); K = kSpiel(); PL = spielerListe(); N = K.n;
  g = P.g; if (!g) g = P.g = { w: [], wz: 0, wt: S.t + ERSTE[st], wn: 0, wv: 0, ww: 0, zi: 0, zx: 0, zy: 0, sx: 0, sy: 0, at: 0, bt: 0, kt: 0, su: 0, fp: -1, bx: P.x0, by: P.y0, rx: P.x0, ry: P.y0 + 6, ex: 0, fehl: 0 };
  const D = lage(); sammelpunkt(D); bauen(D); fertigen(D); kleinkram(D); angriff(D); kraefte(D); superwaffe(D);
}
setzeKI(computer);
