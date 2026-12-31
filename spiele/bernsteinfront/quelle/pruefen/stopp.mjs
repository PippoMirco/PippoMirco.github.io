/* Stopp heißt Stopp: Nach dem Befehl 's' (Taste E) bleibt jede Einheit stehen und lässt Gebäude und Unbewaffnete in Ruhe.
   In der ersten Fassung suchten sich die Truppen sofort selbst wieder Arbeit, schossen weiter auf das Gebäude und liefen Gegnern nach.
   Geprüft wird jede Einheit für sich, ganz ohne Bild. Dazu, was danach gilt: sich wehren, nächster Befehl, nach zehn
   ruhigen Sekunden wieder Wache halten, anhängen mit Umschalt, der Computer übernimmt, und der Heimweg einer Wache.
   Aufruf: node pruefen/stopp.mjs */
import { neuesSpiel, schritt, neueEinheit, neuesHaus } from '../sim.js';
import { LISTE, TYP, TPS } from '../regeln.js';
import { KARTEN } from '../karten.js';
let fehler = 0; const ok = (b, t) => { console.log((b ? '  ok     ' : '  FEHLER ') + t); if (!b) fehler++; };
const X = 14, Y = 26; // hier ist auf der Sandbank ringsum elf Felder weit freier Boden
const BEWEGLICH = LISTE.filter(T => !T.art), BEWAFFNET = BEWEGLICH.filter(T => T.W);
function feld(f = 0, karte = 'sandbank') { // eine Partie ohne Fahrzeuge und Fußtruppen, alles aufgedeckt
  const sp = neuesSpiel({ karte, saat: 5, geld: 5000, super: false, kisten: false, spieler: [{ n: 'A', frak: f, farbe: 0, team: 0, ki: -1, platz: 0 }, { n: 'B', frak: 1 - f, farbe: 1, team: 1, ki: -1, platz: 1 }] });
  for (const e of sp.S.e) if (!LISTE[e.t].art) e.hp = 0; schritt(sp, null); sp.S.erk[0].fill(1); sp.S.erk[1].fill(1); return sp;
}
const seite = T => T.f === 1 ? 1 : 0, waffe = T => T.W[seite(T)], helfer = f => TYP[f ? 'schweisser' : 'taucher'], tu = (sp, ...b) => schritt(sp, [[0, b]]);
/* n Schritte laufen lassen, ohne dass jemand stirbt. Zählt die Schüsse der Einheiten l und wie weit sie gelaufen sind */
function lauf(sp, n, l, jedes) {
  const ort = l.map(e => [e.x, e.y]); let schuss = 0, weit = 0;
  for (let i = 0; i < n; i++) { schritt(sp, null); for (const e of l) if (e.bt === sp.S.t || e.bt === sp.S.t - 1) schuss++; for (const e of sp.S.e) if (e.hp > 0) e.hp = LISTE[e.t].hp; if (jedes) jedes(i); sp.L.ev.length = 0; }
  l.forEach((e, i) => { weit = Math.max(weit, Math.hypot(e.x - ort[i][0], e.y - ort[i][1])); }); return { schuss, weit };
}
const alle = (titel, l, fn) => { const nein = []; let n = 0; for (const T of l) { const r = fn(T); if (r === null) continue; n++; if (r) nein.push(`${T.n} (${r})`); } ok(!nein.length && n > 0, `${titel}: ${n} Einheiten` + (nein.length ? ', nicht bei ' + nein.join(', ') : '')); };
const ruhig = r => r.schuss ? `${r.schuss} Schüsse` : r.weit > .05 ? `${r.weit.toFixed(1)} Felder gelaufen` : '';

console.log('Stehen bleiben');
alle('unterwegs, niemand da', BEWEGLICH, T => { const sp = feld(seite(T)), e = neueEinheit(T.i, 0, X - 7, Y, 0); tu(sp, 'm', [e.id], X + 8, Y, 0, 0); if (lauf(sp, 40, [e]).weit < .5) return 'fährt gar nicht erst los'; tu(sp, 's', [e.id]); return ruhig(lauf(sp, 400, [e])); });
alle('Unbewaffneter läuft vorbei, erst außer Reichweite, dann mitten hindurch', BEWEGLICH, T => { const f = seite(T), sp = feld(f), e = neueEinheit(T.i, 0, X - 4, Y, 0), z = neueEinheit(TYP[f ? 'netz' : 'bagger'].i, 1, X + 9, Y + 1.5, 0); schritt(sp, [[0, ['s', [e.id]]], [1, ['m', [z.id], X - 9, Y + 1.5, 0, 0]]]); return ruhig(lauf(sp, 190, [e])); });
alle('greift ein Gebäude an', BEWAFFNET.filter(T => waffe(T).boden), T => { const sp = feld(seite(T)), e = neueEinheit(T.i, 0, X - 6, Y, 0), z = neuesHaus(TYP.kraft.i, 1, X + 2, Y - 1, 1); tu(sp, 'a', [e.id], z.id, 0); if (!lauf(sp, 200, [e]).schuss) return 'schießt gar nicht erst'; tu(sp, 's', [e.id]); return ruhig(lauf(sp, 600, [e])); });
alle('im Angriffsmarsch zwischen fremden Gebäuden', BEWAFFNET.filter(T => waffe(T).boden), T => { const sp = feld(seite(T)), e = neueEinheit(T.i, 0, X - 7, Y, 0); neuesHaus(TYP.kraft.i, 1, X, Y - 5, 1); neuesHaus(TYP.kraft.i, 1, X, Y + 3, 1); tu(sp, 'm', [e.id], X + 9, Y, 1, 0); if (!lauf(sp, 200, [e]).schuss) return 'schießt gar nicht erst'; tu(sp, 's', [e.id]); return ruhig(lauf(sp, 600, [e])); });
alle('wird von weit weg beschossen und läuft nicht hin', BEWAFFNET.filter(T => T.kl !== 2 && waffe(T).boden && waffe(T).rw < 8), T => { const sp = feld(seite(T)), e = neueEinheit(T.i, 0, X - 4, Y, 0), z = neueEinheit(TYP.moerser.i, 1, X - 4 + waffe(T).rw + 2, Y, 3); tu(sp, 's', [e.id]); return ruhig(lauf(sp, 600, [e], i => { if (i % 40 === 0) { e.hp -= 1; e.tt = sp.S.t; e.tv = z.id; } })); });
alle('Truppe von 24 rückt nicht nach', BEWAFFNET.filter(T => T.kat !== 'luft' && T.kost < 1500), T => { const sp = feld(seite(T)), a = T.r * 2 + .2, l = Array.from({ length: 24 }, (_, i) => neueEinheit(T.i, 0, X - 9 + (i % 4) * a, Y - 3 * a + Math.floor(i / 4) * a, 0)); neuesHaus(TYP.kraft.i, 1, X + 6, Y - 1, 1); tu(sp, 'm', l.map(e => e.id), X + 8, Y, 1, 0); lauf(sp, Math.round(5 / T.vt), l); tu(sp, 's', l.map(e => e.id)); lauf(sp, 20, l); return ruhig(lauf(sp, 500, l)); });
alle('hört auf zu flicken', BEWEGLICH.filter(T => T.technik), T => { const f = seite(T), sp = feld(f), e = neueEinheit(T.i, 0, X, Y, 0), k = neueEinheit(TYP[f ? 'walross' : 'rochen'].i, 0, X + 2, Y, 0), H = LISTE[k.t].hp; k.hp = H * .3; for (let i = 0; i < 60; i++) schritt(sp, null); if (k.hp <= H * .3) return 'flickt gar nicht erst'; tu(sp, 's', [e.id, k.id]); const v = k.hp; for (let i = 0; i < 400; i++) schritt(sp, null); return k.hp > v ? 'flickt weiter' : ''; });
{ const sp = feld(0), hq = sp.S.e.find(e => e.p === 0 && e.t === TYP.hq.i), e = neueEinheit(TYP.netz.i, 0, hq.x + 4, hq.y + 4, 0); lauf(sp, 100, [e]); tu(sp, 's', [e.id]); const r = lauf(sp, 400, [e]); ok(r.weit < .05, 'Sammler bleibt stehen, bis er wieder losgeschickt wird'); tu(sp, 'e', [e.id], -1); ok(lauf(sp, 200, [e]).weit > 1, 'Sammler sammelt auf Befehl weiter'); }

console.log('Was danach gilt');
alle('wehrt sich gegen Bewaffnete in Reichweite, ohne loszulaufen', BEWAFFNET, T => { const f = seite(T), W = waffe(T), sp = feld(f), e = neueEinheit(T.i, 0, X - 4, Y, 0), Z = W.boden ? TYP[f ? 'rochen' : 'walross'] : TYP[f ? 'schwalbe' : 'brummer'], d = Math.max(W.min + 1, Math.min(T.s - 1, (W.boden ? W.rw : W.rwLuft) - 1.2)); /* Artillerie schießt weiter, als sie sieht */ neueEinheit(Z.i, 1, X - 4 + d, Y, 3); tu(sp, 's', [e.id]); const r = lauf(sp, 80, [e]); return !r.schuss ? 'schießt nicht' : r.weit > .05 ? 'läuft los' : ''; });
{ const sp = feld(0), e = neueEinheit(TYP.wache.i, 0, X, Y, 0); neueEinheit(TYP.schweisser.i, 1, X + 3, Y, 0); tu(sp, 's', [e.id]); ok(lauf(sp, 40, [e]).schuss > 0, 'schießt auch auf Schweißer, denn die übernehmen Gebäude'); }
alle('nach zehn ruhigen Sekunden wieder auf Wache', BEWEGLICH.filter(T => T.W || T.technik), T => { const sp = feld(seite(T)), e = neueEinheit(T.i, 0, X, Y, 0); tu(sp, 's', [e.id]); lauf(sp, 9 * TPS, [e]); const vor = e.o; lauf(sp, 2 * TPS, [e]); return vor === 0 ? 'zu früh' : e.o !== 0 ? 'nie' : ''; });
{ const sp = feld(0), e = neueEinheit(TYP.rochen.i, 0, X - 4, Y, 0); tu(sp, 's', [e.id]); lauf(sp, 12 * TPS, [e]); neuesHaus(TYP.kraft.i, 1, X, Y, 1); ok(lauf(sp, 100, [e]).schuss > 0, 'Wache greift wieder an, was in die Nähe kommt'); }
alle('der nächste Befehl gilt sofort', BEWEGLICH, T => { const sp = feld(seite(T)), e = neueEinheit(T.i, 0, X - 6, Y, 0); tu(sp, 's', [e.id]); lauf(sp, 10, [e]); tu(sp, 'm', [e.id], X + 6, Y, 0, 0); return lauf(sp, 50, [e]).weit < .5 ? 'bleibt stehen' : ''; });
for (const [k, n] of [['s', 'Stopp'], ['h', 'Halten'], ['g', 'Beschuss']]) { const sp = feld(0), e = neueEinheit(TYP.reiher.i, 0, X - 6, Y, 0); if (k === 'g') tu(sp, 'g', [e.id], X + 3, Y); else tu(sp, k, [e.id]); lauf(sp, 10, [e]); tu(sp, 'm', [e.id], X + 5, Y, 0, 1); tu(sp, 'm', [e.id], X + 5, Y + 4, 0, 1); const q = e.q.length; lauf(sp, 600, [e]); ok(q === 1 && Math.hypot(e.x - X - 5, e.y - Y - 4) < 1.2, `mit Umschalt angehängt nach ${n}: beide Wege abgefahren`); }
{ const sp = feld(0), e = neueEinheit(TYP.rochen.i, 0, X - 6, Y, 0); for (let i = 0; i < 16; i++) tu(sp, 'm', [e.id], X - 6 + i * .7, Y + (i % 2) * 3, 0, 1); ok(e.q.length === 12 && Math.abs(e.ox - (X - 6)) < 3, 'mehr als zwölf angehängte Befehle bringen nichts durcheinander'); }
{ const sp = feld(0), e = neueEinheit(TYP.rochen.i, 0, X, Y, 0); neuesHaus(TYP.kraft.i, 1, X + 3, Y, 1); tu(sp, 's', [e.id]); lauf(sp, 20, [e]); const vor = e.o; tu(sp, 'ki', 2); ok(vor === 9 && e.o === 0, 'übernimmt der Computer, sind gestoppte Truppen für ihn da'); }

/* Eine Wache verfolgt jemanden um die Ecke und muss danach zurückfinden. Eine Zeit lang nahm sie dabei manchmal noch den Weg zum Gegner */
let s = 7, n = 0, weg = 0; const z = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
for (const k of KARTEN) for (const [t, f] of [['rochen', 0], ['walross', 1], ['wache', 0]]) {
  const sp = feld(f, k.id), N = sp.K.n, T = TYP[t], F = sp.L.frei[T.kl], G = sp.L.frei[0];
  for (let i = 0; i < 8; i++) {
    let x, y, a, b, m = 0; do { const w = z() * 6.283, d = 3 + z() * 3; x = 6 + z() * (N - 12) | 0; y = 6 + z() * (N - 12) | 0; a = x + Math.cos(w) * d | 0; b = y + Math.sin(w) * d | 0; } while (++m < 4000 && (!F[y * N + x] || !G[b * N + a] || sp.S.e.some(e => e.hp > 0 && Math.hypot(e.x - x, e.y - y) < 14))); if (m >= 4000) continue;
    const e = neueEinheit(T.i, 0, x + .5, y + .5, 0), g = neueEinheit(helfer(1 - f).i, 1, a + .5, b + .5, 0), w = z() * 6.283, q = v => Math.max(3, Math.min(N - 3, v)); schritt(sp, null); schritt(sp, [[1, ['m', [g.id], q(a + Math.cos(w) * 16), q(b + Math.sin(w) * 16), 0, 0]]]); let fern = 0;
    for (let j = 0; j < 200 && (fern < 4.5 || j < 60); j++) { schritt(sp, null); g.hp = LISTE[g.t].hp; fern = Math.max(fern, Math.hypot(e.x - x - .5, e.y - y - .5)); } g.hp = 0; if (fern > 2.5) { n++; for (let j = 0; j < 700; j++) schritt(sp, null); if (Math.hypot(e.x - x - .5, e.y - y - .5) > 2.6) weg++; } e.hp = 0; schritt(sp, null);
  }
}
ok(n > 60 && !weg, `Wachen finden nach einer Verfolgung heim: ${n} auf ${KARTEN.length} Karten` + (weg ? `, ${weg} nicht` : ''));
console.log(fehler ? `NICHT BESTANDEN (${fehler})` : 'Stopp in Ordnung'); process.exit(fehler ? 1 : 0);
