/* =====================================================================
   Alles, was knallt, raucht, leuchtet und wieder verschwindet.
   Schwarm   viele gleiche Modelle mit einem Zeichenbefehl (Einheiten, Gebäude, Trümmer)
   Teilchen  Rauch, Feuer, Funken, Staub
   Striche   Leuchtspuren, Seile, Lichtstrahlen
   Boden     Auswahlringe, Zielmarken, Druckwellen
   Balken    Lebensbalken über den Einheiten
   Spuren    Brandflecken und Kettenspuren, die liegen bleiben
   ===================================================================== */
import * as T3 from 'three';
import { uni, texPartikel, modellStoff, schattenStoff } from './stoffe.js';
import { dingGeo } from './modelle.js';

const zz = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const TON = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export class Schwarm {
  constructor(geo, einfach, szene, { schatten = true, max = 8 } = {}) { this.geo0 = geo; this.einfach = einfach; this.sz = szene; this.schatten = schatten; this.n = 0; this.m = null; this.gross(max); }
  gross(max) {
    const alt = this.m, g = this.geo0.clone(), at = k => { const a = new T3.InstancedBufferAttribute(new Float32Array(max * 4), 4); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.a = at('iA'); this.b = at('iB'); this.c = at('iC');
    const m = new T3.InstancedMesh(g, modellStoff(this.einfach), max); m.instanceMatrix.setUsage(T3.DynamicDrawUsage); m.customDepthMaterial = schattenStoff(); m.castShadow = this.schatten; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false;
    if (alt) { m.instanceMatrix.array.set(alt.instanceMatrix.array); for (const k of ['iA', 'iB', 'iC']) g.getAttribute(k).array.set(alt.geometry.getAttribute(k).array); this.sz.remove(alt); alt.geometry.dispose(); alt.dispose(); } this.m = m; this.max = max; this.sz.add(m);
  }
  los() { this.n = 0; }
  /* Ort, Drehung, Neigung über die Bodennormale (nx, nz), Größe, dann die drei Zusatzwerte */
  setz(x, h, z, r, nx, nz, s, a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, sy = s) {
    if (this.n >= this.max) this.gross(this.max * 2); const i = this.n++, M = this.m.instanceMatrix.array, o = i * 16, ny = Math.sqrt(Math.max(.1, 1 - nx * nx - nz * nz)), c = Math.cos(r), q = -Math.sin(r);
    // vorne entlang des Bodens, hoch ist die Normale, rechts das Kreuzprodukt
    let fx = c, fz = q, d = fx * nx + fz * nz; fx -= nx * d; let fy = -ny * d; fz -= nz * d; const l = 1 / Math.sqrt(fx * fx + fy * fy + fz * fz); fx *= l; fy *= l; fz *= l; const rx = fy * nz - fz * ny, ry = fz * nx - fx * nz, rz = fx * ny - fy * nx;
    M[o] = fx * s; M[o + 1] = fy * s; M[o + 2] = fz * s; M[o + 3] = 0; M[o + 4] = nx * sy; M[o + 5] = ny * sy; M[o + 6] = nz * sy; M[o + 7] = 0; M[o + 8] = rx * s; M[o + 9] = ry * s; M[o + 10] = rz * s; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = h; M[o + 14] = z; M[o + 15] = 1;
    const k = i * 4, A = this.a.array, B = this.b.array, C = this.c.array; A[k] = a0; A[k + 1] = a1; A[k + 2] = a2; A[k + 3] = a3; B[k] = b0; B[k + 1] = b1; B[k + 2] = b2; B[k + 3] = b3; C[k] = c0; C[k + 1] = c1; C[k + 2] = c2; C[k + 3] = c3; return i;
  }
  fertig() { const m = this.m, n = this.n; m.count = n; m.visible = n > 0; if (!n) return; for (const a of [m.instanceMatrix, this.a, this.b, this.c]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
  weg() { this.sz.remove(this.m); this.m.geometry.dispose(); this.m.dispose(); }
}

/* Viele Vierecke mit eigenen Werten */
class Haufen {
  constructor(szene, stoff, felder, max, ordnung) {
    const g = this.g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.max = max; this.n = 0; this.a = []; this.F = {};
    for (const k in felder) { const a = new T3.InstancedBufferAttribute(new Float32Array(max * felder[k]), felder[k]); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); this.a.push(a); this.F[k] = a.array; } this.m = new T3.Mesh(g, stoff); this.m.frustumCulled = false; this.m.renderOrder = ordnung; this.m.matrixAutoUpdate = false; szene.add(this.m);
  }
  los() { this.n = 0; }
  fertig() { const n = this.n; this.g.instanceCount = n; this.m.visible = n > 0; if (n) for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } }
}
const teilStoff = add => new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T3.AdditiveBlending : T3.NormalBlending, uniforms: { uT: { value: texPartikel() } },
  vertexShader: 'attribute vec4 iP, iF; attribute vec2 iR; varying vec2 vU; varying vec4 vF; void main(){ float c = cos(iR.x), s = sin(iR.x); vec2 p = position.xy, q = vec2(c * p.x - s * p.y, s * p.x + c * p.y); vec4 v = viewMatrix * vec4(iP.xyz, 1.); v.xy += q * iP.w; v.z += iP.w * .5; gl_Position = projectionMatrix * v; vU = (p * .485 + .5) * .5 + vec2(mod(iR.y, 2.), floor(iR.y / 2.)) * .5; vF = iF; }',
  fragmentShader: 'uniform sampler2D uT; varying vec2 vU; varying vec4 vF; void main(){ vec4 t = texture2D(uT, vU); gl_FragColor = vec4(vF.rgb * t.rgb, vF.a * t.a);' + TON + '}' });
const strichStoff = add => new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? T3.AdditiveBlending : T3.NormalBlending, vertexShader: 'attribute vec4 iV, iN, iF; varying vec2 vU; varying vec4 vF; void main(){ vec4 a = viewMatrix * vec4(iV.xyz, 1.), b = viewMatrix * vec4(iN.xyz, 1.); vec2 d = b.xy - a.xy; float l = max(length(d), .0001); vec2 n = vec2(-d.y, d.x) / l; float t = position.x * .5 + .5; vec4 v = mix(a, b, t); v.xy += n * position.y * mix(iV.w, iN.w, t); gl_Position = projectionMatrix * v; vU = vec2(t, position.y); vF = iF; }',
  fragmentShader: `varying vec2 vU; varying vec4 vF; void main(){ float k = 1. - vU.y * vU.y; ${add ? 'gl_FragColor = vec4(vF.rgb * (k * k + pow(k, 8.) * 1.2), vF.a * smoothstep(0., .08, vU.x));' : 'gl_FragColor = vec4(vF.rgb * (.55 + .45 * k), vF.a);'}${TON}}` });
const bodenStoff = () => new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { uZeit: uni.uZeit },
  vertexShader: 'attribute vec4 iP, iQ, iF; varying vec2 vU; varying vec4 vF, vQ; void main(){ vec2 p = position.xy * iP.w; vec2 q = vec2(iQ.x * p.x - iQ.y * p.y, iQ.y * p.x + iQ.x * p.y); vU = position.xy; vF = iF; vQ = iQ; gl_Position = projectionMatrix * viewMatrix * vec4(iP.x + q.x, iP.y, iP.z + q.y, 1.); }',
  fragmentShader: `uniform float uZeit; varying vec2 vU; varying vec4 vF, vQ; float ri(float r, float m, float b){ return smoothstep(b, b * .45, abs(r - m)); }
    void main(){ float r = length(vU), w = atan(vU.y, vU.x), a = 0., p = vQ.w; int k = int(vQ.z + .5);
      if (k == 0) a = pow(max(0., 1. - r), 1.4);
      else if (k == 1) { float s = abs(fract(w / 6.28318 * 4. + .125) - .5); a = ri(r, .86, .085) * (.45 + .55 * smoothstep(.18, .24, s)) + smoothstep(.95, .2, r) * .1; }
      else if (k == 2) { float t = 1. - p, m = .25 + t * .65; float s = smoothstep(.13, .1, abs(fract(w / 6.28318 * 3. + .25) - .5)); a = ri(r, m, .1) * .8 + s * smoothstep(m + .02, m - .3, r) * smoothstep(m - .34, m - .3, r); a *= t * 1.5; }
      else if (k == 3) { float t = 1. - p; a = ri(r, .55 + t * .3, .09) + smoothstep(.07, .05, min(abs(vU.x), abs(vU.y))) * step(.35, r) * step(r, .95); a *= min(1., t * 2.); }
      else if (k == 4) { float bog = smoothstep(.46, .36, abs(w)); a = bog * (ri(r, p, .09) + ri(r, p - .16, .06) * .6 + ri(r, p - .3, .04) * .35) * (1. - p * .7); }
      else if (k == 5) a = ri(r, p, .05 + p * .06) * (1. - p);
      else if (k == 6) { vec2 q = abs(vU); float m = max(q.x, q.y); a = smoothstep(.86, .93, m) * .9 + .32 + .12 * sin((vU.x + vU.y) * 14. - uZeit * 4.); }
      else if (k == 7) { float s = step(.5, fract(w / 6.28318 * 12. + uZeit * .3)); a = ri(r, .93, .05) * s + ri(r, .8 - .5 * fract(uZeit * .7), .03) * .6 + smoothstep(1., .3, r) * .13; }
      if (a < .01) discard; gl_FragColor = vec4(vF.rgb, vF.a * min(a, 1.));${TON}}` });
const balkenStoff = uBild => new T3.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uBild }, vertexShader: 'attribute vec4 iP, iV, iF; uniform vec2 uBild; varying vec2 vU; varying vec4 vV, vF; varying float vB; void main(){ vec4 c = projectionMatrix * viewMatrix * vec4(iP.xyz, 1.); vec2 g = vec2(iP.w, 11.); vec2 o = floor((c.xy / c.w * .5 + .5) * uBild) + position.xy * g * .5; c.xy = (o / uBild * 2. - 1.) * c.w; gl_Position = c; vU = position.xy * g * .5; vV = iV; vF = iF; vB = iP.w; }',
  /* iV: Leben, zweiter Balken (-1 keiner), Rang, Schrittweite der Striche. iF: Farbe und Deckkraft */
  fragmentShader: `varying vec2 vU; varying vec4 vV, vF; varying float vB; void main(){ vec2 h = vec2(vB * .5, 5.5), p = vU; vec4 c = vec4(0.); float x = (p.x + h.x - 1.) / (vB - 2.);
      if (p.y > -2.5 && p.y < 2.5) { bool in1 = p.y > -1.5 && p.y < 1.5 && abs(p.x) < h.x - 1.; c = vec4(.02, .04, .07, .82); if (in1) { if (x < vV.x) { float s = vV.w > 0. ? step(.9, fract(x * vV.w)) * .45 : 0.; c = vec4(vF.rgb * (1.12 - .22 * step(p.y, -.5)) * (1. - s), 1.); } else c = vec4(.1, .13, .17, .85); } }
      if (vV.y >= 0. && p.y < -2.5 && p.y > -5.5) { c = vec4(.02, .04, .07, .82); if (p.y > -4.5 && abs(p.x) < h.x - 1. && x < vV.y) c = vec4(.96, .66, .12, 1.); }
      if (vV.z > .5 && p.y > 2.5) { float q = p.x + h.x - 1., i = floor(q / 5.); if (q > 0. && i < vV.z) { float u = mod(q, 5.) - 2., v = p.y - 3.; if (abs(u) + abs(v) < 2.1) c = vec4(1., .82, .28, 1.); } }
      if (c.a < .01) discard; gl_FragColor = vec4(c.rgb, c.a * vF.a);
      #include <colorspace_fragment>
    }` });

/* Farben als lineare Werte */
const L = h => { const c = new T3.Color(h); return [c.r, c.g, c.b]; };
export const BALKENFARBE = { gut: L('#4aa3ff'), mittel: L('#ffd23c'), wenig: L('#ff7a1a'), feind: L('#e9edf2') };

export class Effekte {
  constructor(szene, welt, stufe, thema) {
    this.sz = szene; this.w = welt; this.stufe = stufe; this.menge = [.45, .8, 1][stufe]; this.staub = L(thema.dunst).map(v => v * .72); this.stark = 0; const T = { iP: 4, iF: 4, iR: 2 }, max = [900, 2200, 3600][stufe];
    this.max = max; this.P = new Float32Array(max * 20); this.np = 0; this.hell = new Haufen(szene, teilStoff(true), T, max, 7); this.matt = new Haufen(szene, teilStoff(false), T, max, 6);
    const S = { iV: 4, iN: 4, iF: 4 }; this.glanz = new Haufen(szene, strichStoff(true), S, 700, 8); this.seile = new Haufen(szene, strichStoff(false), S, 160, 5); this.linien = [];
    this.boden = new Haufen(szene, bodenStoff(), { iP: 4, iQ: 4, iF: 4 }, 900, 3); this.marken = []; this.uBild = { value: new T3.Vector2(800, 600) }; this.balken = new Haufen(szene, balkenStoff(this.uBild), { iP: 4, iV: 4, iF: 4 }, 700, 20);
    this.ballons = []; this.truemmer = []; this.sBallon = new Schwarm(dingGeo('ballon'), welt.einfach, szene, { schatten: stufe > 0 }); this.sTruemmer = [0, 1].map(i => new Schwarm(dingGeo('truemmer' + i), welt.einfach, szene, { schatten: stufe > 0, max: 32 })); this.spaeter = [];
  }
  /* ---------- Teilchen: Ort, Tempo, Leben, Größe von/bis, Farbe, Deckkraft, Bild, leuchtend, Schwerkraft, Luftwiderstand ---------- */
  p(x, h, y, vx, vh, vy, leben, g0, g1, f, a, bild = 0, hell = 0, schwer = 0, luft = 0) {
    if (this.np >= this.max) { if (!hell || Math.random() < .5) return; this.np = this.max - 1; } const P = this.P, o = this.np++ * 20; P[o] = x; P[o + 1] = h; P[o + 2] = y; P[o + 3] = vx; P[o + 4] = vh; P[o + 5] = vy; P[o + 6] = 0; P[o + 7] = leben; P[o + 8] = g0; P[o + 9] = g1; P[o + 10] = f[0]; P[o + 11] = f[1]; P[o + 12] = f[2]; P[o + 13] = a; P[o + 14] = Math.random() * TAU; P[o + 15] = bild === 1 ? zz(-1, 1) : 0; P[o + 16] = bild; P[o + 17] = hell; P[o + 18] = schwer; P[o + 19] = luft;
  }
  strich(x0, h0, y0, x1, h1, y1, b0, b1, f, a, leben = .07) { this.linien.push([x0, h0, y0, x1, h1, y1, b0, b1, f[0], f[1], f[2], a, leben, leben]); }
  strichJetzt(H, x0, h0, y0, x1, h1, y1, b0, b1, r, g, b, a) { if (H.n >= H.max) return; const i = H.n++ * 4, V = H.F.iV, N = H.F.iN, F = H.F.iF; V[i] = x0; V[i + 1] = h0; V[i + 2] = y0; V[i + 3] = b0; N[i] = x1; N[i + 1] = h1; N[i + 2] = y1; N[i + 3] = b1; F[i] = r; F[i + 1] = g; F[i + 2] = b; F[i + 3] = a; }
  /* Bodenzeichen für dieses eine Bild */
  zeichen(x, h, y, gr, r, art, wert, f, a) { const H = this.boden; if (H.n >= H.max) return; const i = H.n++ * 4, P = H.F.iP, Q = H.F.iQ, F = H.F.iF; P[i] = x; P[i + 1] = h; P[i + 2] = y; P[i + 3] = gr; Q[i] = Math.cos(r); Q[i + 1] = Math.sin(r); Q[i + 2] = art; Q[i + 3] = wert; F[i] = f[0]; F[i + 1] = f[1]; F[i + 2] = f[2]; F[i + 3] = a; }
  /* Bodenzeichen, das eine Weile läuft (Zielmarke, Druckwelle) */
  marke(x, y, gr, art, f, a, dauer, r = 0, hoch = .07) { this.marken.push({ x, y, h: this.w.hoehe(x, y) + hoch, gr, art, f, a, t: 0, d: dauer, r }); }
  leben(x, h, y, breite, wert, zwei, rang, striche, f, a) { const H = this.balken; if (H.n >= H.max) return; const i = H.n++ * 4, P = H.F.iP, V = H.F.iV, F = H.F.iF; P[i] = x; P[i + 1] = h; P[i + 2] = y; P[i + 3] = breite; V[i] = wert; V[i + 1] = zwei; V[i + 2] = rang; V[i + 3] = striche; F[i] = f[0]; F[i + 1] = f[1]; F[i + 2] = f[2]; F[i + 3] = a; }
  dann(s, fn) { this.spaeter.push([s, fn]); }

  /* ---------- Rezepte ---------- */
  funken(x, h, y, n, k = 1, f = [3, 1.6, .5]) { n = Math.ceil(n * this.menge); for (let i = 0; i < n; i++) { const a = zz(0, TAU), v = zz(1, 4.2) * k; this.p(x, h, y, Math.cos(a) * v, zz(1, 4.5) * k, Math.sin(a) * v, zz(.18, .5), .045 * k + .02, .01, f, 1, 0, 1, 11, .5); } }
  mundfeuer(x, h, y, r, k) { const c = Math.cos(r), s = Math.sin(r); this.p(x + c * .1 * k, h, y + s * .1 * k, 0, 0, 0, .06, .34 * k, .16 * k, [4, 2.4, .9], 1, 3, 1); this.p(x, h, y, 0, 0, 0, .05, .22 * k, .3 * k, [2.6, 1.3, .4], .9, 0, 1); if (k > .7) for (let i = 0; i < 5 * this.menge; i++) this.p(x, h, y, c * zz(.6, 2.6) * k, zz(0, .5), s * zz(.6, 2.6) * k, zz(.4, .9), .12 * k, .42 * k, [.5, .48, .45], .34, 1, 0, -.3, 3); }
  puff(x, h, y, n, k, f = this.staub, a = .4) { n = Math.ceil(n * this.menge); for (let i = 0; i < n; i++) { const w = zz(0, TAU), v = zz(.3, 1.6) * k; this.p(x, h + .06, y, Math.cos(w) * v, zz(.2, .8) * k, Math.sin(w) * v, zz(.5, 1.1), .14 * k, .5 * k, f, a, 1, 0, -.1, 2.4); } }
  /* k: 0.4 Einschlag, 1 Fahrzeug, 2 Gebäude, 4 Superwaffe */
  knall(x, y, h, k, { brand = 1, luft = 0, nass = 0 } = {}) {
    const m = this.menge, hb = this.w.hoehe(x, y); if (h === undefined) h = hb + .2 * k; this.p(x, h + .1, y, 0, 0, 0, .1 + k * .03, 1.5 * k, .5 * k, [5, 3.4, 1.7], 1, 0, 1); this.p(x, h + .1, y, 0, 0, 0, .14 + k * .04, .5 * k, 1.5 * k, [3, 1.5, .5], .8, 3, 1);
    for (let i = 0; i < (5 + 6 * k) * m; i++) { const a = zz(0, TAU), v = zz(.2, 1.5) * k; this.p(x + Math.cos(a) * .12 * k, h + zz(0, .3) * k, y + Math.sin(a) * .12 * k, Math.cos(a) * v, zz(.3, 1.9) * k, Math.sin(a) * v, zz(.22, .55) + k * .06, .2 * k + .06, .55 * k, nass ? [.5, .8, 1] : [2.8, zz(.75, 1.25), .22], .95, 1, 1, 0, 2.2); }
    for (let i = 0; i < (3 + 5 * k) * m; i++) { const a = zz(0, TAU), v = zz(.1, .8) * k, g = zz(.05, .16); this.p(x + Math.cos(a) * .2 * k, h + zz(.1, .5) * k, y + Math.sin(a) * .2 * k, Math.cos(a) * v, zz(.5, 1.6) * Math.sqrt(k), Math.sin(a) * v, zz(.8, 1.8) + k * .3, .28 * k + .06, .95 * k, nass ? [.8, .88, .95] : [g, g * .95, g * .9], nass ? .4 : .62, 1, 0, -.25, 1.3); }
    this.funken(x, h, y, 5 + 7 * k, .6 + k * .5); if (luft) return; for (let i = 0; i < (4 + 6 * k) * m; i++) { const a = i / (4 + 6 * k) / m * TAU + zz(0, .4), v = zz(1.6, 2.8) * Math.sqrt(k); this.p(x, hb + .08, y, Math.cos(a) * v, zz(.1, .4), Math.sin(a) * v, zz(.5, 1.1), .16 * k + .05, .6 * k + .1, this.staub, .42, 1, 0, 0, 3.4); }
    this.marke(x, y, 1.9 * k, 5, [1, .8, .5], .55, .28 + k * .07); this.marke(x, y, 2.6 * k, 0, [1.6, .8, .25], .5, .22); if (brand) this.spur?.brand(x, y, .55 * k + .16, Math.min(.95, .5 + k * .25)); if (k >= .9) this.stark = Math.max(this.stark, Math.min(1, k * .3) * this.nah(x, y));
  }
  nah(x, y) { const d = Math.hypot(x - (this.mx || 0), y - (this.my || 0)); return Math.max(0, 1 - d / 22); }
  /* Trümmer fliegen, kullern und versinken */
  schrott(x, y, h, n, k, f) { n = Math.ceil(n * this.menge); for (let i = 0; i < n; i++) { const a = zz(0, TAU), v = zz(.8, 3) * Math.sqrt(k); if (this.truemmer.length > 140) this.truemmer.shift(); this.truemmer.push({ x, y, h: h + .2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vh: zz(2.4, 5.4) * Math.sqrt(k), r: a, nx: 0, nz: 0, wx: zz(-7, 7), wz: zz(-7, 7), px: 0, pz: 0, s: zz(.5, 1.1) * k, t: 0, f, art: i & 1 }); } }
  ballon(x, y, h, f) { this.ballons.push({ x, y, h, f, t: 0, vx: zz(-.2, .5), vy: zz(-.35, .15), r: zz(0, 6), z: Math.random() }); }

  schritt(dt, zeit, sicht) {
    const w = this.w; for (let i = this.spaeter.length - 1; i >= 0; i--) if ((this.spaeter[i][0] -= dt) <= 0) { const f = this.spaeter[i][1]; this.spaeter.splice(i, 1); f(); }
    // Teilchen bewegen und in die beiden Haufen verteilen
    const P = this.P, A = this.hell, B = this.matt; A.los(); B.los(); for (let i = 0; i < this.np; i++) {
      const o = i * 20; let t = P[o + 6] += dt; const l = P[o + 7]; if (t >= l) { const e = --this.np * 20; if (e !== o) P.copyWithin(o, e, e + 20); i--; continue; } t /= l; const br = Math.exp(-P[o + 19] * dt); P[o + 3] *= br; P[o + 5] *= br; P[o + 4] = P[o + 4] * br - P[o + 18] * dt; P[o] += P[o + 3] * dt; P[o + 1] += P[o + 4] * dt; P[o + 2] += P[o + 5] * dt; P[o + 14] += P[o + 15] * dt;
      const H = P[o + 17] ? A : B, n = H.n++, a = P[o + 13] * (t < .12 ? .4 + t * 5 : 1) * (1 - t) * (P[o + 17] ? 1 : 1.15 - t * .3), e = 1 - (1 - t) * (1 - t), q = H.F.iP, f = H.F.iF, R = H.F.iR; q[n * 4] = P[o]; q[n * 4 + 1] = P[o + 1]; q[n * 4 + 2] = P[o + 2]; q[n * 4 + 3] = P[o + 8] + (P[o + 9] - P[o + 8]) * e; const k = P[o + 17] ? 1 - t * .55 : 1; f[n * 4] = P[o + 10] * k; f[n * 4 + 1] = P[o + 11] * k * (P[o + 17] ? 1 - t * .5 : 1); f[n * 4 + 2] = P[o + 12] * k; f[n * 4 + 3] = a; R[n * 2] = P[o + 14]; R[n * 2 + 1] = P[o + 16];
    } A.fertig(); B.fertig();
    for (let i = this.linien.length - 1; i >= 0; i--) { const l = this.linien[i]; l[12] -= dt; if (l[12] <= 0) { this.linien.splice(i, 1); continue; } this.strichJetzt(this.glanz, l[0], l[1], l[2], l[3], l[4], l[5], l[6], l[7], l[8], l[9], l[10], l[11] * l[12] / l[13]); }
    for (let i = this.marken.length - 1; i >= 0; i--) { const m = this.marken[i]; m.t += dt / m.d; if (m.t >= 1) { this.marken.splice(i, 1); continue; } this.zeichen(m.x, m.h, m.y, m.gr, m.r, m.art, m.t, m.f, m.art === 0 ? m.a * (1 - m.t) : m.a); }
    // Trümmer
    for (const s of this.sTruemmer) s.los(); for (let i = this.truemmer.length - 1; i >= 0; i--) { const q = this.truemmer[i]; q.t += dt; if (q.t > 6) { this.truemmer.splice(i, 1); continue; } q.vh -= 12 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.h += q.vh * dt; const b = w.hoehe(q.x, q.y) + .04; if (q.h < b) { q.h = b; if (q.vh < -1.5) { q.vh *= -.32; if (q.t < 2) this.puff(q.x, b, q.y, 1, .5 * q.s); } else q.vh = 0; const r = Math.exp(-6 * dt); q.vx *= r; q.vy *= r; q.wx *= r; q.wz *= r; } else if (q.t < 1.1 && Math.random() < dt * 22 * this.menge) this.p(q.x, q.h, q.y, 0, .2, 0, .7, .08, .26, [.12, .11, .1], .5, 1, 0, -.2); q.px += q.wx * dt; q.pz += q.wz * dt; const u = q.t > 4.5 ? (q.t - 4.5) * .2 : 0; this.sTruemmer[q.art].setz(q.x, q.h - u, q.y, q.r, Math.sin(q.px) * .8, Math.sin(q.pz) * .55, q.s, 0, 0, 0, 0, q.f[0], q.f[1], q.f[2], -.45, 99, 0, 0, 0); } for (const s of this.sTruemmer) s.fertig();
    // Rettungsballons steigen auf und treiben davon
    const S = this.sBallon; S.los(); for (let i = this.ballons.length - 1; i >= 0; i--) { const b = this.ballons[i]; b.t += dt; if (b.t > 7) { this.ballons.splice(i, 1); continue; } const st = Math.min(1, b.t * 1.4); b.h += dt * (1.1 + b.t * .35) * st; b.x += b.vx * dt * st; b.y += b.vy * dt * st; if (sicht && !sicht(b.x, b.y) && b.t < 1) continue; const s = Math.min(1, b.t * 3) * (b.t > 6 ? 7 - b.t : 1) * 1.15; S.setz(b.x, b.h, b.y, b.r + Math.sin(b.t) * .4, Math.sin(b.t * 2.1) * .12, Math.cos(b.t * 1.7) * .1, s, 0, .8, 0, b.t * 9, b.f[0], b.f[1], b.f[2], 0, 99, 1, b.z, 0); } S.fertig(); this.stark = Math.max(0, this.stark - dt * 1.7);
  }
  los() { this.boden.los(); this.balken.los(); this.glanz.los(); this.seile.los(); }
  fertig() { this.boden.fertig(); this.balken.fertig(); this.glanz.fertig(); this.seile.fertig(); }
}

/* ---------- Brandflecken und Kettenspuren in einer Textur, die über dem Boden liegt ---------- */
export class Spuren {
  constructor(re, n, stufe) {
    this.re = re; this.n = n; const g = [512, 1024, 2048][stufe]; this.t = new T3.WebGLRenderTarget(g, g, { depthBuffer: false, magFilter: T3.LinearFilter, minFilter: T3.LinearFilter }); this.sz = new T3.Scene(); this.kam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.uhr = 0;
    const st = new T3.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T3.CustomBlending, blendEquation: T3.AddEquation, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, uniforms: { uN: { value: n } }, vertexShader: 'attribute vec4 iP, iQ; uniform float uN; varying vec2 vU; varying vec4 vQ; void main(){ vec2 p = position.xy * vec2(iP.z, iP.w), q = vec2(iQ.x * p.x - iQ.y * p.y, iQ.y * p.x + iQ.x * p.y) + iP.xy; vU = position.xy; vQ = iQ; gl_Position = vec4(q / uN * 2. - 1., 0., 1.); }', fragmentShader: 'varying vec2 vU; varying vec4 vQ; void main(){ if (vQ.z < .5) { float r = length(vU), w = atan(vU.y, vU.x), z = .72 + .2 * sin(w * 5. + vQ.x * 9.) + .1 * sin(w * 11. + vQ.y * 7.); gl_FragColor = vec4(smoothstep(z, z * .25, r) * vQ.w, 0., 0., 0.); } else { gl_FragColor = vec4(0., (1. - vU.y * vU.y) * vQ.w, 0., 0.); } }' });
    this.H = new Haufen(this.sz, st, { iP: 4, iQ: 4 }, 400, 0);
    this.blass = new T3.Scene(); this.blass.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T3.CustomBlending, blendEquation: T3.ReverseSubtractEquation, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(.0041, .0082, 0., 0.); }' })));
    const a = re.getRenderTarget(), c = re.getClearColor(new T3.Color()), al = re.getClearAlpha(); re.setRenderTarget(this.t); re.setClearColor(0, 0); re.clear(true, false, false); re.setRenderTarget(a); re.setClearColor(c, al); uni.uSpur.value = this.t.texture;
  }
  stempel(x, y, l, b, r, art, k) { const H = this.H; if (H.n >= H.max) return; const i = H.n++ * 4, P = H.F.iP, Q = H.F.iQ; P[i] = x; P[i + 1] = y; P[i + 2] = l; P[i + 3] = b; Q[i] = Math.cos(r); Q[i + 1] = Math.sin(r); Q[i + 2] = art; Q[i + 3] = k; }
  brand(x, y, r, k) { this.stempel(x, y, r * 1.5, r * 1.5, Math.random() * 6.28, 0, k); }
  /* zwei schmale Streifen hinter einem Kettenfahrzeug */
  kette(x, y, a, r, l) { const c = Math.cos(a), s = Math.sin(a), q = r * .72, b = r * .2; this.stempel(x - s * q, y + c * q, l, b, a, 1, .3); this.stempel(x + s * q, y - c * q, l, b, a, 1, .3); }
  schritt(dt) {
    this.uhr += dt; const blass = this.uhr > 1.6; if (!this.H.n && !blass) return; const re = this.re, a = re.getRenderTarget(), au = re.autoClear, sh = re.shadowMap.autoUpdate; re.autoClear = false; re.shadowMap.autoUpdate = false; re.setRenderTarget(this.t); if (blass) { this.uhr = 0; re.render(this.blass, this.kam); } this.H.fertig(); if (this.H.n) re.render(this.sz, this.kam); re.setRenderTarget(a); re.autoClear = au; re.shadowMap.autoUpdate = sh; this.H.los();
  }
  waerme() { this.stempel(-9, -9, 0, 0, 0, 0, 0); this.uhr = 2; this.schritt(0); }
  weg() { this.t.dispose(); }
}
