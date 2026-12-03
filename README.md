# pippomirco.github.io

Diese Seite ist öffentlich. Hier liegen zwei Dinge:

1. `.well-known/assetlinks.json`: Sie sagt Android, dass die private Dashboard-App Links auf
   `https://pippomirco.github.io/dashboard/app.html` öffnen darf. Darin stehen der Name der App und der öffentliche Fingerabdruck
   ihrer Signatur, keine Daten und nichts Geheimes. Die leere Datei `.nojekyll` sorgt dafür, dass GitHub Pages den Ordner mit dem
   Punkt am Anfang ausliefert.

2. `spiele/`: Drei Browser-Spiele ohne Anmeldung, erreichbar unter `https://pippomirco.github.io/spiele/`.
   - `spiele/tower-defense/` Klötzchenburg Tower Defense (Three.js ist in die Datei eingebaut, es wird nichts nachgeladen außer der Schrift)
   - `spiele/buggy/` Buggy Bergauf
   - `spiele/schach/` Schach gegen den Computer
   Jedes Spiel ist eine einzige `index.html` plus Symbol und `manifest.webmanifest` (damit es sich als App auf den
   Startbildschirm legen lässt). Spielstände liegen nur im Browser des jeweiligen Geräts (localStorage), nicht auf einem Server.
   Dieselben Spiele gibt es auch als Claude-Artifacts; dort wird der Stand zusätzlich im Claude-Konto gesichert.
