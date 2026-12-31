/* =====================================================================
   Farben, Texturen und Shader. Alle Texturen werden beim Start ausgerechnet,
   es gibt keine Bilddateien. Die Shader sind die normalen von three.js, in die
   an wenigen Stellen eigene Zeilen eingesetzt werden (Bewegung der Bauteile,
   Spielerfarbe, Blechfugen, Rost, Sichtnebel).
   ===================================================================== */
import * as T3 from 'three';

/* ---------- Werte, die alle Shader gemeinsam benutzen ---------- */
export const uni = {
  uZeit: { value: 0 }, uDreh: { value: 0 }, uLang: { value: 0 }, uDetail: { value: null }, uWolken: { value: null }, uWolkenK: { value: .22 },
  uNebel: { value: null }, uNebelN: { value: 1 }, uNebelAn: { value: 0 }, uSpur: { value: null }, uRinge: { value: Array.from({ length: 6 }, () => new T3.Vector4(0, 0, 0, 0)) }, uRingF: { value: Array.from({ length: 6 }, () => new T3.Vector4(1, 1, 1, 0)) }, uRingN: { value: 0 }, uDunkel: { value: new T3.Color(.02, .035, .06) }, uWind: { value: 1 }
};
const zusammen = u => { for (const k in uni) u[k] = uni[k]; return u; };

/* ---------- Texturen ---------- */
const H = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
export function rauschK(x, y, p, s) { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), x0 = mod(xi, p), x1 = mod(xi + 1, p), y0 = mod(yi, p), y1 = mod(yi + 1, p), a = H(x0, y0, s), b = H(x1, y0, s), c = H(x0, y1, s), d = H(x1, y1, s); return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; }
export function fbmK(u, v, p, s, o = 4) { let w = 0, a = .5, m = 0; for (let i = 0; i < o; i++) { w += rauschK(u * p, v * p, p, s + i * 13) * a; m += a; a *= .5; p *= 2; } return w / m; }
function zellen(u, v, p, s) { // Abstand zur nächsten und zweitnächsten Zelle, kachelbar
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = mod(xi + i, p), cy = mod(yi + j, p), dx = xi + i + H(cx, cy, s) - x, dy = yi + j + H(cx, cy, s + 9) - y, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; id = H(cx, cy, s + 5); } else if (d < b) b = d; } return [Math.sqrt(a), Math.sqrt(b), id];
}
function tex(daten, n, o = {}) { const t = new T3.DataTexture(daten, n, n, o.format || T3.RGBAFormat); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = o.an || 4; t.needsUpdate = true; return t; }
/* fn liefert [Höhe, Helligkeit]. Gespeichert: Normale x, Normale z, Helligkeit, Höhe */
function kachel(n, stark, fn, an) {
  const h = new Float32Array(n * n), l = new Float32Array(n * n), d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [a, b] = fn(x / n, y / n); h[y * n + x] = a; l[y * n + x] = b; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + mod(x - 1, n)] - h[y * n + mod(x + 1, n)], dy = h[mod(y - 1, n) * n + x] - h[mod(y + 1, n) * n + x], k = stark * n / 512; d[i * 4] = 128 + Math.max(-127, Math.min(127, dx * k * 127)); d[i * 4 + 1] = 128 + Math.max(-127, Math.min(127, dy * k * 127)); d[i * 4 + 2] = Math.max(0, Math.min(255, l[i] * 255)); d[i * 4 + 3] = Math.max(0, Math.min(255, h[i] * 255)); } return tex(d, n, { an });
}
const lager = {};
const einmal = (k, f) => lager[k] || (lager[k] = f());
export const texSand = (n, an) => einmal('sand' + n, () => kachel(n, 5.2, (u, v) => { const w = fbmK(u, v, 4, 3, 3), g = rauschK(u * 160, v * 160, 160, 8), r = Math.sin((u * 3 + v * 15 + (w - .5) * 3.4) * 6.2832), k = fbmK(u, v, 5, 21, 3), rip = Math.pow(.5 + .5 * r, 1.5) * Math.max(0, Math.min(1, (k - .32) * 3)); return [rip * .42 + w * .5 + g * .06, .5 + (rip - .4) * .2 + (g - .5) * .2 + (w - .5) * .5]; }, an));
export const texFels = (n, an) => einmal('fels' + n, () => kachel(n, 5, (u, v) => { const w = fbmK(u, v, 5, 31, 5), z = zellen(u + (w - .5) * .12, v + (w - .5) * .1, 7, 4), sp = Math.min(1, (z[1] - z[0]) * 4), s = Math.sin((v * 9 + w * 2.6) * 6.2832) * .5 + .5; return [w * .75 + sp * .22 + s * .1 + z[2] * .12, .28 + w * .55 + sp * .16 + (z[2] - .5) * .2]; }, an));
export const texSchlamm = (n, an) => einmal('schlamm' + n, () => kachel(n, 4, (u, v) => { const w = fbmK(u, v, 6, 51, 4), z = zellen(u + (w - .5) * .05, v + (w - .5) * .05, 9, 14), r = Math.min(1, (z[1] - z[0]) * 7), g = rauschK(u * 90, v * 90, 90, 6); return [r * .5 + w * .25 + g * .04, .32 + r * .28 + (z[2] - .5) * .16 + (w - .5) * .4 + (g - .5) * .1]; }, an));
/* Blech: r Fugen und Nieten, g Schmutz, b Rostflecken, a Kratzer */
export const texDetail = (n = 256) => einmal('detail', () => {
  const d = new Uint8Array(n * n * 4), L = new Float32Array(n * n).fill(1), z = (() => { let s = 7; return () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0) >>> 0) / 4294967296; })(), li = (x0, y0, x1, y1, w, a) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let i = 0; i < w; i++) { const q = mod(x1 - x0 > y1 - y0 ? y + i : y, n) * n + mod(x1 - x0 > y1 - y0 ? x : x + i, n); L[q] = Math.min(L[q], a); } };
  const teile = (x, y, w, h, t) => { if (t === 0 || (w < 40 && h < 40)) { li(x, y, x + w, y + 1, 2, .45); li(x, y, x + 1, y + h, 2, .45); if (z() < .5) for (let i = 6; i < w - 4; i += 9) for (const yy of [y + 6]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) L[mod(yy + b, n) * n + mod(x + i + a, n)] = b ? .6 : 1.35; return; } if (w > h) { const k = Math.floor(w * (.35 + z() * .3)); teile(x, y, k, h, t - 1); teile(x + k, y, w - k, h, t - 1); } else { const k = Math.floor(h * (.35 + z() * .3)); teile(x, y, w, k, t - 1); teile(x, y + k, w, h - k, t - 1); } }; teile(0, 0, n, n, 5);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, u = x / n, v = y / n; d[i * 4] = Math.min(255, L[i] * 160); d[i * 4 + 1] = fbmK(u, v, 6, 61, 4) * 255; d[i * 4 + 2] = fbmK(u, v, 4, 71, 5) * 255; d[i * 4 + 3] = rauschK(u * 90, v * 12, 90, 5) * 255; } return tex(d, n, { an: 4 });
});
export const texWolken = (n = 128) => einmal('wolken', () => { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, w = fbmK(x / n, y / n, 3, 91, 4), k = Math.max(0, Math.min(1, (w - .42) * 5)); d[i] = k * 255; d[i + 1] = fbmK(x / n, y / n, 8, 95, 3) * 255; d[i + 2] = rauschK(x / n * 32, y / n * 32, 32, 97) * 255; d[i + 3] = 255; } return tex(d, n); });
/* Ein Bild mit vier Feldern: weicher Kreis, Rauchwolke, Ring, Stern */
export const texPartikel = () => einmal('partikel', () => {
  const n = 256, h = 128, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const f = (x >= h ? 1 : 0) + (y >= h ? 2 : 0), u = ((x % h) + .5) / h * 2 - 1, v = ((y % h) + .5) / h * 2 - 1, r = Math.sqrt(u * u + v * v), i = (y * n + x) * 4; let a = 0, l = 1;
    if (f === 0) a = Math.pow(Math.max(0, 1 - r), 1.6); else if (f === 1) { const w = fbmK((u + 1) / 2, (v + 1) / 2, 4, 5, 4), k = Math.max(0, 1 - r * r); a = Math.max(0, Math.min(1, (k * 1.25 + (w - .5) * 1.5) * 1.2 - .25)) * Math.min(1, k * 3); l = .62 + w * .5 - v * .18; } else if (f === 2) { const q = (r - .78) / .16; a = Math.exp(-q * q) * (r < 1 ? 1 : 0); } else { const s = Math.max(0, 1 - r), k = 1 / (1 + 90 * Math.min(u * u, v * v)); a = Math.min(1, s * s * k * 1.6 + Math.pow(s, 6)); }
    d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, l * 235)); d[i + 3] = a * 255; } const t = tex(d, n); t.wrapS = t.wrapT = T3.ClampToEdgeWrapping; return t;
});

/* ---------- Modelle ---------- */
const KOPF = `
attribute vec4 farbe; attribute vec4 stoff; attribute vec4 teil; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
uniform float uZeit, uDreh, uLang, uWind;
vec2 dr(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }
void bewege(inout vec3 p, inout vec3 n){
  float k = teil.x; vec3 o = teil.yzw;
  if (k < .5) return;
  if (k < 1.5) { p.xz = dr(p.xz - o.xz, iA.x) + o.xz; n.xz = dr(n.xz, iA.x); }
  else if (k < 2.5) { p.x -= iA.z; p.xy = dr(p.xy - o.xy, iA.y) + o.xy; n.xy = dr(n.xy, iA.y); p.xz = dr(p.xz - o.xz, iA.x) + o.xz; n.xz = dr(n.xz, iA.x); }
  else if (k < 3.5) { float a = uDreh * iC.y + iC.z * 6.28; p.xz = dr(p.xz - o.xz, a) + o.xz; n.xz = dr(n.xz, a); }
  else if (k < 4.5) { float a = -iA.w / max(o.y, .08); p.xy = dr(p.xy - o.xy, a) + o.xy; n.xy = dr(n.xy, a); }
  else if (k < 5.5) { float a = uDreh + iC.z * 6.28; p.yz = dr(p.yz - o.yz, a) + o.yz; n.yz = dr(n.yz, a); }
  else if (k < 6.5) { float a = sin(iA.w) * iA.y * (o.z > 0. ? .75 : -.75); p.xy = dr(p.xy - o.xy, a) + o.xy; n.xy = dr(n.xy, a); }
  else if (k < 7.5) { float a = uLang * iC.y + iC.z * 6.28; p.xz = dr(p.xz - o.xz, a) + o.xz; n.xz = dr(n.xz, a); }
  else if (k < 9.5) { }
  else if (k < 10.5) { float d = length(p - o) * uWind; p.z += sin(uZeit * 3.1 + d * 5. + iC.z * 40. + o.x * 3.) * d * .16; p.x += cos(uZeit * 2.2 + d * 3. + iC.z * 30.) * d * .06; }
  else if (k < 12.5) { float a = -iA.w * 1.6; p.xy = dr(p.xy - o.xy, a) + o.xy; n.xy = dr(n.xy, a); }
  else if (k < 13.5) { p.y += sin(uZeit * 2.6 + iC.z * 9.) * .3 * iC.y; }
  else if (k < 14.5) { float a = sin(uZeit * 9. + iC.z * 40.) * .5 * sign(o.z) + .12 * sign(o.z); p.yz = dr(p.yz - o.yz, a) + o.yz; n.yz = dr(n.yz, a); }
  else if (k > 14.5) { p.y = o.y + (p.y - o.y) * clamp(iC.w, 0., 1.) - (iC.w < .02 ? .1 : 0.); }
}
`;
/* iA: Turmdrehung, Neigung (zu Fuß: Schrittweite), Rückstoß, Weg
   iB: Spielerfarbe, Aufblitzen
   iC: Schnitthöhe beim Bauen (negativ: kein Strom), Drehzahl, Zufall, Ladung bzw. Schaden */
const NEBEL_F = `uniform sampler2D uNebel, uWolken; uniform float uNebelN, uNebelAn, uZeit, uWolkenK; uniform vec3 uDunkel;
float wolke(vec2 w){ return 1. - uWolkenK * texture2D(uWolken, w * .012 + vec2(uZeit * .0035, uZeit * .0018)).r; }
vec3 nebeln(vec3 c, vec2 w){ vec2 ra = min(w, vec2(uNebelN) - w); float aussen = smoothstep(-3., .4, min(ra.x, ra.y)); if (uNebelAn < .5) return mix(uDunkel, c, .25 + .75 * aussen); float s = texture2D(uNebel, w / uNebelN).r * aussen; float g = dot(c, vec3(.3, .55, .15)); return mix(uDunkel, mix(mix(vec3(g), c, .55) * .42, c, smoothstep(.5, 1., s)), smoothstep(.02, .46, s)); }`;
function flicken(m, { detail = 1, still = 0 } = {}) {
  m.onBeforeCompile = s => {
    zusammen(s.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + KOPF + 'varying vec4 vFarbe, vStoff, vTeam; varying vec3 vO, vON, vW; varying vec4 vC; varying float vK;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 pB = position; bewege(pB, objectNormal);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = pB; vFarbe = vec4(pow(farbe.rgb, vec3(2.2)), farbe.a); vStoff = stoff; vTeam = iB; vO = position; vON = normal; vC = iC; vK = teil.x > 8.5 && teil.x < 9.5 ? iA.w : -1e6; if (vK > -1e5) vK = iA.w;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wW = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          wW = instanceMatrix * wW;
        #endif
        vW = (modelMatrix * wW).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vFarbe, vStoff, vTeam; varying vec3 vO, vON, vW; varying vec4 vC; varying float vK; uniform sampler2D uDetail;\n' + NEBEL_F)
      .replace('#include <color_fragment>', `
        float schnitt = abs(vC.x), aus = step(vC.x, 0.);
        if (vO.y > schnitt) { vec3 gi = abs(fract(vO * 3.) - .5); if (max(max(gi.x, gi.y), gi.z) < .462 || vO.y > schnitt + 1.1) discard; }
        vec3 grund = mix(vFarbe.rgb, vTeam.rgb * (.75 + .25 * vFarbe.g), vFarbe.a); float muster = vStoff.w, kante = 0.;
        ${detail ? `
        if (muster > .01) {
          vec3 an = abs(vON); vec2 uv = an.y > .6 ? vO.xz : an.x > an.z ? vO.zy : vO.xy; vec4 de = texture2D(uDetail, uv * .85 + .13); vec4 d2 = texture2D(uDetail, uv * .31 + .37);
          grund *= mix(1., de.r * 1.6, muster * .55); grund *= 1. - muster * .5 * (1. - smoothstep(.25, .7, de.g)); grund *= 1. + (de.a - .5) * .12 * muster;
          float ro = smoothstep(.5, .66, d2.b) * smoothstep(.45, .95, muster); grund = mix(grund, vec3(.27, .11, .045) * (.7 + de.g), ro * .75);
        }` : ''}
        grund *= .62 + .38 * smoothstep(-.05, .5, vO.y);
        if (vK > -1e5) { float l = abs(vON.y) > .5 ? vO.x * sign(vON.y) : vO.y * -sign(vON.x); float g = fract((l - vK) * 7.); grund *= .45 + .85 * smoothstep(.1, .25, g) * smoothstep(.95, .8, g); }
        if (vO.y > schnitt) grund = vec3(.5, .32, .1);
        if (vTeam.w < 0.) grund = mix(grund, vec3(.03, .027, .025) + grund * .08, -vTeam.w);
        diffuseColor.rgb = grund;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vStoff.x, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStoff.y;')
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance = grund * vStoff.z * (vTeam.w < 0. ? 1. + vTeam.w : 1.) * (aus > .5 ? .06 : 2.1) + max(vTeam.w, 0.) * vec3(1., .85, .6);
        totalEmissiveRadiance += vec3(2.4, 1.05, .2) * smoothstep(.16, 0., schnitt - vO.y) * step(schnitt, 90.);`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = nebeln(gl_FragColor.rgb * wolke(vW.xz), vW.xz);');
  };
  m.customProgramCacheKey = () => 'modell' + detail; return m;
}
export const modellStoff = einfach => einmal('modell' + einfach, () => flicken(einfach ? new T3.MeshLambertMaterial() : new T3.MeshStandardMaterial({ envMapIntensity: .8 }), { detail: einfach ? 0 : 1 }));
export const schattenStoff = () => einmal('schatten', () => { const m = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking }); m.onBeforeCompile = s => { zusammen(s.uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + KOPF + 'varying float vSy, vSc;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 nB = vec3(0., 1., 0.); bewege(transformed, nB); vSy = position.y; vSc = abs(iC.x);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSy, vSc;').replace('void main() {', 'void main() {\nif (vSy > vSc) discard;'); }; m.customProgramCacheKey = () => 'modellschatten'; return m; });
/* Halb durchsichtiges Modell zum Setzen eines Gebäudes */
export function geisterStoff() { return einmal('geist', () => { const m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: zusammen({ uFarbe: { value: new T3.Color(.3, .7, 1) } }), vertexShader: KOPF + 'varying vec3 vN, vP; varying float vT; void main(){ vec3 p = position, n = normal; bewege(p, n); vN = normalize(normalMatrix * n); vT = farbe.a; vP = p; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }', fragmentShader: 'uniform vec3 uFarbe; uniform float uZeit; varying vec3 vN, vP; varying float vT; void main(){ float r = 1. - abs(vN.z); float st = .75 + .25 * sin(vP.y * 26. - uZeit * 5.); gl_FragColor = vec4(uFarbe * (.55 + r * 1.2) * st, .34 + r * .5); }' }); return m; }); }

/* ---------- Landschaft ---------- */
export const THEMA = {
  sand: { sandA: '#e0bd86', sandB: '#c2945c', felsA: '#b18a60', felsB: '#6a4f3a', nass: '#80603f', tang: '#7b7a45', wasser: '#2f7f8e', tiefe: '#0d3b4c', himmel: '#a9c8e0', boden: '#a07a50', sonne: '#ffd9a0', sonneK: 3.5, himmelK: 1.15, dunst: '#d8b78c', riss: .15, rippel: 1, wolken: .2, luft: '#ffe3b5' },
  watt: { sandA: '#b3a288', sandB: '#8a7a64', felsA: '#7c7467', felsB: '#47423b', nass: '#5d5345', tang: '#5c6440', wasser: '#4d7480', tiefe: '#1c3a46', himmel: '#b5c9d6', boden: '#7d705c', sonne: '#ffe8c8', sonneK: 2.9, himmelK: 1.35, dunst: '#b3bcbd', riss: .55, rippel: .9, wolken: .3, luft: '#dfe8ea' },
  tief: { sandA: '#7f8182', sandB: '#575b62', felsA: '#5d6470', felsB: '#30343c', nass: '#2a323f', tang: '#36504f', wasser: '#1e4a63', tiefe: '#071a29', himmel: '#6d8fbd', boden: '#2f3744', sonne: '#ccdcfa', sonneK: 2.35, himmelK: 1.05, dunst: '#2b3a52', riss: .7, rippel: .5, wolken: .12, luft: '#9fc4ff' },
  koralle: { sandA: '#f0dfbb', sandB: '#d6b98b', felsA: '#c9a28a', felsB: '#8c6660', nass: '#b9a77f', tang: '#7f9a63', wasser: '#2bb3b1', tiefe: '#0b5d78', himmel: '#a9dcec', boden: '#c9ae86', sonne: '#fff0cf', sonneK: 3.5, himmelK: 1.25, dunst: '#bfe0e0', riss: .05, rippel: 1, wolken: .17, luft: '#fff3d6' },
  tang: { sandA: '#ada272', sandB: '#827c50', felsA: '#7f7d5f', felsB: '#484935', nass: '#53553a', tang: '#4c6130', wasser: '#3e6f5b', tiefe: '#122f2a', himmel: '#b9cfae', boden: '#6c6a47', sonne: '#fff0b8', sonneK: 3, himmelK: 1.15, dunst: '#a9b48a', riss: .35, rippel: .6, wolken: .3, luft: '#eaf0c2' },
  eis: { sandA: '#e6eef3', sandB: '#c0d0dc', felsA: '#a9becd', felsB: '#5c7387', nass: '#93b2c6', tang: '#9fb7b0', wasser: '#2e6d8f', tiefe: '#0c2f49', himmel: '#c5dcf0', boden: '#a9bfd0', sonne: '#ffe0c4', sonneK: 2.7, himmelK: 1.1, dunst: '#cfdfea', riss: .12, rippel: .65, wolken: .2, luft: '#ffffff' }
};
export function landStoff(M, splat, einfach) {
  const t = THEMA[M.thema], F = h => ({ value: new T3.Color(h) }), n = einfach ? 256 : 512, m = einfach ? new T3.MeshLambertMaterial() : new T3.MeshStandardMaterial({ envMapIntensity: .35 });
  const u = { uSplat: { value: splat }, uN: { value: M.n }, uSand: { value: texSand(n, einfach ? 2 : 8) }, uFels: { value: texFels(n, einfach ? 2 : 8) }, uSchl: { value: texSchlamm(n, einfach ? 2 : 8) }, cSA: F(t.sandA), cSB: F(t.sandB), cFA: F(t.felsA), cFB: F(t.felsB), cNa: F(t.nass), cTa: F(t.tang), uRiss: { value: t.riss }, uRip: { value: t.rippel } };
  m.onBeforeCompile = s => {
    zusammen(s.uniforms); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW, vWN; uniform sampler2D uSplat, uSand, uFels, uSchl; uniform float uN, uRiss, uRip; uniform vec3 cSA, cSB, cFA, cFB, cNa, cTa; uniform sampler2D uSpur; uniform vec4 uRinge[6], uRingF[6]; uniform int uRingN;\n` + NEBEL_F)
      .replace('#include <color_fragment>', `
        vec2 w = vW.xz; vec4 mk = texture2D(uSand, w * .021), sp = texture2D(uSplat, w / uN); vec3 bn = normalize(vWN);
        vec4 sa = texture2D(uSand, w * .17), s2 = texture2D(uSand, w.yx * .061 + .3), sc = texture2D(uSchl, w * .11);
        vec3 an = abs(bn); vec4 f1 = texture2D(uFels, w * .15); ${einfach ? 'vec4 fe = f1;' : 'vec4 f2 = an.x > an.z ? texture2D(uFels, vW.zy * .19) : texture2D(uFels, vW.xy * .19); vec4 fe = mix(f1, f2, smoothstep(.35, .6, 1. - an.y));'}
        float st = 1. - bn.y, riss = smoothstep(.45, .75, mk.b + uRiss * .75 - .22 + (sp.g - .3) * .3) * step(.02, uRiss);
        float kF = smoothstep(.36, .62, sp.r + st * 1.3 + (fe.a - .5) * .5), kN = smoothstep(.25, .8, sp.g + (sc.b - .5) * .35), kT = smoothstep(.3, .75, sp.b + (sa.b - .5) * .5);
        vec3 c = mix(cSB, cSA, clamp(.15 + mk.b * .9 + (s2.b - .5) * 1.1, 0., 1.)) * (.62 + sa.b * .76);
        c = mix(c, mix(cSB, cSA, mk.b) * (.45 + sc.b * .95), riss * .75);
        c = mix(c, cNa * (.6 + sc.b * .7), kN * .85); c = mix(c, cTa * (.45 + sa.b * 1.1), kT * .8);
        vec3 cf = mix(cFB, cFA, clamp(fe.b * 1.25 - .1 + (bn.y - .7) * .5, 0., 1.)); cf = mix(cf, c * 1.02, smoothstep(.8, .97, bn.y) * smoothstep(.4, .62, sa.a) * .6);
        c = mix(c, cf, kF);
        vec2 nn = mix(mix((sa.rg - .5) * 1.5 * uRip + (s2.rg - .5) * .8, (sc.rg - .5) * 2.1, riss * .8 + kN * .2), (fe.rg - .5) * 2.6, kF);
        vec4 sr = texture2D(uSpur, w / uN); c *= 1. - sr.g * .34; c = mix(c, vec3(.035, .03, .028) * (.6 + sa.b), clamp(sr.r * (.65 + sa.b * .7), 0., .92));
        float tief = smoothstep(-1., -7., vW.y); c *= 1. - tief * .93; c *= .82 + .18 * smoothstep(-.9, .1, vW.y);
        diffuseColor.rgb = c;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(normalize(bn + vec3(nn.x, 0., nn.y)), 0.)).xyz);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95, .34, kN * (1. - kF) * (.4 + .6 * sc.a));')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = nebeln(gl_FragColor.rgb * wolke(w), w);
        for (int i = 0; i < 6; i++) { if (i >= uRingN) break; vec4 r = uRinge[i], f = uRingF[i]; vec2 q = w - r.xy; float d = length(q), br = .045 + r.z * .004;
          float l = smoothstep(br, br * .3, abs(d - r.z)); float strich = r.w > .5 ? step(.35, fract(atan(q.y, q.x) * max(3., floor(r.z * 3.)) / 3.14159 + uZeit * .35)) : 1.;
          float innen = smoothstep(r.z, r.z - .1, d) * (.1 + .12 * smoothstep(0., r.z, d)); gl_FragColor.rgb = mix(gl_FragColor.rgb, f.rgb, clamp((l * strich + innen) * f.a, 0., 1.)); }`);
  };
  m.customProgramCacheKey = () => 'land' + einfach; return m;
}
export function wasserStoff(M, einfach, sonne) {
  const t = THEMA[M.thema]; return new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: zusammen({ uSand: { value: texSand(einfach ? 256 : 512) }, cW: { value: new T3.Color(t.wasser) }, cT: { value: new T3.Color(t.tiefe) }, cH: { value: new T3.Color(t.himmel) }, cS: { value: new T3.Color(t.sonne) }, uSonne: { value: sonne } }),
    vertexShader: 'attribute float tief; varying float vT; varying vec3 vW; void main(){ vT = tief; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying float vT; varying vec3 vW; uniform vec3 cW, cT, cH, cS, uSonne;\n` + NEBEL_F.replace('uniform sampler2D uNebel, uWolken;', 'uniform sampler2D uNebel, uWolken, uSand;') + `
      void main(){ vec2 w = vW.xz; vec2 a = texture2D(uWolken, w * .11 + vec2(uZeit * .013, uZeit * .009)).gb - .5, b = texture2D(uWolken, w * .19 - vec2(uZeit * .011, -uZeit * .016)).gb - .5; vec2 r = a + b;
        vec3 n = normalize(vec3(r.x * .55, 1., r.y * .55)), v = normalize(cameraPosition - vW); float fr = pow(1. - max(dot(n, v), 0.), 4.);
        float d = clamp(vT * 1.15, 0., 1.); vec3 c = mix(cW * 1.1, cT, d * .85); c = mix(c, cH, .1 + fr * .6); vec3 h = normalize(uSonne + v); float gl = pow(max(dot(n, h), 0.), 180.) * 1.6; c += cS * gl;
        float bl = texture2D(uWolken, w * .14 + r * .12 + vec2(uZeit * .006, 0.)).g * .55 + texture2D(uWolken, w * .37 - r * .1 - vec2(0., uZeit * .008)).g * .45, k = vT + (bl - .5) * .16, bd = sin(k * 44. - uZeit * 1.25 + bl * 7.) * .5 + .5;
        float sch = smoothstep(.12, .0, k) * smoothstep(.4, .56, bl * .72 + bd * .3); sch = max(sch, smoothstep(.035, .0, k) * .55); c = mix(c, vec3(.92, .97, 1.), sch * .72);
        float al = smoothstep(-.03, .1, vT) * (.5 + d * .45) + sch * .2; gl_FragColor = vec4(nebeln(c * wolke(w), w), clamp(al, 0., .96));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
