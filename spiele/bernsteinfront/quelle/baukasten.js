/* =====================================================================
   Baukasten für die 3D-Modelle. Jedes Modell wird zu EINER Geometrie mit
   Zusatzangaben je Eckpunkt, damit eine ganze Armee mit einem Zeichenbefehl
   auf den Schirm kommt:
     farbe  rgb und wie stark die Spielerfarbe durchkommt
     stoff  rau, metallisch, leuchtend, Muster (Blechfugen, Rost)
     teil   Art der Bewegung (Turm, Rad, Bein …) und der Drehpunkt dazu
   Vorne ist +x, oben +y, rechts +z. Ein Feld ist 1 lang.
   ===================================================================== */
import * as T3 from 'three';

/* Farbe, rau, metallisch, leuchtet, Spielerfarbe, Muster (0 glatt, bis .5 Blechfugen, bis 1 auch Rost) */
export const STOFF = {
  weiss: ['#e9edf0', .5, .05, 0, 0, .35], creme: ['#d9d3c3', .7, 0, 0, 0, .3], navy: ['#24405f', .5, .15, 0, 0, .35], himmel: ['#7fa9c9', .5, .1, 0, 0, .3],
  team: ['#ffffff', .48, .08, 0, 1, .3], teamalt: ['#e8e0d6', .72, .15, 0, 1, .8], teamlicht: ['#ffffff', .4, 0, .9, 1, 0],
  glas: ['#16324a', .08, .4, 0, 0, 0], glashell: ['#8fc0dc', .1, .15, .1, 0, 0], fenster: ['#ffc25c', .4, 0, .5, 0, 0], licht: ['#ffdf94', .3, 0, .85, 0, 0], blaulicht: ['#7fd4ff', .3, 0, .95, 0, 0],
  gummi: ['#23282d', .9, 0, 0, 0, .1], messing: ['#c79a45', .32, .85, 0, 0, .15], kupfer: ['#b56a3c', .4, .8, 0, 0, .3], chrom: ['#c8d2da', .22, .9, 0, 0, .1],
  rost: ['#8a4f30', .85, .25, 0, 0, 1], stahl: ['#59626a', .55, .6, 0, 0, .75], dunkel: ['#33393f', .65, .5, 0, 0, .6], mennige: ['#a8542f', .75, .15, 0, 0, .85], schwarz: ['#1a1c1f', .8, .2, 0, 0, .3],
  kette: ['#3a3d40', .8, .45, 0, 0, 0], holz: ['#8d6a45', .85, 0, 0, 0, .2], planke: ['#a5845c', .85, 0, 0, 0, .2], beton: ['#9a958a', .92, 0, 0, 0, .45], sandsack: ['#b39f77', .95, 0, 0, 0, .1],
  glut: ['#ff6a12', .5, 0, .8, 0, 0], bern: ['#f08a14', .16, .05, .3, 0, 0], wasser: ['#3f9fd0', .06, .1, .3, 0, 0], haut: ['#e2b28d', .7, 0, 0, 0, 0], gelb: ['#f0c330', .6, 0, 0, 0, .1], oel: ['#1d5a7a', .7, 0, 0, 0, .1],
  ziegel: ['#96543d', .9, 0, 0, 0, .5], stoffhell: ['#efe6d2', .9, 0, 0, 0, 0], braun: ['#5d4632', .85, 0, 0, 0, .1], tau: ['#c9b083', .95, 0, 0, 0, 0], koralle: ['#e88f6a', .8, 0, 0, 0, 0], rosa: ['#d99bb2', .8, 0, 0, 0, 0], tang: ['#4c6b35', .8, 0, 0, 0, 0], tanghell: ['#7d8f3c', .8, 0, 0, 0, 0], muschel: ['#efdcc9', .5, 0, 0, 0, 0], fels: ['#7a7468', .95, 0, 0, 0, 0], eis: ['#cfe9f5', .15, .05, .08, 0, 0], knochen: ['#e6dfcd', .8, 0, 0, 0, 0]
};
/* Arten von Bewegung, siehe Verformung in bild.js */
export const FEST = 0, TURM = 1, ROHR = 2, ROTOR = 3, RAD = 4, PROP = 5, BEIN = 6, RADAR = 7, KETTE = 9, WEHEN = 10, SCHAUFEL = 12, KOLBEN = 13, ARM = 14, LADUNG = 15;

const hex = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const rr = (l, w, r, n = 3) => { const p = []; r = Math.min(r, l / 2, w / 2); for (const [cx, cz, a0] of [[l / 2 - r, w / 2 - r, 0], [-l / 2 + r, w / 2 - r, 1], [-l / 2 + r, -w / 2 + r, 2], [l / 2 - r, -w / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; };
/* Querschnitt als Oval: Breite, Höhe nach oben und unten, Mitte y */
export const oval = (w, ho, y = 0, hu = ho, n = 12) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return [c * w, y + s * (s > 0 ? ho : hu)]; });
/* Querschnitt eines Bootes: Kiel unten, Deck oben gerade */
export const spant = (w, ho, hu, k = .35) => [[w, ho], [-w, ho], [-w * .92, hu + (ho - hu) * .45], [-w * k, hu], [w * k, hu], [w * .92, hu + (ho - hu) * .45]];
export const kreis = (r, n = 16, d = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i + d) / n * Math.PI * 2) * r, Math.sin((i + d) / n * Math.PI * 2) * r]);

export class Bau {
  constructor() { this.P = []; this.N = []; this.F = []; this.S = []; this.T = []; this.m = new T3.Matrix4(); this.st = []; this.te = [0, 0, 0, 0]; this.s('stahl'); }
  s(n, k = 1) { const q = STOFF[n]; if (!q) throw Error('Stoff ' + n); const c = hex(q[0]); this.f = [c[0] * k, c[1] * k, c[2] * k, q[4]]; this.o = [q[1], q[2], q[3], q[5]]; return this; }
  /* Art der Bewegung und Drehpunkt. Der Punkt wird sofort mit der hier gültigen Lage umgerechnet,
     damit spätere Verschiebungen einzelner Bauteile ihn nicht mitnehmen */
  t(k = 0, x = 0, y = 0, z = 0) { const v = new T3.Vector3(x, y, z).applyMatrix4(this.m); this.te = [k, v.x, v.y, v.z]; return this; }
  /* alles in fn verschoben, gedreht, skaliert */
  in(x, y, z, fn, { rx = 0, ry = 0, rz = 0, s = 1, sx = 1, sy = 1, sz = 1 } = {}) { this.st.push(this.m.clone()); this.m.multiply(new T3.Matrix4().compose(new T3.Vector3(x, y, z), new T3.Quaternion().setFromEuler(new T3.Euler(rx, ry, rz)), new T3.Vector3(s * sx, s * sy, s * sz))); fn(this); this.m = this.st.pop(); return this; }
  /* einmal normal, einmal gespiegelt (links und rechts) */
  zwei(fn) { const t = this.te; fn(this, 1); this.st.push(this.m.clone()); this.m.multiply(new T3.Matrix4().makeScale(1, 1, -1)); this.te = t; fn(this, -1); this.m = this.st.pop(); this.te = t; return this; }
  /* Dreiecke aufnehmen. knick: Kanten flacher als dieser Winkel werden weich gezeichnet */
  auf(tris, knick = .6) {
    const sp = this.m.determinant() < 0, v = new T3.Vector3(), Q = [], c = Math.cos(knick), key = p => Math.round(p[0] * 2e3) + ',' + Math.round(p[1] * 2e3) + ',' + Math.round(p[2] * 2e3), M = new Map();
    for (const t of tris) { const a = t.map(p => { v.set(p[0], p[1], p[2]).applyMatrix4(this.m); return [v.x, v.y, v.z]; }); if (sp) a.reverse(); const u = [a[1][0] - a[0][0], a[1][1] - a[0][1], a[1][2] - a[0][2]], w = [a[2][0] - a[0][0], a[2][1] - a[0][1], a[2][2] - a[0][2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-9) continue; Q.push({ a, n: [n[0] / l, n[1] / l, n[2] / l], g: l }); }
    if (knick > 0) for (const q of Q) for (const p of q.a) { const k = key(p); if (!M.has(k)) M.set(k, []); M.get(k).push(q); }
    const te = this.te;
    for (const q of Q) for (const p of q.a) { let n = q.n; if (knick > 0) { let x = 0, y = 0, z = 0; for (const o of M.get(key(p))) if (o.n[0] * q.n[0] + o.n[1] * q.n[1] + o.n[2] * q.n[2] > c) { x += o.n[0] * o.g; y += o.n[1] * o.g; z += o.n[2] * o.g; } const l = Math.hypot(x, y, z) || 1; n = [x / l, y / l, z / l]; } this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.F.push(...this.f); this.S.push(...this.o); this.T.push(...te); }
    return this;
  }
  /* Kiste mit gebrochenen Kanten, y ist die Unterkante. ol/ob: oben schmaler, dx: oben nach vorn versetzt, f: Fase */
  k(l, h, w, x = 0, y = 0, z = 0, { f = Math.min(l, h, w) * .12, ol = 1, ob = 1, dx = 0, dz = 0, rx = 0, ry = 0, rz = 0 } = {}) {
    const H = [l / 2, h / 2, w / 2], fo = p => { const k = (p[1] + H[1]) / h; return [p[0] * (1 + (ol - 1) * k) + dx * k, p[1], p[2] * (1 + (ob - 1) * k) + dz * k]; };
    const E = (s, ax) => fo([0, 1, 2].map(i => s[i] * (H[i] - (i === ax ? 0 : f)))), tris = [], mid = fo([0, 0, 0]);
    const poly = p => { const c = [0, 1, 2].map(i => p.reduce((a, q) => a + q[i], 0) / p.length), u = [0, 1, 2].map(i => p[1][i] - p[0][i]), v = [0, 1, 2].map(i => p[2][i] - p[0][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[0] * (c[0] - mid[0]) + n[1] * (c[1] - mid[1]) + n[2] * (c[2] - mid[2]) < 0) p = p.slice().reverse(); for (let i = 1; i < p.length - 1; i++) tris.push([p[0], p[i], p[i + 1]]); };
    for (let ax = 0; ax < 3; ax++) { const b = (ax + 1) % 3, c = (ax + 2) % 3; for (const s of [-1, 1]) { if (ax === 1 && s < 0 && y <= .02 && f < .05) continue; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([m, n]) => { const g = [0, 0, 0]; g[ax] = s; g[b] = m; g[c] = n; return E(g, ax); }); poly(q); } }
    if (f > 0) { for (let ax = 0; ax < 3; ax++) { const b = (ax + 1) % 3, c = (ax + 2) % 3; for (const m of [-1, 1]) for (const n of [-1, 1]) { const g = s => { const q = [0, 0, 0]; q[ax] = s; q[b] = m; q[c] = n; return q; }; poly([E(g(-1), b), E(g(1), b), E(g(1), c), E(g(-1), c)]); } } for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) poly([E([a, b, c], 0), E([a, b, c], 1), E([a, b, c], 2)]); }
    return this.in(x, y + h / 2, z, () => this.auf(tris, 0), { rx, ry, rz });
  }
  /* Drehkörper: Profil [[Radius, Höhe], …] um die y-Achse. a: Achse 'x','y','z' */
  d(pr, x = 0, y = 0, z = 0, { n = 14, a = 'y', knick = .7, von = 0, bis = 1, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const t = [], seg = Math.max(1, Math.round(n * (bis - von))), P = (i, k) => { const w = (von + (bis - von) * i / seg) * Math.PI * 2; return [Math.cos(w) * pr[k][0], pr[k][1], Math.sin(w) * pr[k][0]]; };
    for (let k = 0; k < pr.length - 1; k++) for (let i = 0; i < seg; i++) { const A = P(i, k), B = P(i + 1, k), C = P(i + 1, k + 1), D = P(i, k + 1); if (pr[k][0] > 1e-6) t.push([A, C, B]); if (pr[k + 1][0] > 1e-6) t.push([A, D, C]); }
    return this.in(x, y, z, () => this.auf(t, knick), { rx: rx + (a === 'z' ? Math.PI / 2 : 0), ry, rz: rz + (a === 'x' ? -Math.PI / 2 : 0), sx, sy, sz });
  }
  /* Rohr, Kegel, Scheibe */
  r(r1, r2, h, x = 0, y = 0, z = 0, o = {}) { const f = o.f === undefined ? Math.min(r1, r2, h) * .12 : o.f, p = o.offen ? [[r1, 0], [r2, h]] : f > .004 && r2 > f ? [[0, 0], [r1, 0], [r2, h - f], [r2 - f, h], [0, h]] : r2 > .001 ? [[0, 0], [r1, 0], [r2, h], [0, h]] : [[0, 0], [r1, 0], [0, h]]; return this.d(p, x, y, z, o); }
  /* hohles Rohr mit sichtbarer Öffnung */
  hohl(ra, ri, h, x = 0, y = 0, z = 0, o = {}) { return this.d([[ri, h * .3], [ri, h], [ra, h], [ra, 0], [0, 0]].reverse().concat([[ri, h * .3], [0, h * .3]]), x, y, z, o); }
  /* Kugel oder Kuppel, von/bis in Bruchteilen von oben (0) nach unten (1) */
  g(r, x = 0, y = 0, z = 0, { n = 14, m = 8, oben = 0, unten = 1, ...o } = {}) { const p = []; for (let i = 0; i <= m; i++) { const w = (unten + (oben - unten) * i / m) * Math.PI; p.push([Math.sin(w) * r, Math.cos(w) * r]); } return this.d(p, x, y, z, { n, knick: 1, ...o }); }
  /* Ring */
  ring(R, r, x = 0, y = 0, z = 0, { n = 18, m = 6, a = 'y', ...o } = {}) { const p = []; for (let i = 0; i <= m; i++) { const w = i / m * Math.PI * 2; p.push([R + Math.cos(w) * r, Math.sin(w) * r]); } return this.d(p, x, y, z, { n, a, knick: 1.2, ...o }); }
  /* Haut über mehrere gleich lange Punktringe */
  haut(ringe, { knick = .6, zu = true, offen = false } = {}) {
    const t = [], n = ringe[0].length; for (let k = 0; k < ringe.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (offen && j === 0) continue; const A = ringe[k][i], B = ringe[k][j], C = ringe[k + 1][j], D = ringe[k + 1][i]; t.push([A, C, B], [A, D, C]); }
    if (zu) for (const [R, um] of [[ringe[0], 0], [ringe[ringe.length - 1], 1]]) { const c = [0, 1, 2].map(i => R.reduce((a, q) => a + q[i], 0) / n); for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.push(um ? [c, R[j], R[i]] : [c, R[i], R[j]]); } }
    if (zu) { let v = 0; const m = ringe[0][0]; for (const [p, q, r] of t) { const a = [0, 1, 2].map(i => p[i] - m[i]), b = [0, 1, 2].map(i => q[i] - m[i]), c = [0, 1, 2].map(i => r[i] - m[i]); v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]); } if (v < 0) for (const q of t) q.reverse(); }
    return this.auf(t, knick);
  }
  /* Grundriss [[x,z],…] nach oben gestapelt: Lagen [Höhe, Größe x, Größe z, dx, dz] */
  lagen(g, l, o = {}) { return this.in(o.x || 0, o.y || 0, o.z || 0, () => this.haut(l.map(([y, sx = 1, sz = sx, dx = 0, dz = 0]) => g.map(([x, z]) => [x * sx + dx, y, z * sz + dz])), o), o); }
  /* Spanten wie im Schiffbau: [[x, [[z,y],…]],…] */
  spanten(l, o = {}) { return this.in(o.x || 0, o.y || 0, o.z || 0, () => this.haut(l.map(([x, p]) => p.map(([z, y]) => [x, y, z])), o), o); }
  /* Seitenansicht [[x,y],…] auf Breite w gezogen, Reihenfolge gegen den Uhrzeigersinn */
  p(pts, w, x = 0, y = 0, z = 0, { knick = .5, ...o } = {}) {
    if (T3.ShapeUtils.isClockWise(pts.map(q => new T3.Vector2(q[0], q[1])))) pts = pts.slice().reverse(); const t = [], n = pts.length, v = pts.map(q => new T3.Vector2(q[0], q[1])), h = w / 2;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = pts[i], b = pts[j]; t.push([[a[0], a[1], h], [a[0], a[1], -h], [b[0], b[1], -h]], [[a[0], a[1], h], [b[0], b[1], -h], [b[0], b[1], h]]); }
    for (const [a, b, c] of T3.ShapeUtils.triangulateShape(v, [])) { t.push([[...pts[a], h], [...pts[b], h], [...pts[c], h]], [[...pts[c], -h], [...pts[b], -h], [...pts[a], -h]]); }
    return this.in(x, y, z, () => this.auf(t, knick), o);
  }
  /* Stange zwischen zwei Punkten */
  st2(a, b, r = .02, n = 5) { const A = new T3.Vector3(...a), B = new T3.Vector3(...b), d = B.clone().sub(A), l = d.length(), q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()), t = []; const R = kreis(r, n).map(([x, z]) => [new T3.Vector3(x, 0, z).applyQuaternion(q).add(A), new T3.Vector3(x, l, z).applyQuaternion(q).add(A)]); for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = [R[i][0], R[j][0], R[j][1], R[i][1]].map(v => [v.x, v.y, v.z]); t.push([p[0], p[2], p[1]], [p[0], p[3], p[2]]); } return this.auf(t, 1.5); }
  /* fertige Geometrie, doppelte Eckpunkte zusammengelegt */
  fertig() {
    const n = this.P.length / 3, M = new Map(), idx = [], ein = []; for (let i = 0; i < n; i++) { let k = ''; for (let j = 0; j < 3; j++) k += Math.round(this.P[i * 3 + j] * 4e3) + ','; for (let j = 0; j < 3; j++) k += Math.round(this.N[i * 3 + j] * 60) + ','; for (let j = 0; j < 4; j++) k += Math.round(this.F[i * 4 + j] * 255) + ',' + Math.round(this.S[i * 4 + j] * 50) + ',' + Math.round(this.T[i * 4 + j] * 200) + ','; let q = M.get(k); if (q === undefined) { q = ein.length; M.set(k, q); ein.push(i); } idx.push(q); }
    const g = new T3.BufferGeometry(), neu = (A, w, T, f = 1) => { const a = new T(ein.length * w); ein.forEach((s, i) => { for (let j = 0; j < w; j++) a[i * w + j] = f === 1 ? A[s * w + j] : Math.max(-f, Math.min(f, Math.round(A[s * w + j] * f))); }); return a; };
    g.setAttribute('position', new T3.BufferAttribute(neu(this.P, 3, Float32Array), 3)); g.setAttribute('normal', new T3.BufferAttribute(neu(this.N, 3, Int16Array, 32767), 3, true)); g.setAttribute('farbe', new T3.BufferAttribute(neu(this.F, 4, Uint8Array, 255), 4, true)); g.setAttribute('stoff', new T3.BufferAttribute(neu(this.S, 4, Uint8Array, 255), 4, true)); g.setAttribute('teil', new T3.BufferAttribute(neu(this.T, 4, Float32Array), 4));
    g.setIndex(ein.length > 65535 ? new T3.BufferAttribute(new Uint32Array(idx), 1) : new T3.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
