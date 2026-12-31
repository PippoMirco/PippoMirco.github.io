/* =====================================================================
   Bernsteinfront: alle Spielwerte an einer Stelle.

   Hier steht, was es gibt und was es kann. Gerechnet wird in sim.js,
   gezeichnet in modelle.js und bild.js. Wer am Gleichgewicht drehen will,
   ändert nur diese Datei und lässt danach pruefen/duell.mjs laufen.

   Einheiten: Längen in Feldern, Zeiten in Sekunden, Tempo in Feldern je Sekunde.
   ===================================================================== */
export const TPS = 20;            // Rechenschritte je Sekunde
export const ZUG = 2;             // so viele Rechenschritte dauert ein Zug im Netzspiel
export const MAX_EINHEITEN = 110; // je Spieler

/* ---------- Wer trifft wen wie gut ----------
   Spalten: inf (zu Fuß), leicht, schwer, bau (Gebäude), luft */
export const PANZER = ['inf', 'leicht', 'schwer', 'bau', 'luft'];
export const WIRKUNG = {
  kugel:   [1.00, 0.60, 0.25, 0.18, 0.75],
  granate: [0.35, 1.00, 1.00, 0.70, 0.00],
  rakete:  [0.30, 1.10, 1.10, 0.55, 1.20],
  spreng:  [1.10, 0.85, 0.65, 1.30, 0.00],
  licht:   [1.20, 0.95, 0.80, 0.60, 0.00],
  feuer:   [1.60, 0.80, 0.40, 1.05, 0.00],
  schall:  [0.90, 1.00, 0.80, 0.50, 0.00],
  flak:    [0.90, 0.70, 0.20, 0.10, 1.60],
  gewalt:  [1.00, 1.00, 1.00, 1.00, 1.00]
};

/* ---------- Waffen ----------
   sch Schaden je Schuss, tk Wirkung, rw Reichweite, min Mindestabstand,
   tempo Sekunden zwischen den Salven, salve Schüsse je Salve, abst Sekunden innerhalb der Salve,
   v Fluggeschwindigkeit (0 trifft sofort), fl Umkreis, art Aussehen,
   luft/boden was getroffen werden kann, bogen fliegt im Bogen auf einen festen Punkt,
   bremse Sekunden, die das Ziel langsamer wird, brand Sekunden Feuer am Boden */
export const WAFFE = {
  gewehr:     { sch: 10,  tk: 'kugel',   rw: 5.2,  tempo: 1.05, salve: 3, abst: .12, v: 0,  fl: 0,   art: 'kugel',   boden: 1, luft: 1 },
  nieter:     { sch: 12,  tk: 'kugel',   rw: 4.4,  tempo: 1.15, salve: 3, abst: .15, v: 0,  fl: 0,   art: 'kugel',   boden: 1, luft: 0 },
  signal:     { sch: 46,  tk: 'rakete',  rw: 6.8,  tempo: 2.5,  salve: 1, abst: 0,   v: 11, fl: 0,   art: 'rakete',  boden: 1, luft: 1 },
  harpune:    { sch: 52,  tk: 'rakete',  rw: 6.0,  tempo: 2.7,  salve: 1, abst: 0,   v: 15, fl: 0,   art: 'harpune', boden: 1, luft: 1, bremse: 2.5 },
  mg:         { sch: 8,   tk: 'kugel',   rw: 5.6,  tempo: .9,   salve: 4, abst: .1,  v: 0,  fl: 0,   art: 'kugel',   boden: 1, luft: 1 },
  buggy:      { sch: 9,   tk: 'kugel',   rw: 5.2,  tempo: .9,   salve: 4, abst: .1,  v: 0,  fl: 0,   art: 'kugel',   boden: 1, luft: 1 },
  rochen:     { sch: 52,  tk: 'granate', rw: 6.2,  tempo: 1.5,  salve: 1, abst: 0,   v: 17, fl: .3,  art: 'granate', boden: 1, luft: 0 },
  walross:    { sch: 66,  tk: 'granate', rw: 6.0,  tempo: 1.9,  salve: 1, abst: 0,   v: 16, fl: .4,  art: 'granate', boden: 1, luft: 0 },
  igel:       { sch: 13,  tk: 'flak',    rw: 7.0,  tempo: .8,   salve: 4, abst: .08, v: 0,  fl: 0,   art: 'flak',    boden: 1, luft: 1, rwLuft: 9 },
  kessel:     { sch: 24,  tk: 'flak',    rw: 6.6,  tempo: 1.1,  salve: 3, abst: .1,  v: 0,  fl: .5,  art: 'flak',    boden: 1, luft: 1, rwLuft: 9 },
  reiher:     { sch: 74,  tk: 'spreng',  rw: 15,   min: 4,      tempo: 5.2, salve: 2, abst: .4, v: 9, fl: 1.6, art: 'bogen', boden: 1, luft: 0, bogen: 1, streu: .5 },
  moerser:    { sch: 150, tk: 'spreng',  rw: 14,   min: 4.5,    tempo: 6.2, salve: 1, abst: 0,  v: 7.5, fl: 2.1, art: 'bogen', boden: 1, luft: 0, bogen: 1, streu: .8 },
  linse:      { sch: 5.5, tk: 'licht',   rw: 7.2,  tempo: .15,  salve: 1, abst: 0,   v: 0,  fl: 0,   art: 'strahl',  boden: 1, luft: 0, rampe: 3 },
  ofen:       { sch: 7.5, tk: 'feuer',   rw: 3.6,  tempo: .15,  salve: 1, abst: 0,   v: 0,  fl: .8,  art: 'flamme',  boden: 1, luft: 0, brand: 3 },
  kreuzer:    { sch: 88,  tk: 'granate', rw: 7.6,  tempo: 2.3,  salve: 3, abst: .28, v: 17, fl: .8,  art: 'granate', boden: 1, luft: 0 },
  schwalbe:   { sch: 34,  tk: 'rakete',  rw: 5.8,  tempo: 2.6,  salve: 3, abst: .22, v: 13, fl: .4,  art: 'rakete',  boden: 1, luft: 1 },
  brummer:    { sch: 130, tk: 'spreng',  rw: 1.2,  tempo: 2.6,  salve: 2, abst: .4,  v: 5,  fl: 1.9, art: 'fass',    boden: 1, luft: 0, bogen: 1 },
  wachturm:   { sch: 11,  tk: 'kugel',   rw: 7.0,  tempo: .7,   salve: 4, abst: .09, v: 0,  fl: 0,   art: 'kugel',   boden: 1, luft: 0 },
  nietturm:   { sch: 15,  tk: 'kugel',   rw: 6.4,  tempo: .8,   salve: 4, abst: .1,  v: 0,  fl: 0,   art: 'kugel',   boden: 1, luft: 0 },
  horn:       { sch: 62,  tk: 'schall',  rw: 8.2,  tempo: 2.4,  salve: 1, abst: 0,   v: 0,  fl: 0,   art: 'schall',  boden: 1, luft: 0, kegel: 1, bremse: 1.6 },
  walfang:    { sch: 125, tk: 'rakete',  rw: 8.4,  tempo: 2.8,  salve: 1, abst: 0,   v: 20, fl: 0,   art: 'harpune', boden: 1, luft: 0, bremse: 3 },
  flakstand:  { sch: 17,  tk: 'flak',    rw: 10,   tempo: .7,   salve: 4, abst: .08, v: 0,  fl: .5,  art: 'flak',    boden: 0, luft: 1 }
};

/* ---------- Einheiten ----------
   f Fraktion (0 Lotsenbund, 1 Eisenwerft, 2 beide), kat Bauliste, pz Panzerung,
   kl Bewegung (0 Boden, 1 Luftkissen: auch über Wasser, 2 Luft), r Radius, s Sicht, dr Drehtempo, td Turmdrehung,
   braucht: Gebäude, die stehen müssen. ueber: fährt Fußtruppen um. */
const E = (o) => ({ art: 0, w: 0, h: 0, td: 0, ueber: 0, ...o });
/* ---------- Gebäude ----------
   gr [Breite, Tiefe] in Feldern, strom plus liefert und minus verbraucht, sicht Sichtweite */
const B = (o) => ({ art: 1, kat: 'bau', pz: 'bau', kl: 0, v: 0, r: Math.max(o.gr[0], o.gr[1]) / 2, dr: 0, td: 3, ueber: 0, ...o });

export const LISTE = [
  /* ===== Lotsenbund ===== */
  E({ id: 'wache',    f: 0, kat: 'inf', n: 'Wachgänger',      kurz: 'Fußtruppe mit Gewehr. Billig und schnell da, stark gegen andere Fußtruppen.', kost: 100, zeit: 4, hp: 130, pz: 'inf', kl: 0, r: .24, v: 1.75, dr: 12, s: 7, w: 'gewehr', braucht: ['kaserne'] }),
  E({ id: 'signal',   f: 0, kat: 'inf', n: 'Signalschütze',   kurz: 'Schießt Leuchtraketen auf Fahrzeuge und alles, was fliegt.', kost: 300, zeit: 7, hp: 110, pz: 'inf', kl: 0, r: .24, v: 1.55, dr: 12, s: 7.5, w: 'signal', braucht: ['kaserne'] }),
  E({ id: 'taucher',  f: 0, kat: 'inf', n: 'Taucher',         kurz: 'Übernimmt fremde Gebäude und repariert eigene Fahrzeuge und Gebäude. Unbewaffnet. Fragt nicht, wo das Wasser ist.', kost: 500, zeit: 9, hp: 100, pz: 'inf', kl: 0, r: .24, v: 1.5, dr: 12, s: 6, technik: 1, braucht: ['kaserne'] }),
  E({ id: 'netz',     f: 0, kat: 'fzg', n: 'Netzgleiter',     kurz: 'Sammelt Bernstein und bringt ihn zur Schmelze. Fährt auch über Wasser.', kost: 1100, zeit: 14, hp: 900, pz: 'schwer', kl: 1, r: .62, v: 2.7, dr: 3.2, s: 6, last: 500, braucht: ['fabrik', 'schmelze'] }),
  E({ id: 'krabbe',   f: 0, kat: 'fzg', n: 'Strandkrabbe',    kurz: 'Flinker Späher mit Maschinengewehr. Gut gegen Fußtruppen, schlecht gegen Panzer.', kost: 450, zeit: 7, hp: 270, pz: 'leicht', kl: 1, r: .42, v: 4.8, dr: 6, s: 9.5, td: 6, w: 'mg', braucht: ['fabrik'] }),
  E({ id: 'rochen',   f: 0, kat: 'fzg', n: 'Rochen',          kurz: 'Kampfpanzer auf Luftkissen. Schnell und wendig, kommt übers Wasser von hinten.', kost: 800, zeit: 11, hp: 480, pz: 'schwer', kl: 1, r: .55, v: 3.4, dr: 3.6, s: 7.5, td: 3.4, w: 'rochen', braucht: ['fabrik'] }),
  E({ id: 'igel',     f: 0, kat: 'fzg', n: 'Seeigel',         kurz: 'Viele kleine Rohre. Holt Flieger vom Himmel und scheucht Fußtruppen.', kost: 700, zeit: 10, hp: 330, pz: 'leicht', kl: 1, r: .5, v: 3.5, dr: 4, s: 8.5, td: 6, w: 'igel', braucht: ['fabrik'] }),
  E({ id: 'reiher',   f: 0, kat: 'fzg', n: 'Reiher',          kurz: 'Schießt sehr weit im hohen Bogen. Stark gegen Gebäude, hilflos aus der Nähe.', kost: 1200, zeit: 16, hp: 260, pz: 'leicht', kl: 1, r: .58, v: 2.4, dr: 2.2, s: 7, td: 1.6, w: 'reiher', braucht: ['fabrik', 'funk'] }),
  E({ id: 'feuer',    f: 0, kat: 'fzg', n: 'Leuchtfeuer',     kurz: 'Bündelt Licht zu einem Strahl. Je länger er auf ein Ziel hält, desto heißer wird er.', kost: 1500, zeit: 19, hp: 480, pz: 'schwer', kl: 1, r: .58, v: 2.6, dr: 2.8, s: 8, td: 2.6, w: 'linse', braucht: ['fabrik', 'labor'] }),
  E({ id: 'schwalbe', f: 0, kat: 'luft', n: 'Seeschwalbe',    kurz: 'Fliegt über alles hinweg und schießt Raketen. Vorsicht vor Flugabwehr.', kost: 1100, zeit: 15, hp: 290, pz: 'luft', kl: 2, r: .55, v: 5.2, dr: 4.4, s: 9, w: 'schwalbe', braucht: ['flugfeld'] }),
  E({ id: 'kutter0',  f: 0, kat: 'fzg', n: 'Brückenkutter',   kurz: 'Fahrende Kommandobrücke. Aufgestellt wird daraus ein neuer Stützpunkt.', kost: 3000, zeit: 34, hp: 1300, pz: 'schwer', kl: 1, r: .8, v: 1.9, dr: 1.8, s: 7, wird: 'hq', braucht: ['fabrik', 'funk'] }),

  /* ===== Eisenwerft ===== */
  E({ id: 'nieter',   f: 1, kat: 'inf', n: 'Nieter',          kurz: 'Werftarbeiter mit Nietpistole. Haut rein, muss aber nah ran. Kann nicht nach oben schießen.', kost: 100, zeit: 4, hp: 150, pz: 'inf', kl: 0, r: .25, v: 1.6, dr: 12, s: 6.5, w: 'nieter', braucht: ['kaserne'] }),
  E({ id: 'harpunier', f: 1, kat: 'inf', n: 'Harpunier',      kurz: 'Harpuniert Fahrzeuge und Flieger. Getroffene Ziele werden langsamer.', kost: 300, zeit: 7, hp: 125, pz: 'inf', kl: 0, r: .25, v: 1.45, dr: 12, s: 7, w: 'harpune', braucht: ['kaserne'] }),
  E({ id: 'schweisser', f: 1, kat: 'inf', n: 'Schweißer',     kurz: 'Übernimmt fremde Gebäude und repariert eigene Fahrzeuge und Gebäude. Unbewaffnet, aber mit Maske.', kost: 500, zeit: 9, hp: 115, pz: 'inf', kl: 0, r: .25, v: 1.4, dr: 12, s: 6, technik: 1, braucht: ['kaserne'] }),
  E({ id: 'bagger',   f: 1, kat: 'fzg', n: 'Schaufelbagger',  kurz: 'Sammelt Bernstein und bringt ihn zur Schmelze. Langsam, zäh, lädt mehr. Rollt Fußtruppen einfach um.', kost: 1200, zeit: 15, hp: 1250, pz: 'schwer', kl: 0, r: .68, v: 2.1, dr: 2.2, s: 6, last: 700, ueber: 1, braucht: ['fabrik', 'schmelze'] }),
  E({ id: 'buggy',    f: 1, kat: 'fzg', n: 'Strandbuggy',     kurz: 'Klapprig, laut, schnell. Guter Späher mit Doppel-Maschinengewehr.', kost: 400, zeit: 7, hp: 290, pz: 'leicht', kl: 0, r: .42, v: 4.5, dr: 5, s: 9, td: 6, w: 'buggy', braucht: ['fabrik'] }),
  E({ id: 'walross',  f: 1, kat: 'fzg', n: 'Walross',         kurz: 'Dicker Kampfpanzer mit Räumschild. Langsam, aber er bleibt lange stehen. Überrollt Fußtruppen.', kost: 900, zeit: 13, hp: 600, pz: 'schwer', kl: 0, r: .6, v: 2.5, dr: 2.2, s: 7, td: 2.2, w: 'walross', ueber: 1, braucht: ['fabrik'] }),
  E({ id: 'kessel',   f: 1, kat: 'fzg', n: 'Kesselflak',      kurz: 'Dampfbetriebene Flugabwehr. Zerlegt Flieger und Fußtruppen.', kost: 700, zeit: 10, hp: 400, pz: 'leicht', kl: 0, r: .54, v: 2.8, dr: 3, s: 8, td: 5, w: 'kessel', braucht: ['fabrik'] }),
  E({ id: 'moerser',  f: 1, kat: 'fzg', n: 'Mörserkahn',      kurz: 'Ein halber Lastkahn mit riesigem Mörser. Sehr weite Schüsse, sehr lautes Rumsen.', kost: 1200, zeit: 17, hp: 340, pz: 'schwer', kl: 0, r: .66, v: 1.9, dr: 1.7, s: 7, td: 1.3, w: 'moerser', braucht: ['fabrik', 'funk'] }),
  E({ id: 'ofen',     f: 1, kat: 'fzg', n: 'Ofenwagen',       kurz: 'Sprüht brennenden Teer. Verheerend gegen Fußtruppen und Gebäude, muss aber ganz nah ran.', kost: 1000, zeit: 14, hp: 560, pz: 'schwer', kl: 0, r: .58, v: 2.7, dr: 2.8, s: 6.5, td: 3, w: 'ofen', ueber: 1, braucht: ['fabrik', 'funk'] }),
  E({ id: 'kreuzer',  f: 1, kat: 'fzg', n: 'Landkreuzer',     kurz: 'Ein ganzes Kriegsschiff auf Ketten. Teuer, träge und fast nicht aufzuhalten.', kost: 2600, zeit: 32, hp: 1700, pz: 'schwer', kl: 0, r: .95, v: 1.5, dr: 1.1, s: 8.5, td: 1.8, w: 'kreuzer', ueber: 1, braucht: ['fabrik', 'labor'] }),
  E({ id: 'brummer',  f: 1, kat: 'luft', n: 'Brummer',        kurz: 'Fliegender Kutter, der Wasserbomben abwirft. Langsam und zäh, trifft nur, was unter ihm ist.', kost: 1300, zeit: 18, hp: 480, pz: 'luft', kl: 2, r: .7, v: 3.2, dr: 2.6, s: 8, w: 'brummer', braucht: ['flugfeld'] }),
  E({ id: 'kutter1',  f: 1, kat: 'fzg', n: 'Brückenschlepper', kurz: 'Fahrende Kommandobrücke. Aufgestellt wird daraus ein neuer Stützpunkt.', kost: 3000, zeit: 34, hp: 1700, pz: 'schwer', kl: 0, r: .85, v: 1.6, dr: 1.5, s: 7, wird: 'hq', ueber: 1, braucht: ['fabrik', 'funk'] }),

  /* ===== Gebäude, beide Seiten (Aussehen je Fraktion verschieden) ===== */
  B({ id: 'hq',       f: 2, n: 'Kommandobrücke', kurz: 'Das Herz der Basis. Schickt Baudrohnen los. Ohne sie kannst du nichts Neues bauen.', kost: 3000, zeit: 45, hp: 4200, gr: [4, 4], s: 10, strom: 20, nurKutter: 1, braucht: [] }),
  B({ id: 'kraft',    f: 2, n: 'Kraftwerk',      kurz: 'Liefert 100 Strom. Zu wenig Strom heißt: langsames Bauen und stille Türme.', kost: 600, zeit: 9, hp: 1100, gr: [2, 3], s: 5, strom: 100, braucht: ['hq'] }),
  B({ id: 'schmelze', f: 2, n: 'Bernsteinschmelze', kurz: 'Macht aus Rohbernstein dein Geld. Ein Sammler ist gleich dabei.', kost: 2000, zeit: 20, hp: 1900, gr: [4, 3], s: 6, strom: -30, braucht: ['kraft'] }),
  B({ id: 'kaserne',  f: 2, n: 'Kaserne',        kurz: 'Hier werden Fußtruppen ausgebildet. Eine zweite Kaserne macht es schneller.', kost: 500, zeit: 10, hp: 1300, gr: [3, 3], s: 6, strom: -15, macht: 'inf', braucht: ['kraft'] }),
  B({ id: 'fabrik',   f: 2, n: 'Fahrzeughalle',  kurz: 'Hier laufen Fahrzeuge vom Band. Eine zweite Halle macht es schneller.', kost: 2000, zeit: 22, hp: 2100, gr: [4, 4], s: 6, strom: -30, macht: 'fzg', braucht: ['schmelze'] }),
  B({ id: 'funk',     f: 2, n: 'Funkturm',       kurz: 'Öffnet stärkere Einheiten und Gebäude und sieht weit ins Land.', kost: 1200, zeit: 18, hp: 1100, gr: [2, 2], s: 14, strom: -40, braucht: ['fabrik'] }),
  B({ id: 'dock',     f: 2, n: 'Reparaturdock',  kurz: 'Repariert Fahrzeuge und Flieger, die in der Nähe stehen, für ein bisschen Bernstein.', kost: 900, zeit: 14, hp: 1200, gr: [3, 3], s: 5, strom: -20, heilt: 4.2, braucht: ['fabrik'] }),
  B({ id: 'flugfeld', f: 2, n: 'Flugfeld',       kurz: 'Baut Flieger. Die kümmern sich nicht um Felsen und Gräben.', kost: 1300, zeit: 18, hp: 1500, gr: [4, 3], s: 7, strom: -40, macht: 'luft', braucht: ['funk'] }),
  B({ id: 'labor',    f: 2, n: 'Konstruktionsbüro', kurz: 'Hier wird getüftelt: Verbesserungen und die stärksten Einheiten.', kost: 2200, zeit: 26, hp: 1500, gr: [3, 3], s: 6, strom: -60, braucht: ['funk'] }),
  B({ id: 'super',    f: 2, n: 'Superwaffe',     kurz: '', kost: 5000, zeit: 50, hp: 2400, gr: [4, 4], s: 6, strom: -120, braucht: ['labor'], eins: 1 }),
  /* Verteidigung */
  B({ id: 'turm',     f: 2, kat: 'abwehr', n: 'Wachturm',     kurz: 'Hält Fußtruppen und leichte Fahrzeuge fern.', kost: 500, zeit: 8, hp: 900, gr: [1, 1], s: 8, strom: -10, td: 5, wf: ['wachturm', 'nietturm'], braucht: ['kaserne'] }),
  B({ id: 'gross',    f: 2, kat: 'abwehr', n: 'Schwerer Turm', kurz: '', kost: 1300, zeit: 15, hp: 1300, gr: [2, 2], s: 9, strom: -40, td: 2.4, wf: ['horn', 'walfang'], braucht: ['funk'] }),
  B({ id: 'flak',     f: 2, kat: 'abwehr', n: 'Flakstand',    kurz: 'Schießt nur nach oben, dafür richtig.', kost: 700, zeit: 10, hp: 900, gr: [1, 1], s: 10, strom: -20, td: 6, wf: ['flakstand', 'flakstand'], braucht: ['kaserne'] }),

  /* ===== Herrenloses auf der Karte ===== */
  B({ id: 'bohrinsel', f: 3, n: 'Alte Bohrinsel', kurz: 'Fördert noch. Ein Taucher oder Schweißer kann sie übernehmen, dann bringt sie laufend Bernstein.', kost: 0, zeit: 1, hp: 1600, gr: [3, 3], s: 6, strom: 0, foerdert: 9, braucht: [] }),
  B({ id: 'leuchtturm', f: 3, n: 'Verlassener Leuchtturm', kurz: 'Wer ihn übernimmt, sieht weit über den Meeresgrund.', kost: 0, zeit: 1, hp: 1400, gr: [2, 2], s: 17, strom: 0, braucht: [] })
];

/* Je Fraktion eigene Namen und Texte für dieselben Gebäude */
export const EIGEN = [
  { hq: ['Lotsenbrücke'], kraft: ['Bernsteinreaktor'], kaserne: ['Seemannsheim', 'Hier warten Wachgänger auf ihren Einsatz. Ein zweites Heim macht die Ausbildung schneller.'], fabrik: ['Gleiterdock'], funk: ['Peilturm'], labor: ['Optisches Institut'],
    super: ['Flutwerk', 'Holt für einen Moment das Meer zurück: Eine Springflut rollt über einen langen Streifen. Alle Spieler sehen den Countdown.'],
    gross: ['Nebelhorn', 'Tutet so laut, dass Panzer auseinanderfallen. Trifft alles in einem breiten Kegel und bremst es.'], turm: ['Wachtboje'], dock: ['Trockendock'], flugfeld: ['Schwalbennest'] },
  { hq: ['Werftkontor'], kraft: ['Kesselhaus'], kaserne: ['Arbeiterbaracke', 'Hier warten Nieter auf ihre Schicht. Eine zweite Baracke macht die Ausbildung schneller.'], fabrik: ['Werfthalle'], funk: ['Funkmast'], labor: ['Zeichensaal'],
    super: ['Tiefbohrwerk', 'Schickt einen Riesenbohrer durch die Erde, der unter dem Ziel ausbricht. Man sieht ihn kommen, aber aufhalten kann ihn keiner. Alle Spieler sehen den Countdown.'],
    gross: ['Walfangturm', 'Schießt schwere Harpunen auf Fahrzeuge. Was getroffen wird, kommt kaum noch vom Fleck.'], turm: ['Nietenbunker'], dock: ['Flickschuppen'], flugfeld: ['Fliegerrampe'] }
];

export const FRAK = [
  { id: 'lotsen', n: 'Lotsenbund', kurz: 'Schnell, sauber, präzise. Fahrzeuge schweben auf Luftkissen und fahren auch übers Wasser. Halten aber weniger aus.', plus: 'Tempo, Wasserwege, weite Sicht', minus: 'dünnere Panzerung' },
  { id: 'werft', n: 'Eisenwerft', kurz: 'Schwer, laut, stur. Schiffsstahl auf Ketten, der Fußtruppen überrollt. Aus zerstörten Fahrzeugen holt die Werft Schrottwert.', plus: 'Panzerung, Wucht, Schrott bringt Bernstein', minus: 'langsam, muss die Furten nehmen' }
];
export const SCHROTT = .12; // die Eisenwerft bekommt diesen Anteil vom Preis zerstörter gegnerischer Fahrzeuge

/* ---------- Verbesserungen (im Konstruktionsbüro) ---------- */
export const VERB = [
  { id: 'linsen', f: 0, n: 'Geschliffene Linsen', kurz: 'Leuchtfeuer, Raketen und Nebelhorn richten 20 % mehr Schaden an.', kost: 1500, zeit: 35, dmg: { licht: 1.2, rakete: 1.2, schall: 1.2 } },
  { id: 'turbine', f: 0, n: 'Doppelturbinen', kurz: 'Alle Luftkissenfahrzeuge fahren 18 % schneller.', kost: 1200, zeit: 30, tempo: 1.18 },
  { id: 'netze', f: 0, n: 'Feinmaschige Netze', kurz: 'Netzgleiter laden 30 % mehr Bernstein.', kost: 1000, zeit: 25, last: 1.3 },
  { id: 'nieten', f: 1, n: 'Doppelnieten', kurz: 'Nieter, Bunker und Flak richten 25 % mehr Schaden an.', kost: 1200, zeit: 30, dmg: { kugel: 1.25, flak: 1.25 } },
  { id: 'stahl', f: 1, n: 'Schiffsstahl', kurz: 'Alle Fahrzeuge halten 20 % mehr aus.', kost: 1800, zeit: 40, schutz: .834 },
  { id: 'hochofen', f: 1, n: 'Heißer Hochofen', kurz: 'Jede Ladung Bernstein bringt 18 % mehr.', kost: 1200, zeit: 28, ertrag: 1.18 }
];

/* ---------- Kommandobefehle ----------
   Mit Erfahrung steigt der Rang, jeder Rang bringt einen Punkt zum Freischalten.
   ziel: 'ort' ein Punkt, 'linie' Punkt und Richtung */
export const RANG = [0, 2500, 8000, 18000, 36000]; // Wert der zerstörten Gegner
export const RANGNAME = ['Bootsmann', 'Steuermann', 'Kapitän', 'Kommodore', 'Admiral'];
export const KRAFT = [
  { id: 'fernrohr', f: 0, rang: 0, n: 'Fernrohr', kurz: 'Deckt eine Gegend für 15 Sekunden auf.', cd: 60, ziel: 'ort', r: 9, dauer: 15 },
  { id: 'nebel', f: 0, rang: 1, n: 'Nebelbank', kurz: 'Eigene Truppen im Nebel bekommen 20 Sekunden lang nur den halben Schaden ab.', cd: 110, ziel: 'ort', r: 5.5, dauer: 20 },
  { id: 'schwarm', f: 0, rang: 1, n: 'Reparaturschwarm', kurz: 'Kleine Drohnen flicken alle eigenen Truppen in der Gegend.', cd: 130, ziel: 'ort', r: 5.5, dauer: 7 },
  { id: 'sprung', f: 0, rang: 2, n: 'Lotsensprung', kurz: 'Sechs Wachgänger und zwei Signalschützen springen an einer Stelle ab, die du schon kennst.', cd: 170, ziel: 'ort', r: 2.5 },
  { id: 'hagel', f: 0, rang: 3, n: 'Sternhagel', kurz: 'Zwölf Leuchtraketen schlagen in der Gegend ein.', cd: 200, ziel: 'ort', r: 4.5 },
  { id: 'moewe', f: 1, rang: 0, n: 'Spähmöwe', kurz: 'Eine Möwe mit Kamera um den Hals deckt eine Gegend für 15 Sekunden auf.', cd: 60, ziel: 'ort', r: 9, dauer: 15 },
  { id: 'dampf', f: 1, rang: 1, n: 'Volldampf', kurz: 'Eigene Truppen in der Gegend sind 15 Sekunden lang schneller und schießen öfter.', cd: 110, ziel: 'ort', r: 5.5, dauer: 15 },
  { id: 'minen', f: 1, rang: 1, n: 'Strandminen', kurz: 'Verteilt zwölf Minen. Eigene Truppen lösen sie nicht aus.', cd: 120, ziel: 'ort', r: 3.6 },
  { id: 'fracht', f: 1, rang: 2, n: 'Stahlfracht', kurz: 'Zwei Walrosse kommen am Fallschirm, an einer Stelle, die du schon kennst.', cd: 190, ziel: 'ort', r: 2.5 },
  { id: 'bomben', f: 1, rang: 3, n: 'Wasserbomben', kurz: 'Drei Brummer werfen eine ganze Reihe Wasserbomben ab. Erst den Anfang, dann die Richtung wählen.', cd: 200, ziel: 'linie', r: 2, lang: 14 }
];
export const SUPER = [
  { id: 'flut', n: 'Springflut', zeit: 300, ziel: 'linie', r: 6.5, lang: 34, kurz: 'Wähle den Anfang der Welle, dann die Richtung.' },
  { id: 'bohrer', n: 'Tiefbohrung', zeit: 300, ziel: 'ort', r: 7, kurz: 'Wähle die Stelle, an der der Bohrer ausbricht.' }
];

/* ---------- Farben ----------
   Nachgerechnet, nicht nach Gefühl: Auch mit Rot-Grün-Schwäche liegen alle Paare weit auseinander
   (kleinster Farbabstand 12, ab 8 gilt es als gut trennbar). Violett fiel deshalb raus, das sah aus wie Blau.
   Zusätzlich hat jede Farbe ein eigenes Zeichen auf der Seekarte. */
export const FARBEN = [
  { n: 'Blau', c: '#2f7dff', z: 'kreis' }, { n: 'Orange', c: '#f8890f', z: 'raute' },
  { n: 'Weiß', c: '#f6f8fa', z: 'quadrat' }, { n: 'Purpur', c: '#b0357a', z: 'dreieck' },
  { n: 'Gelb', c: '#ffe52e', z: 'kreuz' }, { n: 'Türkis', c: '#33c7b8', z: 'stern' }
];
export const STUFEN = [
  { n: 'Landratte', kurz: 'Baut gemütlich und greift selten an. Zum Kennenlernen.' },
  { n: 'Matrose', kurz: 'Spielt ordentlich mit, macht aber Pausen.' },
  { n: 'Kapitän', kurz: 'Baut zügig, greift in Wellen an und nutzt alles, was er hat.' },
  { n: 'Seeungeheuer', kurz: 'Kennt keine Gnade und bekommt beim Sammeln 30 % extra.' }
];

/* ---------- Nachschlagen ---------- */
export const TYP = {};
LISTE.forEach((T, i) => {
  T.i = i; T.pzi = PANZER.indexOf(T.pz); T.zt = Math.round(T.zeit * TPS);
  T.vt = T.v / TPS; T.drt = T.dr / TPS; T.tdt = T.td / TPS;
  if (T.w) T.W = [WAFFE[T.w], WAFFE[T.w]]; else if (T.wf) T.W = T.wf.map(w => WAFFE[w]); else T.W = null;
  TYP[T.id] = T;
});
for (const k in WAFFE) { const W = WAFFE[k]; W.id = k; W.tt = Math.max(1, Math.round(W.tempo * TPS)); W.at = Math.max(1, Math.round((W.abst || 0) * TPS)); W.vt = W.v / TPS; W.mat = WIRKUNG[W.tk]; W.min = W.min || 0; W.rwLuft = W.rwLuft || W.rw; W.bt = Math.round((W.bremse || 0) * TPS); W.streu = W.streu || 0; }
export const verbVon = id => VERB.find(v => v.id === id), kraftVon = id => KRAFT.find(v => v.id === id);
export const nameVon = (T, frak) => (EIGEN[frak] && EIGEN[frak][T.id] && EIGEN[frak][T.id][0]) || T.n;
export const textVon = (T, frak) => (EIGEN[frak] && EIGEN[frak][T.id] && EIGEN[frak][T.id][1]) || T.kurz;
/* Was eine Fraktion in welcher Bauliste hat */
export const bauliste = (frak, kat) => LISTE.filter(T => T.kat === kat && (T.f === frak || T.f === 2) && !T.nurKutter);
export const sammlerVon = frak => TYP[frak ? 'bagger' : 'netz'];
