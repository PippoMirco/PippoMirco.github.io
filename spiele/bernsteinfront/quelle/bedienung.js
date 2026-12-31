/* =====================================================================
   Maus und Tastatur im laufenden Spiel.

   Links wählt aus, rechts befiehlt (in den Einstellungen umschaltbar auf
   „links befiehlt“). Was ein Klick gerade tun würde, rechnet plan() aus,
   und zeigt es vorher schon am Mauszeiger.
   ===================================================================== */
import { LISTE, TYP, SUPER } from './regeln.js';
import { nimm, feind, vonId, platzFrei, darf, kraftFrei, waffeVon } from './sim.js';
import { ZEIGER } from './symbole.js';

const PLATZ = ['', 'Der Boden passt hier nicht.', 'Zu dicht an etwas anderem.', 'Zu weit weg von deiner Basis.', 'Die Gegend kennst du noch nicht.', 'Da steht jemand im Weg.'];
const KAM = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const REITER = { KeyZ: 'bau', KeyX: 'abwehr', KeyC: 'inf', KeyV: 'fzg', KeyB: 'luft', KeyN: 'lab' };

export class Bedienung {
  constructor(partie) {
    this.p = partie; this.b = partie.bild; this.wahl = this.b.wahl; this.wahl.clear(); this.modus = null; this.mx = innerWidth / 2; this.my = innerHeight / 2; this.drin = false; this.tasten = new Set(); this.gruppen = []; this.start = null; this.rahmen = null; this.ziehen = null; this.zuletzt = { t: 0, id: 0, g: -1, gt: 0 }; this.ohren = []; this.ueberSpiel = false; this.kopf = 0;
    const h = (z, ev, f, o) => { z.addEventListener(ev, f, o); this.ohren.push([z, ev, f, o]); }, cv = this.b.cv; this.kasten = document.getElementById('rahmen');
    h(cv, 'pointerdown', e => this.runter(e)); h(window, 'pointermove', e => this.bewegt(e)); h(window, 'pointerup', e => this.hoch(e)); h(window, 'pointercancel', e => this.hoch(e)); h(cv, 'contextmenu', e => e.preventDefault()); h(cv, 'wheel', e => this.rad(e), { passive: false }); h(window, 'keydown', e => this.taste(e)); h(window, 'keyup', e => { this.tasten.delete(e.code); this.haltTaste(e); }); h(window, 'blur', () => { this.tasten.clear(); this.shift = this.strg = false; this.drin = false; this.ziehen = null; this.rahmenWeg(); }); h(document, 'pointerleave', () => this.drin = false); h(document.documentElement, 'mouseleave', () => this.drin = false); h(document.documentElement, 'mouseenter', () => this.drin = true);
  }
  weg() { for (const [z, ev, f, o] of this.ohren) z.removeEventListener(ev, f, o); this.ohren = []; this.b.cv.style.cursor = ''; this.wahl.clear(); this.b.setzen = null; this.rahmenWeg(); }
  get ich() { return this.p.ich; }
  get frei() { return this.p.ich >= 0 && !this.p.sp.S.pl[this.p.ich].tot && !this.p.sp.S.ende; }

  /* ---------- Auswahl ---------- */
  gewaehlt() { nimm(this.p.sp); const l = []; for (const id of this.wahl) { const e = vonId(id); if (e && e.hp > 0) l.push(e); else this.wahl.delete(id); } return l; }
  truppe() { return this.gewaehlt().filter(e => e.p === this.ich && !LISTE[e.t].art); }
  setze(l, dazu, still) {
    const vor = this.wahl.size; if (!dazu) this.wahl.clear(); for (const e of l) this.wahl.add(e.id); if (l.length && !still) { this.p.ton.spiel('wahl'); const e = l.find(e => LISTE[e.t].W) || l[0]; if (e.p === this.ich) this.p.spruch(e, 'w'); } if (l.length || vor) this.p.brett.wahlNeu();
  }
  waehle(px, py, dazu, alleGleichen) {
    const eigen = e => e.p === this.ich, z = this.b.dingBei(px, py, e => eigen(e)) || this.b.dingBei(px, py); if (!z) { if (!dazu) this.setze([]); return; } const T = LISTE[z.t];
    if (eigen(z) && !T.art) { if (alleGleichen) { this.gleiche(z.t, dazu); return; } const l = this.truppe(); if (dazu && l.length) { if (this.wahl.has(z.id) && this.wahl.size > 1) { this.wahl.delete(z.id); this.p.ton.spiel('wahl'); this.p.brett.wahlNeu(); } else this.setze([z], true); return; } } this.setze([z]);
  }
  gleiche(t, dazu, ueberall) { const p = e => e.p === this.ich && e.t === t; this.setze(ueberall ? this.p.sp.S.e.filter(e => e.hp > 0 && p(e)) : this.b.imRechteck(0, 0, this.b.B, this.b.Hh, p), dazu); }
  imRahmen(x0, y0, x1, y1, dazu) {
    let l = this.b.imRechteck(x0, y0, x1, y1, e => e.p === this.ich && !LISTE[e.t].art); const k = l.filter(e => !LISTE[e.t].last && !LISTE[e.t].wird); if (k.length) l = k;
    if (!l.length) { l = this.b.imRechteck(x0, y0, x1, y1, e => e.p === this.ich && LISTE[e.t].art).slice(0, 1); } if (dazu) l = l.concat(this.truppe()); if (l.length || !dazu) this.setze(l);
  }
  alleKaempfer() { this.setze(this.p.sp.S.e.filter(e => e.p === this.ich && e.hp > 0 && LISTE[e.t].W && !LISTE[e.t].art)); }
  gruppe(n, setzen) {
    if (setzen) { const l = this.gewaehlt().filter(e => e.p === this.ich); if (!l.length) return; this.gruppen[n] = l.map(e => e.id); for (let i = 0; i < 10; i++) if (i !== n && this.gruppen[i]) this.gruppen[i] = this.gruppen[i].filter(id => !this.gruppen[n].includes(id)); this.p.ton.spiel('klick'); this.p.brett.sag(`Gruppe ${n} gemerkt. Mit der Taste ${n} holst du sie zurück.`, 'info', null, 3); return; }
    nimm(this.p.sp); const l = (this.gruppen[n] || []).map(vonId).filter(e => e && e.hp > 0 && e.p === this.ich); if (!l.length) return; const j = performance.now(), q = this.zuletzt; if (q.g === n && j - q.gt < 420) this.p.schau(l.reduce((s, e) => s + e.x, 0) / l.length, l.reduce((s, e) => s + e.y, 0) / l.length); else this.setze(l); q.g = n; q.gt = j;
  }

  /* ---------- Was würde ein Befehl an dieser Stelle tun? ---------- */
  plan(px, py, strg) {
    nimm(this.p.sp); const S = this.p.sp.S, K = this.p.sp.K, l = this.gewaehlt().filter(e => e.p === this.ich), tr = l.filter(e => !LISTE[e.t].art), z = this.b.dingBei(px, py), g = z ? null : this.b.geistBei(px, py), [x, y] = this.b.boden(px, py), r = { tr, z, g, x, y, art: 'nichts' }; if (!this.frei) return r;
    if (!tr.length) { r.haus = l.filter(e => LISTE[e.t].macht || LISTE[e.t].id === 'schmelze'); if (r.haus.length && l.length === r.haus.length) r.art = 'sammelpunkt'; return r; }
    const W = tr.some(e => LISTE[e.t].W), T = tr.some(e => LISTE[e.t].technik), B = tr.some(e => LISTE[e.t].last), Q = z && LISTE[z.t], kann = z && tr.some(e => { const w = waffeVon(e); return w && (Q.kl === 2 ? w.luft : w.boden); });
    if (strg && W) { r.art = z && !this.wahl.has(z.id) && kann ? 'angriff' : 'boden'; return r; }
    if (z && z.p >= 0 && feind(this.ich, z.p)) { r.art = kann ? 'angriff' : T && Q.art ? 'technik' : W ? 'geht nicht' : 'gehen'; return r; }
    if (z && z.p < 0) { r.art = T && Q.art ? 'technik' : 'gehen'; return r; }
    if (z) { if (B && Q.id === 'schmelze' && z.p === this.ich && z.bau >= 1) { r.art = 'abladen'; return r; } if (T && z.hp < Q.hp - 1 && Q.kat !== 'inf' && Q.kl !== 2 && !(Q.art && z.bau < 1) && !(tr.length === 1 && tr[0] === z)) { r.art = 'flicken'; return r; } if (Q.heilt && z.p === this.ich) { r.art = 'dock'; return r; } }
    if (g && W) { r.art = 'geist'; return r; } if (B && S.bern[(y | 0) * K.n + (x | 0)] > 0) { r.art = 'sammeln'; return r; } r.art = 'gehen'; return r;
  }
  /* Den Befehl wirklich geben. o: { dazu (Umschalt), strg, marsch } */
  befehle(px, py, o = {}) {
    const r = this.plan(px, py, o.strg), P = this.p, B = this.b, d = o.dazu ? 1 : 0, ids = f => r.tr.filter(f).map(e => e.id), cell = (r.y | 0) * P.sp.K.n + (r.x | 0); if (o.marsch && r.art !== 'angriff' && r.art !== 'geist') r.art = r.tr.length ? 'marsch' : r.art;
    const hatW = e => LISTE[e.t].W, tech = e => LISTE[e.t].technik, rest = f => ids(e => !f(e)), geh = l => { if (l.length) P.befehl(['m', l, r.x, r.y, 0, d]); }; let ton = 'befehl', sagt = 'g', marke = null;
    switch (r.art) {
      case 'nichts': return false; case 'geht nicht': P.ton.spiel('nein'); P.brett.sag('Diese Truppen können das nicht treffen.', 'warn', null, 3); return true;
      case 'sammelpunkt': { const bern = P.sp.S.bern[cell] > 0; for (const b of r.haus) P.befehl(['sp', b.id, r.x, r.y, bern ? cell : 0]); P.ton.spiel('befehl'); B.befehlsmarke('gehen', r.x, r.y, .7); return true; }
      case 'angriff': P.befehl(['a', ids(hatW), r.z.id, d]); { const a = ids(e => !hatW(e)); if (a.length && LISTE[r.z.t].art && r.tr.some(tech) && !o.strg) { const t = ids(tech); if (t.length) P.befehl(['k', t, r.z.id, d]); } } ton = 'angriff'; sagt = 'k'; marke = ['angriff', r.z.x, r.z.y, LISTE[r.z.t].r + .5]; break;
      case 'geist': { const e = vonId(r.g.id); if (e && e.hp > 0) P.befehl(['a', ids(hatW), e.id, d]); else P.befehl(['m', ids(hatW), r.g.x, r.g.y, 1, d]); ton = 'angriff'; sagt = 'k'; marke = ['angriff', r.g.x, r.g.y, LISTE[r.g.t].r + .5]; break; }
      case 'boden': P.befehl(['g', ids(hatW), r.x, r.y]); ton = 'angriff'; sagt = 'k'; marke = ['angriff', r.x, r.y, .9]; break;
      case 'marsch': P.befehl(['m', ids(() => 1), r.x, r.y, 1, d]); ton = 'angriff'; marke = ['angriff', r.x, r.y, .8]; break;
      case 'technik': P.befehl(['k', ids(tech), r.z.id, d]); geh(rest(tech)); sagt = 'k'; marke = ['technik', r.z.x, r.z.y, LISTE[r.z.t].r + .4]; break;
      case 'flicken': P.befehl(['k', ids(tech), r.z.id, d]); geh(rest(tech)); marke = ['technik', r.z.x, r.z.y, LISTE[r.z.t].r + .4]; break;
      case 'abladen': P.befehl(['r', ids(e => LISTE[e.t].last), r.z.id]); geh(ids(e => !LISTE[e.t].last)); marke = ['gehen', r.z.x, r.z.y, 1.6]; break;
      case 'dock': P.befehl(['m', ids(() => 1), r.z.x, r.z.y + LISTE[r.z.t].gr[1] / 2 + 1, 0, d]); marke = ['technik', r.z.x, r.z.y, 2]; break;
      case 'sammeln': P.befehl(['e', ids(e => LISTE[e.t].last), cell]); geh(ids(e => !LISTE[e.t].last)); marke = ['gehen', r.x, r.y, .9]; break;
      default: P.befehl(['m', ids(() => 1), r.x, r.y, 0, d]); marke = ['gehen', r.x, r.y, .7];
    }
    P.ton.spiel(ton); if (marke) B.befehlsmarke(...marke); const e = r.tr.find(hatW) || r.tr[0]; if (e) P.spruch(e, sagt); P.gab?.(r.art); return true;
  }

  /* ---------- besondere Klickarten: bauen, zielen, abreißen ... ---------- */
  setzeModus(m) { if (this.modus && !m) this.b.setzen = null; this.modus = m; if (m && m.art !== 'bauen') this.b.setzen = null; this.zeigerJetzt = ''; this.p.brett.modusNeu(); }
  /* noch einmal dasselbe drücken schaltet ab */
  schalte(m) { if (this.modus && this.modus.art === m.art && this.modus.T === m.T && this.modus.K === m.K) this.setzeModus(null); else { this.p.ton.spiel('klick'); this.setzeModus(m); } }
  bauplatz() { const T = this.modus.T, [x, y] = this.b.boden(this.mx, this.my); return [Math.round(x - T.gr[0] / 2), Math.round(y - T.gr[1] / 2)]; }
  modusKlick(px, py, e) {
    const m = this.modus, P = this.p, S = P.sp.S, me = S.pl[this.ich]; nimm(P.sp); const [x, y] = this.b.boden(px, py);
    switch (m.art) {
      case 'bauen': { const [cx, cy] = this.bauplatz(), g = darf(this.ich, m.T), w = platzFrei(this.ich, m.T, cx, cy); if (g || w) { P.ton.spiel('nein'); P.brett.sag(w ? PLATZ[w] : 'Das geht gerade nicht.', 'warn', null, 3.5); return; } P.befehl(['b', m.T.i, cx, cy]); P.gab?.('bauen'); if (!e.shiftKey || m.T.eins) this.setzeModus(null); return; }
      case 'marsch': this.befehle(px, py, { marsch: 1, dazu: e.shiftKey }); if (!e.shiftKey) this.setzeModus(null); return;
      case 'boden': this.befehle(px, py, { strg: 1 }); if (!e.shiftKey) this.setzeModus(null); return;
      case 'sammel': { const l = this.gewaehlt().filter(b => b.p === this.ich && LISTE[b.t].art), c = (y | 0) * P.sp.K.n + (x | 0); for (const b of l) P.befehl(['sp', b.id, x, y, S.bern[c] > 0 ? c : 0]); P.ton.spiel('befehl'); this.b.befehlsmarke('gehen', x, y, .7); this.setzeModus(null); return; }
      case 'rep': case 'abriss': { const b = this.b.dingBei(px, py, e => e.p === this.ich && LISTE[e.t].art); if (!b) { P.ton.spiel('nein'); return; } if (m.art === 'rep') { P.befehl(['rep', b.id]); P.ton.spiel('klick'); } else P.reissAb(b); if (!e.shiftKey && m.art === 'abriss') this.setzeModus(null); return; }
      case 'kraft': { const K = m.K; if (!kraftFrei(me, K)) { P.ton.spiel('nein'); this.setzeModus(null); return; } if (K.ziel === 'linie' && !m.p1) { m.p1 = [x, y]; P.ton.spiel('klick'); return; } const a = m.p1 || [x, y]; P.befehl(['kr', K.id, a[0], a[1], x, y]); P.ton.spiel('angriff'); this.setzeModus(null); return; }
      case 'super': { const K = SUPER[me.frak]; if (K.ziel === 'linie' && !m.p1) { m.p1 = [x, y]; P.ton.spiel('klick'); return; } const a = m.p1 || [x, y]; P.befehl(['su', a[0], a[1], x, y]); this.setzeModus(null); return; }
    }
  }
  /* Vorschau am Boden: wo landet es, wie groß ist es? */
  modusBild() {
    const m = this.modus, B = this.b; if (!m) return; if (!this.ueberSpiel) { B.setzen = null; return; } const me = this.p.sp.S.pl[this.ich]; nimm(this.p.sp);
    if (m.art === 'bauen') { const [x, y] = this.bauplatz(), T = m.T, W = T.W && T.W[me.frak]; B.setzen = { T, frak: me.frak, x, y, ok: !platzFrei(this.ich, T, x, y), rw: W ? Math.max(W.rw, W.luft ? W.rwLuft : 0) : T.heilt ? 3 : 0 }; return; }
    const K = m.art === 'kraft' ? m.K : m.art === 'super' ? SUPER[me.frak] : null; if (!K) return; const [x, y] = B.boden(this.mx, this.my), f = m.art === 'super' ? [2.4, 1.2, .3] : [.6, 1.3, 2.2];
    if (K.ziel === 'linie') { const a = m.p1 || [x, y]; let dx = x - a[0], dy = y - a[1]; const d = Math.hypot(dx, dy); if (!m.p1 || d < .3) { B.kreis(a[0], a[1], K.r, f, .9, 1); return; } dx /= d; dy /= d; for (let i = 0; i < 6; i++) B.kreis(a[0] + dx * K.lang * i / 5, a[1] + dy * K.lang * i / 5, K.r, f, i ? .5 : .95, 1); } else B.kreis(x, y, K.r, f, .95, 1);
  }

  /* ---------- Maus ---------- */
  runter(e) {
    this.p.ton.an(); this.mx = e.clientX; this.my = e.clientY; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); const klassisch = this.p.opt.klassisch;
    if (e.button === 1) { e.preventDefault(); this.ziehen = [e.clientX, e.clientY]; return; }
    if (e.button === 2) { if (this.modus) { this.setzeModus(null); return; } if (klassisch) this.setze([]); else this.befehle(e.clientX, e.clientY, { dazu: e.shiftKey, strg: e.ctrlKey || e.metaKey }); return; }
    if (e.button) return; if (this.modus) { this.modusKlick(e.clientX, e.clientY, e); return; } this.start = [e.clientX, e.clientY]; this.p.brett.zuKlappen();
  }
  bewegt(e) {
    this.mx = e.clientX; this.my = e.clientY; this.drin = true; this.ueberSpiel = e.target === this.b.cv; this.shift = e.shiftKey; this.strg = e.ctrlKey || e.metaKey;
    if (this.ziehen) { const [ax, ay] = this.b.boden(...this.ziehen), [bx, by] = this.b.boden(e.clientX, e.clientY), k = this.b.k; if (Math.hypot(ax - bx, ay - by) < 20) { k.zx += ax - bx; k.zy += ay - by; k.x += ax - bx; k.y += ay - by; } this.ziehen = [e.clientX, e.clientY]; this.p.folge = null; }
    if (this.start) { const [x, y] = this.start; if (!this.rahmen && Math.hypot(e.clientX - x, e.clientY - y) > 6) this.rahmen = 1; if (this.rahmen) { const s = this.kasten.style; s.display = 'block'; s.left = Math.min(x, e.clientX) + 'px'; s.top = Math.min(y, e.clientY) + 'px'; s.width = Math.abs(e.clientX - x) + 'px'; s.height = Math.abs(e.clientY - y) + 'px'; } }
  }
  rahmenWeg() { this.start = null; this.rahmen = null; if (this.kasten) this.kasten.style.display = 'none'; }
  hoch(e) {
    if (e.button === 1 || (this.ziehen && e.type === 'pointercancel')) { this.ziehen = null; return; } if (e.button || !this.start) return; const [x, y] = this.start, r = this.rahmen; this.rahmenWeg(); if (r) { this.imRahmen(Math.min(x, e.clientX), Math.min(y, e.clientY), Math.max(x, e.clientX), Math.max(y, e.clientY), e.shiftKey); return; }
    const j = performance.now(), q = this.zuletzt, doppelt = j - q.t < 330 && Math.hypot(x - q.x, y - q.y) < 9; q.t = doppelt ? 0 : j; q.x = x; q.y = y;
    if (this.p.opt.klassisch && !doppelt && this.truppe().length) { const z = this.b.dingBei(x, y, e => e.p === this.ich), p = this.plan(x, y, e.ctrlKey || e.metaKey); if (!z || (LISTE[z.t].art && ['flicken', 'abladen', 'dock'].includes(p.art)) || (!LISTE[z.t].art && p.art === 'flicken')) { this.befehle(x, y, { dazu: e.shiftKey, strg: e.ctrlKey || e.metaKey }); return; } }
    this.waehle(x, y, e.shiftKey, doppelt || e.ctrlKey || e.metaKey);
  }
  rad(e) { e.preventDefault(); const k = this.b.k, a = 13 + k.zz * 27; k.zz = Math.max(0, Math.min(1, k.zz + Math.sign(e.deltaY) * Math.min(.13, Math.abs(e.deltaY) / 900 + .035))); const f = (13 + k.zz * 27) / a; if (e.deltaY < 0 || this.p.opt.zoomMaus !== 0) { const [x, y] = this.b.boden(e.clientX, e.clientY); if (e.deltaY < 0) { k.zx = x + (k.zx - x) * f; k.zy = y + (k.zy - y) * f; } } }

  /* ---------- Tastatur ---------- */
  taste(e) {
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return; if (this.p.zu) return; const c = e.code, st = e.ctrlKey || e.metaKey; this.shift = e.shiftKey; this.strg = st; if (this.p.app.offen()) return;
    if (c === 'Tab') { e.preventDefault(); return; } if (KAM[c] && !st && !e.altKey) { this.tasten.add(c); e.preventDefault(); return; } const z = /^Digit([1-9])$/.exec(c); if (z) { e.preventDefault(); this.gruppe(+z[1], st || e.shiftKey || e.altKey); return; }
    if (st && c === 'KeyA') { e.preventDefault(); this.alleKaempfer(); return; } if (st || e.altKey) { if (c === 'AltLeft') { e.preventDefault(); this.b.alleBalken = 1; } return; } if (e.repeat) { if (c === 'Space') e.preventDefault(); return; } let da = true; const P = this.p;
    if (REITER[c]) P.brett.reiter(REITER[c]); else switch (c) {
      case 'KeyQ': if (this.truppe().some(e => LISTE[e.t].W)) this.schalte({ art: 'marsch' }); break; case 'KeyE': this.kurz('s'); break; case 'KeyR': this.kurz('h'); break; case 'KeyF': this.alleKaempfer(); break; case 'KeyG': this.aufstellen(); break;
      case 'KeyT': { const l = this.truppe(); if (l.length) { const typen = new Set(l.map(e => e.t)), j = performance.now(), u = j - (this.tt || 0) < 500; this.tt = j; this.setze(P.sp.S.e.filter(e => e.hp > 0 && e.p === this.ich && typen.has(e.t) && (u || this.b.imBild(e.x, e.y, -2)))); } break; }
      case 'KeyH': P.zurBasis(); break; case 'Space': P.zumEreignis(); break; case 'KeyK': this.schalte({ art: 'rep' }); break; case 'KeyL': this.schalte({ art: 'abriss' }); break; case 'KeyP': case 'Pause': P.pausieren(); break; case 'KeyM': P.app.stumm(); break; case 'Enter': P.brett.chatAuf(); break;
      case 'PageUp': case 'NumpadAdd': this.b.k.zz -= .12; break; case 'PageDown': case 'NumpadSubtract': this.b.k.zz += .12; break; case 'Escape': if (this.modus) this.setzeModus(null); else if (P.brett.zuKlappen()) { } else if (this.wahl.size) this.setze([]); else P.app.spielmenue(); break; default: da = false;
    } if (da) e.preventDefault();
  }
  haltTaste(e) { this.shift = e.shiftKey; this.strg = e.ctrlKey || e.metaKey; if (e.code === 'AltLeft') { this.b.alleBalken = 0; e.preventDefault(); } }
  /* Stopp (s) und Stellung halten (h). Wer vorher Q gedrückt hat, meint den Angriffsmarsch damit nicht mehr */
  kurz(k) {
    const l = this.truppe(), P = this.p; if (!l.length || !this.frei) return; if (this.modus && (this.modus.art === 'marsch' || this.modus.art === 'boden')) this.setzeModus(null);
    P.befehl([k, l.map(e => e.id)]); P.ton.spiel('befehl'); for (const e of l.slice(0, 60)) { const r = this.b.R.get(e.id); this.b.befehlsmarke(k === 's' ? 'stopp' : 'halten', r && r.x !== undefined ? r.x : e.x, r && r.y !== undefined ? r.y : e.y, LISTE[e.t].r + .35); }
    if (l.some(e => LISTE[e.t].W)) P.brett.sag(k === 's' ? 'Truppen bleiben stehen und wehren sich nur noch.' : 'Truppen halten die Stellung und laufen nicht hinterher.', 'info', null, 2.5);
  }
  aufstellen() { const l = this.truppe().filter(e => LISTE[e.t].wird); if (!l.length) return; nimm(this.p.sp); const e = l[0], Z = TYP.hq, x = Math.floor(e.x - Z.gr[0] / 2 + .5), y = Math.floor(e.y - Z.gr[1] / 2 + .5), w = platzFrei(this.ich, Z, x, y, 1); if (w > 0 && w !== 5) { this.p.ton.spiel('nein'); this.p.brett.sag('Hier ist zu wenig Platz zum Aufstellen.', 'warn', null, 3.5); return; } this.p.befehl(['d', [e.id]]); this.p.ton.spiel('befehl'); }

  /* ---------- je Bild ---------- */
  bild(dt) {
    const k = this.b.k, v = (15 + k.z * 27) * (this.p.opt.tempoKam || 1); let dx = 0, dy = 0; for (const c of this.tasten) { dx += KAM[c][0]; dy += KAM[c][1]; }
    if (this.p.opt.rand !== 0 && this.drin && !this.ziehen && !this.p.app.offen()) { const g = document.fullscreenElement ? 2 : 9, B = innerWidth, H = innerHeight; if (this.ueberSpiel || document.fullscreenElement || this.rahmen) { if (this.mx <= g) dx--; if (this.my <= g) dy--; if (this.my >= H - 1 - g) dy++; } if (this.mx >= B - 1 - (document.fullscreenElement ? 2 : 4)) dx++; }
    if (dx || dy) { dx = Math.sign(dx); dy = Math.sign(dy); const l = dx && dy ? .72 : 1; this.lauf = Math.min(1, (this.lauf || .35) + dt * 3); k.zx += dx * v * dt * l * this.lauf; k.zy += dy * v * dt * l * this.lauf; this.p.folge = null; } else this.lauf = 0;
    if ((this.kopf += dt) > .05) { this.kopf = 0; this.zeiger(); }
  }
  malen() { this.modusBild(); this.wege(); }
  zeiger() {
    const cv = this.b.cv, m = this.modus; let z = 'normal'; if (this.ziehen) z = 'ziehen'; else if (!this.ueberSpiel || this.rahmen) { this.b.ueber = 0; } else if (m) { const h = m.art === 'rep' || m.art === 'abriss' ? this.b.dingBei(this.mx, this.my, e => e.p === this.ich && LISTE[e.t].art) : null; this.b.ueber = h ? h.id : 0; z = { bauen: 'bauen', marsch: 'marsch', boden: 'boden', sammel: 'flagge', kraft: 'ziel', super: 'ziel' }[m.art] || (h ? m.art : 'nein'); }
    else { const r = this.plan(this.mx, this.my, this.strg); this.b.ueber = r.z ? r.z.id : 0; const eigen = r.z && r.z.p === this.ich; z = { angriff: 'angriff', geist: 'angriff', boden: 'boden', technik: 'technik', flicken: 'rep', dock: 'rep', abladen: 'sammeln', sammeln: 'sammeln', sammelpunkt: eigen ? 'waehlen' : 'flagge', 'geht nicht': 'nein', gehen: eigen ? 'waehlen' : 'gehen' }[r.art] || (r.z ? 'waehlen' : 'normal'); }
    if (this.zeigerJetzt !== z) { this.zeigerJetzt = z; cv.style.cursor = ZEIGER[z]; }
  }
  /* Reichweite und (mit Umschalt) der ganze geplante Weg. Läuft mitten im Bild, siehe rueck.malen */
  wege() {
    if (!this.wahl.size) return; const B = this.b, E = B.eff, l = this.gewaehlt(); const h = (x, y) => Math.max(0, B.welt.hoehe(x, y)) + .14, lin = (a, b, c, d, f, w = .05) => { const n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 2.5)); for (let i = 0; i < n; i++) { const x0 = a + (c - a) * i / n, y0 = b + (d - b) * i / n, x1 = a + (c - a) * (i + 1) / n, y1 = b + (d - b) * (i + 1) / n; E.strichJetzt(E.glanz, x0, h(x0, y0), y0, x1, h(x1, y1), y1, w, w, ...f, .7); } };
    if (l.length === 1) { const e = l[0], T = LISTE[e.t], w = waffeVon(e); if (w && (e.p === this.ich || e.p < 0 || !feind(this.ich, e.p)) && (T.art || w.rw > 9)) { const r = B.R.get(e.id), x = r && r.x !== undefined ? r.x : e.x, y = r && r.y !== undefined ? r.y : e.y; B.kreis(x, y, w.boden ? w.rw : w.rwLuft, [.6, 1.1, 1.8], .55, 1); if (w.min) B.kreis(x, y, w.min, [2, 1, .3], .5, 1); } }
    let n = 0; for (const e of l) { if (e.p !== this.ich) continue; const T = LISTE[e.t]; if (T.art || !this.shift || n++ > 30 || !e.o || e.o === 4 || e.o === 5 || e.o === 9) continue; const r = B.R.get(e.id); let x = r ? r.x : e.x, y = r ? r.y : e.y; if (x === undefined) continue; for (const [o, a, b] of [[e.o, e.ox, e.oy], ...e.q]) { lin(x, y, a, b, o === 2 || o === 3 || o === 8 ? [2, 1, .25] : [.5, 1.1, 2], .035); x = a; y = b; } }
  }
}
