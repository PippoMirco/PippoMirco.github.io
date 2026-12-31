/* =====================================================================
   Karten. Jede Karte wird aus wenigen Formen gebaut und gespiegelt oder
   gedreht, damit alle Startplätze gleich gut sind.

   Feldarten (typ): 0 frei, 1 Fels, 2 Wasser (nur Luftkissen), 3 Wrack,
   4 Furt (befahrbar, nicht bebaubar), 5 Tangwald, 6 Abgrund.

   WICHTIG: Alles, was typ und Bernstein bestimmt, muss auf jedem Gerät
   haargenau gleich herauskommen. Deshalb hier nur + - * / und Math.sqrt,
   floor, abs, min, max. Kein Math.sin, kein Math.random, kein Math.pow.
   ===================================================================== */
const mi = Math.min, ma = Math.max, fl = Math.floor;
export const h2 = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export function rausch(x, y, s) {
  const xi = fl(x), yi = fl(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
}
export function fbm(x, y, s, o = 4) { let w = 0, a = .5, m = 0; for (let i = 0; i < o; i++) { w += rausch(x, y, s + i * 17) * a; m += a; a *= .5; x = x * 2.03 + 7.1; y = y * 2.03 - 3.7; } return w / m; }

/* Abstände zu Formen, negativ heißt innen */
const kreis = (cx, cy, r) => (x, y) => Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r;
const strecke = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? ma(0, mi(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0, ex = x - ax - dx * t, ey = y - ay - dy * t; return Math.sqrt(ex * ex + ey * ey); };
const linie = (p, w) => (x, y) => { let d = 1e9; for (let i = 0; i + 1 < p.length; i++) d = mi(d, strecke(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1])); return d - w; };
const ring = (cx, cy, r, w) => (x, y) => Math.abs(Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r) - w;

class Karte {
  constructor(d) {
    this.id = d.id; this.name = d.name; this.n = d.n; this.sym = d.sym; this.thema = d.thema; this.saat = d.saat; this.max = d.max;
    this.typ = new Uint8Array(d.n * d.n); this.bern = new Uint16Array(d.n * d.n); this.voll = null;
    this.start = []; this.neutral = []; this.wracks = []; this.quellen = []; this.felder = [];
  }
  orbit(x, y) { const n = this.n; return this.sym === 4 ? [[x, y], [n - y, x], [n - x, n - y], [y, n - x]] : [[x, y], [n - x, n - y]]; }
  // Rauschen, das an allen gespiegelten Stellen gleich ist
  rs(x, y, f, s) { const o = this.orbit(x, y); let w = 0; for (const [a, b] of o) w += fbm(a * f, b * f, this.saat + s, 3); return (w / o.length - .5) * (this.sym === 4 ? 2.6 : 1.9); }
  male(typ, form, rau = 0, f = .16, s = 0) {
    const n = this.n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let d = 1e9; for (const [a, b] of this.orbit(x + .5, y + .5)) d = mi(d, form(a, b));
      if (rau) d += this.rs(x + .5, y + .5, f, s) * rau;
      if (d < 0) this.typ[y * n + x] = typ;
    }
  }
  fels(form, rau = 2.2) { this.male(1, form, rau, .17, 3); }
  wasser(form, rau = 1.2) { this.male(2, form, rau, .12, 5); }
  tang(form, rau = 2.6) { this.male(5, form, rau, .2, 9); }
  abgrund(form, rau = 1.8) { this.male(6, form, rau, .13, 11); }
  frei(form) { this.male(0, form); }
  furt(form) { const n = this.n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const t = this.typ[y * n + x]; if (t !== 2 && t !== 6) continue; for (const [a, b] of this.orbit(x + .5, y + .5)) if (form(a, b) < 0) { this.typ[y * n + x] = 4; break; } } }
  rand(b = 2.2) { const n = this.n; this.male(1, (x, y) => mi(x, y, n - x, n - y) - b, 1.6, .2, 3); for (let i = 0; i < n; i++) for (const c of [i, n * (n - 1) + i, i * n, i * n + n - 1]) this.typ[c] = 1; }
  // Startplatz: freie Fläche, auf der man bauen kann
  platz(x, y, r = 11) { for (const [a, b] of this.orbit(x, y)) this.start.push([a, b]); this.frei(kreis(x, y, r)); }
  feld(x, y, r, menge = 520, quelle = 1) {
    const n = this.n;
    this.frei(kreis(x, y, r + 1.6));
    const mitten = this.orbit(x, y), weg = new Set();
    for (const [cx, cy] of mitten) { const k = fl(cx) + ',' + fl(cy); if (weg.has(k)) continue; weg.add(k); this.felder.push([cx, cy, r]);
      if (quelle) this.quellen.push(fl(cy) * n + fl(cx)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const o = this.orbit(i + .5, j + .5); let d = 1e9; for (const [a, b] of o) { const e = Math.sqrt((a - x) * (a - x) + (b - y) * (b - y)); d = mi(d, e); }
      d += this.rs(i + .5, j + .5, .35, 21) * 1.5; if (d < r) this.bern[j * n + i] = fl(menge * (.55 + .45 * (1 - ma(0, d) / r)) + this.rs(i + .5, j + .5, .8, 33) * 60);
    }
  }
  haus(typ, x, y, gr) { const da = new Set(); for (const [a, b] of this.orbit(x, y)) { const cx = fl(a - gr / 2 + .5), cy = fl(b - gr / 2 + .5), k = cx + ',' + cy; if (da.has(k)) continue; da.add(k); this.neutral.push([typ, cx, cy]); } this.frei(kreis(x, y, gr / 2 + 2.2)); }
  // Wracks: a in Vierteldrehungen plus Schräge als Richtung (dx,dy), damit kein Sinus gebraucht wird
  wrack(art, x, y, dx, dy, l, b) {
    const m = Math.sqrt(dx * dx + dy * dy); dx /= m; dy /= m; const n = this.n, o = this.orbit(x, y), od = this.sym === 4 ? [[dx, dy], [-dy, dx], [-dx, -dy], [dy, -dx]] : [[dx, dy], [-dx, -dy]], da = new Set();
    o.forEach(([cx, cy], k) => {
      const key = fl(cx * 2) + ',' + fl(cy * 2); if (da.has(key)) return; da.add(key);
      const [ux, uy] = od[k]; this.wracks.push({ art, x: cx, y: cy, dx: ux, dy: uy, l, b });
      const R = fl(l / 2 + b / 2) + 2; for (let j = ma(0, fl(cy) - R); j < mi(n, fl(cy) + R); j++) for (let i = ma(0, fl(cx) - R); i < mi(n, fl(cx) + R); i++) {
        const px = i + .5 - cx, py = j + .5 - cy, p = px * ux + py * uy, q = -px * uy + py * ux; if (Math.abs(p) < l / 2 && Math.abs(q) < b / 2 * (1 - .35 * ma(0, Math.abs(p) / (l / 2) - .55) / .45)) this.typ[j * n + i] = 3; }
    });
  }
  // Einzelne eingeschlossene Felder zumachen, winzige Felsreste wegnehmen
  glatt() {
    const n = this.n, t = this.typ; for (let r = 0; r < 2; r++) { const u = t.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const c = y * n + x, a = u[c]; if (a === 3 || a === 4) continue; let g = 0, v = 0, w = 0; for (const d of [1, -1, n, -n]) { const b = u[c + d]; if (b === a) g++; else if (b === 0 || b === 4) v++; else w = b; } if (a !== 0 && g <= 1 && v >= 2) t[c] = 0; else if (a === 0 && g === 0 && w && w !== 3) t[c] = w; } }
    for (let c = 0; c < n * n; c++) if (t[c] !== 0) this.bern[c] = 0; else if (this.bern[c] < 40) this.bern[c] = 0;
  }
  // Höhen an den Feldecken, nur fürs Bild
  hoehen() {
    const n = this.n, m = n + 1, t = this.typ, ab = new Float32Array(n * n).fill(99), H = new Float32Array(m * m);
    const hart = a => a === 1 || a === 2 || a === 6;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = y * n + x; if (!hart(t[c])) ab[c] = 0; }
    const lauf = (x0, x1, dx, y0, y1, dy) => { for (let y = y0; y !== y1; y += dy) for (let x = x0; x !== x1; x += dx) { const c = y * n + x; let d = ab[c]; for (const [i, j, w] of [[-dx, 0, 1], [0, -dy, 1], [-dx, -dy, 1.41], [dx, -dy, 1.41]]) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= n || b >= n) continue; d = mi(d, ab[b * n + a] + w); } ab[c] = d; } };
    lauf(0, n, 1, 0, n, 1); lauf(n - 1, -1, -1, n - 1, -1, -1);
    for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
      let s = 0, w = 0; for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= n || b >= n) continue; const c = b * n + a, d = ab[c]; w++; s += t[c] === 1 ? mi(d * 1.05, 3.1) + rausch(x * .5, y * .5, this.saat) * .9 : t[c] === 2 ? -mi(.35 + d * .35, 1.15) : t[c] === 6 ? -mi(d * 2.4, 9) : t[c] === 4 ? -.2 : 0; }
      H[y * m + x] = s / w + (fbm(x * .055, y * .055, this.saat + 50, 3) - .5) * 1.1;
    }
    for (const [cx, cy] of this.start) this.ebne(H, cx, cy, 5); for (const [, cx, cy] of this.neutral) this.ebne(H, cx + 1.5, cy + 1.5, 3);
    return H;
  }
  ebne(H, cx, cy, r) { const m = this.n + 1, h = H[fl(cy) * m + fl(cx)]; for (let y = ma(0, fl(cy - r - 3)); y <= mi(m - 1, cy + r + 3); y++) for (let x = ma(0, fl(cx - r - 3)); x <= mi(m - 1, cx + r + 3); x++) { const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)), k = ma(0, mi(1, 1 - (d - r) / 3)); H[y * m + x] += (h - H[y * m + x]) * k; } }
}

export const KARTEN = [
  { id: 'sandbank', name: 'Sandbank', n: 80, sym: 2, max: 2, saat: 11, thema: 'sand', kurz: 'Klein und direkt. Wer trödelt, bekommt schnell Besuch.',
    bau(M) {
      M.rand(); M.fels(linie([[30, 58], [38, 50]], 1.6)); M.fels(linie([[12, 44], [22, 40]], 1.8)); M.fels(linie([[52, 72], [50, 62]], 1.5));
      M.platz(15, 64, 10); M.feld(29, 69, 4.4); M.feld(11, 49, 3.6); M.feld(40, 40, 4.6, 700); M.feld(62, 68, 3.6);
      M.haus('bohrinsel', 27, 27, 3); M.wrack('kutter', 40, 57, 3, 1, 7, 2.6);
    } },
  { id: 'krabbenwatt', name: 'Krabbenwatt', n: 96, sym: 2, max: 2, saat: 23, thema: 'watt', kurz: 'Ein breiter Priel trennt die Ufer. Drei Furten für Ketten, freie Fahrt für Luftkissen.',
    bau(M) {
      M.rand(); M.wasser(linie([[-4, 8], [22, 28], [38, 40], [48, 48]], 3.4)); M.wasser(ring(48, 48, 8.5, 2.6)); M.frei(kreis(48, 48, 4.6));
      M.fels(linie([[8, 58], [20, 54], [28, 56]], 1.6)); M.fels(linie([[42, 84], [46, 74], [44, 66]], 1.6)); M.fels(linie([[26, 42], [32, 48]], 1.4));
      M.furt(linie([[34, 62], [62, 34]], 2.6)); M.furt(linie([[14, 28], [22, 16]], 2.6));
      M.platz(17, 76); M.feld(31, 84, 4.8); M.feld(10, 63, 3.6); M.feld(37, 60, 4.2, 600); M.feld(9, 38, 4);
      M.haus('leuchtturm', 48, 48, 2); M.haus('bohrinsel', 60, 82, 3); M.wrack('uboot', 27, 48, 2, -1, 9, 2.4); M.wrack('kutter', 72, 86, 1, 2, 7, 2.6);
    } },
  { id: 'graben', name: 'Der Graben', n: 112, sym: 2, max: 2, saat: 37, thema: 'tief', kurz: 'Ein bodenloser Riss mit drei Landbrücken. Hier unten leuchtet nur der Bernstein.',
    bau(M) {
      M.rand(); M.abgrund(linie([[-4, 46], [24, 52], [42, 50], [56, 56]], 4)); M.furt(kreis(56, 56, 6.5)); M.furt(linie([[23, 40], [20, 64]], 3));
      M.fels(linie([[28, 80], [40, 74], [46, 78]], 1.7)); M.fels(linie([[62, 94], [66, 84], [62, 74]], 1.7)); M.fels(linie([[8, 74], [16, 72]], 1.6)); M.fels(linie([[78, 82], [88, 78]], 1.6));
      M.platz(24, 94); M.feld(40, 98, 4.8); M.feld(10, 83, 4); M.feld(52, 72, 4.2, 620); M.feld(82, 98, 4.6, 620); M.feld(92, 72, 3.8);
      M.haus('bohrinsel', 74, 72, 3); M.haus('leuchtturm', 34, 64, 2); M.wrack('uboot', 72, 100, 1, -1, 10, 2.6); M.wrack('wal', 20, 72, 3, 1, 8, 3);
    } },
  { id: 'wrackfriedhof', name: 'Wrackfriedhof', n: 128, sym: 4, max: 4, saat: 41, thema: 'sand', kurz: 'Vier Frachter liegen rund um das größte Bernsteinfeld. Zwischen den Rümpfen wird es eng.',
    bau(M) {
      M.rand(); M.fels(linie([[64, 2], [63, 14]], 2.2)); M.fels(linie([[60, 28], [58, 36]], 1.8)); M.fels(linie([[34, 34], [40, 38]], 1.8)); M.fels(linie([[42, 12], [46, 18]], 1.5));
      M.platz(21, 21); M.feld(35, 15, 4.8); M.feld(13, 40, 4.2); M.feld(62, 21, 3.8, 560); M.feld(64, 64, 6.4, 900); M.feld(44, 44, 3.6, 560);
      M.haus('bohrinsel', 52, 30, 3); M.wrack('frachter', 52, 66, 1, 5, 17, 4.6); M.wrack('kutter', 30, 48, 2, -1, 7, 2.6); M.wrack('segler', 74, 38, 3, 1, 9, 3);
    } },
  { id: 'korallenring', name: 'Korallenring', n: 128, sym: 4, max: 4, saat: 59, thema: 'koralle', kurz: 'Ein Riff schützt die reiche Mitte. Vier Tore führen hinein, die Lagune ist nur für Luftkissen.',
    bau(M) {
      M.rand(); M.fels(ring(64, 64, 29, 2.1), 2.6); M.wasser(ring(64, 64, 17, 4)); M.frei(linie([[44, 44], [32, 32]], 4)); M.furt(linie([[46, 46], [58, 58]], 2.8)); M.fels(linie([[64, 1], [64, 13]], 2.2)); M.fels(linie([[42, 22], [48, 26]], 1.6));
      M.platz(21, 21); M.feld(14, 36, 4.6); M.feld(38, 11, 4.4); M.feld(64, 23, 4.4, 600); M.feld(64, 57, 2.6, 800); M.feld(50, 38, 3, 560);
      M.haus('leuchtturm', 64, 64, 2); M.haus('bohrinsel', 28, 50, 3); M.wrack('segler', 80, 24, 3, -1, 9, 3);
    } },
  { id: 'tangwald', name: 'Tangwald', n: 144, sym: 2, max: 4, saat: 67, thema: 'tang', kurz: 'Gemacht für zwei gegen zwei. Verfilzter Tang teilt das Feld in drei Wege.',
    bau(M) {
      M.rand(); M.tang(linie([[46, 40], [60, 46], [72, 44]], 3.4)); M.tang(linie([[40, 72], [58, 74]], 4)); M.tang(linie([[44, 102], [58, 98], [74, 104]], 3.2)); M.tang(linie([[72, 14], [74, 26]], 3)); M.fels(linie([[30, 70], [22, 74]], 2)); M.fels(linie([[38, 22], [44, 28]], 1.8)); M.fels(linie([[36, 120], [44, 116]], 1.8));
      M.wasser(kreis(72, 72, 7.5)); M.frei(kreis(72, 72, 3.6)); M.furt(linie([[72, 60], [72, 84]], 2.4));
      M.platz(20, 38); M.platz(20, 106); M.feld(14, 56, 4.4); M.feld(35, 40, 4.6); M.feld(14, 90, 4.4); M.feld(35, 110, 4.6); M.feld(58, 60, 4.2, 620); M.feld(58, 86, 4.2, 620); M.feld(56, 18, 4.2, 620); M.feld(56, 128, 4.2, 620);
      M.haus('leuchtturm', 72, 72, 2); M.haus('bohrinsel', 56, 32, 3); M.haus('bohrinsel', 54, 112, 3); M.wrack('frachter', 72, 122, 4, 1, 16, 4.4); M.wrack('wal', 32, 56, 2, 1, 8, 3);
    } },
  { id: 'treibeis', name: 'Treibeis', n: 128, sym: 4, max: 4, saat: 83, thema: 'eis', kurz: 'Weite Flächen, kalte Seen, wenig Deckung. Hier rollen große Panzerschlachten.',
    bau(M) {
      M.rand(); M.wasser(kreis(44, 66, 6), 2.4); M.wasser(linie([[72, 4], [66, 16]], 3), 1.6); M.wasser(kreis(64, 40, 4.5), 1.8); M.fels(linie([[36, 36], [44, 36]], 1.6)); M.fels(linie([[24, 46], [18, 50]], 1.7)); M.fels(linie([[52, 52], [54, 50]], 1.8));
      M.platz(22, 22); M.feld(36, 16, 4.8); M.feld(12, 38, 4.2); M.feld(54, 24, 4.2, 580); M.feld(64, 64, 5, 900); M.feld(38, 50, 4, 580);
      M.haus('bohrinsel', 50, 12, 3); M.wrack('uboot', 82, 46, 2, 1, 10, 2.6); M.wrack('kutter', 56, 34, 1, 1, 7, 2.6);
    } }
];

const lager = {};
/* Fertige Karte holen. Das Ergebnis ist fest und wird nie verändert. */
export function karte(id) {
  if (lager[id]) return lager[id];
  const d = KARTEN.find(k => k.id === id) || KARTEN[0], M = new Karte(d); d.bau(M); M.glatt();
  M.voll = M.bern.slice(); M.H = M.hoehen();
  return lager[id] = M;
}
