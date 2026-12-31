/* =====================================================================
   Was gesagt wird: Ansagen der Zentrale und Sprüche der Einheiten.
   Je Einheit: h Tonhöhe, w beim Anklicken, g beim Losfahren, k beim Angreifen.
   ===================================================================== */
export const SPRUCH = {
  wache: { h: 1, w: ['Moin.', 'Wache steht.', 'Was liegt an?', 'Alles ruhig, Chef.'], g: ['Läuft.', 'Bin unterwegs.', 'Zu Fuß? Na gut.', 'Jo.'], k: ['Halt, wer da?', 'Jetzt gibt es was!', 'Feuer frei!'] },
  signal: { h: 1.3, w: ['Rakete liegt bereit.', 'Leuchtet ein.', 'Moin, moin.'], g: ['Geh schon.', 'Bin dabei.', 'Alles klar.'], k: ['Das wird hell!', 'Und ab dafür!', 'Gute Sicht!'] },
  taucher: { h: .8, w: ['Blubb. Moin.', 'Atme noch.', 'Wo ist denn das Wasser?'], g: ['Ich flossel los.', 'Platsch, platsch.', 'Ohne Wasser ist das doof.'], k: ['Das gehört gleich uns.', 'Ich schau mal rein.', 'Schönes Haus. Meins.'] },
  netz: { h: 1.2, w: ['Netze sind klar.', 'Frischer Bernstein?', 'Fangquote steht.'], g: ['Auf Fang.', 'Ich werf die Netze aus.', 'Kurs liegt an.'], k: ['Ich bin Fischer, kein Held!'] },
  krabbe: { h: 1.6, w: ['Immer seitwärts!', 'Schere ist scharf!', 'Krabbe klar!'], g: ['Zack, zack!', 'Ich krabbel schon!', 'Hui!'], k: ['Zwick!', 'Schnipp, schnapp!', 'Ich hab dich!'] },
  rochen: { h: .95, w: ['Rochen schwebt.', 'Luftkissen voll.', 'Bereit, Käpt\'n.'], g: ['Gleitet wie Butter.', 'Kurs liegt an.', 'Wird gemacht.'], k: ['Stachel raus!', 'Ziel liegt an!', 'Volle Ladung!'] },
  igel: { h: 1.35, w: ['Nicht anfassen.', 'Himmel im Blick.'], g: ['Ich pikse mich durch.', 'Rollt.', 'Alles klar.'], k: ['Das piekst!', 'Runter mit dir!'] },
  reiher: { h: 1.1, w: ['Langer Hals, lange Reichweite.', 'Ich seh sie schon.'], g: ['Ich stakse los.', 'Mit Geduld.'], k: ['Einmal im hohen Bogen.', 'Kopf einziehen!'] },
  feuer: { h: 1.25, w: ['Lampe an.', 'Ich strahle.', 'Linse ist geputzt.'], g: ['Licht zieht um.', 'Ich leuchte dir heim.'], k: ['Das wird warm.', 'Schön stillhalten.'] },
  schwalbe: { h: 1.45, w: ['Flügel sind trocken.', 'Von hier oben sieht alles klein aus.'], g: ['Und hui!', 'Rückenwind!'], k: ['Sturzflug!', 'Von oben kommt was!'] },
  kutter0: { h: 1.05, w: ['Brücke an Bord.', 'Wo soll es hingehen?'], g: ['Umzug läuft.', 'Bitte festhalten.'], k: ['Wir sind ein Büro!'] },
  nieter: { h: .72, w: ['Schicht läuft.', 'Wo klemmt es?', 'Hammer ist dabei.', 'Joa?'], g: ['Jo, Chef.', 'Passt.', 'Geht los.', 'Erst Kaffee. Na gut.'], k: ['Nagel drauf!', 'Das wird vernietet!', 'Hau ruck!'] },
  harpunier: { h: .62, w: ['Da bläst er!', 'Leine ist klar.', 'Arrr. Moin.'], g: ['Ich stapfe.', 'Wind steht gut.', 'Jo.'], k: ['Am Haken!', 'Dich zieh ich an Land!'] },
  schweisser: { h: .85, w: ['Maske runter.', 'Funkt es?', 'Was ist kaputt?'], g: ['Bring das Gerät mit.', 'Schon da. Fast.'], k: ['Das schweiß ich um.', 'Neues Türschild kommt.'] },
  bagger: { h: .5, w: ['Schaufel dreht.', 'Buddeln kann ich.'], g: ['Langsam, aber gründlich.', 'Rollt.'], k: ['Ich hab eine Schaufel!'] },
  buggy: { h: 1.25, w: ['Motor läuft. Auspuff nicht.', 'TÜV wird überbewertet.'], g: ['Festhalten!', 'Abkürzung!', 'Drück drauf!'], k: ['Juhu!', 'Drüber da!'] },
  walross: { h: .45, w: ['Walross. Grrmpf.', 'Zähne geputzt.', 'Was denn?'], g: ['Ich walze.', 'Aus dem Weg.', 'Jo.'], k: ['Jetzt knirscht es!', 'Volle Wucht!'] },
  kessel: { h: .9, w: ['Kessel steht unter Druck.', 'Dampf ist drauf.'], g: ['Pfeift und rollt.', 'Kohle nachlegen.'], k: ['Druck ablassen!', 'Vom Himmel damit!'] },
  moerser: { h: .55, w: ['Kahn liegt an.', 'Rohr ist frei.'], g: ['Das dauert jetzt etwas.', 'Kahn legt ab.'], k: ['Ohren zu!', 'Rumms kommt.'] },
  ofen: { h: .75, w: ['Heiß hier drin.', 'Wer hat Brötchen bestellt?'], g: ['Ich heize hin.', 'Gut durchlüften.'], k: ['Einmal gut durch!', 'Vorgeheizt ist!'] },
  kreuzer: { h: .4, w: ['Landkreuzer. Klar zum Gefecht.', 'Alle Mann an Deck.'], g: ['Volle Kraft voraus. Also Schritttempo.', 'Anker auf.'], k: ['Alle Rohre!', 'Breitseite!'] },
  brummer: { h: .7, w: ['Brummt.', 'Wir fliegen. Kaum zu glauben.'], g: ['Höhe halten, wenn es geht.', 'Brumm, brumm.'], k: ['Fass ab!', 'Achtung da unten!'] },
  kutter1: { h: .6, w: ['Büro auf Ketten.', 'Kaffee ist an Bord.'], g: ['Wir ziehen um.', 'Vorsicht, breite Ladung.'], k: ['Wir sind nur das Büro!'] }
};
/* Ansagen: [Text Lotsenbund, Text Eisenwerft] oder ein Text für beide */
export const ANSAGE = {
  start: ['Lotsenbund, klar zum Einsatz.', 'Eisenwerft, Schichtbeginn.'], baufertig: 'Gebäude fertig.', einheit: 'Einheit bereit.', bauplatz: 'Baudrohnen unterwegs.', angriff: 'Unsere Basis wird angegriffen!', sammler: 'Unser Sammler wird angegriffen!', truppen: 'Unsere Truppen sind im Gefecht.', strom: 'Zu wenig Strom.', geld: 'Der Bernstein reicht nicht.', platz: 'Hier kann nicht gebaut werden.', voll: 'Mehr Einheiten gehen nicht.', verbessert: 'Verbesserung abgeschlossen.', rang: 'Beförderung! Ein Kommandopunkt wartet.', superda: ['Springflut bereit.', 'Tiefbohrung bereit.'], supergebaut: ['Achtung! Ein feindliches Flutwerk steht.', 'Achtung! Ein feindliches Tiefbohrwerk steht.'], superlos: ['Achtung! Springflut!', 'Achtung! Tiefbohrung! Weg da!'], uebernommen: 'Gebäude übernommen.', verloren: 'Wir haben ein Gebäude verloren.', sieg: ['Sieg! Der Meeresgrund gehört uns.', 'Feierabend! Gewonnen.'], niederlage: ['Das war nichts. Kopf hoch.', 'Schicht im Schacht. Nächstes Mal.'], kraftda: 'Kommandobefehl bereit.', abriss: 'Abriss läuft.', leer: 'Das Bernsteinfeld ist leer.'
};
export const ansageText = (k, frak) => { const t = ANSAGE[k]; return Array.isArray(t) ? t[frak] : t; };
/* Kleine Weisheiten für den Ladebildschirm */
export const TIPPS = ['Mehr Sammler heißt mehr Bernstein. Mehr Bernstein heißt mehr Ärger für die anderen.', 'Mit der Taste Q und einem Linksklick greifst du unterwegs alles an, was dir vor die Rohre kommt.', 'Zwei Fahrzeughallen bauen schneller als eine. Drei auch.', 'Luftkissen fahren übers Wasser. Kettenfahrzeuge brauchen die flachen Furten.', 'Im Tangwald sieht man dich erst, wenn du fast davor stehst.', 'Strg und eine Zahl merkt sich deine Auswahl. Die Zahl allein holt sie zurück.', 'Die Leertaste springt dorthin, wo zuletzt etwas passiert ist.', 'Taucher und Schweißer übernehmen fremde Gebäude. Auch die, die gerade eine Superwaffe laden.', 'Eine Bohrinsel bringt laufend Bernstein, ganz ohne Sammler.', 'Wer zu wenig Strom hat, baut langsamer. Türme schlafen dann ganz ein.', 'Artillerie schießt weit, sieht aber wenig. Schick einen Späher voraus.', 'Einheiten mit Winkeln über dem Balken haben Erfahrung. Die sind es wert, repariert zu werden.', 'Rechtsklick auf eine Kiste schadet nie. Meistens. Manchmal zwickt es.', 'Das Nebelhorn trifft alles in seinem Kegel. Also nicht im Gänsemarsch kommen.', 'Die Eisenwerft überrollt Fußtruppen einfach. Kein Drama, die schweben am Ballon nach Hause.'];
