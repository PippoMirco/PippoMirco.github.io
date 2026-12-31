import * as T3 from 'three';
import { einheitGeo, alleModelle, dingGeo, alleDinge, felsGeo, dekoGeo, wrackGeo } from '../modelle.js';
import { modellStoff, schattenStoff, texDetail, texWolken, uni } from '../stoffe.js';
import { LISTE, TYP } from '../regeln.js';
import { himmelKugel } from '../himmel.js';
const re = new T3.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true }); re.setSize(innerWidth, innerHeight); re.shadowMap.enabled = true; re.shadowMap.type = T3.PCFShadowMap; re.toneMapping = T3.ACESFilmicToneMapping; re.toneMappingExposure = .82;
console.log(re.getContext().getParameter(re.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || 7937));
uni.uDetail.value = texDetail(); uni.uWolken.value = texWolken(); uni.uWolkenK.value = 0;
const sz = new T3.Scene(); sz.background = new T3.Color('#c9a878'); sz.environment = himmelKugel(re, 'sand');
const so = new T3.DirectionalLight('#ffe0b0', 3.3); so.position.set(-14, 26, 16); so.castShadow = true; so.shadow.mapSize.set(4096, 4096); const S = so.shadow.camera; S.left = -24; S.right = 24; S.top = 20; S.bottom = -20; S.far = 90; so.shadow.bias = -.0005; so.shadow.normalBias = .03; sz.add(so, new T3.HemisphereLight('#b9d3ea', '#a07a50', 1.1));
const bo = new T3.Mesh(new T3.PlaneGeometry(200, 200), new T3.MeshStandardMaterial({ color: '#cfa873', roughness: 1 })); bo.rotation.x = -Math.PI / 2; bo.receiveShadow = true; sz.add(bo);
const cam = new T3.PerspectiveCamera(30, innerWidth / innerHeight, .1, 300); let gr = null, tri = 0;
function setz(geo, x, z, { farbe = '#2f86ff', dreh = 0, s = 1, bau = 99, turm = 0 } = {}) { const m = new T3.InstancedMesh(geo, modellStoff(0), 1); m.customDepthMaterial = schattenStoff(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const M = new T3.Matrix4().compose(new T3.Vector3(x, 0, z), new T3.Quaternion().setFromAxisAngle(new T3.Vector3(0, 1, 0), dreh), new T3.Vector3(s, s, s)); m.setMatrixAt(0, M); const c = new T3.Color(farbe), a = (n, v) => { const q = geo.clone(); return q; }; const g = geo.clone(); g.setAttribute('iA', new T3.InstancedBufferAttribute(new Float32Array([turm, 0, 0, .3]), 4)); g.setAttribute('iB', new T3.InstancedBufferAttribute(new Float32Array([c.r, c.g, c.b, 0]), 4)); g.setAttribute('iC', new T3.InstancedBufferAttribute(new Float32Array([bau, 1, .1, 1]), 4)); m.geometry = g; gr.add(m); tri += geo.index.count / 3; }
window.zeig = g => {
  if (gr) sz.remove(gr); gr = new T3.Group(); sz.add(gr); tri = 0; const al = alleModelle(); let l = [], sp = 5, ab = 2.3, kh = 13;
  if (g === 'lotsen') { const f = al.filter(([id]) => TYP[id].f === 0); f.forEach(([id], i) => { const z = i % 6, y = i / 6 | 0; setz(einheitGeo(id), (z - 2.5) * 1.75, (y - .5) * 2.1, { dreh: -.6, farbe: ['#2f86ff', '#ff9417'][y] }); }); kh = 8.4; }
  else if (g === 'werft') { const f = al.filter(([id]) => TYP[id].f === 1); f.forEach(([id], i) => { const z = i % 6, y = i / 6 | 0; setz(einheitGeo(id), (z - 2.5) * 2.1, (y - .5) * 2.4, { dreh: -.6, farbe: ['#ff9417', '#a457f0'][y] }); }); kh = 9.6; }
  else if (g.startsWith('haus')) { const fr = +g[4], f = al.filter(([id, q]) => TYP[id].art && (q === fr) ); let x = -11, z = -5.4, r = 0; for (const [id, q] of f) { const w = TYP[id].gr[0]; if (x + w > 12) { x = -11; z += 5; } setz(einheitGeo(id, q), x + w / 2, z, { farbe: fr ? '#ff9417' : '#2f86ff', turm: -1 }); x += w + .8; } kh = 22; }
  else if (g === 'land') { let i = 0; for (const t of ['sand', 'watt', 'tief', 'koralle', 'tang', 'eis']) for (let k = 0; k < 2; k++) setz(felsGeo(t, k), (i % 12 - 5.5) * 1.7, -5 + (i / 12 | 0) * 2, {}), i++; i = 0; for (const t of ['bern', 'tang', 'gras', 'muschel', 'steine', 'anker', 'boje', 'pfahl', 'seestern', 'faecher']) for (let k = 0; k < 2; k++) setz(dekoGeo(t, k), (i % 20 - 9.5) * 1, -3, {}), i++; i = 0; for (const t of alleDinge()) setz(dingGeo(t), (i - 3) * 2, -1.3, { dreh: -.5 }), i++; setz(wrackGeo('frachter', 17, 4.6), -2, 2.6, { dreh: -.1 }); setz(wrackGeo('kutter', 7, 2.6), 10, 1.5, { dreh: -.4 }); setz(wrackGeo('segler', 9, 3), -6, 7.5, { dreh: -.2 }); setz(wrackGeo('uboot', 9, 2.4), 3, 7, { dreh: -.2 }); setz(wrackGeo('wal', 8, 3), 11, 6.5, { dreh: -.3 }); kh = 27; }
  cam.position.set(0, kh, kh * .82); cam.lookAt(0, 0, g.startsWith('haus') ? .5 : .2); re.render(sz, cam); console.log(g, 'Dreiecke', tri);
};
window.fertig = 1;
