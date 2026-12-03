# pippomirco.github.io

Diese Seite ist öffentlich. Hier liegen zwei Dinge:

1. `.well-known/assetlinks.json`: Sie sagt Android, dass die private Dashboard-App Links auf
   `https://pippomirco.github.io/dashboard/app.html` öffnen darf. Darin stehen der Name der App und der öffentliche Fingerabdruck
   ihrer Signatur, keine Daten und nichts Geheimes. Die leere Datei `.nojekyll` sorgt dafür, dass GitHub Pages den Ordner mit dem
   Punkt am Anfang ausliefert.

2. `spiele/`: Vier Browser-Spiele ohne Anmeldung, erreichbar unter `https://pippomirco.github.io/spiele/`.
   - `spiele/tower-defense/` Klötzchenburg Tower Defense (Three.js ist in die Datei eingebaut, es wird nichts nachgeladen außer der Schrift)
   - `spiele/buggy/` Buggy Bergauf
   - `spiele/schach/` Schach gegen den Computer
   - `spiele/farbregen/` Farbregen (fallende bunte Steine, volle Reihen verschwinden)
   Jedes Spiel ist eine einzige `index.html` plus Symbol und `manifest.webmanifest` (damit es sich als App auf den
   Startbildschirm legen lässt). Jedes Spiel hat Spielstände mit Namen (anlegen, wählen, löschen). Sie liegen im Browser des
   jeweiligen Geräts (localStorage) und werden zusätzlich online abgeglichen, damit sie auf jedem Gerät auftauchen.
   Der Online-Speicher ist ein kleines Google-Apps-Script im Google-Konto des Besitzers mit dem Namen
   "Familien-Spielstände (Spieleseite, nicht löschen)". Es speichert nur Spielstände (je Spiel höchstens 8, je 8 KB) in seinen
   Skript-Eigenschaften und greift auf nichts anderes zu. Die Adresse steht in jeder Spieldatei bei `cloud:{url:...}`.
   Ohne Verbindung spielen die Spiele mit dem lokalen Stand weiter und tragen ihn später nach.
   Dieselben Spiele gibt es auch als Claude-Artifacts; dort wird der Stand zusätzlich im Claude-Konto gesichert.
