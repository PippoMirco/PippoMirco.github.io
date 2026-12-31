/* =====================================================================
   Der Taktgeber. Das Spiel läuft in Zügen von einer Zehntelsekunde.
   Ein Zug wird erst gerechnet, wenn die Befehle aller Menschen für genau
   diesen Zug da sind. Weil der Rechenkern überall gleich rechnet, bleiben so
   alle Geräte im selben Spiel, obwohl nur Befehle durchs Netz gehen.

   buch[p][zug]  alle Befehle, für die ganze Partie aufgehoben. Damit kann, wer
                 rausgeflogen ist, wieder einsteigen und nachrechnen.
   ===================================================================== */
import { TPS, ZUG } from './regeln.js';
import { schritt, pruefsumme, sichern, laden } from './sim.js';

const SCHRITT = 1 / TPS;
export class Takt {
  constructor(sp, ich, { tempo = 1, netz = null } = {}) {
    const sl = sp.S.cfg.spieler; this.sp = sp; this.ich = ich; this.tempo = tempo; this.netz = netz; this.zug = 0; this.sub = 0; this.acc = 0; this.menschen = sl.map((s, i) => s.ki < 0 ? i : -1).filter(i => i >= 0); this.buch = sl.map(() => []); this.bis = sl.map(() => -1); this.raus = sl.map(() => []); this.sys = new Map(); this.eigen = []; this.verz = netz ? 3 : 0; this.pause = null; this.weiterAb = -1; this.stockt = 0; this.fehlen = []; this.summen = new Map(); this.aufSchritt = null; this.aufPause = null; this.ende = 0; this.eile = 0;
  }
  /* Ein Befehl des eigenen Spielers. Er gilt ab dem nächsten freien Zug */
  befehl(c) { if (this.ich >= 0 && !this.ende) this.eigen.push(c); }
  /* Abwesende: raus[p] ist eine Liste von Zeiträumen [ab, bis), in denen niemand auf p wartet */
  abwesend(p, z) { for (const [a, b] of this.raus[p]) if (z >= a && z < b) return true; return false; }
  /* Ist p raus und noch nicht wieder angemeldet? */
  weg(p) { const r = this.raus[p][this.raus[p].length - 1]; return !!r && r[1] === Infinity; }
  fehlt(z) { const l = []; for (const p of this.menschen) if (this.bis[p] < z && !this.abwesend(p, z)) l.push(p); return l; }
  /* eigene Züge festschreiben, bis genug Vorrat unterwegs ist */
  fuelle() { const i = this.ich; if (i < 0 || !this.menschen.includes(i)) return; const ziel = this.zug + this.verz; let neu = false; while (this.bis[i] < ziel) { const z = this.bis[i] + 1; if (!this.abwesend(i, z)) { this.buch[i][z] = this.eigen.splice(0, 40); neu = true; } this.bis[i] = z; } if (neu && this.netz) this.netz.zuegeRaus(); }
  /* Fremde Züge eintragen: ab Zug v der Reihe nach */
  rein(p, v, l) { for (let k = 0; k < l.length; k++) if (v + k === this.bis[p] + 1) { this.buch[p][v + k] = Array.isArray(l[k]) ? l[k] : []; this.bis[p]++; } }
  liste(z) { const l = []; for (const [p, c] of this.sys.get(z) || []) l.push([p, c]); for (const p of this.menschen) if (!this.abwesend(p, z)) for (const c of this.buch[p][z] || []) if (Array.isArray(c)) { if (c[0] === 'pz') this.pz = p; else if (c[0] !== 'ki') l.push([p, c]); } return l; }

  /* dt Sekunden weiterrechnen. Gibt zurück, wie weit das Bild zwischen zwei Schritten steht */
  laufe(dt) {
    if (this.pause) return 1; let f = this.tempo; this.eile = 0;
    if (this.netz) { let vor = 1e9; for (const p of this.menschen) if (p !== this.ich && !this.abwesend(p, this.zug)) vor = Math.min(vor, this.bis[p] - this.zug); /* Wer hinten liegt, holt sanft auf, wer vorn liegt, bremst ein wenig. Nur bei großem Rückstand wird richtig vorgespult */ const [d, hoch] = this.netz.rueckstand(); if (hoch > 6 && vor > 2 && vor < 1e9) { this.eile = hoch; f *= Math.min(12, 1 + (hoch - 4) * .3); } else f *= 1 + Math.max(-.05, Math.min(.05, d * .02)); }
    this.acc += dt * f; let n = 0; const t0 = performance.now(), hoechst = this.eile ? 24 : 6;
    while (this.acc >= SCHRITT) {
      if (n >= hoechst || (n > 1 && performance.now() - t0 > (this.eile ? 28 : 40))) { this.acc = Math.min(this.acc, SCHRITT * (this.eile ? 40 : 1)); break; }
      let l = null; if (this.sub === 0) { this.fuelle(); if (!this.sp.S.ende) { const w = this.fehlt(this.zug); if (w.length) { this.fehlen = w; this.stockt += dt; this.acc = SCHRITT; return 1; } l = this.liste(this.zug); } this.stockt = 0; this.fehlen = []; }
      schritt(this.sp, l); this.acc -= SCHRITT; n++; if (this.sp.S.ende) this.ende++; if (this.aufSchritt) this.aufSchritt(); if (++this.sub >= ZUG) { this.sub = 0; this.nachZug(); this.zug++; if (this.pz !== undefined) { const p = this.pz; this.pz = undefined; if (this.weiterAb < this.zug) { this.pause = { von: p, zug: this.zug }; this.aufPause?.(this.pause); return 1; } } }
    } return Math.min(1, this.acc / SCHRITT);
  }
  nachZug() { if (!this.netz || this.zug % 20) return; const s = pruefsumme(this.sp); this.summen.set(this.zug, s); if (this.summen.size > 12) this.summen.delete(this.summen.keys().next().value); this.netz.summe(this.zug, s); }
  weiter(z) { if (z !== undefined) this.weiterAb = Math.max(this.weiterAb, z); if (this.pause && (z === undefined || z >= this.pause.zug)) { this.pause = null; this.acc = 0; this.aufPause?.(null); return true; } return false; }

  /* ---------- Weggang, Rückkehr, Abgleich ---------- */
  /* p fehlt ab Zug ab. Bis dahin sind alle Züge verteilt (l: {Zug: Befehle}), danach übernimmt der Computer */
  nimmRaus(p, ab, ki, l) { for (const z in l || {}) { const n = +z; if (n > this.bis[p] && n < ab) { this.buch[p][n] = l[z]; } } this.bis[p] = Math.max(this.bis[p], ab - 1); const R = this.raus[p]; if (R.length && R[R.length - 1][1] === Infinity) return; R.push([ab, Infinity]); this.amZug(ab, p, ['ki', ki]); }
  holRein(p, ab) { const R = this.raus[p], r = R[R.length - 1]; if (!r || r[1] !== Infinity) return; r[1] = ab; this.bis[p] = Math.max(this.bis[p], ab - 1); this.amZug(ab, p, ['ki', -1]); }
  amZug(z, p, c) { const l = this.sys.get(z) || []; if (!l.some(q => q[0] === p && q[1][0] === c[0] && q[1][1] === c[1])) l.push([p, c]); l.sort((a, b) => a[0] - b[0]); this.sys.set(z, l); }
  /* angefangenen Zug zu Ende rechnen, damit man den Stand sichern kann (nur allein) */
  anGrenze() { while (this.sub) { schritt(this.sp, null); this.sp.L.ev.length = 0; if (++this.sub >= ZUG) { this.sub = 0; this.zug++; } } }
  /* Stand an der Zuggrenze, zum Verschicken oder Speichern */
  stand() { return this.sub ? null : { zug: this.zug, text: sichern(this.sp), raus: this.raus.map(R => R.map(([a, b]) => [a, b === Infinity ? -1 : b])), sys: [...this.sys].filter(([z]) => z >= this.zug), pause: this.pause }; }
  /* Einen Stand übernehmen. Kommt man damit selbst gerade zurück (Ergebnis wahr), gilt nichts mehr von dem, was man ohne die anderen gespielt hat */
  setze(d) { const n = laden(d.text); this.sp.S = n.S; this.sp.K = n.K; this.sp.L = n.L; this.zug = d.zug; this.sub = 0; this.acc = 0; this.raus = d.raus.map(R => R.map(([a, b]) => [a, b < 0 ? Infinity : b])); this.sys = new Map(d.sys); this.summen.clear(); this.pause = d.pause || null; const heim = this.ich >= 0 && this.abwesend(this.ich, d.zug); for (let p = 0; p < this.bis.length; p++) if (heim) { this.buch[p].length = Math.min(this.buch[p].length, d.zug); this.bis[p] = d.zug - 1; } else this.bis[p] = Math.max(d.zug - 1, this.bis[p]); if (heim) this.eigen.length = 0; this.stockt = 0; this.fehlen = []; this.ende = 0; return heim; }
}
