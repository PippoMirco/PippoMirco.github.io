# pippomirco.github.io

Diese Seite ist öffentlich. Hier liegen diese Dinge:

1. `.well-known/assetlinks.json`: Sie sagt Android, dass die private Dashboard-App Links auf
   `https://pippomirco.github.io/dashboard/app.html` öffnen darf. Darin stehen der Name der App und der öffentliche Fingerabdruck
   ihrer Signatur, keine Daten und nichts Geheimes. Die leere Datei `.nojekyll` sorgt dafür, dass GitHub Pages den Ordner mit dem
   Punkt am Anfang ausliefert.

2. `familie/`: Die Familien-Web-App (seit 15.12.2026) mit den gemeinsamen Aufgaben und der Einkaufsliste, vor allem für
   Karos iPhone, erreichbar unter `https://pippomirco.github.io/familie/`. Hier liegt nur die leere Hülle ohne Daten, ohne
   Geheimnisse und ohne Adresse des Dashboards. Die Quelle liegt im privaten Repo google-dashboard unter `web/familie/` und wird
   mit `node pruefung/web/verteilen.js <Ordner dieses Repos>` hierher kopiert, nie hier allein ändern.

3. `jojo/`: Jojos Web-App (seit 17.12.2026), die Kinder-App fürs iPhone, fest für Jojo: Mutmacher, Hörspiele, Aufgaben,
   Trinken, Goldene Tickets, das 1x1 und das englische Wort des Tages, erreichbar unter `https://pippomirco.github.io/jojo/`. Auch hier
   nur die leere Hülle ohne Daten, ohne Geheimnisse und ohne Adresse des Dashboards. Quelle im privaten Repo google-dashboard
   unter `web/jojo/`, hierher kopiert mit `node pruefung/web/verteilen.js <Ordner dieses Repos> jojo`, nie hier allein ändern.

4. `spiele/`: Zwölf Browser-Spiele ohne Anmeldung, erreichbar unter `https://pippomirco.github.io/spiele/`.
   - `spiele/tower-defense/` Klötzchenburg Tower Defense (15 Karten, je normal, schwer und endlos, 8 Türme mit Meisterstufen, Zauber, Schmiede; Three.js ist in die Datei eingebaut, es wird nichts nachgeladen außer der Schrift)
   - `spiele/buggy/` Buggy Bergauf (seit 03.12.2026 in 3D, schräg von oben; Reise mit 48 Leveln in 8 Welten, dazu das alte Endlosspiel, Werkstatt; Three.js ist in die Datei eingebaut)
   - `spiele/schach/` Schach gegen den Computer (fünf Stärken, Turnier gegen 12 Figuren, 116 nachgerechnete Aufgaben, Rückschau)
   - `spiele/farbregen/` Farbregen (fallende bunte Steine, volle Reihen verschwinden; Reise mit 72 Leveln, Tagesaufgabe, Sprint, Endlosspiel)
   - `spiele/gartenwache/` Gartenwache (Bahnen-Verteidigung: Pflanzen gegen Zombies, Sonnen sammeln, 60 Level in 5 Gärten, 18 Pflanzen, Endlos je Garten)
   - `spiele/wasserschlacht/` Wasserschlacht (Laufspiel in 3D: Bande mit Wasserpistolen, Tore mit Plus, Minus und Mal, Endgegner, Werkstatt; 72 gestaltete Level in 6 Welten, danach endlos; Three.js ist in die Datei eingebaut)
   - `spiele/rauswurf/` Rauswurf (Würfel-Brettspiel für zwei bis vier auf einem 3D-Brett: vier Figuren ins Ziel bringen, andere rauswerfen; je Farbe Mensch, Computer oder aus; klassisch oder „Wild“ mit Sonderfeldern, 6 Bretter; die laufende Partie wird gespeichert; braucht WebGL, Three.js ist in die Datei eingebaut)
   - `spiele/huepfwelt/` Hüpfwelt (Jump and Run in 2D: Fuchs Finn, 8 Welten, 48 Level mit Endgegnern, Weltkarte, Kleiderschrank, Edelsteine, drei Kristalle je Level, Fahnen als Rücksetzpunkte; am Handy Knöpfe unter oder neben dem Feld)
   - `spiele/nachbarn-in-not/` Nachbarn in Not (Rettungsspiel von schräg oben in 2D: Mika rettet Nachbarn vor Zombies; 7 Waffen, Schlüssel und Tore, Werkstatt; 8 Welten, 32 Level mit je einem Endgegner je Welt, dazu die Endlos-Nacht; am Handy Steuerknüppel und Feuer-Knopf unter oder neben dem Feld)
   - `spiele/laterne/` Letzte Laterne (seit 28.12.2026, Überlebensspiel von schräg oben in 2D: laufen mit einem Daumen, die Laterne kämpft von allein; 10 Waffen, 9 Verschmelzungen, 10 Hilfen, 5 Gegenden mit je 5 Mondstufen, 7 Bosse, 6 Figuren, Dorf mit 8 Gebäuden, 24 Aufträge, Nacht des Tages mit Bestenliste aus allen Spielständen, Endlosnacht; die laufende Nacht wird gemerkt)
   - `spiele/bernsteinfront/` Bernsteinfront (seit 31.12.2026, Echtzeit-Strategie in 3D, nur für PC mit Maus und Tastatur): Basis bauen,
     Bernstein sammeln, Truppen führen. Zwei Seiten (Lotsenbund und Eisenwerft), 7 Karten, vier Computerstufen, allein oder mit bis zu vier
     Leuten übers Internet, gegeneinander oder gemeinsam gegen den Computer. Namen, Grafik, Karten, Klänge und Musik sind eigene Arbeit, nichts
     stammt aus einem anderen Spiel. Einzelheiten unten bei „Bernsteinfront“.
   - `spiele/schiffe/` Schiffe versenken (seit 19.12.2026) für zwei Handys in Echtzeit, iPhone und Android: einer macht ein Spiel
     auf und bekommt einen fünfstelligen Code, der andere tritt mit dem Code bei. Auch Übung gegen den Computer. Die Verbindung
     läuft über zwei kostenlose öffentliche MQTT-Server gleichzeitig (broker.hivemq.com und broker.emqx.io, über sichere
     WebSockets); fällt einer aus, läuft es über den anderen. Beide Handys halten den ganzen Spielstand und gleichen ihn
     ständig ab, darum übersteht das Spiel Neuladen und Funklöcher: Mit gleichem Code und Namen kommt man wieder rein.
     Dazu seit 28.12.2026 die Kapitänsreise gegen 24 Computergegner. Nur ihr Fortschritt wird gespeichert, und zwar im Browser
     dieses Geräts; Partien werden weder im Browser noch online gespeichert; die Spiel-Bibliothek mqtt.js ist in die Datei eingebaut.
     Der Spiel-Code steht lesbar im zweiten Script-Block der `index.html` (der erste ist mqtt.js).
     Plan B, falls die öffentlichen Server einmal wegfallen: Die Adressen stehen oben im Spiel bei `BROKERS` und lassen sich
     durch jeden anderen MQTT-Server mit WebSockets ersetzen; zum Testen geht auch `?broker=wss://...` an der Adresse.
   Jedes Spiel ist eine einzige `index.html` plus Symbol und `manifest.webmanifest` (damit es sich als App auf den
   Startbildschirm legen lässt). Jedes Spiel hat Spielstände mit Namen (anlegen, wählen, löschen). Sie liegen im Browser des
   jeweiligen Geräts (localStorage) und werden zusätzlich online abgeglichen, damit sie auf jedem Gerät auftauchen.
   Der Online-Speicher ist ein kleines Google-Apps-Script im Google-Konto des Besitzers mit dem Namen
   "Familien-Spielstände (Spieleseite, nicht löschen)". Es speichert nur Spielstände (je Spiel höchstens 8, je 8 KB) in seinen
   Skript-Eigenschaften und greift auf nichts anderes zu. Die Adresse steht in jeder Spieldatei bei `cloud:{url:...}`.
   Das Skript kennt die Spiele über die Liste `GAMES`. Ein neues Spiel muss dort eingetragen und das Skript neu bereitgestellt
   werden (gleiche Adresse, neue Version), sonst speichert das Spiel nur auf dem jeweiligen Gerät.
   Stand 31.12.2026: Version 5 des Skripts ist bereitgestellt, in `GAMES` stehen alle zehn Spiele mit Spielständen (`kloetzchenburg`,
   `buggy`, `schach`, `farbregen`, `gartenwache`, `wasserschlacht`, `rauswurf`, `huepfwelt`, `nachbarn`, `laterne`). Fehlt ein Spiel dort,
   antwortet der Speicher mit `{"ok":false,"err":"spiel"}` und das Spiel sichert nur auf dem jeweiligen Gerät.

   **Spielezähler** (seit 30.12.2026): `spiele/gemeinsam/zaehler.js` zählt bei jeder neu gestarteten Runde eins hoch, Fortsetzen zählt
   nicht. Beim Zusammenspielen zählt nur der Gastgeber, Schachaufgaben zählen höchstens einmal in zehn Minuten. Das Skript kennt dafür
   zwei Aufträge: `{a:'zahl', g:'laterne', n:1}` zählt hoch, `{a:'zaehler'}` liefert alle Zahlen. Sie liegen in der Skript-Eigenschaft
   `zaehler`, die erlaubten Namen in `ZAEHL` (das sind `GAMES` und dazu `schiffe` und `bernsteinfront`). Ohne Netz sammelt das Gerät und trägt später nach.
   Von localhost aus wird nie gezählt. Die Übersicht zeigt die Zahlen auf jeder Kachel. Ein neues Spiel braucht die Script-Zeile für
   `zaehler.js`, einen Aufruf `zaehle('name')` beim Start und den Namen im Skript.

   **Zusammen spielen** (seit 30.12.2026) geht in Rauswurf, Schach, Hüpfwelt, Nachbarn in Not und Letzte Laterne über das gemeinsame
   Modul `spiele/gemeinsam/zusammen.js` (dazu `mqtt.js`, wird erst beim Öffnen geladen). Schiffe versenken hat seine eigene ältere Fassung, Bernsteinfront eine ganz andere (siehe unten).
   Die Verbindung läuft wie dort über die zwei öffentlichen MQTT-Server mit einem fünfstelligen Code oder dem Link `?code=XXXXX`.
   Rauswurf und Schach schicken nur Züge. Die drei Spiele in Echtzeit nutzen den `kanal`: möglichst eine direkte Verbindung von Gerät zu
   Gerät (WebRTC), sonst läuft auch das über die Server. In Hüpfwelt und Nachbarn in Not rechnet ein Gerät die gemeinsamen Gegner, fällt
   es aus, übernimmt das nächste. In Letzte Laterne rechnet jedes Gerät die Schatten um die eigene Figur, nur den Boss rechnet das leitende.
   Nach dem Neuladen kommt jeder wieder ins laufende Spiel. **Wichtig:** Ändert sich etwas an `zusammen.js`, in allen fünf Spielen die Zahl
   hinter `zusammen.js?v=` erhöhen, sonst treffen alte und neue Fassungen aufeinander.
   Ohne Verbindung spielen die Spiele mit dem lokalen Stand weiter und tragen ihn später nach.

   **Bernsteinfront** wird aus vielen Dateien zusammengebaut. Die `index.html` deshalb nie von Hand ändern, die Quelle liegt in
   `spiele/bernsteinfront/quelle/`. Dort `npm install`, danach `npm run bauen` (schreibt `index.html` und `LIZENZEN.txt`) und
   `npm run pruefen` (alle Prüfungen, sechs bis acht Minuten, braucht Chrome). Ausprobieren ohne Veröffentlichen: `npm run probe`, dann
   `http://localhost:8137` öffnen. Was wo steht, sagt der Kopf jeder Datei. Kurz: `regeln.js` alle Werte, `karten.js` die Karten, `sim.js` der
   Rechenkern, `ki.js` der Computergegner, `takt.js` und `netz.js` das Zusammenspielen, der Rest ist Bild, Ton und Bedienung.
   - Zusammen spielen: Übers Netz gehen nur die Befehle der Spieler, jeder PC rechnet dieselbe Partie selbst. Das klappt nur, wenn alle
     haargenau gleich rechnen. Deshalb sind in `regeln.js`, `karten.js`, `sim.js` und `ki.js` Dinge wie `Math.sin`, `Math.random` oder die Uhrzeit verboten,
     `node pruefen/gleichlauf.mjs` passt darauf auf. Läuft doch einmal etwas auseinander, merken es die Rechner an Prüfsummen und gleichen sich ab.
   - Die Fassung hängt an sechs Dateien (Liste `GLEICH` in `bauen.mjs`). Nach einer Änderung daran können nur Leute zusammen spielen, die beide die neue
     Seite geladen haben, das Spiel sagt es ihnen. Gemerkte Partien der alten Fassung verschwinden, außer die Fassung steht in `LADBAR` (`haupt.js`).
     Dorthin gehört sie nur, wenn sich an Truppen, Gebäuden, Karten und am Aufbau des Spielstands nichts geändert hat.
   - Stopp und Wache: Wer nichts zu tun hat, hält Wache, greift also von selbst an, was in die Nähe kommt, auch Gebäude, und fährt dafür ein Stück.
     Stopp (Taste E) ist deshalb ein eigener Zustand (`e.o` = 9 in `sim.js`): stehen bleiben, niemandem nachlaufen, nur auf Gefährliches in Reichweite
     schießen. Ist zehn Sekunden lang nichts vom Gegner in der Nähe, wird daraus wieder Wache. In der ersten Fassung machte Stopp nur eine Wache aus der
     Truppe, und die schoss gleich weiter. `node pruefen/stopp.mjs` prüft das für jede Einheit. Neue Zustände auch in `endlos`, `ruht` und `brett.js` nachtragen.
   - Verbindung: ein Raum mit fünfstelligem Code über dieselben zwei öffentlichen MQTT-Server wie bei Schiffe versenken, danach möglichst eine direkte
     Leitung von PC zu PC (WebRTC). Klappt die nicht, läuft alles über die Server. Plan B wie dort: `BROKER` oben in `netz.js`, zum Testen `?broker=wss://...`,
     mit `?direkt=0` läuft es zum Vergleich ohne direkte Leitung. `gemeinsam/zusammen.js` benutzt das Spiel nicht.
   - Spielstand: Die angefangene Partie gegen den Computer und die Einstellungen liegen nur im Browser dieses Rechners. Eine Partie ist bis zu 110 KB
     groß, der Online-Speicher nimmt 8 KB.
   - Spielezähler: Jede neu gestartete Runde zählt, beim Zusammenspielen nur beim Gastgeber. Im Skript steht der Name nur bei `ZAEHL`, nicht bei
     `GAMES`, weil das Spiel keinen Online-Spielstand hat.
   - Gleichgewicht: Nach Änderungen an `regeln.js` `node pruefen/turnier.mjs` laufen lassen, da spielen Computer auf allen Karten gegeneinander.
     Tempo: Nach Änderungen an der Grafik misst `node pruefen/tempo.mjs` die Bilder je Sekunde mitten in einer großen Partie.
     Das Kachelbild macht `node pruefen/kachel.mjs 2`.
   - Läuft auf dem PC nebenher etwas, das nicht ruckeln soll: Umgebungsvariable `PLATZ=2` prüft weniger auf einmal, `WEICH=1` lässt die Grafikkarte in Ruhe.

   Buggy Bergauf und Wasserschlacht zeigen die Welt in 3D. Kann ein Gerät kein WebGL, schalten sie von selbst auf die einfache
   2D-Ansicht um; mit `?2d` hinter der Adresse lässt sich die 2D-Ansicht zum Vergleich erzwingen.
   Einige Spiele gibt es auch als Claude-Artifacts. Das sind alte Fassungen vom 03.12.2026, gepflegt wird nur noch diese Seite.
   Die Übersicht `spiele/index.html` hat oben im Script die Liste `SPIELE`, die Bilder dazu liegen in `spiele/bilder/` (800 x 500).

   **Achtung beim Testen:** Auch über localhost schreiben die Spiele in den echten Online-Speicher. Eine Sperre mit
   `context.route` in Playwright reicht nicht, weil der Abruf beim Schließen der Seite (fetch mit keepalive) daran vorbeigeht.
   Deshalb Chromium immer mit totem Proxy starten:
   `chromium.launch({proxy:{server:'http://127.0.0.1:9', bypass:'localhost,127.0.0.1'}})`.
