/* =====================================================================
   Hier fängt alles an: Einstellungen, Bildschleife, Partien starten und
   beenden, Verbindung zum Netz. Im Hintergrund der Titelseite spielen
   Computer gegeneinander.
   ===================================================================== */
import { TPS, LISTE, FARBEN, FRAK, STUFEN } from './regeln.js';
import { KARTEN, karte } from './karten.js';
import { neuesSpiel, schritt } from './sim.js';
import { Bild } from './bild.js';
import { Ton } from './ton.js';
import { Netz } from './netz.js';
import { Partie, packeAus } from './partie.js';
import { Menue } from './menue.js';
import { vorschau } from './seekarte.js';
import { TIPPS } from './texte.js';
import { farbZeichen, sym } from './symbole.js';
import { $, el, esc, lies, merke, tippStart, tippWeg, adresse } from './helfer.js';

/* Ältere Fassungen, deren gemerkte Partien sich noch laden lassen. Eine Fassung gehört nur hierher, wenn sich seitdem an der Reihenfolge der
   Truppen, Gebäude und Verbesserungen, an den Karten und am Aufbau des Spielstands nichts geändert hat. Im Zweifel weglassen, dann ist die Partie eben weg */
const LADBAR = ['1.0-e37854'];
const VORGABE = { laut: { alles: .8, effekte: .8, musik: .5, stimme: .9 }, leise: 0, ansagen: 1, sprueche: 1, stufe: -1, auto: 1, groesse: 1, klassisch: 0, rand: 1, tempoKam: 1, name: '' };
/* Warten. In verdeckten Fenstern lässt der Browser Uhren nur noch selten schlagen, zuletzt einmal je Minute. Deshalb weckt zusätzlich der Helfer aus start() */
const WECKER = [], warte = ms => new Promise(ok => { setTimeout(ok, ms); WECKER.push([performance.now() + ms, ok]); }), wecke = () => { const j = performance.now(); for (let i = WECKER.length; i--;) if (WECKER[i][0] <= j) WECKER.splice(i, 1)[0][1](); };
/* Dem Browser Zeit für ein Bild lassen. Verdeckt malt er keins, dann geht es trotzdem weiter */
const bilderweile = () => new Promise(ok => { requestAnimationFrame(() => setTimeout(ok, 20)); warte(400).then(ok); }), wuerfel = n => Math.random() * n | 0;
const zaehle = () => { try { window.zaehle?.('bernsteinfront'); } catch { } };

class App {
  constructor() {
    this.version = typeof __VERSION__ === 'string' ? __VERSION__ : 'Werkstatt'; const o = lies('opt', null) || {}; this.opt = { ...VORGABE, ...o, laut: { ...VORGABE.laut, ...(o.laut || {}) } }; this.bild = new Bild($('#bild')); this.ton = new Ton(); this.netz = new Netz(this.version); this.menue = new Menue(this); this.partie = null; this.nr = 0; this.bc = new Map(); this.pannen = 0;
    document.documentElement.style.setProperty('--g', this.opt.groesse); this.tonSetzen(); this.netzAn(); tippStart();
  }
  get leise() { return !!this.opt.leise; }
  get stufe() { return this.opt.stufe >= 0 ? this.opt.stufe : this.vor ?? (this.vor = Bild.vorschlag()); }
  offen() { return this.menue.offen; }

  /* Fenster oder Anzeigen sind anders groß: Bild neu einpassen */
  passend() { const B = this.partie && this.partie.brett; if (B) B.breite(); else if (this.bild.sz) this.bild.groesse(); }

  /* ---------- Einstellungen ---------- */
  setze(k, v) { this.opt[k] = v; merke('opt', this.opt); if (k === 'groesse') { document.documentElement.style.setProperty('--g', v); this.passend(); } if (k === 'ansagen' || k === 'sprueche' || k === 'leise') this.tonSetzen(); if (k === 'stufe' && this.bild.sz) { this.bild.skala = 1; this.bild.neuStufe(this.stufe); } if (k === 'auto' && !v && this.bild.sz) { this.bild.skala = 1; this.bild.groesse(); } }
  laut(k, v) { this.opt.laut[k] = v; if (k === 'alles' && v > 0) this.opt.leise = 0; merke('opt', this.opt); this.tonSetzen(); }
  tonSetzen() { const L = this.opt.laut; this.ton.setzeLaut({ ...L, alles: this.leise ? 0 : L.alles }); this.ton.stimme.anAn = !!this.opt.ansagen && !this.leise; this.ton.stimme.anEin = !!this.opt.sprueche && !this.leise; if (this.leise) this.ton.stimme.still(); }
  stumm() { this.setze('leise', this.leise ? 0 : 1); this.partie?.brett?.tonZeigen(); }
  async vollbild() { try { if (document.fullscreenElement) { await document.exitFullscreen(); return; } await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); /* Esc und Strg+W gehören im Vollbild dem Spiel, lange Esc drücken verlässt es */ await navigator.keyboard?.lock?.(['Escape', 'KeyW', 'KeyN', 'KeyT']); } catch { } }
  /* Wer gerade in einem anderen Fenster ist, sieht es oben am Reiter. Beim Zurückkommen steht dort wieder der Name des Spiels */
  ruf(x) { if (!document.hidden) return; this.titel ??= document.title; document.title = x; }
  zurueck() { if (this.titel) { document.title = this.titel; this.titel = null; } }
  spielmenue() { const p = this.partie; if (p && !p.demo) this.menue.spiel(p); }
  frage(...a) { this.menue.frage(...a); }
  schluss(p) { if (p === this.partie) this.menue.schluss(p); }
  /* Bilder aller Truppen und Gebäude einer Fraktion in einer Farbe, einmal gezeichnet und behalten */
  bilder(frak, farbe) { this.bilderFuer([[frak, farbe]]); return this.bc.get(frak + '-' + farbe); }
  bilderFuer(paare) { const l = [...new Set(paare.map(p => p.join('-')))].filter(k => !this.bc.has(k)); if (!l.length) return; const B = this.bild.bildchen(l.map(k => { const [frak, farbe] = k.split('-').map(Number); return { farbe: FARBEN[farbe].c, liste: LISTE.filter(T => T.f === frak || T.f >= 2).map(T => [T.id, frak]) }; })); l.forEach((k, i) => this.bc.set(k, B[i])); if (this.bild.sz) this.bild.groesse(); }

  /* ---------- Partien ---------- */
  raeumAuf() { this.nr++; tippWeg(); if (this.partie) { this.partie.ende(); this.partie = null; } }
  async lade(cfg, titel) {
    const L = $('#lade'), K = karte(cfg.karte), k = KARTEN.find(k => k.id === cfg.karte); L.innerHTML = ''; const b = el('div', 'ladebild', '', L); if (cfg.spieler) { b.append(vorschau(K, 420, cfg.spieler)); } el('div', 'ladetext', `<h2>${esc(titel || k.name)}</h2>${cfg.spieler ? `<ul>${cfg.spieler.map(s => `<li>${farbZeichen(FARBEN[s.farbe])}<b>${esc(s.n)}</b><span>${FRAK[s.frak].n}${s.ki >= 0 ? `, ${STUFEN[s.ki].n}` : ''}${cfg.spieler.length > 2 ? `, Team ${s.team + 1}` : ''}</span></li>`).join('')}</ul>` : ''}<p>${esc(TIPPS[wuerfel(TIPPS.length)])}</p><div class="balken"><i></i></div>`, b); L.hidden = false; await bilderweile(); await bilderweile();
  }
  ladeWeg() { const L = $('#lade'); L.classList.add('geht'); setTimeout(() => { L.hidden = true; L.classList.remove('geht'); L.innerHTML = ''; }, 420); }
  async los(o) {
    const cfg = o.cfg, nr = ++this.nr; this.ton.stimmung('aus'); await this.lade(cfg); if (nr !== this.nr) return null; const t0 = performance.now(); if (this.partie) { this.partie.ende(); this.partie = null; } this.bilderFuer([...cfg.spieler.map(s => [s.frak, s.farbe]), [0, 2]]); await warte(0); if (nr !== this.nr) return null; this.bild.skala = 1; let p; try { p = new Partie(this, o); } catch (e) { this.panne(e, true); return null; } this.partie = p; if (!await this.warm(p)) return null; $('#bild').classList.remove('blass'); this.bild.zeichne(0, 1); this.menue.zu(); await warte(Math.max(60, 1100 - (performance.now() - t0))); p.zul = performance.now(); this.ladeWeg(); if (p.hallo) setTimeout(() => !p.zu && p.ansage('start'), 500); return p;
  }
  /* Grafik vorbereiten. Solange das dauert, steht die Partie. Falsch, wenn inzwischen eine andere dran ist */
  async warm(p) { p.kalt = true; await this.bild.uebersetzen(); if (this.partie !== p) return false; this.bild.waerme(); p.kalt = false; p.zul = performance.now(); return true; }
  async gefecht(cfg, o = {}) { const p = await this.los({ cfg, ich: 0, ...o }); if (p) zaehle(); }
  ersteSchritte() { this.gefecht({ karte: 'sandbank', saat: 1 + wuerfel(2e9), geld: 10000, super: false, kisten: true, tempo: 1, spieler: [{ n: this.opt.name || 'Du', frak: 0, farbe: 0, team: 0, ki: -1, platz: 0 }, { n: 'Hein Hering', frak: 1, farbe: 1, team: 1, ki: 0, platz: 1 }] }, { hilfe: true }); }
  nochmal(p) { this.gefecht({ ...p.cfg, saat: 1 + wuerfel(2e9) }); }
  /* Darf eine gemerkte Partie dieser Fassung noch geladen werden? */
  ladbar(v) { return v === this.version || LADBAR.includes(v); }
  async weiterspielen() { const g = lies('partie', null); try { const d = JSON.parse(await packeAus(g.x)); await this.los({ cfg: JSON.parse(d.text).cfg, ich: g.ich, stand: d }); } catch (e) { console.error(e); merke('partie', null); this.menue.start(); this.menue.meldung('Das ging nicht', 'Die gemerkte Partie lässt sich nicht mehr laden.'); } }
  async verlasse() { const p = this.partie; if (p && p.netz) { if (p.S.ende) merke('netzpartie', null); this.netz.schluss(); this.menue.plaudern = []; history.replaceState(null, '', adresse()); } else if (p && !p.S.ende) await p.speichern(true); this.menue.start(); this.hintergrund(); }

  /* ---------- Netz ---------- */
  netzAn() {
    const N = this.netz, B = () => this.partie && this.partie.netz ? this.partie.brett : null, wer = p => this.partie ? this.partie.name(p) : ''; N.auf = {
      status: () => this.menue.status(), raum: () => this.menue.raumNeu(), kommt: n => { this.menue.plauder('', `${n} ist da.`); this.ruf(`${n} ist da`); }, geht: n => this.menue.plauder('', `${n} ist gegangen.`), nein: g => this.menue.netzNein(g), los: (cfg, ids, runde) => this.netzStart(cfg, ids, runde),
      chat: (n, x, id) => { const b = B(), p = N.ids ? N.ids.indexOf(id) : -1; if (b) { b.chat(n, x, p >= 0 ? this.partie.S.pl[p].farbe : undefined); this.ton.spiel('chat'); } else this.menue.plauder(n, x); }, gegangen: p => B()?.sag(`${wer(p)} ist weg.`, 'warn', null, 8), wiederDa: p => { if (this.partie && p !== this.partie.ich) B()?.sag(`${wer(p)} ist gleich wieder dabei.`, 'gut', null, 8); }, abgleich: () => B()?.sag('Kurz auseinandergelaufen, ich gleiche ab.', 'info', null, 4), heim: () => B()?.sag('Die Leitung ist wieder da. Ich hole dich zurück in eure Partie.', 'info', null, 6), daheim: () => B()?.sag('Du bist zurück. Gleich hast du wieder das Kommando.', 'gut', null, 6), standNeu: () => { const p = this.partie; if (p) { p.bild.nachSchritt(); p.bild.nachSchritt(); p.brett.wahlNeu(); } }
    };
  }
  async netzStart(cfg, ids, runde) { const N = this.netz; this.ruf('Es geht los!'); if (document.hidden) this.ton.a?.resume(); this.menue.plaudern = []; const p = await this.los({ cfg, ich: ids.indexOf(N.id), netz: N }); if (!p) return; N.spiele(p.takt, runde); merke('netzpartie', { code: N.code, id: N.id, platz: p.ich, name: N.name, t: Date.now(), v: this.version }); if (N.istChef) zaehle(); }
  async zurueckInsNetz(np) { this.menue.seite('suche', 'Ich suche eure Partie', () => { this.netz.schluss(true); merke('netzpartie', null); this.menue.start(); }, 'Abbrechen').i.innerHTML = '<div class="peilen"></div><p class="mittig">Einen Moment, ich hole den Stand von den anderen.</p>'; try { const d = await this.netz.zurueck(np.code, np.name, np.id, np.platz); const p = await this.los({ cfg: d.cfg, ich: np.platz, netz: this.netz, stand: d }); if (!p) return; this.netz.spiele(p.takt, d.runde); merke('netzpartie', { ...np, id: this.netz.id, t: Date.now() }); } catch (e) { console.warn(e); this.netz.schluss(true); merke('netzpartie', null); this.menue.start(); this.menue.meldung('Niemand mehr da', 'In diesem Raum antwortet keiner. Wahrscheinlich ist die Partie schon vorbei.'); } }
  inDenRaum() { merke('netzpartie', null); this.netz.partieVorbei(); if (!this.netz.raum) { this.menue.start(); this.menue.meldung('Raum geschlossen', 'Der Gastgeber ist weg und der Raum mit ihm. Macht einfach einen neuen auf.'); this.hintergrund(); return; } this.menue.lobbyNetz(); this.hintergrund(); }

  /* ---------- Hintergrund der Titelseite ---------- */
  async hintergrund() {
    this.raeumAuf(); const nr = this.nr, cv = $('#bild'); cv.classList.add('blass'); this.ton.stimmung('menue'); const id = ['wrackfriedhof', 'korallenring', 'treibeis', 'sandbank'][wuerfel(4)], K = KARTEN.find(k => k.id === id), farben = [0, 1, 4, 5].sort(() => Math.random() - .5), sp = neuesSpiel({ karte: id, saat: 1 + wuerfel(2e9), geld: 14000, super: true, kisten: false, tempo: 1, spieler: Array.from({ length: K.max }, (_, i) => ({ n: 'Computer', frak: i % 2, farbe: farben[i], team: i, ki: 2, platz: i })) });
    while (sp.S.t < 5200 && !sp.S.ende) { const t = performance.now(); while (performance.now() - t < 9 && sp.S.t < 5200) schritt(sp, []); sp.L.ev.length = 0; await warte(3); if (nr !== this.nr) return; } if (nr !== this.nr) return; await this.bild.vorarbeit(sp, this.stufe, () => nr === this.nr); if (nr !== this.nr) return; this.bild.skala = 1; let p; try { p = this.partie = new Partie(this, { sp, ich: -1, demo: true }); } catch (e) { this.panne(e); return; } if (await this.warm(p)) setTimeout(() => cv.classList.remove('blass'), 60);
  }

  /* ---------- Schleife ---------- */
  schleife(t) { requestAnimationFrame(t => this.schleife(t)); const p = this.partie; if (!p || p.zu) return; try { p.lauf(t, true); this.pannen = 0; if (p.demo && p.takt.ende > 160 && !p.neuDran) { p.neuDran = 1; this.hintergrund(); } } catch (e) { this.panne(e); } }
  /* Fenster verdeckt: Netzpartien rechnen ohne Bild weiter, damit die anderen nicht warten */
  imHintergrund() { wecke(); if (!document.hidden) return; this.netz.schlag(); const p = this.partie; if (p && p.netz && !p.zu) try { p.lauf(performance.now(), false); } catch (e) { this.panne(e); } }
  panne(e, gleich) { console.error(e); if (++this.pannen < 25 && !gleich) return; const p = this.partie; this.partie = null; if (p) p.zu = true; $('#lade').hidden = true; if (p && p.demo) return; this.menue.frage('Da klemmt etwas', `Das Spiel ist über einen Fehler gestolpert: <code>${esc(e && e.message || e)}</code>. Eine Partie gegen den Computer ist bis vor kurzem gemerkt.`, 'Neu laden', 'Lädt die Seite neu.', () => location.reload(), ''); }
}

function start() {
  if (!Bild.kannEs()) { $('#lade').innerHTML = '<div class="ladebild"><div class="ladetext"><h2>Kein 3D möglich</h2><p>Dieser Browser kann keine 3D-Grafik (WebGL 2). Nimm am besten einen aktuellen Chrome, Edge oder Firefox und schalte die Hardwarebeschleunigung ein.</p><p><a href="../">Zu den anderen Spielen</a></p></div></div>'; return; }
  const a = window.bernsteinfront = new App(); try { a.bild.vorab(a.stufe); } catch (e) { console.error(e); } const code = (new URLSearchParams(location.search).get('code') || '').toUpperCase(); addEventListener('resize', () => a.passend()); requestAnimationFrame(t => a.schleife(t));
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)']))); w.onmessage = () => a.imHintergrund(); } catch { setInterval(() => a.imHintergrund(), 250); }
  document.addEventListener('visibilitychange', () => { const p = a.partie; if (document.hidden) { if (p && !p.demo && !p.netz) p.speichern(true); if (!p || !p.netz) a.ton.a?.suspend(); a.ton.stimme.still(); } else { a.zurueck(); a.ton.a?.resume(); if (p) p.zul = performance.now(); } });
  addEventListener('beforeunload', e => { const p = a.partie; if (p && !p.demo && !p.S.ende) { e.preventDefault(); e.returnValue = ''; } }); addEventListener('pointerdown', () => a.ton.an(), { once: true });
  $('#bild').addEventListener('webglcontextlost', e => { e.preventDefault(); a.menue.frage('Grafikkarte ausgestiegen', 'Die Grafikkarte hat sich kurz verabschiedet. Nach dem Neuladen geht es weiter, eine Partie gegen den Computer ist gemerkt.', 'Neu laden', 'Lädt die Seite neu.', () => location.reload(), ''); });
  const L = $('#lade'); L.classList.add('geht'); setTimeout(() => { L.hidden = true; L.classList.remove('geht'); L.innerHTML = ''; }, 420); /* Seite mitten in der Partie neu geladen: dann zur Titelseite, dort wartet „Zurück in die Partie“ */ if (/^[A-Z0-9]{5}$/.test(code) && lies('netzpartie', null)?.code !== code) a.menue.zusammen(code); else a.menue.start(); a.hintergrund(); if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) a.menue.meldung('Hier fehlt eine Maus', 'Bernsteinfront ist für PC mit Maus und Tastatur gemacht. Umschauen kannst du dich trotzdem, spielen geht am Handy nicht.');
}
start();
