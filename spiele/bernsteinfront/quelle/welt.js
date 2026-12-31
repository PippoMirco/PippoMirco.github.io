/* =====================================================================
   Die Landschaft einer Karte: Gelände, Wasser, Felsen, Tang, Wracks,
   Kleinkram am Boden und der Bernstein, der beim Abbauen kleiner wird.
   Nichts hier beeinflusst das Spiel, es ist nur das Bild dazu.
   In der Szene gilt: Spielfeld x = Welt x, Spielfeld y = Welt z, Höhe = Welt y.
   ===================================================================== */
import * as T3 from 'three';
import { landStoff, wasserStoff, modellStoff, schattenStoff, uni } from './stoffe.js';
import { felsGeo, dekoGeo, wrackGeo } from './modelle.js';
import { rausch, fbm, h2 } from './karten.js';

const mi = Math.min, ma = Math.max, fl = Math.floor;
const DEKOR = {
  sand: [['muschel', .012], ['seestern', .005], ['steine', .02], ['gras', .01], ['pfahl', .002], ['anker', .001], ['boje', .0015]],
  watt: [['muschel', .02], ['steine', .01], ['gras', .016], ['pfahl', .006], ['boje', .002], ['anker', .0012]],
  tief: [['steine', .03], ['faecher', .005], ['muschel', .004], ['anker', .0015]],
  koralle: [['faecher', .03], ['seestern', .012], ['muschel', .018], ['gras', .008], ['anker', .001]],
  tang: [['gras', .045], ['tang', .008], ['steine', .01], ['muschel', .005], ['boje', .001]],
  eis: [['steine', .016], ['pfahl', .002], ['boje', .0016], ['anker', .001]]
};
const FEST_A = [0, 0, 0, 0], FEST_B = [1, 1, 1, 0], FEST_C = [99, 1, .3, 1];

/* Viele gleiche Dinge, die sich nicht bewegen. l: [[x, h, z, Größe, Drehung], …] */
export function streu(geo, l, einfach, { schatten = true, zufall = false } = {}) {
  const g = geo.clone(), n = l.length, m = new T3.InstancedMesh(g, modellStoff(einfach), n), e = (k, w) => g.setAttribute(k, new T3.InstancedBufferAttribute(new Float32Array(w), 4, false, 1 << 20));
  e('iA', FEST_A); e('iB', FEST_B); if (zufall) { const c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([99, 1, h2(i, 7, 3), 1], i * 4); g.setAttribute('iC', new T3.InstancedBufferAttribute(c, 4)); } else e('iC', FEST_C);
  const M = m.instanceMatrix.array; l.forEach(([x, h, z, s, r, sy = s], i) => lage(M, i * 16, x, h, z, r, s, sy)); m.customDepthMaterial = schattenStoff(); m.castShadow = schatten; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
}
/* Matrix direkt schreiben: Ort, Drehung um die Hochachse, Größe */
export function lage(M, o, x, h, z, r, s, sy = s) { const c = Math.cos(r), q = Math.sin(r); M[o] = c * s; M[o + 1] = 0; M[o + 2] = -q * s; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = sy; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = q * s; M[o + 9] = 0; M[o + 10] = c * s; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = h; M[o + 14] = z; M[o + 15] = 1; }

export class Welt {
  constructor(M, stufe, sonne) {
    this.M = M; this.n = M.n; this.einfach = stufe === 0 ? 1 : 0; this.stufe = stufe; this.g = new T3.Group(); const n = this.n;
    this.R = 12; while ((n + 2 * this.R) % 24) this.R++; this.fein();
    this.bodenBauen(); this.wasserBauen(sonne); this.felsen(); this.wracks(); this.kleinkram(); this.bernsteinBauen();
  }
  basis(x, y) { return (fbm(x * .055, y * .055, this.M.saat + 50, 3) - .5) * 1.1; }
  /* Feines Höhengitter, zwei Punkte je Feld, dazu ein Streifen außerhalb der Karte */
  fein() {
    const M = this.M, n = this.n, R = this.R, m = n + 1, w = this.w = (n + 2 * R) * 2 + 1, H = this.H = new Float32Array(w * w), at = (x, y) => M.H[mi(n, ma(0, y)) * m + mi(n, ma(0, x))];
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const X = i / 2 - R, Y = j / 2 - R, x = mi(n, ma(0, X)), y = mi(n, ma(0, Y)), xi = Math.round(x), yi = Math.round(y), tx = x - xi, ty = y - yi, wx = [.5 * (.5 - tx) * (.5 - tx), .75 - tx * tx, .5 * (.5 + tx) * (.5 + tx)], wy = [.5 * (.5 - ty) * (.5 - ty), .75 - ty * ty, .5 * (.5 + ty) * (.5 + ty)];
      let h = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) h += at(xi + a, yi + b) * wx[a + 1] * wy[b + 1];
      const b = this.basis(x, y), roh = mi(1, ma(0, h - b - .25)); h += (rausch(X * 1.45, Y * 1.45, 5) - .5) * roh * 1.1 + (rausch(X * 3.1, Y * 3.1, 9) - .5) * roh * .45 + (rausch(X * .7, Y * .7, 6) - .5) * .06;
      const d = ma(ma(-X, X - n), ma(-Y, Y - n)); if (d > 0) h += mi(d, 8) * .28 + (rausch(X * .35, Y * .35, 4) - .4) * mi(1, d * .25) * 2.6; H[j * w + i] = h;
    }
  }
  /* Höhe an einer Stelle */
  hoehe(x, y) { const w = this.w; let u = (x + this.R) * 2, v = (y + this.R) * 2; u = u < 0 ? 0 : u > w - 1.001 ? w - 1.001 : u; v = v < 0 ? 0 : v > w - 1.001 ? w - 1.001 : v; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * w + i, H = this.H; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + w] * (1 - a) + H[k + w + 1] * a) * b; }
  /* Höhe, auf der ein Fahrzeug steht: Luftkissen schweben über dem Wasser */
  standHoehe(x, y, kl) { const h = this.hoehe(x, y); if (kl !== 1 || !this.wasserDa) return h; const c = this.nahWasser[(mi(this.n - 1, ma(0, y | 0))) * this.n + mi(this.n - 1, ma(0, x | 0))]; return c ? ma(h, this.basis(x, y) - .1) : h; }

  bodenBauen() {
    const M = this.M, n = this.n, w = this.w, H = this.H, sp = new Uint8Array(n * n * 4), t = M.typ, nahe = (x, y, a, r) => { let d = 9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; if (t[Y * n + X] === a) d = mi(d, Math.sqrt(i * i + j * j)); } return d; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = y * n + x, a = t[c], q = c * 4; sp[q] = a === 1 ? 255 : a === 6 ? 210 : 0; const nw = nahe(x, y, 2, 2); sp[q + 1] = a === 2 ? 255 : a === 4 && nw < 9 ? 230 : nw < 1.2 ? 170 : nw < 2.3 ? 80 : 0; const nt = a === 5 ? 0 : nahe(x, y, 5, 2); sp[q + 2] = nt === 0 ? 255 : nt < 1.2 ? 170 : nt < 2.3 ? 90 : 0; sp[q + 3] = M.voll[c] ? 255 : 0; }
    const T = new T3.DataTexture(sp, n, n, T3.RGBAFormat); T.magFilter = T.minFilter = T3.LinearFilter; T.needsUpdate = true; this.splat = T;
    const stoff = this.landMat = landStoff(M, T, this.einfach), schritt = this.einfach ? 2 : 1, k = 48 / schritt, idx = new Uint16Array(k * k * 6); let o = 0;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const a = j * (k + 1) + i, b = a + 1, c = a + k + 1, d = c + 1; if ((i + j) & 1) { idx.set([a, c, b, b, c, d], o); } else idx.set([a, c, d, a, d, b], o); o += 6; }
    const ix = new T3.BufferAttribute(idx, 1), anz = (w - 1) / 48; for (let cy = 0; cy < anz; cy++) for (let cx = 0; cx < anz; cx++) {
      const P = new Float32Array((k + 1) * (k + 1) * 3), N = new Float32Array((k + 1) * (k + 1) * 3); let q = 0;
      for (let j = 0; j <= k; j++) for (let i = 0; i <= k; i++) { const gx = cx * 48 + i * schritt, gy = cy * 48 + j * schritt, h = H[gy * w + gx], nx = H[gy * w + ma(0, gx - 1)] - H[gy * w + mi(w - 1, gx + 1)], ny = H[ma(0, gy - 1) * w + gx] - H[mi(w - 1, gy + 1) * w + gx], l = Math.hypot(nx, 1, ny); P[q] = gx / 2 - this.R; P[q + 1] = h; P[q + 2] = gy / 2 - this.R; N[q] = nx / l; N[q + 1] = 1 / l; N[q + 2] = ny / l; q += 3; }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setIndex(ix); g.computeBoundingSphere(); g.computeBoundingBox(); const m = new T3.Mesh(g, stoff); m.receiveShadow = true; m.castShadow = g.boundingBox.max.y > 1.2; m.matrixAutoUpdate = false; this.g.add(m);
    }
  }
  wasserBauen(sonne) {
    const M = this.M, n = this.n, t = M.typ, w = this.w; this.nahWasser = new Uint8Array(n * n); this.wasserDa = false;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (t[y * n + x] === 2) { this.wasserDa = true; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < n && Y < n && i * i + j * j < 11) this.nahWasser[Y * n + X] = 1; } }
    if (!this.wasserDa) return; const P = [], T = [], I = [], id = new Map(), ecke = (gx, gy) => { const k = gy * w + gx; let q = id.get(k); if (q === undefined) { q = P.length / 3; id.set(k, q); const x = gx / 2 - this.R, y = gy / 2 - this.R, h = this.basis(x, y) - .1; P.push(x, h, y); T.push(h - this.H[k]); } return q; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (this.nahWasser[y * n + x]) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const gx = (x + this.R) * 2 + i, gy = (y + this.R) * 2 + j, a = ecke(gx, gy), b = ecke(gx + 1, gy), c = ecke(gx, gy + 1), d = ecke(gx + 1, gy + 1); if (ma(T[a], T[b], T[c], T[d]) > -.04) I.push(a, c, b, b, c, d); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('tief', new T3.BufferAttribute(new Float32Array(T), 1)); g.setIndex(I); this.wasser = new T3.Mesh(g, wasserStoff(M, this.einfach, sonne)); this.wasser.renderOrder = 1; this.wasser.matrixAutoUpdate = false; this.g.add(this.wasser);
  }
  /* In Gebiete aufgeteilt, damit nur gezeichnet wird, was die Kamera sieht */
  verteilt(geo, l, o) { const F = 40, m = new Map(); for (const e of l) { const k = fl(e[0] / F) * 99 + fl(e[2] / F); if (!m.has(k)) m.set(k, []); m.get(k).push(e); } for (const a of m.values()) this.g.add(streu(geo, a, this.einfach, o)); }
  felsen() {
    const M = this.M, n = this.n, t = M.typ, S = M.saat, l = [[], [], []], w = [[], []]; const frei = (x, y) => { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const a = t[Y * n + X]; if (a !== 1) return true; } return false; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const a = t[y * n + x], z = h2(x, y, S + 1), z2 = h2(x, y, S + 2), z3 = h2(x, y, S + 3);
      if (a === 1 && z < (frei(x, y) ? .42 : .1)) { const X = x + .2 + z2 * .6, Y = y + .2 + z3 * .6, s = .55 + z3 * .75; l[fl(z2 * 3) % 3].push([X, this.hoehe(X, Y) - .1, Y, s, z * 40, s * (.8 + z2 * .5)]); }
      if (a === 5) for (let k = 0; k < (this.stufe ? 2 : 1); k++) { const u = h2(x * 3 + k, y, S + 5), v = h2(x, y * 3 + k, S + 6), X = x + u, Y = y + v, s = .75 + h2(x, y, S + 7 + k) * .65; w[(x + y + k) & 1].push([X, this.hoehe(X, Y) - .05, Y, s, u * 9]); }
    }
    l.forEach((a, i) => { if (a.length) this.verteilt(felsGeo(M.thema, i), a); }); w.forEach((a, i) => { if (a.length) this.verteilt(dekoGeo('tang', i), a, { zufall: true }); });
  }
  wracks() { for (const w of this.M.wracks) { const m = streu(wrackGeo(w.art, w.l, w.b), [[w.x, this.hoehe(w.x, w.y) - .12, w.y, 1, -Math.atan2(w.dy, w.dx)]], this.einfach); const r = w.art === 'wal' ? 0 : (h2(w.x * 2, w.y * 2, 5) - .5) * .16; if (r) { const M4 = new T3.Matrix4(); m.getMatrixAt(0, M4); M4.multiply(new T3.Matrix4().makeRotationX(r)); m.setMatrixAt(0, M4); } this.g.add(m); } }
  kleinkram() {
    const M = this.M, n = this.n, S = M.saat, l = {}; this.deko = []; const D = DEKOR[M.thema] || DEKOR.sand;
    for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) { const c = y * n + x; if (M.typ[c] !== 0 || M.voll[c]) continue; let z = h2(x, y, S + 21); for (const [art, p] of D) { if (z < p) { const v = fl(h2(x, y, S + 22) * 3), k = art + v, u = h2(x, y, S + 23), q = h2(x, y, S + 24), X = x + .2 + u * .6, Y = y + .2 + q * .6; (l[k] = l[k] || { art, v, a: [] }).a.push([X, this.hoehe(X, Y), Y, .75 + u * .55, q * 6.28]); break; } z -= p; } }
    for (const k in l) { const q = l[k], m = streu(dekoGeo(q.art, q.v), q.a, this.einfach, { zufall: true, schatten: q.art !== 'gras' && this.stufe > 0 }); this.g.add(m); this.deko.push([m, q.a]); }
  }
  /* Unter einem neuen Gebäude verschwindet der Kleinkram */
  platzMachen(x0, y0, x1, y1) { for (const [m, a] of this.deko) { let neu = false; a.forEach((p, i) => { if (p[3] && p[0] > x0 && p[0] < x1 && p[2] > y0 && p[2] < y1) { p[3] = 0; lage(m.instanceMatrix.array, i * 16, p[0], -20, p[2], 0, 0); neu = true; } }); if (neu) m.instanceMatrix.needsUpdate = true; } }

  bernsteinBauen() {
    const M = this.M, n = this.n, S = M.saat, l = [[], [], []]; this.bern = []; for (let c = 0; c < n * n; c++) { if (!M.voll[c]) continue; const x = c % n, y = fl(c / n), v = fl(h2(x, y, S + 31) * 3), X = x + .25 + h2(x, y, S + 32) * .5, Y = y + .25 + h2(x, y, S + 33) * .5; l[v].push([X, this.hoehe(X, Y), Y, 1, h2(x, y, S + 34) * 6.28, c]); }
    l.forEach((a, v) => { if (!a.length) return; const m = streu(dekoGeo('bern', v), a.map(e => e.slice(0, 5)), this.einfach); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); this.g.add(m); this.bern.push({ m, a, w: new Int16Array(a.length).fill(-1) }); }); this.bernStand(M.bern);
  }
  /* Vorrat anzeigen: je weniger übrig ist, desto kleiner die Brocken */
  bernStand(b) { for (const { m, a, w } of this.bern) { let neu = false; for (let i = 0; i < a.length; i++) { const e = a[i], v = b[e[5]] >> 4; if (v === w[i]) continue; w[i] = v; const s = v <= 0 ? 0 : .5 + mi(1.15, Math.sqrt(v / 42) * .85); lage(m.instanceMatrix.array, i * 16, e[0], s ? e[1] : -30, e[2], e[4], s); neu = true; } if (neu) m.instanceMatrix.needsUpdate = true; } }
  weg() { this.g.traverse(o => { if (o.geometry && o.geometry !== undefined) o.geometry.dispose(); }); this.splat.dispose(); this.landMat.dispose(); if (this.wasser) this.wasser.material.dispose(); }
}
