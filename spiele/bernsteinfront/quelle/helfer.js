/* =====================================================================
   Kleine Helfer für die Oberfläche: Bausteine, Erklärfenster, Zahlen.

   Jeder Knopf bekommt über tipp(knopf, text) eine Erklärung, die beim
   Drüberfahren (und bei Tastaturbedienung) erscheint: was passiert beim Klick?
   ===================================================================== */
export const $ = (s, e = document) => e.querySelector(s);
export const esc = s => String(s).replace(/(\d) %/g, '$1\u00a0%').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const zahl = n => Math.floor(n).toLocaleString('de-DE');
export const uhr = s => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`; };
export function el(tag, cls, html, eltern) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined && html !== null) e.innerHTML = html; if (eltern) eltern.append(e); return e; }
/* Ein Knopf: Inhalt, Erklärung, was er tut. name ist für Vorlesehilfen bei reinen Symbolknöpfen */
export function knopf(cls, html, erklaerung, tu, eltern, name) { const b = el('button', cls, html, eltern); b.type = 'button'; if (name) b.setAttribute('aria-label', name); tipp(b, erklaerung); if (tu) b.addEventListener('click', e => { b.blur(); tu(e); }); return b; }
/* nur schreiben, wenn sich etwas geändert hat, das spart dem Browser viel Arbeit */
export const text = (e, t) => { if (e._t !== t) { e._t = t; e.textContent = t; } };
export const inhalt = (e, t) => { if (e._h !== t) { e._h = t; e.innerHTML = t; } };
export const an = (e, k, v) => { v = !!v; if ((e._k || (e._k = {}))[k] !== v) { e._k[k] = v; e.classList.toggle(k, v); } };
export const zeig = (e, v) => { v = !!v; if (e._z !== v) { e._z = v; e.hidden = !v; } };
export const stil = (e, k, v) => { const s = e._s || (e._s = {}); if (s[k] !== v) { s[k] = v; e.style.setProperty(k, v); } };

/* ---------- Erklärfenster ---------- */
let feld = null, ziel = null, uhrwerk = 0, zuletzt = 0;
export function tipp(e, t) { e._tipp = t; e.dataset.tipp = ''; return e; }
function zeigen(e) {
  const t = typeof e._tipp === 'function' ? e._tipp() : e._tipp; if (!t || !e.isConnected) return; if (!feld) feld = el('div', '', '', document.body), feld.id = 'tipp'; ziel = e; feld.innerHTML = t; feld.className = 'an'; zuletzt = performance.now(); const r = e.getBoundingClientRect(), b = feld.offsetWidth, h = feld.offsetHeight, B = innerWidth, H = innerHeight; let x, y;
  if (e.closest('#pult')) { x = e.closest('#pult').getBoundingClientRect().left - b - 10; y = r.top + r.height / 2 - h / 2; } else if (e.closest('#links')) { x = r.right + 12; y = r.top + r.height / 2 - h / 2; } else { x = r.left + r.width / 2 - b / 2; y = r.top - h - 10; if (y < 8) y = r.bottom + 10; }
  feld.style.left = Math.round(Math.max(8, Math.min(B - b - 8, x))) + 'px'; feld.style.top = Math.round(Math.max(8, Math.min(H - h - 8, y))) + 'px';
}
export function tippWeg() { clearTimeout(uhrwerk); ziel = null; if (feld) feld.className = ''; }
/* offenes Fenster nachziehen, wenn sich die Zahlen darin ändern */
export function tippFrisch() { if (ziel) { if (!ziel.isConnected || ziel.offsetParent === null) tippWeg(); else { const t = typeof ziel._tipp === 'function' ? ziel._tipp() : ziel._tipp; if (t && feld.innerHTML !== t) feld.innerHTML = t; } } }
export function tippStart() {
  /* Taucht ein Knopf unter der ruhenden Maus auf, wartet die Erklärung, bis sich die Maus wirklich bewegt */
  let mx = -1, my = -1, kommt = null; document.addEventListener('pointermove', e => { if (e.clientX === mx && e.clientY === my) return; mx = e.clientX; my = e.clientY; const k = kommt; kommt = null; if (k && k.isConnected && k.contains(e.target)) dran(k); }, true);
  const dran = k => { if (k === ziel) return; clearTimeout(uhrwerk); if (performance.now() - zuletzt < 500 && feld) zeigen(k); else uhrwerk = setTimeout(() => zeigen(k), 260); }, rein = e => { const k = e.target.closest?.('[data-tipp]'); if (!k) return; if (e.type === 'pointerover' && e.clientX === mx && e.clientY === my) { kommt = k; return; } kommt = null; dran(k); };
  document.addEventListener('pointerover', rein); document.addEventListener('focusin', e => { if (e.target.matches?.(':focus-visible')) rein(e); });
  document.addEventListener('pointerout', e => { const k = e.target.closest?.('[data-tipp]'); if (k && !k.contains(e.relatedTarget)) { if (ziel) zuletzt = performance.now(); tippWeg(); } }); document.addEventListener('focusout', tippWeg); document.addEventListener('pointerdown', tippWeg, true);
}

/* ---------- Merken auf diesem Gerät ----------
   Nur Dinge, die zum Gerät gehören: Lautstärke, Grafik, Name, die laufende Partie zum Weiterspielen */
const VOR = 'bernsteinfront-';
/* Welche Netzpartie gerade läuft, merkt sich zuerst der Reiter selbst. Sonst kämen sich zwei Reiter im selben Browser ins Gehege */
const orte = k => k === 'netzpartie' ? [sessionStorage, localStorage] : [localStorage];
export const lies = (k, d) => { try { for (const o of orte(k)) { const v = o.getItem(VOR + k); if (v !== null) return JSON.parse(v); } return d; } catch { return d; } };
export const merke = (k, v) => { try { for (const o of orte(k)) if (v === null) o.removeItem(VOR + k); else o.setItem(VOR + k, JSON.stringify(v)); return true; } catch { return false; } };
/* Adresse dieser Seite mit oder ohne Raumcode. Alles andere bleibt stehen, etwa ein eigener Funk-Server (?broker=) */
export const adresse = code => { const u = new URL(location.href); u.hash = ''; if (code) u.searchParams.set('code', code); else u.searchParams.delete('code'); return u.href; };
