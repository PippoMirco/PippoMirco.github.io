/* Service Worker von Jojos Web-App, seit 17.12.2026 (gleicher Aufbau wie bei der Familien-Web-App). Quelle im privaten Repo google-dashboard unter web/jojo/.
   Er gilt nur für den Ordner jojo/ und antwortet nur für die eigenen Dateien (Seite, Manifest, Symbole) aus dem Zwischenspeicher,
   damit die App ohne Netz in Millisekunden da ist. Gleichzeitig holt er die aktuelle Fassung für den nächsten Start
   („stale while revalidate“). Anfragen an Google (Briefkasten) fasst er nie an. STAND setzt pruefung/web/verteilen.js. */
'use strict';
var STAND = '3414b01a2ef9';
var SPEICHER = 'jojo-' + STAND;
var BASIS = new URL('./', self.location).pathname;
var SEITE = new URL('./', self.location).href;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SPEICHER)
    .then(function (c) { return c.addAll([SEITE, SEITE + 'manifest.webmanifest', SEITE + 'einmaleins.html', SEITE + 'icon-192.png', SEITE + 'apple-touch-icon.png']); })
    .catch(function () {})
    .then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys()
    .then(function (namen) { return Promise.all(namen.filter(function (n) { return n.indexOf('jojo-') === 0 && n !== SPEICHER; }).map(function (n) { return caches.delete(n); })); })
    .then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var anfrage = e.request;
  if (anfrage.method !== 'GET') return;
  var url = new URL(anfrage.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf(BASIS) !== 0 || /\/sw\.js$/.test(url.pathname)) return;
  var istSeite = anfrage.mode === 'navigate';
  // Seit v1088: das 1x1 ist eine eigene Seite in einem Rahmen und muss auch ohne Netz da sein.
  var einmaleins = /\/einmaleins\.html$/.test(url.pathname);
  if (istSeite && !einmaleins && !/\/(index\.html)?$/.test(url.pathname)) return;
  if (!istSeite && !/\.(webmanifest|png)$/.test(url.pathname)) return;
  var schluessel = istSeite && !einmaleins ? SEITE : url.origin + url.pathname;
  var holen = function () {
    return fetch(anfrage.url, { cache: 'no-cache', credentials: 'same-origin' })
      .then(function (antwort) { return antwort && antwort.redirected ? fetch(anfrage) : antwort; });
  };
  e.respondWith(caches.open(SPEICHER).then(function (c) {
    return c.match(schluessel).then(function (alt) {
      var frisch = holen().then(function (antwort) {
        if (antwort && antwort.ok && antwort.type === 'basic' && !antwort.redirected) c.put(schluessel, antwort.clone()).catch(function () {});
        return antwort;
      });
      if (alt) { e.waitUntil(frisch.catch(function () {})); return alt; }
      return frisch;
    });
  }).catch(function () { return fetch(anfrage); }));
});
