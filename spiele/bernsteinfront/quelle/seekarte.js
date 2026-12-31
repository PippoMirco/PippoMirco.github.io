/* =====================================================================
   Die Seekarte rechts oben und die Kartenvorschau in der Lobby.
   ===================================================================== */
import { LISTE, FARBEN } from './regeln.js';
import { hausSichtbar, nimm } from './sim.js';
import { zeichenPfad } from './symbole.js';

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], mi = Math.min, ma = Math.max;
/* Land, Land dunkel, Fels, Wasser, Abgrund, Furt, Tang */
const FARB = {
  sand: ['#c9a56f', '#9c7a4a', '#6d5239', '#2c6f80', '#1a1410', '#7a8a6e', '#6f7440'], watt: ['#a3937a', '#7b6d58', '#4d463c', '#3f6675', '#15181a', '#6d7d78', '#58603c'], tief: ['#6c7078', '#4c5159', '#2e333c', '#1b4a66', '#04080e', '#3d4a58', '#3c5a52'],
  koralle: ['#dcc89c', '#b99d70', '#95685a', '#2aa3a6', '#0a3b4a', '#7cb7a6', '#7d9558'], tang: ['#9b9164', '#746e45', '#46472f', '#356654', '#10201a', '#637a58', '#3f5a2a'], eis: ['#d5e1ea', '#a9bdcb', '#566f84', '#2b688b', '#0b2738', '#86abc0', '#8fa9a0']
};
/* Grundbild einer Karte, ein Punkt je Feld mal f */
export function kartenBild(K, f = 3) {
  const n = K.n, P = (FARB[K.thema] || FARB.sand).map(hex), cv = document.createElement('canvas'); cv.width = cv.height = n * f; const c = cv.getContext('2d'), D = c.createImageData(n * f, n * f), d = D.data, H = K.H, m = n + 1;
  for (let y = 0; y < n * f; y++) for (let x = 0; x < n * f; x++) {
    const gx = x / f, gy = y / f, cx = gx | 0, cy = gy | 0, t = K.typ[cy * n + cx], h = H[cy * m + cx], sx = H[cy * m + cx + 1] - h, sy = H[(cy + 1) * m + cx] - h, hell = ma(-.34, mi(.34, -(sx * .5 + sy * .8) * .34)), k = ma(0, mi(1, .5 - h * .6)); let F;
    if (t === 1) F = P[2].map((v, i) => v + (P[1][i] - v) * mi(1, h * .16)); else if (t === 2) F = P[3]; else if (t === 6) F = P[4]; else if (t === 4) F = P[5]; else if (t === 5) F = P[6]; else if (t === 3) F = P[2]; else F = P[0].map((v, i) => v + (P[1][i] - v) * k);
    const u = 1 + (t === 2 || t === 6 ? 0 : hell) + ((cx * 7 + cy * 13) % 5 - 2) * .008, o = (y * n * f + x) * 4; d[o] = F[0] * u; d[o + 1] = F[1] * u; d[o + 2] = F[2] * u; d[o + 3] = 255;
  } c.putImageData(D, 0, 0); return cv;
}
const bernTupfer = (c, K, bern, f) => { const n = K.n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = bern[y * n + x]; if (v) { c.fillStyle = v > 220 ? '#ffc14d' : '#d9902c'; c.fillRect(x * f, y * f, f, f); } } };
/* Vorschau für die Lobby: Startplätze mit Farben und Zeichen */
export function vorschau(K, px, plaetze = []) {
  const cv = document.createElement('canvas'); cv.width = cv.height = px; const c = cv.getContext('2d'), n = K.n, f = px / n, q = px > 200 ? 4 : 2, g = kartenBild(K, q), gc = g.getContext('2d'); bernTupfer(gc, K, K.voll, q); c.imageSmoothingQuality = 'high'; c.drawImage(g, 0, 0, px, px);
  for (const [art, x, y] of K.neutral) { c.fillStyle = 'rgba(10,20,30,.75)'; c.strokeStyle = '#fff'; c.lineWidth = px / 200; const q = art === 'bohrinsel' ? 3 : 2; c.fillRect(x * f, y * f, q * f, q * f); c.strokeRect(x * f, y * f, q * f, q * f); }
  K.start.forEach(([x, y], i) => { const p = plaetze.find(p => p.platz === i), r = px * .042; c.lineWidth = px / 130; c.strokeStyle = 'rgba(6,14,24,.9)'; if (p) { c.fillStyle = FARBEN[p.farbe].c; zeichenPfad(c, FARBEN[p.farbe].z, x * f, y * f, r); c.fill(); c.stroke(); } else { c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(x * f, y * f, r * .8, 0, 7); c.fill(); c.stroke(); } }); return cv;
}

export class Seekarte {
  constructor(cv, sp, bild, ich) { this.cv = cv; this.c = cv.getContext('2d'); this.sp = sp; this.b = bild; this.ich = ich; this.grund = kartenBild(sp.K, 3); this.boden = document.createElement('canvas'); this.boden.width = this.boden.height = sp.K.n * 3; this.nebel = document.createElement('canvas'); this.nebel.width = this.nebel.height = sp.K.n; this.nc = this.nebel.getContext('2d'); this.nd = this.nc.createImageData(sp.K.n, sp.K.n); this.pings = []; this.n = 0; }
  ping(x, y, art = 'alarm') { this.pings.push({ x, y, art, t: performance.now() }); if (this.pings.length > 12) this.pings.shift(); }
  groesse() { const r = this.cv.getBoundingClientRect(), p = Math.round(r.width * mi(2, devicePixelRatio || 1)); if (p > 10 && this.cv.width !== p) { this.cv.width = this.cv.height = p; } return this.cv.width; }
  welt(ev) { const r = this.cv.getBoundingClientRect(), n = this.sp.K.n; return [ma(0, mi(n, (ev.clientX - r.left) / r.width * n)), ma(0, mi(n, (ev.clientY - r.top) / r.height * n))]; }
  zeichne() {
    const sp = this.sp, S = sp.S, K = sp.K, n = K.n, c = this.c, px = this.groesse(), f = px / n, team = this.b.team, j = performance.now(); nimm(sp);
    if (this.n++ % 14 === 0) { const g = this.boden.getContext('2d'); g.drawImage(this.grund, 0, 0); bernTupfer(g, K, S.bern, 3); }
    c.imageSmoothingEnabled = true; c.drawImage(this.boden, 0, 0, px, px);
    if (team >= 0) { const d = this.nd.data, e = S.erk[team], s = S.si[team]; for (let i = 0; i < n * n; i++) { const o = i * 4; d[o] = 5; d[o + 1] = 12; d[o + 2] = 22; d[o + 3] = s[i] ? 0 : e[i] ? 118 : 248; } this.nc.putImageData(this.nd, 0, 0); c.drawImage(this.nebel, 0, 0, px, px); }
    const eigen = [], q = ma(2, f * 1.15), haus = (T, x, y, p, da) => { const w = T.gr[0] * f, h = T.gr[1] * f; c.globalAlpha = da ? 1 : .6; c.fillStyle = p >= 0 ? FARBEN[S.pl[p].farbe].c : '#dfe6ec'; c.fillRect(x * f - w / 2, y * f - h / 2, w, h); if (T.id === 'hq' && p >= 0) { c.strokeStyle = '#07111c'; c.lineWidth = ma(1, px / 220); zeichenPfad(c, FARBEN[S.pl[p].farbe].z, x * f, y * f, ma(3.4, w * .62)); c.fill(); c.stroke(); } c.globalAlpha = 1; };
    for (const e of S.e) { if (e.hp <= 0) continue; const T = LISTE[e.t]; if (T.art) { if (team < 0 || (e.p >= 0 && S.pl[e.p].team === team) || hausSichtbar(team, e)) haus(T, e.x, e.y, e.p, 1); else if (e.p < 0 && S.erk[team][(e.y | 0) * n + (e.x | 0)]) haus(T, e.x, e.y, -1, 0); continue; } if (e.p < 0) continue; if (S.pl[e.p].team === team && e.p === this.ich) { eigen.push(e); continue; } if (team >= 0 && S.pl[e.p].team !== team && !S.si[team][(e.y | 0) * n + (e.x | 0)]) continue; c.fillStyle = FARBEN[S.pl[e.p].farbe].c; c.fillRect(e.x * f - q / 2, e.y * f - q / 2, q, q); }
    if (team >= 0) for (const g of this.b.geist.values()) haus(LISTE[g.t], g.x, g.y, g.p, 0);
    // eigene Einheiten zuletzt, mit hellem Rand, damit man sie immer findet
    if (eigen.length) { c.fillStyle = 'rgba(255,255,255,.85)'; for (const e of eigen) c.fillRect(e.x * f - q / 2 - 1, e.y * f - q / 2 - 1, q + 2, q + 2); const F = FARBEN[S.pl[this.ich].farbe].c; for (const e of eigen) { c.fillStyle = this.b.wahl.has(e.id) ? '#ffffff' : F; c.fillRect(e.x * f - q / 2, e.y * f - q / 2, q, q); } }
    for (const k of S.k) if (team < 0 || S.si[team][(k.y | 0) * n + (k.x | 0)]) { c.fillStyle = '#ffd27a'; c.fillRect(k.x * f - q * .6, k.y * f - q * .6, q * 1.2, q * 1.2); }
    // was gerade droht
    for (const z of S.z) if (z.k === 'flut' || z.k === 'bohrer') { c.strokeStyle = '#ff9a2b'; c.lineWidth = ma(1.5, px / 150); const a = (j / 500) % 1; if (z.k === 'flut') { c.beginPath(); c.moveTo((z.x - z.dy * z.r) * f, (z.y + z.dx * z.r) * f); c.lineTo((z.x - z.dy * z.r + z.dx * z.l) * f, (z.y + z.dx * z.r + z.dy * z.l) * f); c.lineTo((z.x + z.dy * z.r + z.dx * z.l) * f, (z.y - z.dx * z.r + z.dy * z.l) * f); c.lineTo((z.x + z.dy * z.r) * f, (z.y - z.dx * z.r) * f); c.closePath(); c.stroke(); } else { c.beginPath(); c.arc(z.x * f, z.y * f, z.r * f * (1 + a * .5), 0, 7); c.stroke(); } }
    this.pings = this.pings.filter(p => j - p.t < 2600); for (const p of this.pings) { const t = (j - p.t) / 2600, a = (j - p.t) / 650 % 1; c.strokeStyle = p.art === 'alarm' ? '#ffa02e' : p.art === 'super' ? '#fff3c9' : '#8fd6ff'; c.globalAlpha = 1 - t * .7; c.lineWidth = ma(1.5, px / 130); c.beginPath(); c.arc(p.x * f, p.y * f, (2.5 + (1 - a) * 9) * f, 0, 7); c.stroke(); c.globalAlpha = 1; }
    const E = this.b.ecken; if (E) { c.strokeStyle = '#fff'; c.lineWidth = ma(1.2, px / 200); c.beginPath(); E.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x * f, y * f)); c.closePath(); c.stroke(); }
  }
}
