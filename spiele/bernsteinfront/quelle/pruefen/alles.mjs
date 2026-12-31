/* Alle Prüfungen auf einmal. Mehrere laufen gleichzeitig, aber nie so viele, dass der Rechner ins Schwitzen kommt.
   Fällt eine durch, läuft sie am Ende noch einmal ganz allein, denn unter Last hakt schon mal ein Klick.
   Aufruf: node pruefen/alles.mjs            alles, sechs bis acht Minuten
           node pruefen/alles.mjs kern       nur der Rechenkern, ohne Browser
           node pruefen/alles.mjs netz       nur, was so heißt (Teil des Namens)
   Läuft mit niedriger Priorität. Wer nebenher noch etwas vorhat, setzt PLATZ=2 davor (dauert länger).
   Nicht dabei: turnier.mjs (Gleichgewicht, nach Änderungen an regeln.js), tempo.mjs (Bilder je Sekunde, nach Änderungen an der Grafik)
   und netz.mjs echt (geht wirklich ins Internet). */
import { spawn } from 'node:child_process'; import { setPriority, constants } from 'node:os'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { KARTEN } from '../karten.js';
const HIER = dirname(fileURLToPath(import.meta.url)), nur = process.argv[2] || '', PLATZ = +process.env.PLATZ || 5; try { setPriority(constants.priority.PRIORITY_BELOW_NORMAL); } catch { }
/* [Skript, Angaben, so viele Plätze braucht es] */
const LISTE = [['karten', [], 1], ['stopp', [], 1], ...KARTEN.map(k => ['gleichlauf', [k.id], 1]), ['bedienen', ['0', '2'], 1], ['bedienen', ['1', '1'], 1], ['menues', ['1'], 1], ['menues', ['2'], 1], ['kraefte', ['0', '1'], 1], ['kraefte', ['1', '1'], 1], ['klang', [], 2], ['dauer', ['4', '0'], 1], ['dauer', ['4', '2'], 2], ['ruckler', ['0'], 1], ['ruckler', ['1'], 1], ['ruckler', ['2'], 2], ['fertig', [], 1], ...['direkt', 'funk', 'gast', 'chef', 'lahm', 'bruch', 'abgleich', 'verdeckt', 'reiter'].map(a => ['netz', [a], 2]), ...['vier', 'bruch3'].map(a => ['netz', [a], 3])].map(([n, a, p]) => [n, a, Math.min(p, PLATZ)]);
const offen = LISTE.filter(([n, a]) => !nur || (nur === 'kern' ? ['karten', 'stopp', 'gleichlauf'].includes(n) : (n + ' ' + a.join(' ')).includes(nur))); if (!offen.length) { console.log('Das kenne ich nicht:', nur); process.exit(1); }
const lauf = ([n, a]) => new Promise(ok => { const t = performance.now(), k = spawn(process.execPath, [join(HIER, n + '.mjs'), ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); let x = ''; const u = setTimeout(() => { x += '\nZEIT ABGELAUFEN'; k.kill(); }, 170000); k.stdout.on('data', d => { x += d; }); k.stderr.on('data', d => { x += d; }); k.on('close', c => { clearTimeout(u); ok({ gut: c === 0 && !/NICHT BESTANDEN|ZEIT ABGELAUFEN/.test(x), x, s: (performance.now() - t) / 1000 }); }); });
const name = ([n, a]) => (n + ' ' + a.join(' ')).padEnd(26), t0 = performance.now(), nochmal = []; let frei = PLATZ;
await new Promise(fertig => { let laufen = 0; const weiter = () => { for (let i = 0; i < offen.length;) { const p = offen[i]; if (p[2] > frei) { i++; continue; } offen.splice(i, 1); frei -= p[2]; laufen++; lauf(p).then(r => { frei += p[2]; laufen--; console.log(r.gut ? '  ok   ' : '  FEHLT', name(p), r.s.toFixed(0).padStart(4) + ' s'); if (!r.gut) nochmal.push(p); weiter(); }); } if (!laufen && !offen.length) fertig(); }; weiter(); });
let schlecht = 0; for (const p of nochmal) { const r = await lauf(p); if (r.gut) console.log('  ok   ', name(p), r.s.toFixed(0).padStart(4) + ' s', 'allein bestanden, vorher nicht'); else { schlecht++; console.log('  FEHLT', name(p), 'auch allein:\n' + r.x.trim().split('\n').slice(-25).join('\n')); } }
console.log(`${schlecht ? `NICHT BESTANDEN (${schlecht})` : 'ALLES BESTANDEN'}, ${((performance.now() - t0) / 60000).toFixed(1)} Minuten`); process.exit(schlecht ? 1 : 0);
