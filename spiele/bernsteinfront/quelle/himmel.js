/* Ein kleiner gemalter Himmel als Lichtquelle für Spiegelungen auf Glas, Messing und nassem Sand.
   Gibt das ganze Zeichenziel zurück: Das Bild steckt in .texture, und .dispose() gibt den Grafikspeicher wieder frei.
   Das Werkzeug selbst bleibt liegen, denn seine Farbprogramme zu übersetzen dauert beim ersten Mal am längsten */
import * as T3 from 'three';
import { THEMA } from './stoffe.js';
let werk = null;
export function himmelKugel(re, thema) {
  if (!werk) {
    const f = () => ({ value: new T3.Color() }), u = { a: f(), b: f(), d: f(), s: f() }, sz = new T3.Scene(), m = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 v; uniform vec3 a, b, d, s; void main(){ vec3 n = normalize(v); vec3 k = mix(b * 1.1, a * .75, smoothstep(0., .6, n.y)); k = mix(d, k, smoothstep(-.12, .04, n.y)); float q = max(dot(n, normalize(vec3(-.45, .75, .48))), 0.); k += s * (pow(q, 24.) * 2.5 + pow(q, 400.) * 30.); gl_FragColor = vec4(k, 1.); }' });
    sz.add(new T3.Mesh(new T3.SphereGeometry(10, 32, 16), m)); werk = { u, sz, p: new T3.PMREMGenerator(re) };
  }
  const t = THEMA[thema], { u, sz, p } = werk; u.a.value.set(t.himmel); u.b.value.set(t.dunst); u.d.value.set(t.boden).multiplyScalar(.6); u.s.value.set(t.sonne); return p.fromScene(sz, .02);
}
