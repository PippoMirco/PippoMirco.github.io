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
   Trinken, Goldene Tickets und das englische Wort des Tages, erreichbar unter `https://pippomirco.github.io/jojo/`. Auch hier
   nur die leere Hülle ohne Daten, ohne Geheimnisse und ohne Adresse des Dashboards. Quelle im privaten Repo google-dashboard
   unter `web/jojo/`, hierher kopiert mit `node pruefung/web/verteilen.js <Ordner dieses Repos> jojo`, nie hier allein ändern.

4. `spiele/`: Zehn Browser-Spiele ohne Anmeldung, erreichbar unter `https://pippomirco.github.io/spiele/`.
   - `spiele/tower-defense/` Klötzchenburg Tower Defense (Three.js ist in die Datei eingebaut, es wird nichts nachgeladen außer der Schrift)
   - `spiele/buggy/` Buggy Bergauf (seit 03.12.2026 in 3D, schräg von oben; Three.js ist in die Datei eingebaut)
   - `spiele/schach/` Schach gegen den Computer
   - `spiele/farbregen/` Farbregen (fallende bunte Steine, volle Reihen verschwinden)
   - `spiele/gartenwache/` Gartenwache (Bahnen-Verteidigung: Pflanzen gegen Zombies, Sonnen sammeln, 20 Level und Endlos-Garten)
   - `spiele/wasserschlacht/` Wasserschlacht (Laufspiel in 3D: Bande mit Wasserpistolen, Tore mit Plus, Minus und Mal, Endgegner, Werkstatt; Three.js ist in die Datei eingebaut)
   - `spiele/rauswurf/` Rauswurf (Würfel-Brettspiel für zwei bis vier auf einem 3D-Brett: vier Figuren ins Ziel bringen, andere rauswerfen; je Farbe Mensch, Computer oder aus; die laufende Partie wird gespeichert; braucht WebGL, Three.js ist in die Datei eingebaut)
   - `spiele/huepfwelt/` Hüpfwelt (Jump and Run in 2D: Fuchs Finn, vier Welten, 12 Level aus Bausteinen, Edelsteine, drei Kristalle je Level, Fahnen als Rücksetzpunkte; am Handy Knöpfe unter oder neben dem Feld)
   - `spiele/nachbarn-in-not/` Nachbarn in Not (Rettungsspiel von schräg oben in 2D: Mika rettet Nachbarn vor Zombies; Zwille, Wasserbomben, Tröte; Schlüssel und Tore; fünf Welten, 10 Level aus Grundstücken, Endgegner Graf Gammel; am Handy Steuerknüppel und Feuer-Knopf unter oder neben dem Feld)
   - `spiele/schiffe/` Schiffe versenken (seit 19.12.2026) für zwei Handys in Echtzeit, iPhone und Android: einer macht ein Spiel
     auf und bekommt einen fünfstelligen Code, der andere tritt mit dem Code bei. Auch Übung gegen den Computer. Die Verbindung
     läuft über zwei kostenlose öffentliche MQTT-Server gleichzeitig (broker.hivemq.com und broker.emqx.io, über sichere
     WebSockets); fällt einer aus, läuft es über den anderen. Beide Handys halten den ganzen Spielstand und gleichen ihn
     ständig ab, darum übersteht das Spiel Neuladen und Funklöcher: Mit gleichem Code und Namen kommt man wieder rein.
     Gespeichert wird nichts, weder im Browser noch online; die Spiel-Bibliothek mqtt.js ist in die Datei eingebaut.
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
   Stand 04.12.2026: Version 2 des Skripts ist bereitgestellt, in `GAMES` stehen alle neun Spiele (`kloetzchenburg`, `buggy`, `schach`,
   `farbregen`, `gartenwache`, `wasserschlacht`, `rauswurf`, `huepfwelt`, `nachbarn`).
   Ohne Verbindung spielen die Spiele mit dem lokalen Stand weiter und tragen ihn später nach.
   Buggy Bergauf und Wasserschlacht zeigen die Welt in 3D. Kann ein Gerät kein WebGL, schalten sie von selbst auf die einfache
   2D-Ansicht um; mit `?2d` hinter der Adresse lässt sich die 2D-Ansicht zum Vergleich erzwingen.
   Dieselben Spiele gibt es auch als Claude-Artifacts; dort wird der Stand zusätzlich im Claude-Konto gesichert.
