/* =====================================================================
   Der Rechenkern. Er weiß nichts von Bildern, Tönen oder vom Netz.

   Drei Regeln, ohne die das Zusammenspielen nicht geht:
   1. Gleiche Befehle, gleiches Ergebnis. Auf jedem Gerät, in jedem Browser.
      Deshalb kein Math.random, kein Math.sin und Freunde (die rechnen je nach
      Browser minimal anders), sondern die eigenen sn, cs, at2 weiter unten.
   2. Alles, was zählt, steht in S und lässt sich mit sichern() in einen Text
      verwandeln und mit laden() zurückholen. Danach geht es exakt so weiter.
   3. Alles in L ist nur abgeleitet und muss sich jederzeit aus S neu
      ausrechnen lassen, ohne dass sich am Spielverlauf etwas ändert.

   Koordinaten: x nach rechts, y nach unten (Süden), ein Feld ist 1 lang.
   ===================================================================== */
import { TPS, MAX_EINHEITEN, LISTE, TYP, VERB, KRAFT, SUPER, RANG, SCHROTT, WAFFE, kraftVon, sammlerVon } from './regeln.js';
import { karte } from './karten.js';

const SQ = Math.sqrt, AB = Math.abs, MI = Math.min, MA = Math.max, FL = Math.floor;
const PI = 3.141592653589793, TAU = 6.283185307179586;
export function at2(y, x) {
  if (x === 0 && y === 0) return 0; const ax = AB(x), ay = AB(y), a = ax > ay ? ay / ax : ax / ay, s = a * a;
  let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a; if (ay > ax) r = 1.57079637 - r; if (x < 0) r = PI - r; return y < 0 ? -r : r;
}
export function sn(x) { x -= TAU * FL(x / TAU + .5); const y = 1.2732395447351628 * x - .4052847345693511 * x * AB(x); return .225 * (y * AB(y) - y) + y; }
export const cs = x => sn(x + 1.5707963267948966);
const norm = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
const klemm = (v, a, b) => v < a ? a : v > b ? b : v;

let G = null, S, K, L, N, PL, KI = null;
export const setzeKI = f => { KI = f; };
export const spiel = () => G;
export function nimm(sp) { if (G === sp) return; G = sp; S = sp.S; K = sp.K; L = sp.L; N = K.n; PL = S.pl; }

/* ---------- Zufall, für alle gleich ---------- */
export function zufall() { let t = S.rng = S.rng + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

/* ---------- Spiel anlegen, sichern, laden ---------- */
export function neuesSpiel(cfg) {
  const M = karte(cfg.karte), n = M.n;
  const st = { v: 1, cfg, t: 0, rng: (cfg.saat | 0) || 1, nid: 1, gid: 1, e: [], g: [], z: [], k: [], pl: [], bern: M.bern.slice(), erk: [], si: [], ende: 0, sieger: -1, lauf: [], kt: 500 };
  for (let i = 0; i < 4; i++) { st.erk.push(new Uint8Array(n * n)); st.si.push(new Uint8Array(n * n)); }
  const sp = { S: st, K: M, L: null }; G = null; sp.L = neuesL(sp); nimm(sp);
  cfg.spieler.forEach((c, i) => PL.push({ i, n: c.n, frak: c.frak, farbe: c.farbe, team: c.team, ki: c.ki, geld: cfg.geld, tot: 0, q: { inf: [], fzg: [], luft: [], lab: [] }, haupt: { inf: 0, fzg: 0, luft: 0 }, up: [], xp: 0, rang: 0, pkt: 1, kr: {}, sp: 0, sv: 0, pleite: 0, schutz: 1, x0: 0, y0: 0, st: { kw: 0, vw: 0, kn: 0, kg: 0, vn: 0, geb: 0, gvl: 0, bern: 0, bau: 0 }, g: null }));
  for (const [t, x, y] of M.neutral) neuesHaus(TYP[t].i, -1, x, y, 1);
  PL.forEach((P, i) => {
    const [sx, sy] = M.start[cfg.spieler[i].platz], hx = FL(sx) - 2, hy = FL(sy) - 2; P.x0 = sx; P.y0 = sy; neuesHaus(TYP.hq.i, i, hx, hy, 1);
    const f = P.frak ? ['nieter', 'nieter', 'nieter', 'buggy'] : ['wache', 'wache', 'wache', 'krabbe']; f.forEach((t, k) => neueEinheit(TYP[t].i, i, sx - 1.5 + k * 1.1, sy + 3.2, PI / 2));
  });
  hindernisse(); zaehle(); for (let i = 0; i < 4; i++) sichtRechnen(i);
  return sp;
}
function neuesL(sp) {
  const n = sp.K.n, q = n * n, m = Math.ceil(n / 2);
  return { bel: new Int32Array(q), frei: [new Uint8Array(q), new Uint8Array(q)], eng: [new Uint8Array(q), new Uint8Array(q)], komp: [new Int32Array(q), new Int32Array(q)], felder: new Map(), id: [], m, kopf: new Int32Array(m * m), nach: new Int32Array(1024), ev: [], hat: [], zahl: [], anz: [], dro: [], eimer: Array.from({ length: 32 }, () => []), bv: 0 };
}
const b64 = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); };
const unb64 = (s, T) => { const r = atob(s), b = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) b[i] = r.charCodeAt(i); return new T(b.buffer); };
const bits = a => { const b = new Uint8Array(Math.ceil(a.length / 8)); for (let i = 0; i < a.length; i++) if (a[i]) b[i >> 3] |= 1 << (i & 7); return b64(b); };
const unbits = (s, n) => { const b = unb64(s, Uint8Array), a = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = b[i >> 3] >> (i & 7) & 1; return a; };
export const sichern = sp => JSON.stringify({ ...sp.S, bern: b64(sp.S.bern), erk: sp.S.erk.map(bits), si: sp.S.si.map(bits) });
export function laden(text) {
  const st = JSON.parse(text), M = karte(st.cfg.karte), q = M.n * M.n; st.bern = unb64(st.bern, Uint16Array); st.erk = st.erk.map(s => unbits(s, q)); st.si = st.si.map(s => unbits(s, q));
  const sp = { S: st, K: M, L: null }; G = null; sp.L = neuesL(sp); nimm(sp); for (const e of st.e) L.id[e.id] = e; hindernisse(); zaehle(); return sp;
}
/* Prüfsumme: weicht sie zwischen zwei Geräten ab, sind die Partien auseinandergelaufen */
export function pruefsumme(sp) {
  const s = sp.S; let h = 2166136261; const w = v => { h = Math.imul(h ^ (v | 0), 16777619); h ^= h >>> 15; };
  w(s.t); w(s.rng); w(s.nid); w(s.gid); w(s.e.length); w(s.g.length); w(s.z.length);
  for (const e of s.e) { w(e.id); w(e.x * 4096); w(e.y * 4096); w(e.a * 4096); w(e.hp * 64); w(e.o * 16 + e.p); w(e.z); w(e.la); w(e.cd); }
  for (const p of s.pl) { w(p.geld * 16); w(p.xp); w(p.pkt); for (const k in p.q) w(p.q[k].length); } return h >>> 0;
}

/* ---------- Dinge anlegen ---------- */
function ding(t, p, x, y, a) {
  const e = { id: S.nid++, t, p, x, y, a, ta: a, hp: LISTE[t].hp, v: 0, o: 0, ox: x, oy: y, oz: 0, q: [], hx: x, hy: y, z: 0, zw: 0, wx: x, wy: y, wl: 0, fz: -1, fs: 0, px: x, py: y, cd: 0, sa: 0, ra: 0, zl: 0, bt: -99, br: 0, da: 0, ne: 0, xp: 0, r: 0, la: 0, hs: 0, hc: -1, rf: 0, rs: 0, ht: 0, bau: 1, an: -1, rep: 0, sx: -1, sy: -1, dk: 0, sw: 0, tt: -999, tv: 0, tot: 0, bz: 0 };
  S.e.push(e); L.id[e.id] = e; return e;
}
export function neueEinheit(t, p, x, y, a = 0) { const e = ding(t, p, x, y, a), T = LISTE[t]; if (T.last && p >= 0) { e.o = 5; } return e; }
export function neuesHaus(t, p, cx, cy, fertig) {
  const T = LISTE[t], e = ding(t, p, cx + T.gr[0] / 2, cy + T.gr[1] / 2, PI / 2); e.bau = fertig ? 1 : 0; e.hp = fertig ? T.hp : T.hp * .1; e.sx = e.x; e.sy = e.y + T.gr[1] / 2 + 2.4; e.zw = e.id % 8; return e;
}
const ecke = (b, T) => [FL(b.x - T.gr[0] / 2 + .01), FL(b.y - T.gr[1] / 2 + .01)];

/* ---------- Boden: was ist frei, was hängt zusammen ---------- */
const R8 = [[1, 0, 10], [0, 1, 10], [-1, 0, 10], [0, -1, 10], [1, 1, 14], [-1, 1, 14], [-1, -1, 14], [1, -1, 14]];
function hindernisse() {
  const t = K.typ, b = L.bel, q = N * N; b.fill(0);
  for (const e of S.e) { const T = LISTE[e.t]; if (!T.art || e.hp <= 0) continue; const [cx, cy] = ecke(e, T); for (let j = 0; j < T.gr[1]; j++) for (let i = 0; i < T.gr[0]; i++) b[(cy + j) * N + cx + i] = e.id; }
  for (let kl = 0; kl < 2; kl++) {
    const F = L.frei[kl], Q = L.eng[kl], C = L.komp[kl]; for (let c = 0; c < q; c++) { const a = t[c]; F[c] = !b[c] && (a === 0 || a === 4 || (kl && a === 2)) ? 1 : 0; }
    Q.fill(0); C.fill(0);
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const c = y * N + x; if (!F[c]) continue; if (!F[c + 1] || !F[c - 1] || !F[c + N] || !F[c - N]) Q[c] = 6; else if (!F[c + N + 1] || !F[c + N - 1] || !F[c - N + 1] || !F[c - N - 1]) Q[c] = 4; }
    let k = 0; const st = []; for (let c = 0; c < q; c++) { if (!F[c] || C[c]) continue; C[c] = ++k; st.push(c); while (st.length) { const a = st.pop(); if (F[a + 1] && !C[a + 1]) { C[a + 1] = k; st.push(a + 1); } if (F[a - 1] && !C[a - 1]) { C[a - 1] = k; st.push(a - 1); } if (F[a + N] && !C[a + N]) { C[a + N] = k; st.push(a + N); } if (F[a - N] && !C[a - N]) { C[a - N] = k; st.push(a - N); } } }
  }
  L.felder.clear(); L.bv++;
}
const zelle = (x, y) => { x = x < 0 ? 0 : x >= N ? N - 1 : x | 0; y = y < 0 ? 0 : y >= N ? N - 1 : y | 0; return y * N + x; };
/* Nächstes freies Feld um c, auf Wunsch nur im selben zusammenhängenden Gebiet */
export function naheFrei(c, kl, gebiet, belegt) {
  const F = L.frei[kl], C = L.komp[kl], ok = q => F[q] && (gebiet <= 0 || C[q] === gebiet) && !(belegt && belegt.has(q)); if (ok(c)) return c;
  const x0 = c % N, y0 = (c - x0) / N; let best = -1, bd = 1e9;
  for (let r = 1; r < N; r++) { if (best >= 0 && r * r > bd) break; for (let i = -r; i <= r; i++) for (let s = 0; s < 4; s++) { const x = s === 0 ? x0 + i : s === 1 ? x0 + r : s === 2 ? x0 - i : x0 - r, y = s === 0 ? y0 - r : s === 1 ? y0 + i : s === 2 ? y0 + r : y0 - i; if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1) continue; const q = y * N + x, d = (x - x0) * (x - x0) + (y - y0) * (y - y0); if (d < bd && ok(q)) { bd = d; best = q; } } }
  return best;
}
/* Wegefeld: zu jedem Feld der Abstand zum Ziel. Ziel ist ein Feld oder (ab N*N) der Rand eines Gebäudes. */
function feld(ziel, kl) {
  const key = ziel * 2 + kl, da = L.felder.get(key); if (da) { L.felder.delete(key); L.felder.set(key, da); return da; }
  let D; if (L.felder.size >= 56) { const k = L.felder.keys().next().value; D = L.felder.get(k); L.felder.delete(k); } else D = new Uint16Array(N * N); D.fill(65535);
  const F = L.frei[kl], Q = L.eng[kl], B = L.eimer;
  if (ziel < N * N) { D[ziel] = 0; B[0].push(ziel); } else { const b = L.id[ziel - N * N]; if (b) { const T = LISTE[b.t], [cx, cy] = ecke(b, T); for (let j = -1; j <= T.gr[1]; j++) for (let i = -1; i <= T.gr[0]; i++) { if (i >= 0 && j >= 0 && i < T.gr[0] && j < T.gr[1]) continue; const c = (cy + j) * N + cx + i; if (F[c]) { D[c] = 0; B[0].push(c); } } } }
  const o0 = 1, o1 = N, o2 = -1, o3 = -N; let b = 0, leer = 0;
  while (leer < 32) {
    const E = B[b & 31]; if (!E.length) { b++; leer++; continue; } leer = 0;
    while (E.length) {
      const c = E.pop(); if (D[c] !== b) continue; const f0 = F[c + o0], f1 = F[c + o1], f2 = F[c + o2], f3 = F[c + o3]; let d, k;
      if (f0) { k = c + o0; d = b + 10 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } } if (f1) { k = c + o1; d = b + 10 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } }
      if (f2) { k = c + o2; d = b + 10 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } } if (f3) { k = c + o3; d = b + 10 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } }
      if (f0 && f1 && F[k = c + N + 1]) { d = b + 14 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } } if (f2 && f1 && F[k = c + N - 1]) { d = b + 14 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } }
      if (f2 && f3 && F[k = c - N - 1]) { d = b + 14 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } } if (f0 && f3 && F[k = c - N + 1]) { d = b + 14 + Q[k]; if (d < D[k]) { D[k] = d; B[d & 31].push(k); } }
    }
    b++;
  }
  L.felder.set(key, D); return D;
}
/* Ist die gerade Strecke frei? */
function linieFrei(F, x0, y0, x1, y1) {
  let x = FL(x0), y = FL(y0); const xe = FL(x1), ye = FL(y1), dx = x1 - x0, dy = y1 - y0, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, tdx = dx !== 0 ? sx / dx : 1e9, tdy = dy !== 0 ? sy / dy : 1e9;
  let tx = dx !== 0 ? ((dx > 0 ? x + 1 : x) - x0) / dx : 1e9, ty = dy !== 0 ? ((dy > 0 ? y + 1 : y) - y0) / dy : 1e9, n = AB(xe - x) + AB(ye - y);
  while (n-- > 0) { if (tx < ty) { x += sx; tx += tdx; } else { y += sy; ty += tdy; } if (x < 1 || y < 1 || x >= N - 1 || y >= N - 1 || !F[y * N + x]) return false; } return true;
}
function linieBreit(F, x0, y0, x1, y1, r) {
  if (!linieFrei(F, x0, y0, x1, y1)) return false; if (r < .3) return true;
  const dx = x1 - x0, dy = y1 - y0, d = SQ(dx * dx + dy * dy); if (d < .4) return true; const q = MI(.62, r * .85) / d, ox = -dy * q, oy = dx * q; return linieFrei(F, x0 + ox, y0 + oy, x1 + ox, y1 + oy) && linieFrei(F, x0 - ox, y0 - oy, x1 - ox, y1 - oy);
}

/* ---------- Nachbarn finden ---------- */
function einsortieren() {
  const m = L.m, E = S.e, h = L.kopf; h.fill(-1); if (L.nach.length < E.length) L.nach = new Int32Array(E.length * 2);
  for (let i = E.length - 1; i >= 0; i--) { const e = E[i]; if (e.hp <= 0) continue; const c = MI(m - 1, MA(0, e.y >> 1)) * m + MI(m - 1, MA(0, e.x >> 1)); L.nach[i] = h[c]; h[c] = i; }
}
const NB1 = [], NB2 = [], NB3 = [];
function nah(x, y, r, B) {
  const m = L.m, x0 = MA(0, (x - r) >> 1), x1 = MI(m - 1, (x + r) >> 1), y0 = MA(0, (y - r) >> 1), y1 = MI(m - 1, (y + r) >> 1), h = L.kopf, nx = L.nach; let n = 0;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) for (let k = h[j * m + i]; k >= 0; k = nx[k]) B[n++] = k; return n;
}
export const feind = (p, q) => q >= 0 && p >= 0 && PL[p].team !== PL[q].team;
export function abstand(e, z) { const T = LISTE[z.t]; let dx = AB(e.x - z.x), dy = AB(e.y - z.y); if (T.art) { dx = MA(0, dx - T.gr[0] / 2); dy = MA(0, dy - T.gr[1] / 2); return SQ(dx * dx + dy * dy); } return MA(0, SQ(dx * dx + dy * dy) - T.r * .6); }
export const sieht = (team, x, y) => S.si[team][zelle(x, y)] === 1;
export const kennt = (team, x, y) => S.erk[team][zelle(x, y)] === 1;
export function hausSichtbar(team, b) { const T = LISTE[b.t], [cx, cy] = ecke(b, T), si = S.si[team]; for (let j = -1; j <= T.gr[1]; j++) for (let i = -1; i <= T.gr[0]; i++) if (si[(cy + j) * N + cx + i]) return true; return false; }
const sichtbar = (team, z) => LISTE[z.t].art ? hausSichtbar(team, z) : S.si[team][zelle(z.x, z.y)] === 1;

/* ---------- Sicht ---------- */
const SPAN = {};
function spannen(r) { const k = r * 2 | 0; if (SPAN[k]) return SPAN[k]; const a = [], R = FL(r); for (let y = -R; y <= R; y++) a.push(FL(SQ(r * r - y * y))); return SPAN[k] = a; }
function kreisSicht(si, er, x, y, r) { const sp = spannen(r), R = sp.length >> 1, cx = x | 0, cy = y | 0; for (let j = -R; j <= R; j++) { const yy = cy + j; if (yy < 0 || yy >= N) continue; const w = sp[j + R], a = yy * N + MA(0, cx - w), b = yy * N + MI(N - 1, cx + w) + 1; si.fill(1, a, b); er.fill(1, a, b); } }
function sichtRechnen(team) {
  const si = S.si[team], er = S.erk[team]; let da = false; for (const P of PL) if (P.team === team) da = true; if (!da) return; si.fill(0);
  for (const e of S.e) { if (e.p < 0 || e.hp <= 0 || PL[e.p].team !== team) continue; const T = LISTE[e.t]; kreisSicht(si, er, e.x, e.y, T.art && e.bau < 1 ? 3 : T.s); }
  for (const z of S.z) if (z.k === 'blick' && PL[z.p].team === team && S.t >= z.t0) kreisSicht(si, er, z.x, z.y, z.r);
}

/* ---------- Zählen: wer hat was ---------- */
function zaehle() {
  for (let p = 0; p < PL.length; p++) { L.hat[p] = new Uint8Array(LISTE.length); L.zahl[p] = new Uint16Array(LISTE.length); L.anz[p] = 0; L.dro[p] = 0; PL[p].sp = 0; PL[p].sv = 0; }
  for (const e of S.e) { if (e.p < 0 || e.hp <= 0) continue; const T = LISTE[e.t]; L.zahl[e.p][e.t]++; if (T.art) { if (e.bau >= 1) { L.hat[e.p][e.t]++; if (T.strom > 0) PL[e.p].sp += T.strom; else PL[e.p].sv -= T.strom; } } else L.anz[e.p]++; }
  for (let p = 0; p < PL.length; p++) L.dro[p] = L.hat[p][TYP.hq.i] * 2;
}
export const hatStrom = P => P.sv <= P.sp;
export const lSpiel = () => L, sSpiel = () => S, kSpiel = () => K, spielerListe = () => PL;
export const besitz = (p, id) => L.hat[p][TYP[id].i], anzahl = (p, id) => L.zahl[p][TYP[id].i], einheitenZahl = p => L.anz[p], vonId = id => L.id[id];
/* Darf Spieler p das bauen? Antwort '' heißt ja, sonst der Grund */
export function darf(p, T) {
  const P = PL[p]; if (P.tot) return 'Du bist raus.'; if (T.f !== 2 && T.f !== P.frak) return 'Gehört zur anderen Seite.'; if (T.nurKutter) return 'Kommt nur mit der fahrenden Kommandobrücke.';
  for (const b of T.braucht) if (!L.hat[p][TYP[b].i]) return 'fehlt:' + b; if (T.id === 'super' && !S.cfg.super) return 'Superwaffen sind in dieser Partie aus.'; if (T.eins && L.zahl[p][T.i]) return 'Davon geht nur eine.'; return '';
}
/* Passt das Gebäude hierhin? 0 ja, 1 Boden, 2 zu nah an einem Gebäude, 3 zu weit weg von der Basis, 4 unbekannt, 5 Einheit im Weg */
export function platzFrei(p, T, cx, cy, ohneNaehe) {
  const [w, h] = T.gr, team = PL[p].team; if (cx < 2 || cy < 2 || cx + w > N - 2 || cy + h > N - 2) return 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = (cy + j) * N + cx + i; if (!S.erk[team][c]) return 4; if (K.typ[c] !== 0 || S.bern[c]) return 1; if (L.bel[c]) return 2; }
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (L.bel[(cy + j) * N + cx + i]) return 2;
  if (T.macht || T.id === 'schmelze') for (let i = 0; i < w; i++) { const c = (cy + h) * N + cx + i; if (!L.frei[0][c]) return 1; }
  let nahe = !!ohneNaehe; const mx = cx + w / 2, my = cy + h / 2;
  for (const e of S.e) { if (e.hp <= 0) continue; const Q = LISTE[e.t]; if (Q.art) { if (!nahe && e.p === p && e.bau >= 1 && Q.kat === 'bau' && Q.f !== 3) { const dx = AB(e.x - mx) - (Q.gr[0] + w) / 2, dy = AB(e.y - my) - (Q.gr[1] + h) / 2; if (MA(dx, dy) <= (Q.id === 'hq' ? 9 : 6)) nahe = true; } } else if (Q.kl !== 2 && e.x > cx - .3 && e.x < cx + w + .3 && e.y > cy - .3 && e.y < cy + h + .3 && (e.p !== p || e.hs === 1)) return 5; }
  return nahe ? 0 : 3;
}

/* ---------- Befehle ---------- */
const eigene = (p, ids) => { const a = []; if (Array.isArray(ids)) for (const i of ids) { const e = L.id[i]; if (e && e.hp > 0 && e.p === p && !LISTE[e.t].art) a.push(e); } return a; };
const zahl = v => typeof v === 'number' && v === v && AB(v) < 1e6;
/* Halten, Beschuss und Stopp hören nie von selbst auf. Was man mit Umschalt anhängt, käme danach nie dran, also gilt es gleich */
const endlos = e => e.o === 4 || e.o === 8 || e.o === 9;
function auftrag(e, o, x, y, z, fz, an) {
  if (an && e.o && !endlos(e)) { if (e.q.length < 12) e.q.push([o, x, y, z, fz]); return; } e.q.length = 0;
  e.o = o; e.ox = x; e.oy = y; e.oz = z; e.fz = fz; e.wl = 0; e.fs = 0; e.z = o === 3 ? z : 0; e.zw = 0; e.hx = e.x; e.hy = e.y; if (o !== 5 && o !== 6) loese(e); if (o === 5) { e.hs = 0; e.hc = fz; }
}
function loese(e) { if (e.rf) { const b = L.id[e.rf]; if (b && b.dk === e.id) b.dk = 0; e.rf = 0; } e.rs = 0; e.hs = 0; }
function naechster(e) { const n = e.q.shift(); if (n) { const q = e.q; e.q = []; auftrag(e, n[0], n[1], n[2], n[3], n[4]); e.q = q; } else wache(e); }
function wache(e) { e.o = 0; e.v = 0; e.hx = e.x; e.hy = e.y; e.z = 0; e.zw = 0; }
/* Stopp: alles vergessen und stehen bleiben. Wer Wache hält, sucht sich selbst Arbeit und fährt auch hin. Deshalb kommen alle,
   die schießen oder flicken können, in einen eigenen Zustand (9), sonst ginge es nach einem Wimpernschlag weiter wie vorher */
function stopp(e) { const T = LISTE[e.t]; e.q.length = 0; loese(e); wache(e); e.ra = 0; e.fs = 0; if (T.W || T.technik) { e.o = 9; e.zw = S.t; } }
/* Gruppe ordentlich aufstellen: Fahrzeuge vorn, Fußtruppen dahinter, jeder bekommt einen eigenen Platz */
function verteile(l, x, y) {
  const n = l.length, aus = []; if (!n) return aus; let mx = 0, my = 0; for (const e of l) { mx += e.x; my += e.y; } mx /= n; my /= n; let dx = x - mx, dy = y - my, d = SQ(dx * dx + dy * dy); if (d < 1.5) { dx = 0; dy = -1; } else { dx /= d; dy /= d; }
  const reihen = []; for (const inf of [0, 1]) { const t = l.filter(e => (LISTE[e.t].kat === 'inf' ? 1 : 0) === inf); if (!t.length) continue; let r = 0; for (const e of t) r = MA(r, LISTE[e.t].r); const ab = r * 2 + (inf ? .16 : .3), sp = MA(1, Math.ceil(SQ(t.length * (inf ? 2.4 : 1.7)))); t.sort((a, b) => (b.x * dx + b.y * dy) - (a.x * dx + a.y * dy) || a.id - b.id); for (let i = 0; i < t.length; i += sp) reihen.push([t.slice(i, i + sp).sort((a, b) => (-a.x * dy + a.y * dx) - (-b.x * dy + b.y * dx) || a.id - b.id), ab]); }
  let tief = 0; for (const [, ab] of reihen) tief += ab; let v = tief / 2; const weg = new Set();
  for (const [r, ab] of reihen) { v -= ab / 2; r.forEach((e, i) => { const s = (i - (r.length - 1) / 2) * ab; let sx = x + dx * v - dy * s, sy = y + dy * v + dx * s; const kl = LISTE[e.t].kl; if (kl !== 2) { const g = L.komp[kl][zelle(e.x, e.y)], c = zelle(sx, sy), dick = LISTE[e.t].r > .3; if (!L.frei[kl][c] || (g && L.komp[kl][c] !== g) || (dick && weg.has(c))) { const f = naheFrei(c, kl, g, dick ? weg : null); if (f >= 0) { sx = f % N + .5; sy = FL(f / N) + .5; if (dick) weg.add(f); } else { sx = e.x; sy = e.y; } } else if (dick) weg.add(c); } else { sx = klemm(sx, 1.5, N - 1.5); sy = klemm(sy, 1.5, N - 1.5); } aus.push([e, sx, sy]); }); v -= ab / 2; }
  return aus;
}
const sammelZiel = (e, x, y) => { const kl = LISTE[e.t].kl; if (kl === 2) return -1; const g = L.komp[kl][zelle(e.x, e.y)]; return naheFrei(zelle(x, y), kl, g, null); };
export function befehl(p, c) {
  const P = PL[p]; if (!P || !Array.isArray(c)) return; if (P.tot && c[0] !== 'ki') return;
  switch (c[0]) {
    case 'm': { // gehen, m: 0 gehen, 1 Angriffsmarsch, an: anhängen
      if (!zahl(c[2]) || !zahl(c[3])) return; const l = eigene(p, c[1]); for (const [e, x, y] of verteile(l, c[2], c[3])) auftrag(e, c[4] ? (LISTE[e.t].W ? 2 : 1) : 1, x, y, 0, sammelZiel(e, c[2], c[3]), c[5]); break; }
    case 'a': { const z = L.id[c[2]]; if (!z || z.hp <= 0) return; for (const e of eigene(p, c[1])) if (LISTE[e.t].W && trifft(e, z)) auftrag(e, 3, z.x, z.y, z.id, -1, c[3]); break; }
    case 'g': { if (!zahl(c[2]) || !zahl(c[3])) return; for (const e of eigene(p, c[1])) { const W = waffe(e); if (W && W.boden) auftrag(e, 8, klemm(c[2], 1, N - 1), klemm(c[3], 1, N - 1), 0, sammelZiel(e, c[2], c[3]), 0); } break; }
    case 's': for (const e of eigene(p, c[1])) stopp(e); break;
    case 'h': for (const e of eigene(p, c[1])) { e.q.length = 0; loese(e); e.o = 4; e.z = 0; e.v = 0; } break;
    case 'e': for (const e of eigene(p, c[1])) if (LISTE[e.t].last) auftrag(e, 5, 0, 0, 0, zahl(c[2]) ? c[2] | 0 : -1, 0); break;
    case 'r': { const b = L.id[c[2]]; if (!b || b.p !== p || LISTE[b.t].id !== 'schmelze') return; for (const e of eigene(p, c[1])) if (LISTE[e.t].last) { auftrag(e, 5, 0, 0, 0, -1, 0); if (e.la > 0) { e.hs = 2; e.rf = b.id; e.rs = rampe(e, b); } } break; }
    case 'k': { const b = L.id[c[2]]; if (!b || b.hp <= 0) return; for (const e of eigene(p, c[1])) if (LISTE[e.t].technik) auftrag(e, 7, b.x, b.y, b.id, LISTE[b.t].art ? N * N + b.id : sammelZiel(e, b.x, b.y), c[3]); break; }
    case 'b': { const T = LISTE[c[1]]; if (!T || !T.art || darf(p, T) || !zahl(c[2]) || !zahl(c[3])) return; const x = c[2] | 0, y = c[3] | 0; if (platzFrei(p, T, x, y)) { melde(['nein', p, 'platz']); return; } let off = 0; for (const e of S.e) if (e.p === p && LISTE[e.t].art && e.bau < 1 && e.hp > 0) off++; if (off >= 8) { melde(['nein', p, 'viele']); return; } neuesHaus(T.i, p, x, y, 0); hindernisse(); zaehle(); melde(['stelle', p, x, y, T.i]); break; }
    case 'x': { const b = L.id[c[1]]; if (!b || b.p !== p || !LISTE[b.t].art || b.hp <= 0) return; const T = LISTE[b.t]; P.geld += T.f === 3 ? 0 : b.bau < 1 ? b.bz : T.kost * .5 * b.hp / T.hp; melde(['weg', b.id, b.t, p, b.x, b.y]); b.hp = 0; b.tot = 2; break; }
    case 'rep': { const b = L.id[c[1]]; if (b && b.p === p && LISTE[b.t].art && b.bau >= 1) b.rep = b.rep ? 0 : 1; break; }
    case 'p': { const T = LISTE[c[1]], Q = T && P.q[T.kat]; if (!Q || T.art || darf(p, T)) return; const n = klemm(c[2] | 0, 1, 10); for (let i = 0; i < n && Q.length < 30; i++) Q.push([T.i, 0, 0]); break; }
    case 'pc': { const T = LISTE[c[1]], Q = T && P.q[T.kat]; if (!Q) return; for (let i = Q.length - 1; i >= 0; i--) if (Q[i][0] === T.i) { P.geld += Q[i][2]; Q.splice(i, 1); break; } break; }
    case 'f': { const i = c[1] | 0, V = VERB[i]; if (!V || V.f !== P.frak || P.up.includes(V.id) || !L.hat[p][TYP.labor.i] || P.q.lab.some(q => q[0] === i)) return; P.q.lab.push([i, 0, 0]); break; }
    case 'fc': { const i = P.q.lab.findIndex(q => q[0] === (c[1] | 0)); if (i >= 0) { P.geld += P.q.lab[i][2]; P.q.lab.splice(i, 1); } break; }
    case 'sp': { const b = L.id[c[1]]; if (b && b.p === p && zahl(c[2]) && zahl(c[3]) && LISTE[b.t].art) { b.sx = klemm(c[2], 1, N - 1); b.sy = klemm(c[3], 1, N - 1); b.oz = c[4] | 0; } break; }
    case 'haupt': { const b = L.id[c[1]]; if (b && b.p === p && LISTE[b.t].macht) P.haupt[LISTE[b.t].macht] = b.id; break; }
    case 'd': { for (const e of eigene(p, c[1])) { const T = LISTE[e.t]; if (!T.wird) continue; const Z = TYP[T.wird], x = FL(e.x - Z.gr[0] / 2 + .5), y = FL(e.y - Z.gr[1] / 2 + .5), hp = e.hp / T.hp; if (platzFrei(p, Z, x, y, 1) > 0) { melde(['nein', p, 'platz']); continue; } e.hp = 0; e.tot = 2; const b = neuesHaus(Z.i, p, x, y, 1); b.hp = Z.hp * hp; hindernisse(); zaehle(); melde(['fertig', p, b.id]); break; } break; }
    case 'kp': { const k = kraftVon(c[1]); if (k && k.f === P.frak && P.pkt > 0 && P.rang >= k.rang && P.kr[k.id] === undefined) { P.pkt--; P.kr[k.id] = S.t; } break; }
    case 'kr': kraftBefehl(p, P, c); break;
    case 'su': superBefehl(p, P, c); break;
    case 'auf': besiegt(p); break;
    case 'ki': P.ki = c[1] | 0; P.g = null; if (P.ki >= 0) { for (const e of S.e) if (e.p === p && e.o === 9) wache(e); melde(['kida', p]); } break; // Computer übernimmt (Stufe) oder gibt zurück (-1)
  }
}
export const kraftFrei = (P, k) => P.kr[k.id] !== undefined && S.t >= P.kr[k.id];
function kraftBefehl(p, P, c) {
  const k = kraftVon(c[1]); let x = c[2], y = c[3]; if (!k || k.f !== P.frak || !zahl(x) || !zahl(y) || !kraftFrei(P, k)) return; x = klemm(x, 1.5, N - 1.5); y = klemm(y, 1.5, N - 1.5);
  if ((k.id === 'sprung' || k.id === 'fracht') && (!kennt(P.team, x, y) || naheFrei(zelle(x, y), 0, 0, null) < 0)) { melde(['nein', p, 'unbekannt']); return; }
  P.kr[k.id] = S.t + k.cd * TPS; const t = S.t, z = { id: S.gid++, k: k.id, p, x, y, r: k.r, t0: t, t1: t + FL((k.dauer || 0) * TPS), dx: 0, dy: 0, l: 0, h: null };
  if (k.id === 'fernrohr' || k.id === 'moewe') { z.k = 'blick'; z.t0 = t + (P.frak ? 30 : 0); z.t1 += 30; }
  else if (k.id === 'minen') { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = k.r * SQ((i + .5) / 12); S.z.push({ ...z, id: S.gid++, k: 'mine', x: x + cs(a) * r, y: y + sn(a) * r, r: .75, t0: t + 30, t1: t + 9e6 }); } melde(['kraft', p, k.id, x, y]); return; }
  else if (k.id === 'sprung' || k.id === 'fracht') { z.t0 = t + 50; z.t1 = t + 51; }
  else if (k.id === 'hagel') { z.t0 = t + 25; z.t1 = t + 25 + 12 * 5; }
  else if (k.id === 'bomben') { let dx = c[4] - x, dy = c[5] - y; if (!zahl(dx) || !zahl(dy)) { dx = 1; dy = 0; } const d = SQ(dx * dx + dy * dy); if (d < .1) { dx = 1; dy = 0; } else { dx /= d; dy /= d; } z.dx = dx; z.dy = dy; z.l = k.lang; z.t0 = t + 40; z.t1 = t + 40 + 70; }
  S.z.push(z); melde(['kraft', p, k.id, x, y, z.dx, z.dy]);
}
export const superBereit = (b, P) => b.bau >= 1 && b.sw >= SUPER[P.frak].zeit * TPS;
function superBefehl(p, P, c) {
  const k = SUPER[P.frak]; let x = c[1], y = c[2]; if (!zahl(x) || !zahl(y)) return; const b = S.e.find(e => e.p === p && e.t === TYP.super.i && e.hp > 0 && superBereit(e, P)); if (!b) return; x = klemm(x, 1.5, N - 1.5); y = klemm(y, 1.5, N - 1.5); b.sw = 0; const t = S.t;
  if (P.frak === 0) { let dx = c[3] - x, dy = c[4] - y; if (!zahl(dx) || !zahl(dy)) { dx = 1; dy = 0; } const d = SQ(dx * dx + dy * dy); if (d < .1) { dx = 1; dy = 0; } else { dx /= d; dy /= d; } S.z.push({ id: S.gid++, k: 'flut', p, x, y, r: k.r, t0: t + 70, t1: t + 70 + FL((k.lang + 6) / .42), dx, dy, l: k.lang, h: [] }); melde(['super', p, 'flut', x, y, dx, dy]); }
  else { const dx = x - b.x, dy = y - b.y, d = SQ(dx * dx + dy * dy), n = FL(d / .36) + 60; S.z.push({ id: S.gid++, k: 'bohrer', p, x, y, r: k.r, t0: t + 60, t1: t + n, dx: b.x, dy: b.y, l: d, h: null }); melde(['super', p, 'bohrer', x, y, b.x, b.y]); }
}

/* ---------- Kampf ---------- */
const waffe = e => { const T = LISTE[e.t]; return T.W ? T.W[e.p >= 0 ? PL[e.p].frak : 0] : null; };
export const waffeVon = waffe;
function trifft(e, z) { const W = waffe(e); if (!W) return false; return LISTE[z.t].kl === 2 ? !!W.luft : !!W.boden; }
const weite = (W, z) => LISTE[z.t].kl === 2 ? W.rwLuft : W.rw;
const umkreis = (T, W) => MA(W.rw, MI(T.s, W.rw + 2.5)); // so weit sieht sich um, wer Wache hält
function suche(e, T, W, R, nur) { // nur: bloß Gegner, die gefährlich sind (schießen oder Gebäude übernehmen)
  const team = PL[e.p].team, n = nah(e.x, e.y, R + 2, NB2), m = W.mat; let best = 0, bw = 1e9;
  for (let i = 0; i < n; i++) {
    const z = S.e[NB2[i]]; if (z.p < 0 || z.hp <= 0 || PL[z.p].team === team) continue; const Z = LISTE[z.t]; if (Z.kl === 2 ? !W.luft : !W.boden) continue; if (nur && !Z.W && !Z.technik) continue;
    const d = abstand(e, z); if (d > (Z.kl === 2 ? MA(R, W.rwLuft) : R) || d < W.min) continue; if (!sichtbar(team, z)) continue;
    let w = d - m[Z.pzi] * 4; if (Z.art) w += Z.W ? 0 : 7; else if (!Z.W) w += 1.5; if (z.id === e.z) w -= 1.2; if (z.hp < Z.hp * .35) w -= .8; if (w < bw) { bw = w; best = z.id; }
  } return best;
}
function zielOk(e, R) { const z = L.id[e.z]; return z && z.hp > 0 && (z.p < 0 || feind(e.p, z.p)) && (R <= 0 || abstand(e, z) <= R) && sichtbar(PL[e.p].team, z) ? z : null; }
export function schade(z, m, mat, von, pv) {
  if (z.hp <= 0) return; const T = LISTE[z.t]; let d = m * (mat ? mat[T.pzi] : 1); if (d <= 0) return; if (z.ne > S.t) d *= .5; if (z.r) d *= 1 - .07 * z.r; if (z.p >= 0 && !T.art && T.kat !== 'inf') d *= PL[z.p].schutz; if (T.art && z.bau < 1) d *= 1.3;
  z.hp -= d; if (z.p >= 0 && pv >= 0 && S.t - z.tt > 60) melde(['getroffen', z.id, z.p, z.x, z.y]); z.tt = S.t; if (von) z.tv = von.id;
  if (z.hp <= 0) stirb(z, von, pv); else if (von && !T.art && z.o === 0 && !z.z && T.W && trifft(z, von) && feind(z.p, von.p)) { z.z = von.id; z.zw = S.t + 20; }
}
function stirb(z, von, pv) {
  z.hp = 0; if (!z.tot) z.tot = 1; const T = LISTE[z.t]; melde(['tot', z.id, z.t, z.p, z.x, z.y, z.a, z.v]);
  if (z.p >= 0) { const Q = PL[z.p]; Q.st.vw += T.kost; if (T.art) Q.st.gvl++; else Q.st.vn++; }
  if (pv >= 0 && z.p >= 0 && feind(pv, z.p)) {
    const P = PL[pv]; P.st.kw += T.kost; if (T.art) P.st.kg++; else P.st.kn++; P.xp += T.kost; while (P.rang < 4 && P.xp >= RANG[P.rang + 1]) { P.rang++; P.pkt++; melde(['rang', pv, P.rang]); }
    if (P.frak === 1 && !T.art && T.kat !== 'inf') { const g = FL(T.kost * SCHROTT); P.geld += g; P.st.bern += g; melde(['schrott', pv, z.x, z.y, g]); }
    if (von && von.hp > 0 && !LISTE[von.t].art) { von.xp += T.kost; const k = LISTE[von.t].kost; while (von.r < 3 && von.xp >= k * [2, 5, 10][von.r]) { von.r++; melde(['befoerdert', von.id, von.p, von.r]); } }
  }
}
function flaeche(x, y, r, m, mat, von, pv, alle, luft) { // Umkreisschaden, außen halb so viel
  const n = nah(x, y, r + 2, NB3); for (let i = 0; i < n; i++) { const z = S.e[NB3[i]]; if (!z || z.hp <= 0) continue; const Z = LISTE[z.t]; if (!alle && (z.p < 0 || !feind(pv, z.p))) continue; if ((Z.kl === 2) !== !!luft) continue; let dx = AB(x - z.x), dy = AB(y - z.y); if (Z.art) { dx = MA(0, dx - Z.gr[0] / 2); dy = MA(0, dy - Z.gr[1] / 2); } const d = MA(0, SQ(dx * dx + dy * dy) - (Z.art ? 0 : Z.r)); if (d < r) schade(z, m * (1 - .55 * d / r), mat, von, pv); }
}
const kraftFaktor = (e, W) => { const P = PL[e.p]; let f = 1 + e.r * .12; for (const u of P.up) { const V = VERB.find(v => v.id === u); if (V.dmg && V.dmg[W.tk]) f *= V.dmg[W.tk]; } return f; };
function schuss(e, T, W, z, x, y) { // z Ziel oder null (dann auf den Boden bei x,y)
  e.bt = S.t; e.sa++; const rate = e.da > S.t ? .72 : 1; if (e.sa >= W.salve) { e.sa = 0; e.cd = MA(1, FL(W.tt * rate)); } else e.cd = W.at; let m = W.sch * kraftFaktor(e, W); const zx = z ? z.x : x, zy = z ? z.y : y;
  if (W.kegel) { const a = at2(zy - e.y, zx - e.x), n = nah(e.x, e.y, W.rw + 2, NB3), l = []; for (let i = 0; i < n; i++) l.push(S.e[NB3[i]]); for (const o of l) { if (o.hp <= 0 || !feind(e.p, o.p) || LISTE[o.t].kl === 2) continue; if (abstand(e, o) > W.rw || AB(norm(at2(o.y - e.y, o.x - e.x) - a)) > .42) continue; schade(o, m, W.mat, e, e.p); if (!LISTE[o.t].art) o.br = MA(o.br, S.t + W.bt); } melde(['schuss', e.id, 0, W.id, zx, zy]); return; }
  if (W.rampe) { const k = z ? z.id : -1; if (e.zl !== k) { e.zl = k; e.ra = 0; } e.ra = MI(1, e.ra + W.tempo / W.rampe); m *= 1 + 2.2 * e.ra; if (z) schade(z, m, W.mat, e, e.p); return; }
  if (W.brand) { if (z && LISTE[z.t].art) schade(z, m, W.mat, e, e.p); else flaeche(zx, zy, W.fl, m, W.mat, e, e.p, 0, 0); if ((e.ra = (e.ra + 1) % 12) === 0) { S.z.push({ id: S.gid++, k: 'feuer', p: e.p, x: zx, y: zy, r: 1, t0: S.t, t1: S.t + W.brand * TPS, dx: 0, dy: 0, l: 0, h: null }); } return; }
  if (!W.v) { if (z) { if (W.fl && LISTE[z.t].kl === 2) flaeche(zx, zy, W.fl, m, W.mat, e, e.p, 0, 1); else schade(z, m, W.mat, e, e.p); } melde(['schuss', e.id, z ? z.id : 0, W.id, zx, zy]); return; }
  let tx = zx, ty = zy; const d = SQ((zx - e.x) * (zx - e.x) + (zy - e.y) * (zy - e.y)), n = MA(2, Math.round(d / W.vt)); if (W.bogen) { if (z && z.v > .01) { tx += cs(z.a) * z.v * n * .7; ty += sn(z.a) * z.v * n * .7; } const s = W.streu * (.4 + .6 * d / W.rw), a = zufall() * TAU, q = SQ(zufall()) * s; tx += cs(a) * q; ty += sn(a) * q; }
  S.g.push({ id: S.gid++, w: W.id, p: e.p, von: e.id, sx: e.x, sy: e.y, a: e.ta, x: tx, y: ty, z: z && !W.bogen ? z.id : 0, l: z && LISTE[z.t].kl === 2 ? 1 : 0, f: 0, n, m, s: e.sa, t: e.t }); melde(['schuss', e.id, z ? z.id : 0, W.id, tx, ty]);
}
function geschosse() {
  const A = S.g; let k = 0; for (let i = 0; i < A.length; i++) {
    const g = A[i], W = WAFFE[g.w], z = g.z ? L.id[g.z] : null; if (z && z.hp > 0) { g.x = z.x; g.y = z.y; } else if (g.z) g.z = 0;
    if (++g.f < g.n) { A[k++] = g; continue; } const v = L.id[g.von], von = v && v.hp > 0 ? v : null; melde(['einschlag', g.w, g.x, g.y, g.l, g.z]);
    if (z && z.hp > 0) { schade(z, g.m, W.mat, von, g.p); if (W.bt && !LISTE[z.t].art) z.br = MA(z.br, S.t + W.bt); }
    if (W.fl) { if (z && z.hp > 0) { const n = nah(g.x, g.y, W.fl + 2, NB3), l = []; for (let j = 0; j < n; j++) l.push(S.e[NB3[j]]); for (const o of l) if (o !== z && o.hp > 0 && feind(g.p, o.p) && (LISTE[o.t].kl === 2) === !!g.l) { const d = abstand({ x: g.x, y: g.y }, o); if (d < W.fl) schade(o, g.m * .5, W.mat, von, g.p); } } else flaeche(g.x, g.y, W.fl, g.m, W.mat, von, g.p, 0, g.l); }
  } A.length = k;
}
/* Turm oder ganzes Fahrzeug aufs Ziel drehen. true, wenn es ausgerichtet ist */
function richte(e, T, x, y) {
  const a = at2(y - e.y, x - e.x); if (T.td || T.art) { const d = norm(a - e.ta); e.ta = norm(e.ta + klemm(d, -T.tdt, T.tdt)); return AB(d) < .16; }
  const d = norm(a - e.a), r = T.drt; e.a = norm(e.a + klemm(d, -r, r)); e.ta = e.a; return AB(d) < .22;
}
/* Kämpfen: hinfahren (wenn erlaubt), ausrichten, schießen. false, wenn nichts zu machen ist */
function kaempfe(e, T, W, z, hin) {
  const d = abstand(e, z), rw = weite(W, z) * (T.kl === 2 ? .92 : 1);
  if (d > rw) { if (!hin) return false; const kl = T.kl, Z = LISTE[z.t]; if (kl !== 2) { if (Z.art) e.fz = N * N + z.id; else if (S.t >= e.ht) { e.ht = S.t + 14; const g = L.komp[kl][zelle(e.x, e.y)]; e.fz = naheFrei(zelle(z.x, z.y), kl, g, null); } } fahre(e, T, z.x, z.y, e.fz, .1); if (T.td) richte(e, T, z.x, z.y); return true; }
  if (d < W.min) { if (!hin) return false; const dx = e.x - z.x, dy = e.y - z.y, q = SQ(dx * dx + dy * dy) || 1; fahre(e, T, klemm(e.x + dx / q * 4, 2, N - 2), klemm(e.y + dy / q * 4, 2, N - 2), -1, .1); return true; }
  e.v = T.kl === 2 ? e.v * .9 : 0; if (richte(e, T, z.x, z.y) && e.cd <= 0) schuss(e, T, W, z); return true;
}

/* ---------- Fahren ---------- */
const tempo = (e, T) => { let v = T.vt; const P = PL[e.p]; if (P && P.up.length && T.kl === 1 && P.up.includes('turbine')) v *= 1.18; if (e.br > S.t) v *= .5; if (e.da > S.t) v *= 1.4; if (e.la > 0 && T.last) v *= 1 - .15 * e.la / T.last; return v; };
function wegpunkt(e, T, zx, zy, key) {
  const F = L.frei[T.kl]; e.wl = S.t + 5 + (e.id & 3); if (linieBreit(F, e.x, e.y, zx, zy, T.r)) { e.wx = zx; e.wy = zy; return; }
  if (key < 0) key = zelle(zx, zy); const c = zelle(e.x, e.y); let D = feld(key, T.kl);
  if (D[c] < 25 && key < N * N) { const k = zelle(zx, zy); if (k !== key && F[k]) D = feld(k, T.kl); } // schon am Sammelpunkt, der eigene Platz liegt um die Ecke
  if (D[c] === 65535) { e.wx = e.x; e.wy = e.y; e.fs += 4; return; }
  let cur = c, best = -1, aus = 0; for (let k = 0; k < 14; k++) {
    let nb = -1, nd = D[cur]; for (let i = 0; i < 8; i++) { const r = R8[i], q = cur + r[0] + r[1] * N; if (!F[q] || D[q] >= nd) continue; if (i > 3 && !(F[cur + r[0]] && F[cur + r[1] * N])) continue; nd = D[q]; nb = q; }
    if (nb < 0) break; cur = nb; if (best < 0 || linieBreit(F, e.x, e.y, cur % N + .5, FL(cur / N) + .5, T.r)) { best = cur; aus = 0; } else if (++aus > 2) break;
  }
  if (best < 0) { e.wx = zx; e.wy = zy; } else { e.wx = best % N + .5; e.wy = FL(best / N) + .5; }
}
function ruecke(e, nx, ny, F, m) { // in x und y einzeln, damit man an Wänden entlangrutscht
  let ok = false; if (F[zelle(nx + (nx > e.x ? m : -m), e.y)]) { e.x = nx; ok = true; } if (F[zelle(e.x, ny + (ny > e.y ? m : -m))]) { e.y = ny; ok = true; } return ok;
}
function fahre(e, T, zx, zy, key, genug) {
  const gx = zx - e.x, gy = zy - e.y, g = SQ(gx * gx + gy * gy); if (g < genug) { e.v *= .4; return true; }
  const kl = T.kl, inf = T.kat === 'inf'; let wx = zx, wy = zy, F = null;
  if (kl !== 2) {
    F = L.frei[kl]; const c = zelle(e.x, e.y); if (!F[c]) { const f = naheFrei(c, kl, 0, null); if (f >= 0) { const tx = f % N + .5 - e.x, ty = FL(f / N) + .5 - e.y, d = SQ(tx * tx + ty * ty) || 1, v = MI(d, MA(.06, T.vt)); e.x += tx / d * v; e.y += ty / d * v; } return false; }
    const ax = e.wx - e.x, ay = e.wy - e.y; if (S.t >= e.wl || ax * ax + ay * ay < .16) wegpunkt(e, T, zx, zy, key); wx = e.wx; wy = e.wy;
  }
  let dx = wx - e.x, dy = wy - e.y; const d = SQ(dx * dx + dy * dy); if (d < 1e-5) { e.v *= .5; return false; } dx /= d; dy /= d; let brems = 1;
  if (kl !== 2) { // anderen ausweichen
    const n = nah(e.x, e.y, T.r + 1.7, NB1); let ax = 0, ay = 0; for (let i = 0; i < n; i++) {
      const o = S.e[NB1[i]]; if (o === e || o.hp <= 0) continue; const O = LISTE[o.t]; if (O.art || O.kl === 2) continue; const rx = o.x - e.x, ry = o.y - e.y, m = T.r + O.r, lim = m + .85, q = rx * rx + ry * ry; if (q > lim * lim) continue; const vor = rx * dx + ry * dy; if (vor <= 0) continue; if (T.ueber && O.kat === 'inf' && feind(e.p, o.p)) continue;
      const w = SQ(q); if (o.v > .02 && cs(o.a - e.a) > .55 && o.v >= e.v * .7) { if (w < m + .12) brems = MI(brems, .55); continue; } const seit = dx * ry - dy * rx, k = (lim - w) / .85, s = seit > .06 ? -1 : seit < -.06 ? 1 : 1; ax -= dy * s * k; ay += dx * s * k;
    } if (ax || ay) { dx += ax * 1.15; dy += ay * 1.15; const q = SQ(dx * dx + dy * dy) || 1; dx /= q; dy /= q; }
  } else { const n = nah(e.x, e.y, 2, NB1); for (let i = 0; i < n; i++) { const o = S.e[NB1[i]]; if (o === e || LISTE[o.t].kl !== 2 || o.hp <= 0) continue; const rx = e.x - o.x, ry = e.y - o.y, q = rx * rx + ry * ry; if (q < 1.4 && q > 1e-4) { dx += rx / q * .4; dy += ry / q * .4; } } }
  const a = at2(dy, dx), diff = norm(a - e.a), bei = MI(1, .3 + T.drt), drt = T.drt * (e.br > S.t ? .6 : 1); e.a = norm(e.a + klemm(diff, -drt, drt)); if (!T.td || !e.z) { const u = norm(e.a - e.ta); e.ta = norm(e.ta + klemm(u, -MA(T.tdt, drt), MA(T.tdt, drt))); }
  const vm = tempo(e, T) * brems, ad = AB(diff); let f = inf ? (ad > 1.6 ? .35 : 1) : ad > 1.15 ? (kl === 2 ? .3 : 0) : 1 - ad * .62; if (g < 1.6 && !inf) f *= .35 + .4 * g; e.v += klemm(vm * f - e.v, -T.vt * .25, T.vt * (inf ? .4 : .09)) * (bei > 0 ? 1 : 1);
  const nx = e.x + (inf ? dx : cs(e.a)) * e.v, ny = e.y + (inf ? dy : sn(e.a)) * e.v;
  if (kl === 2) { e.x = klemm(nx, 1, N - 1); e.y = klemm(ny, 1, N - 1); } else if (!ruecke(e, nx, ny, F, MI(.36, T.r * .6))) e.v *= .5;
  if ((S.t + e.id) % 10 === 0) { const mx = e.x - e.px, my = e.y - e.py; if (mx * mx + my * my < vm * vm * 9) e.fs++; else if (e.fs > 0) e.fs -= MI(e.fs, 2); e.px = e.x; e.py = e.y; if (e.fs > 3 && kl !== 2) { const q = zelle(e.x, e.y), r = R8[FL(zufall() * 8)], k = q + r[0] * 1 + r[1] * N; if (F[k] && e.fs % 3 === 0) { e.wx = k % N + .5; e.wy = FL(k / N) + .5; e.wl = S.t + 9; } } }
  return false;
}
const fest = e => e.o === 4 || (e.o === 5 && (e.hs === 1 || e.hs === 4)), ruht = e => !e.o || e.o === 9;
function stossen() { // niemand steht im anderen
  const E = S.e, n = E.length; for (let i = 0; i < n; i++) {
    const e = E[i]; if (e.hp <= 0) continue; const T = LISTE[e.t]; if (T.art || T.kl === 2) continue; const m = nah(e.x, e.y, T.r + 1, NB1);
    for (let j = 0; j < m; j++) {
      const k = NB1[j]; if (k <= i) continue; const o = E[k]; if (o.hp <= 0) continue; const O = LISTE[o.t]; if (O.art || O.kl === 2) continue; let dx = o.x - e.x, dy = o.y - e.y; const r = T.r + O.r, q = dx * dx + dy * dy; if (q >= r * r) continue;
      if (e.p !== o.p && feind(e.p, o.p)) { if (T.ueber && O.kat === 'inf') { if (e.v > .015 && q < T.r * T.r) { o.hp = 0; melde(['platt', o.id]); stirb(o, e, e.p); } continue; } if (O.ueber && T.kat === 'inf') { if (o.v > .015 && q < O.r * O.r) { e.hp = 0; melde(['platt', e.id]); stirb(e, o, o.p); break; } continue; } }
      let d = SQ(q); if (d < 1e-3) { const a = e.id * 2.399; dx = cs(a); dy = sn(a); d = 1; } const ov = (r - (d === 1 && q < 1e-6 ? 0 : d)) * .5; dx /= d; dy /= d;
      let we = fest(e) ? 0 : 1, wo = fest(o) ? 0 : 1; if (!we && !wo) continue; const se = T.r * T.r, so = O.r * O.r; if (we && wo) { const s = se + so; we = 2 * so / s; wo = 2 * se / s; if (!ruht(e) && ruht(o)) { we *= .5; wo *= 1.4; } else if (!ruht(o) && ruht(e)) { wo *= .5; we *= 1.4; } }
      const be = MI(.09, ov * we * .7), bo = MI(.09, ov * wo * .7); if (be) ruecke(e, e.x - dx * be, e.y - dy * be, L.frei[T.kl], .2); if (bo) ruecke(o, o.x + dx * bo, o.y + dy * bo, L.frei[O.kl], .2);
    }
  }
}

/* ---------- Bernstein sammeln ---------- */
function sucheBern(e, von) {
  const kl = LISTE[e.t].kl, C = L.komp[kl], g = C[zelle(e.x, e.y)], weg = new Set(); for (const o of S.e) if (o !== e && o.hp > 0 && o.o === 5 && o.hc >= 0 && LISTE[o.t].last) weg.add(o.hc);
  const x0 = von % N, y0 = (von - x0) / N; let best = -1, bd = 1e9; for (let r = 0; r < N; r++) { if (best >= 0 && r * r > bd) break; for (let j = -r; j <= r; j++) { const y = y0 + j; if (y < 1 || y >= N - 1) continue; const s = AB(j) === r ? 1 : 2 * r || 1; for (let i = -r; i <= r; i += s) { const x = x0 + i; if (x < 1 || x >= N - 1) continue; const c = y * N + x; if (!S.bern[c] || C[c] !== g || weg.has(c)) continue; const ex = x + .5 - e.x, ey = y + .5 - e.y, d = i * i + j * j + (ex * ex + ey * ey) * .15; if (d < bd) { bd = d; best = c; } } } } return best;
}
function sucheSchmelze(e) { let best = 0, bd = 1e9; const kl = LISTE[e.t].kl; for (const b of S.e) { if (b.p !== e.p || b.hp <= 0 || b.bau < 1 || LISTE[b.t].id !== 'schmelze') continue; const c = zelle(b.x, b.y + 2.4); if (L.komp[kl][c] !== L.komp[kl][zelle(e.x, e.y)]) continue; const dx = b.x - e.x, dy = b.y - e.y; let d = SQ(dx * dx + dy * dy); if (b.dk && b.dk !== e.id) d += 5; for (const o of S.e) if (o !== e && o.rf === b.id && o.hp > 0) d += 4; if (d < bd) { bd = d; best = b.id; } } return best; }
/* Abgeladen wird vorn oder hinten an der Schmelze (rs 1 oder -1), je nachdem, was näher ist.
   Nur vorn wäre ungerecht: Dann hätte immer derselbe Startplatz den kürzeren Weg */
function rampeFrei(e, b, s) { const kl = LISTE[e.t].kl, g = L.komp[kl][zelle(e.x, e.y)], h = LISTE[b.t].gr[1] / 2; for (const v of [.75, 1.75]) { const y = b.y + (h + v) * s, c = zelle(b.x - .5 * s, y); if (y < 1 || y > N - 1 || !L.frei[kl][c] || L.komp[kl][c] !== g) return false; } return true; }
function rampe(e, b) { const s = e.y < b.y ? -1 : 1; return rampeFrei(e, b, s) || !rampeFrei(e, b, -s) ? s : -s; }
function sammle(e, T) {
  const P = PL[e.p], last = FL(T.last * (P.up.includes('netze') ? 1.3 : 1));
  if (e.hs === 0) { // zum Feld
    if (e.la >= last) { e.hs = 2; return; } if (e.hc < 0 || !S.bern[e.hc]) { if ((S.t + e.id) % 6) { e.v *= .6; return; } let von = e.hc; if (von < 0) { const b = sucheSchmelze(e), h = L.id[b]; von = h ? zelle(h.x, h.y) : zelle(e.x, e.y); } const c = sucheBern(e, von); if (c < 0) { if (e.la > 0) e.hs = 2; else { e.v = 0; e.ht = 0; } e.hc = -1; return; } e.hc = c; e.wl = 0; }
    if (fahre(e, T, e.hc % N + .5, FL(e.hc / N) + .5, e.hc, .3) || (e.fs > 4 && zelle(e.x, e.y) !== e.hc && S.bern[zelle(e.x, e.y)])) { if (e.fs > 4) e.hc = zelle(e.x, e.y); e.hs = 1; e.v = 0; e.ht = 0; e.fs = 0; } else if (e.fs > 14) { e.hc = -1; e.fs = 0; }
  } else if (e.hs === 1) { // einsammeln
    e.v = 0; if (++e.ht % 4) return; const n = MI(S.bern[e.hc] || 0, last - e.la, FL(T.last * 4 / (8 * TPS)) + 1); S.bern[e.hc] -= n; e.la += n; if (e.la >= last) e.hs = 2; else if (!S.bern[e.hc]) { e.hs = 0; const c = sucheBern(e, e.hc); if (c >= 0) e.hc = c; else if (e.la > 0) e.hs = 2; }
  } else if (e.hs === 2 || e.hs === 3) { // zur Schmelze
    let b = L.id[e.rf]; if (!b || b.hp <= 0 || b.p !== e.p || b.bau < 1) { e.rf = 0; if ((S.t + e.id) % 8) { e.v *= .6; return; } e.rf = sucheSchmelze(e); if (!e.rf) { e.v = 0; return; } b = L.id[e.rf]; e.rs = 0; e.wl = 0; }
    if (!e.rs || ((S.t + e.id) % 16 === 0 && !rampeFrei(e, b, e.rs))) { const s = rampe(e, b); if (s !== e.rs) { e.rs = s; e.wl = 0; } }
    const s = e.rs, dx = b.x - .5 * s, dy = b.y + (LISTE[b.t].gr[1] / 2 + .75) * s, d = SQ((e.x - dx) * (e.x - dx) + (e.y - dy) * (e.y - dy)); const h = b.dk ? L.id[b.dk] : null; if (b.dk && (!h || h.hp <= 0 || h.rf !== b.id)) b.dk = 0; if (d < 3.5 && !b.dk) b.dk = e.id;
    if (b.dk === e.id) { if (fahre(e, T, dx, dy, zelle(dx, dy), .22) || (d < .9 && e.fs > 2)) { const a = norm(-PI / 2 * s - e.a); e.v = 0; if (AB(a) < .15 || T.kl === 0 && AB(a) < .3) { e.hs = 4; e.ht = 0; } else e.a = norm(e.a + klemm(a, -T.drt, T.drt)); } } else if (d > 3.4) fahre(e, T, dx, dy + 1.6 * s, zelle(dx, dy), .2); else e.v *= .6;
  } else if (e.hs === 4) { // abladen
    const b = L.id[e.rf]; e.v = 0; if (!b || b.hp <= 0) { e.hs = 2; return; } const n = MI(e.la, 11); e.la -= n; let g = n; if (P.up.includes('hochofen')) g *= 1.18; if (P.ki === 3) g *= 1.3; P.geld += g; P.st.bern += g; if (e.la <= 0) { e.la = 0; b.dk = 0; e.rf = 0; e.rs = 0; e.hs = 0; e.wl = 0; if (e.q.length) naechster(e); }
  }
}
function nachwachsen() { if (S.t % 40) return; for (const c of K.quellen) for (let k = 0; k < 2; k++) { const r = SQ(zufall()) * 4.6, a = zufall() * TAU, x = FL(c % N + .5 + cs(a) * r), y = FL(FL(c / N) + .5 + sn(a) * r), q = y * N + x; if (K.voll[q] && !L.bel[q] && S.bern[q] < K.voll[q]) S.bern[q] = MI(K.voll[q], S.bern[q] + 9); } }

/* ---------- Taucher und Schweißer ---------- */
function technik(e, T) {
  const b = L.id[e.oz]; if (!b || b.hp <= 0) { naechster(e); return; } const B = LISTE[b.t], d = abstand(e, b), eigen = b.p >= 0 && !feind(e.p, b.p);
  if (d > 1.1) { if (!B.art && S.t >= e.ht) { e.ht = S.t + 14; e.fz = sammelZiel(e, b.x, b.y); } fahre(e, T, b.x, b.y, e.fz, .3); if (e.fs > 30) naechster(e); return; }
  e.v = 0; richte(e, T, b.x, b.y);
  if (eigen) { if (b.hp >= B.hp || (B.art && b.bau < 1)) { naechster(e); return; } heile(b, B, B.art ? 2.2 : 1.6); e.bt = S.t; return; }
  if (!B.art) { naechster(e); return; } e.bt = S.t; if (++e.ht < 50) return; // fremdes Gebäude übernehmen
  const alt = b.p; b.p = e.p; b.o = 0; b.z = 0; b.rep = 0; b.sw = 0; b.dk = 0; b.hp = MA(b.hp, B.hp * .3); e.hp = 0; e.tot = 2; for (const P of PL) for (const k in P.haupt) if (P.haupt[k] === b.id) P.haupt[k] = 0; melde(['uebernommen', b.id, e.p, alt, b.x, b.y]); zaehle();
}
const heile = (z, Z, m) => { z.hp = MI(Z.hp, z.hp + m); };
function kaputtes(e) { // das Eigene in der Nähe, das am meisten gelitten hat
  let best = null, bw = 0; const n = nah(e.x, e.y, 6, NB2); for (let i = 0; i < n; i++) { const z = S.e[NB2[i]]; if (z === e || z.hp <= 0 || z.p < 0 || feind(e.p, z.p)) continue; const Z = LISTE[z.t]; if (Z.kat === 'inf' || (Z.art && z.bau < 1) || Z.kl === 2) continue; const f = 1 - z.hp / Z.hp; if (f > .03 && abstand(e, z) < 4.5 && f > bw) { bw = f; best = z; } } return best;
}
const ausrollen = (e, T) => { e.v *= .5; if (T.td) { const u = norm(e.a - e.ta); e.ta = norm(e.ta + klemm(u, -T.tdt * .4, T.tdt * .4)); } }; // stehen bleiben, Turm nach vorn

/* ---------- Was jede Einheit tut ---------- */
function einheit(e, T) {
  if (e.cd > 0) e.cd--; if (e.r >= 2 && S.t % 20 === 0 && S.t - e.tt > 100) heile(e, T, T.hp * .012); const W = T.W ? T.W[PL[e.p].frak] : null;
  switch (e.o) {
    case 0: { // Wache halten
      if (T.last) { return; } if (T.technik) { if ((S.t + e.id) % 20 === 0 && e.q.length === 0) { const best = kaputtes(e); if (best) { e.o = 7; e.oz = best.id; e.ht = 0; e.fz = LISTE[best.t].art ? N * N + best.id : -1; e.wl = 0; } } return; }
      if (!W) return; let z = zielOk(e, 0); const zu = z ? SQ((z.x - e.hx) * (z.x - e.hx) + (z.y - e.hy) * (z.y - e.hy)) : 0; if (z && zu > W.rw + 6) { z = null; e.z = 0; }
      if ((S.t + e.id) % 8 === 0) { const n = suche(e, T, W, umkreis(T, W)); if (n && (!z || S.t >= e.zw)) { e.z = n; z = L.id[n]; } else if (!n && !z) e.z = 0; }
      if (z) { if (!kaempfe(e, T, W, z, true)) e.z = 0; } else { const dx = e.x - e.hx, dy = e.y - e.hy; if (dx * dx + dy * dy > 4 && e.fs < 12) { e.fz = sammelZiel(e, e.hx, e.hy); /* nicht mehr der Weg zum Gegner von eben */ fahre(e, T, e.hx, e.hy, e.fz, 1.2); } else ausrollen(e, T); } return; }
    case 1: { // gehen
      if (W && T.td) nebenbei(e, T, W); if (fahre(e, T, e.ox, e.oy, e.fz, T.kat === 'inf' ? .14 : .2) || amZiel(e, T)) naechster(e); return; }
    case 2: { // Angriffsmarsch
      let z = zielOk(e, W.rw + 5); if ((S.t + e.id) % 8 === 0) { const n = suche(e, T, W, umkreis(T, W)); if (n) { e.z = n; z = L.id[n]; } else if (!z) e.z = 0; }
      if (z) { const f = e.fz; if (kaempfe(e, T, W, z, true)) { e.fz = f; if (e.hc !== -7) { e.hc = -7; } return; } e.fz = f; e.z = 0; } if (e.hc === -7) { e.hc = -1; e.wl = 0; e.fs = 0; } if (fahre(e, T, e.ox, e.oy, e.fz, T.kat === 'inf' ? .14 : .2) || amZiel(e, T)) naechster(e); return; }
    case 3: { // bestimmtes Ziel angreifen
      const z = L.id[e.oz]; if (!z || z.hp <= 0 || (z.p >= 0 && !feind(e.p, z.p))) { e.z = 0; naechster(e); return; } if (sichtbar(PL[e.p].team, z)) { e.ox = z.x; e.oy = z.y; e.z = z.id; kaempfe(e, T, W, z, true); } else { if (e.fz < 0 || e.fz >= N * N) e.fz = sammelZiel(e, e.ox, e.oy); if (fahre(e, T, e.ox, e.oy, e.fz, 1.5) || e.fs > 20) naechster(e); } return; }
    case 4: { if (!W) return; let z = zielOk(e, 0); if (z && abstand(e, z) > weite(W, z)) z = null; if ((S.t + e.id) % 8 === 0) { const n = suche(e, T, W, W.rw); e.z = n; z = n ? L.id[n] : null; } if (z) kaempfe(e, T, W, z, false); return; }
    case 5: sammle(e, T); return;
    case 7: technik(e, T); return;
    case 8: { if (!W) { naechster(e); return; } const dx = e.ox - e.x, dy = e.oy - e.y, d = SQ(dx * dx + dy * dy); if (d > W.rw) { fahre(e, T, e.ox, e.oy, e.fz, .2); return; } if (d < W.min) { naechster(e); return; } e.v = 0; if (richte(e, T, e.ox, e.oy) && e.cd <= 0) schuss(e, T, W, null, e.ox, e.oy); return; }
    case 9: { // gestoppt: fährt nirgends hin und schießt nur auf das, was gefährlich ist. Hält erst wieder Wache, wenn es zehn Sekunden lang nichts zu tun gäbe
      if ((S.t + e.id) % 8 === 0) { e.z = W ? suche(e, T, W, W.rw, 1) : 0; if (e.z || (W ? suche(e, T, W, umkreis(T, W)) : kaputtes(e))) e.zw = S.t; else if (S.t - MA(e.zw, e.tt) >= 10 * TPS) { wache(e); return; } }
      const z = zielOk(e, 0); if (!z || !kaempfe(e, T, W, z, false)) { e.z = 0; ausrollen(e, T); } return; }
    default: e.o = 0;
  }
}
const amZiel = (e, T) => { if (e.fs < 3) return false; const dx = e.x - e.ox, dy = e.y - e.oy, d = dx * dx + dy * dy; return (d < 6 && e.fs >= 3) || (d < 30 && e.fs >= 8) || e.fs >= 40; };
function nebenbei(e, T, W) { let z = zielOk(e, 0); if (z && abstand(e, z) > weite(W, z)) z = null; if ((S.t + e.id) % 10 === 0 && !z) { e.z = suche(e, T, W, W.rw); z = e.z ? L.id[e.z] : null; } if (!z) { e.z = 0; return; } if (abstand(e, z) >= W.min && richte(e, T, z.x, z.y) && e.cd <= 0 && !W.bogen) schuss(e, T, W, z); }

/* ---------- Gebäude ---------- */
function haus(b, T) {
  if (b.p < 0) return; const P = PL[b.p]; if (b.cd > 0) b.cd--;
  if (b.bau < 1) return; if (T.foerdert) { P.geld += T.foerdert / TPS; P.st.bern += T.foerdert / TPS; }
  if (b.rep) { if (b.hp >= T.hp) b.rep = 0; else { const m = T.hp * .02 / TPS * 1.5, k = T.kost * .25 * m / T.hp; if (P.geld >= k) { P.geld -= k; heile(b, T, m); } } }
  const strom = hatStrom(P); if (T.id === 'super') { if (strom && b.sw < SUPER[P.frak].zeit * TPS) { b.sw++; if (b.sw === SUPER[P.frak].zeit * TPS) melde(['superda', b.p]); } return; }
  if (T.heilt && strom && S.t % 4 === 0) { const n = nah(b.x, b.y, 4.5, NB2); for (let i = 0; i < n; i++) { const e = S.e[NB2[i]], Q = LISTE[e.t]; if (e.p < 0 || Q.art || Q.kat === 'inf' || e.hp <= 0 || e.hp >= Q.hp || feind(b.p, e.p) || e.v > .03) continue; const dx = e.x - b.x, dy = e.y - b.y; if (dx * dx + dy * dy > 16) continue; const m = Q.hp * T.heilt / 100 * 4 / TPS, k = Q.kost * .18 * m / Q.hp; if (P.geld >= k) { P.geld -= k; heile(e, Q, m); e.bz = S.t; } } }
  if (T.W) { const W = T.W[P.frak]; if (!strom && T.strom < 0) { b.z = 0; return; } let z = zielOk(b, 0); if (z && abstand(b, z) > weite(W, z)) z = null; if ((S.t + b.id) % 6 === 0 && (!z || S.t >= b.zw)) { b.z = suche(b, T, W, W.rw); b.zw = S.t + 24; z = b.z ? L.id[b.z] : null; } if (z) { if (richte(b, T, z.x, z.y) && b.cd <= 0) schuss(b, T, W, z); } else b.z = 0; }
}
/* Baustellen: Drohnen der Kommandobrücke fliegen hin und bauen. Bezahlt wird nach und nach. */
function baustellen(p) {
  const P = PL[p]; let frei = L.dro[p], n = 0; if (!frei) return; const l = []; for (const b of S.e) if (b.p === p && b.bau < 1 && b.hp > 0 && LISTE[b.t].art) l.push(b); if (!l.length) return; for (const b of l) if (b.an >= 0) n++;
  for (const b of l) if (b.an < 0 && n < frei) { let d = 1e9; for (const h of S.e) if (h.p === p && h.t === TYP.hq.i && h.bau >= 1 && h.hp > 0) d = MI(d, SQ((h.x - b.x) * (h.x - b.x) + (h.y - b.y) * (h.y - b.y))); b.an = FL(d / .4) + 8; n++; }
  const tempoF = (hatStrom(P) ? 1 : .5) * (n <= frei / 2 ? 1.4 : 1);
  for (const b of l) { if (b.an > 0) { b.an--; continue; } if (b.an < 0) continue; const T = LISTE[b.t], k = T.kost * tempoF / T.zt; if (P.geld < k) { P.pleite = S.t; continue; } P.geld -= k; b.bz += k; const v = tempoF / T.zt; b.bau += v; b.hp = MI(T.hp, b.hp + T.hp * .9 * v); if (b.bau >= 1) { b.bau = 1; b.bz = 0; P.st.geb++; melde(['fertig', p, b.id]); zaehle(); if (T.id === 'schmelze') { const s = sammlerVon(P.frak); neueEinheit(s.i, p, b.x + 1.2, b.y + T.gr[1] / 2 + 1, PI / 2); } if (T.macht && !P.haupt[T.macht]) P.haupt[T.macht] = b.id; } }
}
function fertigung(p) {
  const P = PL[p], strom = hatStrom(P) ? 1 : .5;
  for (const kat of ['inf', 'fzg', 'luft']) {
    const Q = P.q[kat]; if (!Q.length) continue; const H = []; for (const b of S.e) if (b.p === p && b.hp > 0 && b.bau >= 1 && LISTE[b.t].macht === kat) H.push(b); if (!H.length) continue; const q = Q[0], T = LISTE[q[0]]; if (darf(p, T)) { if (q[1] <= 0) { Q.shift(); } continue; }
    if (q[1] >= T.zt) { if (L.anz[p] >= MAX_EINHEITEN) { if (S.t % 200 === 0) melde(['nein', p, 'voll']); continue; } const b = H.find(h => h.id === P.haupt[kat]) || H[0]; Q.shift(); heraus(p, b, T); continue; }
    const f = strom * MI(2.4, 1 + (H.length - 1) * .5), m = MI(f, T.zt - q[1]), k = T.kost * m / T.zt; if (P.geld < k) { P.pleite = S.t; continue; } P.geld -= k; q[1] += m; q[2] += k;
  }
  const q = P.q.lab[0]; if (q && L.hat[p][TYP.labor.i]) { const V = VERB[q[0]], n = V.zeit * TPS, k = V.kost * strom / n; if (P.geld >= k) { P.geld -= k; q[1] += strom; q[2] += k; if (q[1] >= n) { P.q.lab.shift(); P.up.push(V.id); if (V.schutz) P.schutz = V.schutz; melde(['verbessert', p, q[0]]); } } else P.pleite = S.t; }
}
function heraus(p, b, T) {
  const B = LISTE[b.t]; let x = b.x, y = b.y + B.gr[1] / 2 + (T.kat === 'inf' ? .4 : .75); if (T.kl === 2) y = b.y; else { const c = zelle(x, y); if (!L.frei[T.kl][c]) { const f = naheFrei(c, T.kl, 0, null); x = f % N + .5; y = FL(f / N) + .5; } }
  const e = neueEinheit(T.i, p, x, y, PI / 2); L.anz[p]++; L.zahl[p][T.i]++; PL[p].st.bau++; if (!T.last) { const s = verteile([e], b.sx + (zufall() - .5) * 2.2, b.sy + (zufall() - .5) * 1.6)[0]; auftrag(e, 1, s[1], s[2], 0, sammelZiel(e, b.sx, b.sy), 0); } else if (b.oz > 0 && S.bern[b.oz]) e.hc = b.oz; melde(['da', p, e.id, T.i, b.id]);
}

/* ---------- Wirkungen in der Gegend: Feuer, Nebel, Minen, Superwaffen ---------- */
function zonen() {
  const A = S.z; let k = 0; const n0 = A.length; for (let i = 0; i < n0; i++) {
    const z = A[i], t = S.t; let weg = t >= z.t1; const an = t >= z.t0;
    if (an && !weg) switch (z.k) {
      case 'feuer': if ((t - z.t0) % 6 === 3) flaeche(z.x, z.y, z.r, 7, WAFFE.ofen.mat, null, z.p, 0, 0); break;
      case 'glut': if ((t - z.t0) % 6 === 3) flaeche(z.x, z.y, z.r, 16, WAFFE.ofen.mat, null, z.p, 1, 0); break;
      case 'nebel': case 'dampf': case 'schwarm': if (t % 5 === 0) { const n = nah(z.x, z.y, z.r + 1, NB2); for (let j = 0; j < n; j++) { const e = S.e[NB2[j]], T = LISTE[e.t]; if (e.p < 0 || e.hp <= 0 || feind(z.p, e.p)) continue; if (T.art && z.k !== 'nebel') continue; const dx = e.x - z.x, dy = e.y - z.y; if (dx * dx + dy * dy > z.r * z.r) continue; if (z.k === 'nebel') e.ne = t + 7; else if (z.k === 'dampf') e.da = t + 7; else { heile(e, T, T.hp * .018); e.bz = t; } } } break;
      case 'mine': if ((t + z.id) % 3 === 0) { const n = nah(z.x, z.y, 2, NB2); for (let j = 0; j < n; j++) { const e = S.e[NB2[j]], T = LISTE[e.t]; if (T.art || T.kl === 2 || e.hp <= 0 || !feind(z.p, e.p)) continue; const dx = e.x - z.x, dy = e.y - z.y; if (dx * dx + dy * dy < (z.r + T.r * .4) * (z.r + T.r * .4)) { weg = true; break; } } if (weg) { melde(['einschlag', 'moerser', z.x, z.y, 0, 0]); flaeche(z.x, z.y, 1.5, 170, WAFFE.moerser.mat, null, z.p, 0, 0); } } break;
      case 'hagel': if ((t - z.t0) % 5 === 0) { const a = zufall() * TAU, r = SQ(zufall()) * z.r, x = z.x + cs(a) * r, y = z.y + sn(a) * r; melde(['himmel', 'rakete', x, y]); flaeche(x, y, 1.9, 190, WAFFE.reiher.mat, null, z.p, 0, 0); } break;
      case 'bomben': if ((t - z.t0) % 10 === 0) { const s = (t - z.t0) / 10 / 6 * z.l; for (let j = -1; j <= 1; j++) { const x = z.x + z.dx * s - z.dy * j * 1.9 + (zufall() - .5), y = z.y + z.dy * s + z.dx * j * 1.9 + (zufall() - .5); melde(['himmel', 'fass', x, y]); flaeche(x, y, 2, 170, WAFFE.reiher.mat, null, z.p, 0, 0); } } break;
      case 'sprung': case 'fracht': { const l = z.k === 'sprung' ? ['wache', 'wache', 'wache', 'signal', 'signal', 'wache', 'wache', 'wache'] : ['walross', 'walross'], P = PL[z.p]; if (!P.tot) l.forEach((tt, j) => { const T = TYP[tt], a = j * 2.4, r = z.k === 'sprung' ? .5 + j * .22 : 1.1, c = naheFrei(zelle(z.x + cs(a) * r, z.y + sn(a) * r), T.kl, 0, null), f = L.frei[T.kl][zelle(z.x + cs(a) * r, z.y + sn(a) * r)]; const e = neueEinheit(T.i, z.p, f ? z.x + cs(a) * r : c % N + .5, f ? z.y + sn(a) * r : FL(c / N) + .5, a); melde(['gelandet', e.id]); }); weg = true; break; }
      case 'flut': { const s = (t - z.t0) * .42 - 3, n = S.e.length; for (let j = 0; j < n; j++) { const e = S.e[j], T = LISTE[e.t]; if (e.hp <= 0 || T.kl === 2) continue; const rx = e.x - z.x, ry = e.y - z.y, v = rx * z.dx + ry * z.dy, q = AB(-rx * z.dy + ry * z.dx), R = T.art ? T.r : T.r * .5; if (q > z.r + R || v < -1 || v > z.l + 1) continue; if (v < s + .8 && v > s - 2.4 && !z.h.includes(e.id)) { z.h.push(e.id); schade(e, T.art ? 1300 : 560, null, null, z.p); if (!T.art && e.hp > 0) e.br = t + 70; } if (!T.art && e.hp > 0 && v < s + .8 && v > s - 1.6) { const F = L.frei[T.kl]; ruecke(e, e.x + z.dx * .3, e.y + z.dy * .3, F, .2); e.v = 0; } } break; }
    } else if (weg && z.k === 'bohrer') { melde(['ausbruch', z.x, z.y]); const n = nah(z.x, z.y, z.r + 3, NB2), l = []; for (let j = 0; j < n; j++) l.push(S.e[NB2[j]]); for (const e of l) { const T = LISTE[e.t]; if (e.hp <= 0 || T.kl === 2) continue; const d = abstand({ x: z.x, y: z.y }, e); if (d < z.r) schade(e, T.art ? 3600 - 2200 * d / z.r : 1300 - 950 * d / z.r, null, null, z.p); } S.z.push({ id: S.gid++, k: 'glut', p: z.p, x: z.x, y: z.y, r: 3.4, t0: t, t1: t + 160, dx: 0, dy: 0, l: 0, h: null }); }
    if (!weg) A[k++] = z;
  } for (let i = n0; i < A.length; i++) A[k++] = A[i]; A.length = k;
}

/* ---------- Strandgut: Kisten, die irgendwo auftauchen ---------- */
function strandgut() {
  if (!S.cfg.kisten) return; if (--S.kt <= 0) { S.kt = 500 + FL(zufall() * 500); if (S.k.length < 7) for (let v = 0; v < 12; v++) { const x = 4 + FL(zufall() * (N - 8)), y = 4 + FL(zufall() * (N - 8)), c = y * N + x; if (!L.frei[0][c] || S.bern[c] || L.komp[0][c] !== L.komp[0][zelle(PL[0].x0, PL[0].y0 + 3)]) continue; S.k.push({ id: S.gid++, x: x + .5, y: y + .5 }); break; } }
  if (S.t % 3) return; for (let i = S.k.length - 1; i >= 0; i--) {
    const q = S.k[i], n = nah(q.x, q.y, 2, NB2); for (let j = 0; j < n; j++) {
      const e = S.e[NB2[j]], T = LISTE[e.t]; if (e.p < 0 || T.art || T.kl === 2 || e.hp <= 0) continue; const dx = e.x - q.x, dy = e.y - q.y; if (dx * dx + dy * dy > (T.r + .4) * (T.r + .4)) continue; S.k.splice(i, 1); const P = PL[e.p], w = zufall(); let was = 'geld', m = 0;
      if (w < .42) { m = 500 + FL(zufall() * 8) * 100; P.geld += m; P.st.bern += m; } else if (w < .58) { was = 'heil'; for (const o of S.e) if (o.p === e.p && !LISTE[o.t].art && o.hp > 0) o.hp = LISTE[o.t].hp; } else if (w < .74) { was = 'rang'; const l = nah(e.x, e.y, 4, NB3); for (let u = 0; u < l; u++) { const o = S.e[NB3[u]]; if (o.p === e.p && !LISTE[o.t].art && LISTE[o.t].W && o.r < 3) o.r++; } } else if (w < .86) { was = 'einheit'; const t = P.frak ? 'walross' : 'rochen'; neueEinheit(TYP[t].i, e.p, e.x + .8, e.y, 0); } else if (w < .95) { was = 'blick'; S.z.push({ id: S.gid++, k: 'blick', p: e.p, x: e.x, y: e.y, r: 22, t0: S.t, t1: S.t + 300, dx: 0, dy: 0, l: 0, h: null }); } else { was = 'krebs'; schade(e, T.hp * .25, null, null, -1); }
      melde(['kiste', e.p, was, q.x, q.y, m]); break;
    }
  }
}

/* ---------- Ende ---------- */
function besiegt(p) { const P = PL[p]; if (P.tot) return; P.tot = S.t || 1; melde(['besiegt', p]); for (const e of S.e) if (e.p === p && e.hp > 0) { const T = LISTE[e.t]; if (T.f === 3) { e.p = -1; continue; } e.hp = 0; e.tot = 1; melde(['tot', e.id, e.t, e.p, e.x, e.y, e.a, 0]); } }
function pruefeEnde() {
  if (S.ende || S.t % 10) return; for (let p = 0; p < PL.length; p++) { if (PL[p].tot) continue; let da = false; for (const e of S.e) if (e.p === p && e.hp > 0) { const T = LISTE[e.t]; if ((T.art && T.kat === 'bau' && T.f !== 3) || T.wird) { da = true; break; } } if (!da) besiegt(p); }
  const teams = new Set(); for (const P of PL) if (!P.tot) teams.add(P.team); if (teams.size <= 1 && new Set(PL.map(P => P.team)).size > 1) { S.ende = S.t; S.sieger = teams.size ? [...teams][0] : -1; melde(['ende', S.sieger]); }
}

/* ---------- Ein Rechenschritt ---------- */
export const melde = ev => { L.ev.push(ev); };
export function schritt(sp, befehle) {
  nimm(sp); S.t++; zaehle(); einsortieren(); if (befehle) for (const [p, c] of befehle) befehl(p, c);
  if (S.t % 5 < 4) sichtRechnen(S.t % 5);
  if (KI && !S.ende) for (const P of PL) if (P.ki >= 0 && !P.tot) KI(P);
  for (let p = 0; p < PL.length; p++) if (!PL[p].tot) { baustellen(p); fertigung(p); }
  const n = S.e.length; for (let i = 0; i < n; i++) { const e = S.e[i]; if (e.hp <= 0) continue; const T = LISTE[e.t]; if (T.art) haus(e, T); else if (e.p >= 0) einheit(e, T); }
  stossen(); geschosse(); zonen(); strandgut(); nachwachsen(); pruefeEnde();
  let k = 0, hin = false; for (let i = 0; i < S.e.length; i++) { const e = S.e[i]; if (e.hp > 0) S.e[k++] = e; else { L.id[e.id] = undefined; if (LISTE[e.t].art) hin = true; } } S.e.length = k; if (hin) hindernisse();
  if (S.t % 200 === 0) { const w = PL.map(() => 0); for (const e of S.e) if (e.p >= 0 && !LISTE[e.t].art) w[e.p] += LISTE[e.t].kost; S.lauf.push(w.concat(PL.map(P => FL(P.st.bern)))); }
}
