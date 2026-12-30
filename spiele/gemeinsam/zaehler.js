/* Zählt, wie oft jedes Spiel gespielt wurde, über alle Geräte zusammen.
   zaehle('laterne')      zählt eine gestartete Runde. Gerufen wird das beim Start einer neuen Runde, nicht beim Fortsetzen.
   zaehle('schach', 10)   zählt höchstens einmal in zehn Minuten (für viele kurze Sachen hintereinander, etwa Schachaufgaben).
   Beim Zusammenspielen zählt nur das Gerät des Gastgebers, das erledigt zusammen.js.
   Die Zahlen liegen im Google-Script „Familien-Spielstände“ (Eigenschaft „zaehler“). Ohne Netz wird hier gesammelt und später nachgetragen.
   Gezählt wird nur auf der echten Seite, nie beim Testen auf localhost. */
(() => {
  'use strict';
  const URL0 = 'https://script.google.com/macros/s/AKfycbxnlp55dTSq3yzQE8MompQr6rV1ZuyVAULZAQKZMrql6u6vzCXl47BZQo6s9XxzBVbo/exec', KEY = 'spiele-zaehler-offen';
  const echt = location.hostname === 'pippomirco.github.io', zuletzt = {}; let laeuft = false;
  const lies = () => { try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; } };
  const merk = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const post = b => fetch(URL0, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), keepalive: true }).then(r => r.json());
  async function trag() {
    if (laeuft || !echt) return; laeuft = true;
    try { for (;;) {
      const d = lies(), g = Object.keys(d).find(k => d[k] > 0); if (!g) break; const n = Math.min(50, d[g]);
      const a = await post({ g, a: 'zahl', n }); if (!a || !a.ok && a.err !== 'spiel') break;
      const e = lies(); e[g] = Math.max(0, (e[g] || 0) - n); if (!e[g]) delete e[g]; merk(e);
    } } catch (e) {} laeuft = false;
  }
  window.zaehle = (g, pause) => { const t = Date.now(); window.zaehle.test = (window.zaehle.test || []).concat(g); if (!echt || pause && t - (zuletzt[g] || 0) < pause*6e4) return; zuletzt[g] = t; const d = lies(); d[g] = (d[g] || 0) + 1; merk(d); trag(); };
  window.zaehlerStand = () => post({ a: 'zaehler' }).then(a => a && a.ok ? a.zaehler : null);
  if (echt) { setTimeout(trag, 2500); addEventListener('online', trag); }
})();
