/* =====================================================================
   Eine laufende Partie. Hier laufen alle Fäden zusammen:
   Taktgeber (rechnet), Bild (zeichnet), Ton, Bedienung und Brett (Anzeigen).

   Was der Rechenkern meldet (schuss, fertig, tot, ...), wird hier an alle verteilt.
   ===================================================================== */
import { TPS, LISTE, TYP, SUPER, KRAFT, VERB, FARBEN, RANGNAME, nameVon } from './regeln.js';
import { neuesSpiel, laden, nimm, vonId, feind, kraftFrei, hatStrom } from './sim.js';
import './ki.js';
import { Takt } from './takt.js';
import { Bedienung } from './bedienung.js';
import { Brett } from './brett.js';
import { SPRUCH, ansageText } from './texte.js';
import { uhr, zahl, merke, esc } from './helfer.js';

const aus = a => a[Math.random() * a.length | 0];
export const packe = async t => { const u = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
export const packeAus = t => new Response(new Blob([Uint8Array.from(atob(t), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();

export class Partie {
  /* o: { cfg, ich, netz, stand, demo, hilfe } */
  constructor(app, o) {
    this.app = app; this.bild = app.bild; this.ton = app.ton; this.opt = app.opt; this.netz = o.netz || null; this.ich = o.ich; this.demo = !!o.demo; this.zu = false; const st = o.stand || null; this.sp = o.sp || (st ? laden(st.text) : neuesSpiel(o.cfg)); this.cfg = this.sp.S.cfg;
    this.takt = new Takt(this.sp, this.ich, { tempo: this.cfg.tempo || 1, netz: this.netz }); if (st) this.takt.setze(st); this.bild.rueck = this.demo ? {} : { ton: (n, x, y) => this.klang(n, x, y), dauer: (n, x, y, k) => this.ton.dauer(n, x, y, k), malen: dt => this.bed && this.bed.malen(dt) };
    this.bild.pultB = 0; this.bild.start(this.sp, this.ich, app.stufe); this.takt.aufSchritt = () => this.schritt(); this.takt.aufPause = p => { this.brett?.pause(p); if (!this.demo) this.ton.spiel('klick'); }; this.hitze = 0; this.letztes = null; this.orte = []; this.regie = { t: 0, x: this.bild.k.x, y: this.bild.k.y, heiss: [] }; this.folge = this.ich < 0; this.zul = performance.now(); this.langsam = 0; this.schnell = 0; this.bilder = 0; this.zehntel = 0; this.gesichert = 0;
    if (!this.demo) { this.brett = new Brett(this, o.hilfe); this.bed = new Bedienung(this); this.brett.start(); if (this.ich >= 0) { const f = this.sp.S.pl[this.ich].frak; this.ton.stimme.frak = f; this.hallo = !st; } this.ton.stimmung('ruhe'); }
  }
  ende() { this.zu = true; this.brett?.weg(); this.bed?.weg(); this.bild.rueck = {}; this.ton.stille(); this.ton.stimme.still(); if (this.netz) this.netz.T = null; }
  get S() { return this.sp.S; }
  get P() { return this.ich >= 0 ? this.sp.S.pl[this.ich] : null; }
  name(p) { return p >= 0 ? this.S.pl[p].n : 'Niemand'; }

  /* ---------- Zeit ---------- */
  lauf(jetzt, zeichnen) {
    if (this.zu || this.kalt) return; const dt = Math.min(.25, Math.max(0, (jetzt - this.zul) / 1000)); this.zul = jetzt; const steht = !this.netz && !this.demo && this.app.offen(); let a = 1; if (!steht) a = this.alpha = this.takt.laufe(dt); else a = this.alpha ?? 1; this.zehntel += dt;
    if (this.zehntel > .1) { this.zehntel = 0; this.langsamerTakt(); } if (!zeichnen) return; if (this.folge) this.fuehre(dt); const k = this.bild.k; if (!this.demo) { const o = this.ton.ohr; o.x = k.x; o.y = k.y; o.w = k.z; this.bed.bild(dt); this.ton.dauer('wind', undefined, undefined, .3 + k.z * .7); if (this.bild.welt.wasserDa) this.ton.dauer('meer', undefined, undefined, .35); }
    if (steht || this.takt.pause) this.ton.stille(); this.bild.zeichne(Math.min(dt, .1), a); if (!this.demo) { this.ton.bild(); this.brett.bild(dt); } this.guete(dt);
  }
  schritt() { const L = this.sp.L; this.bild.nachSchritt(); const ev = L.ev.splice(0); for (const e of ev) { this.bild.ereignis(e); if (this.demo) this.merkeOrt(e); else this.ereignis(e); } }
  /* zehnmal je Sekunde: alles, was nicht jedes Bild sein muss */
  langsamerTakt() {
    if (this.demo) return; nimm(this.sp); this.brett.takt(); this.hitze *= .985; const st = this.S.ende ? 'ruhe' : this.hitze > 14 ? 'kampf' : this.hitze < 3 ? 'ruhe' : this.ton.wunsch; if (st !== this.ton.wunsch && !this.S.ende) this.ton.stimmung(st);
    const P = this.P, j = performance.now(); if (P && !P.tot && !this.S.ende) { if (this.stromWar && !hatStrom(P)) { this.ansage('strom', 25); this.brett.sag('Zu wenig Strom. Alles baut langsamer und die Türme schlafen. Bau ein Kraftwerk.', 'warn'); } this.stromWar = hatStrom(P); if (P.pleite && this.S.t - P.pleite < 4 && P.geld < 60) { this.ansage('geld', 45); if (j - (this.geldSag || 0) > 30000) { this.geldSag = j; this.brett.sag('Der Bernstein reicht nicht. Mehr Sammler oder eine Bohrinsel helfen.', 'warn'); } } for (const K of KRAFT) if (K.f === P.frak && P.kr[K.id] !== undefined) { const da = kraftFrei(P, K); this.krDa = this.krDa || {}; if (da && this.krDa[K.id] === false) this.ansage('kraftda', 20); this.krDa[K.id] = da; } }
    if (this.netz && this.takt.stockt > 1.2) this.netzStau(); if (!this.netz && P && !this.S.ende && j - this.gesichert > 40000) this.speichern(); if (this.S.ende && !this.endeDa && this.takt.ende > 70) { this.endeDa = true; this.app.schluss(this); }
  }
  /* Läuft es ruckelig, wird die Auflösung in kleinen Schritten verringert */
  guete(dt) { if (this.opt.auto === 0 || document.hidden) return; this.bilder++; if (this.bilder < 60) return; if (dt > .024) this.langsam++; else this.langsam = Math.max(0, this.langsam - 1.4); if (this.langsam > 70 && this.bild.skala > .56) { this.langsam = 0; this.bilder = 0; this.bild.skala = Math.max(.55, this.bild.skala - .12); this.bild.groesse(); } }

  /* ---------- Befehle ---------- */
  befehl(c) { if (this.ich < 0 || this.S.ende || this.P.tot || this.takt.pause) return; this.takt.befehl(c); }
  pausieren() { const T = this.takt; if (T.pause) { this.weiter(); return; } if (this.ich < 0 || this.S.ende || this.P.tot) return; T.befehl(['pz']); }
  weiter() { const T = this.takt; if (!T.pause) return; const z = T.pause.zug; if (this.netz) this.netz.send({ t: 'weiter', r: this.netz.runde, zug: z }); T.weiter(z); }
  reissAb(b) { const T = LISTE[b.t], f = this.P.frak, geld = T.f === 3 ? 0 : Math.floor(b.bau < 1 ? b.bz : T.kost * .5 * b.hp / T.hp); const tu = () => { this.befehl(['x', b.id]); this.ansage('abriss', 3); }; if (T.id === 'hq') this.app.frage(`${esc(nameVon(T, f))} wirklich abreißen?`, `Ohne sie kannst du keine neuen Gebäude mehr bauen. Du bekommst ${zahl(geld)} Bernstein zurück.`, 'Abreißen', 'Reißt die Kommandobrücke ab. Das lässt sich nicht rückgängig machen.', tu); else tu(); }

  /* ---------- Kamera ---------- */
  schau(x, y, sofort) { const k = this.bild.k; k.zx = x; k.zy = y; if (sofort) { k.x = x; k.y = y; } this.folge = false; }
  zurBasis() { const p = this.ich; if (p < 0) return; const l = this.S.e.filter(e => e.p === p && e.hp > 0), b = l.find(e => LISTE[e.t].id === 'hq') || l.find(e => LISTE[e.t].art) || l[0]; if (b) this.schau(b.x, b.y + 1); }
  zumEreignis() { const o = this.orte; if (!o.length) { this.zurBasis(); return; } const j = performance.now(); this.oi = j - (this.ot || 0) < 2500 ? (this.oi + 1) % o.length : 0; this.ot = j; const q = o[o.length - 1 - this.oi]; this.schau(q[0], q[1]); }
  ort(x, y) { const o = this.orte, l = o[o.length - 1]; if (l && Math.hypot(l[0] - x, l[1] - y) < 9) { l[0] = x; l[1] = y; return; } o.push([x, y]); if (o.length > 6) o.shift(); }
  /* Zuschauer und Hintergrund im Menü: die Kamera sucht sich selbst, wo etwas los ist */
  merkeOrt(e) { const g = { einschlag: [2, 3, 1], tot: [4, 5, 5], schuss: [4, 5, .3] }[e[0]]; if (g) this.regie.heiss.push([e[g[0]], e[g[1]], g[2], this.S.t]); }
  fuehre(dt) {
    const R = this.regie, k = this.bild.k, S = this.S; R.t -= dt; if (R.t <= 0) { R.heiss = R.heiss.filter(h => S.t - h[3] < 130).slice(-400); let b = null, bw = 0; for (let i = 0; i < R.heiss.length; i += 3) { const [x, y] = R.heiss[i]; let w = 0; for (const h of R.heiss) if (Math.abs(h[0] - x) < 9 && Math.abs(h[1] - y) < 7) w += h[2]; if (w > bw) { bw = w; b = [x, y]; } } if (!b || bw < 4) { const l = S.e.filter(e => e.p >= 0 && e.hp > 0 && (LISTE[e.t].art ? e.bau < 1 || LISTE[e.t].id === 'hq' : LISTE[e.t].W && e.v > 0)); const e = l[Math.random() * l.length | 0]; if (e) b = [e.x, e.y]; } if (b) { const weit = Math.hypot(b[0] - k.zx, b[1] - k.zy) > 34; R.x = b[0]; R.y = b[1]; if (weit) { k.x = k.zx = R.x - 4; k.y = k.zy = R.y - 2; this.regieSchnitt = 1; } R.z = this.demo ? .3 + Math.random() * .4 : k.zz; R.t = 8 + Math.random() * 6; } else R.t = 1; }
    const f = 1 - Math.exp(-dt * .55); k.zx += (R.x - k.zx) * f; k.zy += (R.y - k.zy) * f; if (this.demo) k.zz += ((R.z || .4) - k.zz) * f;
  }

  /* ---------- Ton und Sprache ---------- */
  klang(n, x, y) { this.ton.spiel(n, x, y); if (n.startsWith('knall') || n.startsWith('schuss')) { const k = this.bild.k; if (Math.hypot(x - k.x, y - k.y) < 26) this.hitze = Math.min(40, this.hitze + (n.startsWith('knall') ? .8 : .22)); } }
  ansage(k, pause = 8, frak, vor) { if (this.demo || !this.P && k !== 'sieg') return; const f = frak ?? (this.P ? this.P.frak : 0), t = ansageText(k, f); if (t) this.ton.stimme.ansage(t, k + (frak ?? ''), pause, vor); }
  spruch(e, art) { const T = LISTE[e.t]; if (T.art) return; const s = SPRUCH[T.id], j = performance.now(); if (!s || !s[art] || j - (this.sprach || 0) < (art === 'w' ? 900 : 500)) return; this.sprach = j; let t = aus(s[art]); if (t === this.spruchWar) t = aus(s[art]); this.spruchWar = t; this.brett.spruch(nameVon(T, 0), t); this.ton.stimme.einheit(t, s.h); }

  /* ---------- Meldungen aus dem Rechenkern ---------- */
  ereignis(ev) {
    const S = this.S, ich = this.ich, T = this.ton, B = this.brett, me = this.P, team = this.bild.team, freund = p => p >= 0 && (team < 0 || S.pl[p].team === team); this.folge && this.merkeOrt(ev);
    switch (ev[0]) {
      case 'nein': if (ev[1] === ich) { T.spiel('nein'); const [k, t] = { platz: ['platz', 'Hier kann nicht gebaut werden.'], viele: [null, 'Alle Baudrohnen haben zu tun. Warte, bis ein Gebäude fertig ist.'], voll: ['voll', 'Mehr Einheiten gehen nicht, deine Truppe ist voll.'], unbekannt: [null, 'Die Gegend musst du erst gesehen haben.'] }[ev[2]] || []; if (k) this.ansage(k, 6); if (t) B.sag(t, 'warn', null, 4); } break;
      case 'stelle': if (ev[1] === ich) this.ansage('bauplatz', 25); break;
      case 'fertig': { const b = vonId(ev[2]); if (!b) break; const t = LISTE[b.t]; if (ev[1] === ich) { T.spiel('fertig'); this.ansage('baufertig', 5); B.sag(`${nameVon(t, me.frak)} fertig.`, 'gut', [b.x, b.y], 4); B.neuDa(); } else if (t.id === 'super' && !freund(ev[1])) { this.ansage('supergebaut', 20, S.pl[ev[1]].frak, 1); T.spiel('alarm'); B.sag(`${this.name(ev[1])} hat ein ${nameVon(t, S.pl[ev[1]].frak)} gebaut. Reiß es ab, bevor es geladen ist!`, 'alarm', null, 10); } break; }
      case 'da': if (ev[1] === ich) { this.ansage('einheit', 12); T.spiel('fertig', undefined, undefined, .5); } break;
      case 'getroffen': { const [, , p, x, y] = ev; if (p === ich) { const e = vonId(ev[1]), t = e && LISTE[e.t], j = performance.now(), art = t && t.art ? 'angriff' : t && t.last ? 'sammler' : 'truppen', w = this.warn = this.warn || {}; this.hitze = Math.min(40, this.hitze + .5); if (j - (w[art] || -1e9) > { angriff: 14000, sammler: 14000, truppen: 40000 }[art] && !(art === 'truppen' && this.bild.imBild(x, y, 0))) { w[art] = j; this.ort(x, y); B.karte?.ping(x, y); if (art !== 'truppen') T.spiel('alarm'); this.ansage(art, 12); B.sag({ angriff: 'Deine Basis wird angegriffen!', sammler: 'Dein Sammler wird angegriffen!', truppen: 'Deine Truppen sind im Gefecht.' }[art], art === 'truppen' ? 'info' : 'alarm', [x, y], 6); } } else if (freund(p) && team >= 0) { const e = vonId(ev[1]), j = performance.now(); if (e && LISTE[e.t].art && j - (this.warnF || -1e9) > 25000) { this.warnF = j; B.karte?.ping(x, y); B.sag(`${this.name(p)} wird angegriffen.`, 'info', [x, y], 6); } } break; }
      case 'tot': { const [, , t, p, x, y] = ev, Q = LISTE[t]; if (p === ich && Q.art && !me.tot) { this.ansage('verloren', 9); this.ort(x, y); B.sag(`${nameVon(Q, me.frak)} verloren.`, 'warn', [x, y], 5); } if (p === ich && !Q.art) this.hitze = Math.min(40, this.hitze + 1); break; }
      case 'rang': if (ev[1] === ich) { T.spiel('rang'); this.ansage('rang', 5); B.sag(`Befördert zum ${RANGNAME[ev[2]]}. Links wartet ein neuer Kommandobefehl auf dich.`, 'gut', null, 8); } break;
      case 'schrott': if (ev[1] === ich) B.schwebt(`+${zahl(ev[4])}`, ev[2], ev[3]); break;
      case 'verbessert': if (ev[1] === ich) { T.spiel('fertig'); this.ansage('verbessert', 5); B.sag(`${VERB[ev[2]].n} fertig. ${VERB[ev[2]].kurz}`, 'gut', null, 7); } break;
      case 'uebernommen': { const [, , neu, alt, x, y] = ev; if (neu === ich) { this.ansage('uebernommen', 4); T.spiel('rang'); B.sag('Gebäude übernommen.', 'gut', [x, y]); } else if (alt === ich) { this.ansage('verloren', 4); T.spiel('alarm'); this.ort(x, y); B.sag(`${this.name(neu)} hat ein Gebäude von dir übernommen!`, 'alarm', [x, y], 8); } break; }
      case 'superda': if (ev[1] === ich) { this.ansage('superda', 5, me.frak, 1); T.spiel('rang'); B.sag(`${SUPER[me.frak].n} bereit. Links anklicken und Ziel wählen.`, 'gut', null, 9); } else if (!freund(ev[1])) { T.spiel('alarm'); B.sag(`${this.name(ev[1])} kann jetzt eine ${SUPER[S.pl[ev[1]].frak].n} auslösen!`, 'alarm', null, 9); } break;
      case 'super': { const [, p, k, x, y] = ev, f = S.pl[p].frak; T.spiel('sirene'); this.ansage('superlos', 3, f, 1); this.ort(x, y); B.karte?.ping(x, y, 'super'); B.sag(`${SUPER[f].n} von ${this.name(p)}!`, 'alarm', [x, y], 9); this.hitze = 40; break; }
      case 'kiste': if (ev[1] === ich) { const [, , was, x, y, m] = ev; T.spiel('geld'); if (was === 'geld') B.schwebt(`+${zahl(m)}`, x, y); B.sag({ geld: `Strandgut: ${zahl(m)} Bernstein!`, heil: 'Strandgut: Werkzeugkiste. Alle deine Truppen sind repariert.', rang: 'Strandgut: Orden. Die Truppen in der Nähe sind befördert.', einheit: 'Strandgut: Da steht ein Panzer drin!', blick: 'Strandgut: Alte Seekarte. Du siehst kurz die ganze Gegend.', krebs: 'In der Kiste saß ein Krebs. Aua.' }[was], was === 'krebs' ? 'warn' : 'gut', [x, y], 6); } break;
      case 'kida': if (!this.netz || ev[1] !== ich) B.sag(`Der Computer spielt für ${this.name(ev[1])} weiter.`, 'info', null, 8); break;
      case 'besiegt': if (ev[1] === ich) { B.sag('Du bist raus. Du kannst weiter zuschauen.', 'alarm', null, 12); this.ansage('niederlage', 1); T.spiel('schade'); if (!S.pl.some(P => P.team === me.team && !P.tot)) { this.bild.sichtSetzen(-1); } this.bed.setze([], false, true); this.bed.setzeModus(null); } else { T.spiel('fertig'); B.sag(`${this.name(ev[1])} ist besiegt.`, 'info', null, 9); } break;
      case 'ende': { const g = team >= 0 && ev[1] === (me ? me.team : -1); T.stimme.still(); T.stimmung('aus'); setTimeout(() => { if (this.zu) return; T.spiel(ich < 0 || g ? 'marsch' : 'schade'); if (ich >= 0) this.ansage(g ? 'sieg' : 'niederlage', 1); }, 700); this.bed.setzeModus(null); B.schlussbild(ich < 0 ? 'Ende' : g ? 'Sieg' : 'Niederlage', g || ich < 0); if (ich >= 0) this.bild.sichtSetzen(-1); merke('partie', null); break; }
    }
  }

  /* ---------- Netz ---------- */
  netzStau() { const N = this.netz, T = this.takt; if (N.leiter() !== this.ich || N.fragen) return; for (const p of T.fehlen) { const stumm = !N.da(N.ids[p], 9); if ((stumm && T.stockt > 12) || T.stockt > 75) { N.wirfRaus(p); break; } } }
  /* Partie gegen den Computer auf diesem Gerät merken, damit man nach einem Neuladen weiterspielen kann */
  async speichern(gleich) { if ((this.sichert && !gleich) || this.zu || this.netz || this.ich < 0 || this.S.ende || this.P.tot) return; if (gleich) this.takt.anGrenze(); const d = this.takt.stand(); if (!d) { this.gesichert = performance.now() - 39900; return; } this.sichert = true; this.gesichert = performance.now(); try { const x = await packe(JSON.stringify(d)); if (!this.S.ende) merke('partie', { t: Date.now(), ich: this.ich, karte: this.cfg.karte, zeit: this.S.t, gegner: this.cfg.spieler.filter((s, i) => i !== this.ich).map(s => s.n), v: this.app.version, x }); } catch (e) { console.warn('Merken ging nicht', e); } this.sichert = false; }
}
