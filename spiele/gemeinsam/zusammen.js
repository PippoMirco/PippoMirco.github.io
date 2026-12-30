'use strict';
/* =====================================================================
   Zusammen spielen: der gemeinsame Baustein für Spiele auf mehreren Geräten.

   Einer macht ein Spiel auf und bekommt einen fünfstelligen Code, die anderen
   treten mit dem Code bei. Die Verbindung läuft wie bei Schiffe versenken über
   zwei öffentliche MQTT-Server gleichzeitig; fällt einer aus, läuft es weiter.

   Alle Geräte halten denselben „Raum“:
     { code, ver, runde, an, chef, pl:[Spieler je Platz], opt:{}, log:[] }
   Der Kopf (alles außer log) hat eine Versionsnummer, die höhere gewinnt.
   Das log ist die Liste aller Züge der laufenden Runde und wird nur länger.
   Wer kurz weg war, bekommt den ganzen Raum und spielt die Liste nach.

   Gebraucht wird: const Z = Zusammen({spiel, titel, min, max, plaetze, ...}).
   Was ein Spiel mitgeben kann, steht unten bei „Vorgaben“.
   ===================================================================== */
(() => {
const BASIS = 'pippomirco-spiele/';
const params = new URLSearchParams(location.search);
let BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
if (params.get('broker')) BROKERS = params.get('broker').split(',');
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const NAMEN = [['Mirco', '#ff8a3d'], ['Karo', '#ff5fa2'], ['Jette', '#b06cff'], ['Jojo', '#22b8f0']];
const HIER = document.currentScript ? document.currentScript.src : '';
const rid = n => { let s = ''; for (let i = 0; i < n; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]; return s; };
const kopie = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const farbe = n => (NAMEN.find(x => x[0].toLowerCase() === String(n).toLowerCase()) || [0, '#3ddc97'])[1];
const sauber = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 12);
const vib = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} };

const CSS = `
.zs-ov{position:fixed;inset:0;z-index:50;background:rgba(10,14,34,.78);display:grid;place-items:center;padding:14px;overflow:auto;touch-action:auto;font-family:"Fredoka","Trebuchet MS","Segoe UI",system-ui,sans-serif;color:#1b2140;user-select:none;-webkit-user-select:none}
.zs-ov[hidden]{display:none!important}
.zs-k{background:#fffdf6;border:4px solid #1b2140;border-radius:24px;box-shadow:0 8px 0 rgba(8,10,28,.6);padding:18px 20px;width:min(520px,100%);display:grid;gap:13px}
.zs-k h1{margin:0;font-size:30px;line-height:1.05;font-weight:700}
.zs-k h3{margin:2px 0 -4px;font-size:15px;font-weight:600;color:#5a628c}
.zs-k p{margin:0;font-size:16px;line-height:1.4}
.zs-k small{font-weight:500;font-size:13px;color:#5a628c;display:block;line-height:1.3}
.zs-b{font:600 17px/1.15 "Fredoka","Trebuchet MS",system-ui,sans-serif;color:#1b2140;background:#fff;border:3px solid #1b2140;border-radius:14px;box-shadow:0 4px 0 rgba(8,10,28,.55);min-height:48px;padding:7px 12px;cursor:pointer;min-width:0}
.zs-b:hover{background:#fff3c4}
.zs-b:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(8,10,28,.55)}
.zs-b:focus-visible,.zs-in:focus-visible{outline:4px solid #ffd23f;outline-offset:2px}
.zs-b:disabled{opacity:.5;cursor:not-allowed;background:#e6e2d6}
.zs-b.go{background:#ffd23f;font-size:20px;min-height:58px}
.zs-b.go:hover{background:#ffe27a}
.zs-b.on{background:#ffd23f}
.zs-2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.zs-wer{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.zs-wer .zs-b{display:grid;justify-items:center;gap:3px;padding:7px 2px;font-size:15px}
.zs-wer i{width:34px;height:34px;border-radius:50%;border:3px solid #1b2140;display:grid;place-items:center;color:#fff;font-style:normal;font-weight:700}
.zs-in{font:600 18px "Fredoka",system-ui,sans-serif;color:#1b2140;border:3px solid #1b2140;border-radius:14px;padding:8px 12px;min-height:48px;background:#fff;width:100%;min-width:0;user-select:text;-webkit-user-select:text;touch-action:auto}
.zs-code{text-align:center;text-transform:uppercase;letter-spacing:.35em;font-size:34px;font-weight:700;padding-left:.5em}
.zs-t{display:flex;gap:7px;justify-content:center}
.zs-t b{flex:0 1 62px;aspect-ratio:4/5;display:grid;place-items:center;font-size:clamp(30px,10vw,42px);font-weight:700;background:#ffd23f;border:3px solid #1b2140;border-radius:12px;box-shadow:0 4px 0 rgba(8,10,28,.55)}
.zs-p{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}
.zs-pl{display:grid;grid-template-columns:44px minmax(0,1fr);gap:10px;align-items:center;text-align:left;border-left-width:10px}
.zs-pl .bild{width:42px;height:42px;border-radius:50%;border:3px solid #1b2140;background-size:cover;background-position:center;display:grid;place-items:center;color:#fff;font-weight:700}
.zs-pl b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.zs-pl:disabled{opacity:1;background:#fff;cursor:default}
.zs-pl.frei{border-style:dashed;box-shadow:none;background:#f6f2e6}
.zs-seg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);border:3px solid #1b2140;border-radius:13px;overflow:hidden}
.zs-seg button{font:600 15px/1.15 "Fredoka",system-ui,sans-serif;color:#1b2140;background:#fff;border:0;border-left:2px solid #1b2140;min-height:44px;padding:4px 6px;cursor:pointer}
.zs-seg button:first-child{border-left:0}
.zs-seg button.on{background:#ffd23f}
.zs-seg button:disabled{cursor:default}
.zs-seg button:disabled:not(.on){opacity:.45}
.zs-st{grid-auto-flow:unset;grid-auto-columns:unset;display:flex}
.zs-st button{flex:0 0 44px;font-size:22px}
.zs-st span{flex:1;min-width:0;display:grid;place-items:center;text-align:center;font-weight:600;font-size:16px;line-height:1.2;padding:4px 6px;border-left:2px solid #1b2140;background:#fff}
.zs-netz{display:flex;gap:8px;align-items:center;font-size:14px;color:#5a628c;font-weight:500}
.zs-netz i{flex:none;width:12px;height:12px;border-radius:50%;background:#e8484f;border:2px solid #1b2140}
.zs-netz i.ok{background:#35c26b}.zs-netz i.halb{background:#ffd23f}
.zs-radar{width:92px;height:92px;margin:4px auto;border-radius:50%;border:4px solid #1b2140;background:radial-gradient(circle,#ffd23f 0 14%,transparent 15%),#dff3ff;position:relative}
.zs-radar::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:4px solid #ff8a1f;animation:zsPuls 1.5s ease-out infinite}
@keyframes zsPuls{from{transform:scale(.3);opacity:1}to{transform:scale(1.35);opacity:0}}
.zs-ecke{position:absolute;z-index:4;top:8px;right:8px;display:flex;gap:8px}
.zs-ecke[hidden]{display:none!important}
.zs-ecke button{font:700 13px/1.05 "Fredoka",system-ui,sans-serif;color:#1b2140;min-width:46px;height:46px;padding:0 8px;border-radius:23px;border:3px solid #1b2140;background:rgba(255,253,246,.92);box-shadow:0 3px 0 rgba(8,10,28,.5);cursor:pointer;touch-action:manipulation}
.zs-ecke button.g{font-size:23px;padding:0}
.zs-ecke button:active{transform:translateY(2px);box-shadow:none}
.zs-ecke button:disabled{opacity:.45}
.zs-toast{position:fixed;left:50%;top:max(14px,env(safe-area-inset-top));transform:translate(-50%,-90px);z-index:58;background:#1b2140;color:#fff;border:3px solid #ffd23f;border-radius:14px;padding:9px 15px;font:600 16px/1.25 "Fredoka",system-ui,sans-serif;max-width:min(92vw,440px);text-align:center;pointer-events:none;transition:transform .25s;}
.zs-toast.on{transform:translate(-50%,0)}
.zs-ball{position:fixed;z-index:57;left:50%;bottom:24%;pointer-events:none;display:grid;justify-items:center;gap:2px;animation:zsAuf 2.8s ease-out forwards;font-family:"Fredoka",system-ui,sans-serif}
.zs-ball span{font-size:64px;line-height:1.1;filter:drop-shadow(0 4px 0 rgba(8,10,28,.35))}
.zs-ball span.wort{font-size:24px;font-weight:700;background:#fff;color:#1b2140;border:3px solid #1b2140;border-radius:16px;padding:8px 14px;max-width:80vw}
.zs-ball b{font-size:15px;color:#fff;background:#1b2140;border-radius:9px;padding:2px 9px}
@keyframes zsAuf{0%{transform:translate(-50%,60px) scale(.3);opacity:0}14%{transform:translate(-50%,0) scale(1.15);opacity:1}22%{transform:translate(-50%,0) scale(1)}78%{opacity:1}100%{transform:translate(-50%,-130px);opacity:0}}
.zs-emo{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px}
.zs-emo .zs-b{font-size:27px;padding:2px;min-height:52px}
.zs-leiste{position:fixed;z-index:45;left:50%;transform:translateX(-50%);top:max(10px,env(safe-area-inset-top));background:#fffdf6;border:3px solid #1b2140;border-radius:16px;box-shadow:0 5px 0 rgba(8,10,28,.55);padding:8px 12px;font:600 15px/1.3 "Fredoka",system-ui,sans-serif;color:#1b2140;display:flex;gap:10px;align-items:center;width:max-content;max-width:94vw}
.zs-leiste[hidden]{display:none!important}
@media (max-width:420px){.zs-k{padding:14px;gap:11px}.zs-k h1{font-size:26px}.zs-emo{grid-template-columns:repeat(5,minmax(0,1fr))}}
@media (max-height:640px){.zs-t b{flex-basis:46px;font-size:28px}}
@media (prefers-reduced-motion:reduce){.zs-radar::after{animation:none}.zs-ball{animation-timing-function:step-end}}
`;
const EMOS = ['😂', '😢', '👍', '😡', '😱', '🥳', '😎', '🤔', '😴', '❤️', '💪', '🙈', '🍀', '🔥', '💩'];
const WORTE = ['Guter Zug!', 'Oh nein!', 'Glück gehabt!', 'Warte kurz!', 'Na warte!', 'Noch eine Runde?'];

window.Zusammen = function (o) {
  /* ---------- Vorgaben ----------
     spiel      Kurzname für die Verbindung und den gemerkten Raum
     titel      Name des Spiels in Texten
     min, max   wie viele Spieler
     plaetze    je Platz {n, c, bild()} oder weglassen, dann gibt es nur eine Liste
     folge      in welcher Reihenfolge Neue auf die Plätze gesetzt werden
     name()     Vorschlag für den Namen
     vorgabe()  Anfangswerte der Regeln (opt)
     regeln     [{k, titel, werte:[[wert, Text, Tooltip], ...] oder Funktion(raum)}], stellt der Gastgeber im Warteraum ein
                oder {k, titel, stufen:r => [von, bis], text(n), sprung} für eine Zahl mit Pfeilen
     erklaer    ein Satz auf dem Startbild
     vorStart(raum)  darf opt vor der ersten Runde ergänzen
     start(raum, neu)  Runde beginnt (neu) oder wird nach einer Pause fortgesetzt
     neues(raum)  log oder Kopf haben sich geändert
     stop()     das Spiel wurde verlassen
     fertig(raum)  true, wenn die Runde zu Ende ist (dann kein „Weiterspielen“ anbieten)
     verloren(eintrag)  ein eigener Eintrag ging bei gleichzeitigem Ziehen verloren
     ersatz     true: für Abwesende kann der Computer übernehmen
     post(m, platz)  freie Nachricht eines Mitspielers (siehe sende)               */
  const LS = 'zusammen-' + o.spiel, TOPIC = BASIS + o.spiel + '/v1/';
  let id = rid(10), R = null, name = '', code = '', suche = false, sucheT = 0, zuletzt = {}, war = {}, gestartet = 0, stupsT = 0, ov = null, schirm = '', toastT = 0, leiste = null, frisch = false, wach = null;

  /* ---------- Funk ---------- */
  const N = {
    c: [], topic: null, seen: new Set(), q: [], dec: new TextDecoder(), laedt: null,
    lade() { // die Funk-Bibliothek kommt erst, wenn sie gebraucht wird
      if (window.mqtt) return Promise.resolve();
      return this.laedt || (this.laedt = new Promise((ok, nein) => { const s = document.createElement('script'); s.src = new URL('mqtt.js', HIER).href; s.onload = ok; s.onerror = () => { this.laedt = null; s.remove(); nein(); }; document.head.appendChild(s); }));
    },
    async start() {
      if (this.c.length) return;
      try { await this.lade(); } catch (e) { setTimeout(() => this.start(), 4000); this.zeig(); return; }
      if (this.c.length) return;
      for (const url of BROKERS) {
        let c; try { c = mqtt.connect(url, { clientId: 'zs_' + rid(12), keepalive: 25, reconnectPeriod: 2500, connectTimeout: 9000, clean: true, protocolVersion: 4 }); } catch (e) { continue; }
        c.on('connect', () => { if (this.topic) c.subscribe(this.topic, { qos: 1 }, () => melde()); this.zeig(); });
        for (const e of ['close', 'offline']) c.on(e, () => this.zeig());
        c.on('error', () => {}); c.on('message', (t, b) => this.recv(t, b)); this.c.push(c);
      }
      this.zeig();
    },
    rein(k) { const t = TOPIC + k; if (this.topic === t) return; this.raus(); this.topic = t; for (const c of this.c) if (c.connected) c.subscribe(t, { qos: 1 }, () => melde()); },
    raus() { if (this.topic) for (const c of this.c) if (c.connected) c.unsubscribe(this.topic); this.topic = null; },
    send(m, qos) { if (!this.topic) return; m.von = id; m.mid = rid(9); const s = JSON.stringify(m); for (const c of this.c) if (c.connected) c.publish(this.topic, s, { qos: qos == null ? 1 : qos }); },
    recv(t, b) {
      if (t !== this.topic) return; let m; try { m = JSON.parse(this.dec.decode(b)); } catch (e) { return; }
      if (!m || m.von === id || !m.mid || this.seen.has(m.mid)) return;
      this.seen.add(m.mid); this.q.push(m.mid); if (this.q.length > 900) this.seen.delete(this.q.shift());
      try { post(m); } catch (e) { console.error(e); }
    },
    get n() { return this.c.filter(c => c.connected).length; },
    kick() { for (const c of this.c) if (!c.connected && !c.reconnecting) { try { c.reconnect(); } catch (e) {} } },
    zeig() { const e = ov && ov.querySelector('.zs-netz'); if (!e) return; const n = this.n; e.firstChild.className = n >= 2 || (n && BROKERS.length === 1) ? 'ok' : n ? 'halb' : ''; e.lastChild.textContent = n ? 'Online bereit' : 'Verbinde mit den Spiel-Servern …'; }
  };

  /* ---------- Raum ---------- */
  const platz = (i => R ? R.pl.findIndex(p => p && p.id === (i || id)) : -1);
  const da = i => i === id || Date.now() - (zuletzt[i] || 0) < 9500;
  const istChef = () => !!R && R.chef === id;
  // Wer für Computergegner zieht und Neue einlässt: der Gastgeber, ersatzweise der erste, der noch da ist
  function leiter() { if (!R) return null; if (da(R.chef) && R.pl.some(p => p && p.id === R.chef)) return R.chef; const p = R.pl.find(p => p && da(p.id)); return p ? p.id : null; }
  const groesser = (a, b) => JSON.stringify(b) > JSON.stringify(a) ? b : a;
  function vereine(a, b) {
    const ka = { ...a, log: 0 }, kb = { ...b, log: 0 };
    const kopf = b.ver > a.ver ? b : b.ver < a.ver ? a : groesser(ka, kb) === kb ? b : a, anderer = kopf === a ? b : a;
    const out = kopie(kopf);
    if (a.runde === b.runde) out.log = kopie(anderer.log.length > kopf.log.length ? anderer.log : anderer.log.length < kopf.log.length ? kopf.log : groesser(a.log, b.log));
    return out;
  }
  function merke() { try { if (R) localStorage.setItem(LS, JSON.stringify({ t: Date.now(), id, name, raum: R })); } catch (e) {} }
  function gemerkt() { try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); return s && s.raum && Array.isArray(s.raum.pl) && Array.isArray(s.raum.log) && Date.now() - s.t < 14 * 864e5 ? s : null; } catch (e) { return null; } }
  function vergiss() { try { localStorage.removeItem(LS); } catch (e) {} }
  const offen = an => { try { if (an) sessionStorage.setItem(LS + '-offen', R ? R.code : code); else sessionStorage.removeItem(LS + '-offen'); } catch (e) {} };
  let sendT = 0;
  function sendeRaum(gleich) { if (!R) return; clearTimeout(sendT); if (gleich) N.send({ t: 'raum', r: R }); else sendT = setTimeout(() => N.send({ t: 'raum', r: R }), 120); }
  function melde() { if (document.hidden && R && R.an) return; if (R) sendeRaum(true); else if (suche) N.send({ t: 'hallo', n: name }); }
  function aendere(fn) { fn(R); R.ver++; merke(); sendeRaum(true); nachAenderung(); }

  /* ---------- Schneller Kanal für Spiele, in denen sich alle gleichzeitig bewegen ----------
     Jedes Gerät schickt mehrmals je Sekunde seinen Zustand (darf verloren gehen) und dazu Ereignisse (gehen nie verloren: sie werden
     so oft mitgeschickt, bis der andere sie bestätigt hat). Der Weg ist WebRTC, also direkt von Gerät zu Gerät. Klappt das nicht,
     läuft dasselbe über die Funk-Server, nur etwas träger.
     kanal({hz, zustand(), empfang(platz, z, leitet), ereignis(platz, e, nachgeholt)}) gibt start(neu), stop(), takt(dt) und ereignis(e) zurück.
     fluechtig(e) darf true sagen, wenn ein Ereignis nur im Moment zählt und beim Neuladen nicht nachgeholt werden muss (Treffer, Schüsse). */
  let KA = null; const RTC = {};
  function kanal(k) {
    let an = false, run = 0, sid = '', q = 0, mein = [], alle = [], von = {}, T = 0, wartet = 0, bitte = 0, lid = null, amt = 0;
    const marken = () => { const m = { [id]: [sid, mein.length] }; for (const i in von) m[i] = [von[i].sid, von[i].n]; return m; };
    KA = {
      start(neu) { an = true; run = R.runde; sid = rid(5); q = 0; mein = []; alle = []; von = {}; T = 0; wartet = neu ? 0 : Date.now() + 7000; bitte = 0; lid = neu ? R.chef : null; amt = neu ? 1 : 0; rtcPflege(); },
      // Wer rechnet die gemeinsame Welt? Der Gastgeber, bis er weg ist. Dann übernimmt der Nächste und behält das Amt, auch wenn der alte zurückkommt.
      leitet() { if (!an || !R) return false; if (lid === id) return true; if (lid && da(lid)) return false; if (!lid && Date.now() < wartet) return false; const p = R.pl.find(p => p && da(p.id)); if (p && p.id === id) { lid = id; amt++; return true; } return false; },
      stop() { an = false; rtcZu(); },
      ereignis(e) { if (an) { mein.push(e); if (!k.fluechtig || !k.fluechtig(e)) alle.push([platz(), e]); T = Math.min(T, .02); } },
      takt(dt) {
        if (!an || !R) return; if (wartet && N.n && Date.now() < wartet && Date.now() > bitte) { bitte = Date.now() + 700; N.send({ t: 'voll?', r: run }); }
        T -= dt; if (T > 0) return; T = 1 / (k.hz || 10);
        const andere = R.pl.filter(p => p && p.id !== id && da(p.id)); if (!andere.length) return;
        const ab = Math.min(...andere.map(p => von[p.id] ? von[p.id].ack : 0)), d = { r: run, s: sid, q: ++q, z: k.zustand(), a: {}, l: [lid, amt] };
        for (const i in von) d.a[i] = [von[i].sid, von[i].n];
        if (mein.length > ab) d.e = [ab, mein.slice(ab, ab + 60)];
        schnell(d);
      },
      rein(i, d) {
        if (!an || d.r !== run) return; const pl = platz(i); if (pl < 0) return; let v = von[i];
        if (!v || v.sid !== d.s) v = von[i] = { sid: d.s, n: 0, ack: 0, q: 0 };
        const a = d.a && d.a[id]; if (a && a[0] === sid) v.ack = Math.max(v.ack, a[1]);
        if (d.l && d.l[0] && d.l[1] > amt) { lid = d.l[0]; amt = d.l[1]; }
        if (d.q > v.q) { v.q = d.q; k.empfang(pl, d.z, i === lid && d.l && d.l[1] === amt); }
        if (d.e && Date.now() > wartet) d.e[1].forEach((e, j) => { if (d.e[0] + j === v.n) { v.n++; if (!k.fluechtig || !k.fluechtig(e)) alle.push([pl, e]); k.ereignis(pl, e); } });
      },
      vollBitte(i, r) { const p = R && R.pl.find(p => p && p.id !== i && da(p.id)); if (an && r === run && p && p.id === id) N.send({ t: 'voll', an: i, r: run, e: alle, m: marken() }); },
      voll(m) { if (!an || m.r !== run || !wartet || Date.now() > wartet) return; wartet = 0; for (const [pl, e] of m.e) { alle.push([pl, e]); k.ereignis(pl, e, true); } for (const i in m.m) if (i !== id) von[i] = { sid: m.m[i][0], n: m.m[i][1], ack: 0, q: 0 }; }
    };
    return KA;
  }
  function schnell(d) {
    const m = { t: 'x', d, von: id, mid: rid(9) }, s = JSON.stringify(m); let funk = false;
    for (const p of R.pl) { if (!p || p.id === id || !da(p.id)) continue; const c = RTC[p.id]; if (c && c.dc && c.dc.readyState === 'open' && c.dc.bufferedAmount < 60000) { try { c.dc.send(s); continue; } catch (e) {} } funk = true; }
    if (funk && N.topic) for (const c of N.c) if (c.connected) c.publish(N.topic, s, { qos: 0 });
  }
  const eis = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  function rtcNeu(i) { rtcZu(i); const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }); return RTC[i] = { pc, dc: null, t: Date.now() }; }
  function rtcZu(i) { for (const k of i ? [i] : Object.keys(RTC)) if (RTC[k]) { try { RTC[k].pc.close(); } catch (e) {} delete RTC[k]; } }
  function rtcDc(c, dc) { c.dc = dc; dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m && m.t === 'x' && m.von !== id && !N.seen.has(m.mid)) { N.seen.add(m.mid); N.q.push(m.mid); if (N.q.length > 900) N.seen.delete(N.q.shift()); post(m); } }; }
  async function rtcPflege() { // einer von beiden macht das Angebot, damit sie sich nicht in die Quere kommen
    if (!KA || !R || !R.an || !window.RTCPeerConnection) return;
    for (const p of R.pl) { if (!p || p.id < id || p.id === id || !da(p.id)) continue; const c = RTC[p.id]; if (c && ((c.dc && c.dc.readyState === 'open') || Date.now() - c.t < 14000)) continue;
      try { const n = rtcNeu(p.id); rtcDc(n, n.pc.createDataChannel('s', { ordered: false, maxRetransmits: 0 })); await n.pc.setLocalDescription(await n.pc.createOffer()); await eis(n.pc); N.send({ t: 'rtc', an: p.id, s: n.pc.localDescription }); } catch (e) {} }
  }
  async function rtcPost(m) { if (!KA || !window.RTCPeerConnection || !m.s) return; try { if (m.s.type === 'offer') { const n = rtcNeu(m.von); n.pc.ondatachannel = e => rtcDc(n, e.channel); await n.pc.setRemoteDescription(m.s); await n.pc.setLocalDescription(await n.pc.createAnswer()); await eis(n.pc); N.send({ t: 'rtc', an: m.von, s: n.pc.localDescription }); } else if (RTC[m.von]) await RTC[m.von].pc.setRemoteDescription(m.s); } catch (e) {} }

  function post(m) {
    const kannte = da(m.von); zuletzt[m.von] = Date.now();
    if (m.t === 'x') { if (KA && R) KA.rein(m.von, m.d); if (!kannte) praesenz(); return; }
    if (m.t === 'hallo') hallo(m);
    else if (m.t === 'raum') raumDa(m.r, m.von);
    else if (m.t === 'nein' && m.an === id && suche) { abbruch(); hinweis('Das klappt gerade nicht', m.w === 'laeuft' ? 'In diesem Spiel wird schon gespielt, und dein Name ist nicht dabei. Wenn du gerade rausgeflogen bist, nimm genau denselben Namen wie vorher.' : 'In diesem Spiel sind schon alle Plätze besetzt.'); }
    else if (m.t === 'ende' && R && m.von === R.chef && !R.an) { const n = nameVon(m.von); abbruch(); vergiss(); hinweis('Spiel beendet', n + ' hat das Spiel wieder zugemacht.'); }
    else if (!R || platz(m.von) < 0) return;
    else if (m.t === 'tschuess') { zuletzt[m.von] = 0; war[m.von] = false; toast(nameVon(m.von) + ' hat das Spiel verlassen.'); if (!R.an && istChef()) aendere(r => { r.pl[r.pl.findIndex(p => p && p.id === m.von)] = null; }); if (o.neues && R.an) o.neues(R); }
    else if (m.t === 'rtc') { if (m.an === id) rtcPost(m); }
    else if (m.t === 'voll?') { if (KA) KA.vollBitte(m.von, m.r); }
    else if (m.t === 'voll') { if (KA && m.an === id) KA.voll(m); }
    else if (m.t === 'still') { zuletzt[m.von] = 0; praesenz(); return; }
    else if (m.t === 'platz') { if (istChef() && !R.an) setzUm(m.von, m.i | 0); }
    else if (m.t === 'emo') ball(String(m.e).slice(0, 24), nameVon(m.von));
    else if (m.t === 'stups') gestupst(m.von);
    else if (m.t === 'post' && o.post) o.post(m.d, platz(m.von), m.von);
    if (!kannte) praesenz();
  }
  const nameVon = i => { const p = R && R.pl.find(p => p && p.id === i); return p ? p.n : 'Dein Mitspieler'; };
  function hallo(m) {
    if (!R) return; const n = sauber(m.n) || 'Gast';
    if (platz(m.von) >= 0) { sendeRaum(); return; }
    if (leiter() !== id) return;
    // gleicher Name, aber das alte Gerät ist weg: derselbe Mensch kommt zurück
    const alt = R.pl.findIndex(p => p && p.id !== id && p.n.toLowerCase() === n.toLowerCase());
    if (alt >= 0 && !da(R.pl[alt].id)) { aendere(r => { if (r.chef === r.pl[alt].id) r.chef = m.von; r.pl[alt] = { id: m.von, n: r.pl[alt].n }; }); return; }
    if (R.an) { if (alt < 0) N.send({ t: 'nein', an: m.von, w: 'laeuft' }); return; }
    const frei = (o.folge || R.pl.map((p, i) => i)).find(i => !R.pl[i]); if (frei === undefined) { N.send({ t: 'nein', an: m.von, w: 'voll' }); return; }
    let nn = n; for (let k = 2; R.pl.some(p => p && p.n.toLowerCase() === nn.toLowerCase()); k++) nn = n.slice(0, 10) + ' ' + k;
    aendere(r => { r.pl[frei] = { id: m.von, n: nn }; }); toast(nn + ' ist da!'); ton('da'); vib([60, 40, 60]);
  }
  function raumDa(r, von) {
    if (!r || r.code !== code || !Array.isArray(r.pl) || !Array.isArray(r.log)) return;
    const drin = r.pl.some(p => p && p.id === id);
    if (!R) { if (!suche || !drin) return; }
    else if (!drin && r.ver > R.ver) { // ich wurde ausgetragen (Handy war lange aus): neu anklopfen
      R = null; gestartet = 0; suche = true; sucheT = Date.now(); zeigSuche(); melde(); return; }
    const alt = R; R = alt ? vereine(alt, r) : kopie(r); if (suche) { suche = false; offen(true); urlSauber(); ton('da'); }
    if (alt && alt.runde === R.runde && alt.log.length && alt.log.length === r.log.length && JSON.stringify(alt.log) !== JSON.stringify(R.log) && o.verloren) { const e = alt.log[alt.log.length - 1]; setTimeout(() => o.verloren(e), 0); }
    if (JSON.stringify(R) !== JSON.stringify(r)) sendeRaum();
    if (!alt || JSON.stringify(alt) !== JSON.stringify(R)) { merke(); nachAenderung(); }
    void von;
  }
  function nachAenderung() {
    if (!R) return;
    if (!R.an) { zeigRaum(); return; }
    if (gestartet !== R.runde) { const neu = gestartet > 0 || frisch; gestartet = R.runde; schliess(); wachbleiben(true); if (neu && R.chef === id && window.zaehle) window.zaehle(o.spiel); o.start(R, neu); if (neu) ton('los'); }
    else if (o.neues) o.neues(R);
    zeigErsatz();
  }

  /* ---------- Aufmachen, beitreten, verlassen ---------- */
  function neuesSpiel() {
    let s = ''; for (let i = 0; i < 5; i++) s += ABC[Math.random() * ABC.length | 0];
    raeume(); code = s; id = rid(10);
    const pl = Array(o.max).fill(null), p0 = o.wunschplatz ? Math.max(0, Math.min(o.max - 1, o.wunschplatz() | 0)) : 0; pl[p0] = { id, n: name };
    R = { v: 1, code: s, ver: 1, runde: 0, an: false, chef: id, pl, opt: o.vorgabe ? o.vorgabe() : {}, log: [] };
    N.start(); N.rein(s); offen(true); merke(); puls(); melde(); zeigRaum();
  }
  function beitreten(k) {
    const s = gemerkt(); raeume(); code = k; id = s && s.raum.code === k && s.name === name ? s.id : rid(10);
    suche = true; sucheT = Date.now(); N.start(); N.rein(k); puls(); zeigSuche(); melde();
  }
  function weiter(s) { // gemerkten Raum wieder öffnen, auch wenn gerade noch keiner da ist
    raeume(); id = s.id; name = s.name; code = s.raum.code; R = s.raum; N.start(); N.rein(code); offen(true); puls(); melde(); nachAenderung();
  }
  function raeume() { if (KA) KA.stop(); if (N.topic) N.raus(); R = null; suche = false; gestartet = 0; frisch = false; zuletzt = {}; war = {}; clearTimeout(sendT); }
  function abbruch() { const lief = gestartet; raeume(); offen(false); urlSauber(); wachbleiben(false); if (leiste) leiste.hidden = true; if (lief && o.stop) o.stop(); }
  function verlassen() {
    if (R) { const lobby = !R.an; N.send(lobby && istChef() ? { t: 'ende' } : { t: 'tschuess' }); if (lobby || (o.fertig && o.fertig(R))) vergiss(); }
    abbruch(); schliess();
  }
  function losgehts() {
    if (!istChef() || R.an || R.pl.filter(Boolean).length < o.min) return;
    aendere(r => { r.an = true; r.runde = 1; r.log = []; if (o.vorStart) o.vorStart(r); });
  }
  function revanche(fn) { if (!R) return; aendere(r => { if (fn) fn(r); r.runde++; r.log = []; for (const p of r.pl) if (p) delete p.ki; }); }
  function setzUm(wer, i) { if (i < 0 || i >= R.pl.length || R.pl[i]) return; const a = platz(wer); if (a < 0) return; aendere(r => { r.pl[i] = r.pl[a]; r.pl[a] = null; }); }
  function schreib(eintrag) { if (!R) return; R.log.push(eintrag); merke(); sendeRaum(true); }
  function urlSauber() { if (!params.has('code')) return; const u = new URL(location.href); u.searchParams.delete('code'); try { history.replaceState(null, '', u); } catch (e) {} }

  let pulsT = 0;
  function puls() {
    if (pulsT) return;
    pulsT = setInterval(() => {
      if (!R && !suche) return;
      melde();
      if (suche) { const s = (Date.now() - sucheT) / 1000, e = ov && ov.querySelector('#zsSuchInfo'); if (e && s > 8) e.textContent = N.n ? 'Noch keine Antwort. Ist das Spiel auf dem anderen Gerät offen, und stimmt der Code?' : 'Keine Verbindung zu den Spiel-Servern. Ist das Internet an?'; }
      if (R && !R.an && istChef()) { const weg = R.pl.filter(p => p && p.id !== id && Date.now() - (zuletzt[p.id] || 0) > 14000); if (weg.length) aendere(r => { r.pl = r.pl.map(p => p && weg.some(w => w.id === p.id) ? null : p); }); }
      praesenz(); rtcPflege();
    }, 3000);
  }
  function praesenz() {
    if (!R || !R.an) return; let neu = false;
    for (const p of R.pl) { if (!p || p.id === id) continue; const j = da(p.id); if (war[p.id] === undefined) { if (j || Date.now() - sucheT > 6000) { war[p.id] = j; neu = true; } continue; }
      if (war[p.id] !== j) { war[p.id] = j; neu = true; toast(j ? p.n + ' ist wieder da.' : p.n + ' hat gerade keine Verbindung.'); if (!j) p.wegSeit = 0; } }
    // Kommt jemand zurück, für den der Computer gespielt hat, übernimmt er wieder selbst
    if (leiter() === id && R.pl.some(p => p && p.ki && da(p.id))) aendere(r => { for (const p of r.pl) if (p && p.ki && da(p.id)) delete p.ki; });
    else if (neu && o.neues) o.neues(R);
    zeigErsatz();
  }
  function zeigErsatz() {
    if (!o.ersatz) return; const weg = R && R.an && !(o.fertig && o.fertig(R)) && leiter() === id ? R.pl.find(p => p && !p.ki && p.id !== id && war[p.id] === false && Date.now() - (zuletzt[p.id] || 0) > 15000) : null;
    if (!weg) { if (leiste) leiste.hidden = true; return; }
    if (!leiste) { leiste = document.createElement('div'); leiste.className = 'zs-leiste'; leiste.innerHTML = '<span></span><button class="zs-b" type="button">Computer übernimmt</button>'; document.body.appendChild(leiste); leiste.lastChild.addEventListener('click', () => { const i = leiste.dataset.id; if (R) aendere(r => { const p = r.pl.find(p => p && p.id === i); if (p) p.ki = true; }); leiste.hidden = true; }); }
    leiste.dataset.id = weg.id; leiste.firstChild.textContent = weg.n + ' ist weg.'; leiste.lastChild.dataset.tip = 'Der Computer spielt für ' + weg.n + ' weiter. Kommt ' + weg.n + ' zurück, geht es von selbst wieder normal weiter.'; leiste.hidden = false;
  }

  /* ---------- Oberfläche ---------- */
  function baue() {
    if (ov) return; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    ov = document.createElement('div'); ov.className = 'zs-ov'; ov.hidden = true; document.body.appendChild(ov);
    // Tastendrücke im Fenster sollen nicht im Spiel dahinter ankommen
    for (const e of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel']) ov.addEventListener(e, x => x.stopPropagation(), { passive: true });
  }
  function auf(s, html) { baue(); schirm = s; ov.innerHTML = '<div class="zs-k">' + html + '</div>'; ov.hidden = false; const t = document.querySelector('#tip'); if (t) t.classList.remove('show'); N.zeig(); }
  function schliess() { if (ov) ov.hidden = true; schirm = ''; }
  const klick = (s, fn) => { const e = ov.querySelector(s); if (e) e.addEventListener('click', () => { ton('klick'); fn(e); }); };
  const NETZ = '<div class="zs-netz" data-tip="Zeigt, ob dieses Gerät mit den Spiel-Servern verbunden ist. Grün heißt: Zusammen spielen geht."><i></i><span></span></div>';

  function oeffne(k) {
    baue(); if (!name) { const s = gemerkt(); name = sauber((o.name && o.name()) || (s && s.name) || ''); }
    N.start(); const s = gemerkt(), wieder = s && s.raum.an && !(o.fertig && o.fertig(s.raum)) ? s : null, mit = wieder ? s.raum.pl.filter(p => p && p.id !== s.id).map(p => p.n).join(', ') : '';
    const fest = NAMEN.some(n => n[0] === name);
    auf('start', `<h1>Zusammen spielen</h1><p>${esc(o.erklaer || 'Jeder spielt an seinem eigenen Gerät.')}</p>
      ${wieder && !k ? `<button type="button" class="zs-b go" id="zsWeiter" data-tip="Öffnet eure angefangene Partie genau da, wo ihr aufgehört habt.">Weiterspielen mit ${esc(mit)}<small>Code ${esc(s.raum.code)}</small></button>` : ''}
      <h3>Wer bist du?</h3>
      <div class="zs-wer">${NAMEN.map(([n, c]) => `<button type="button" class="zs-b${n === name ? ' on' : ''}" data-n="${n}" data-tip="An diesem Gerät spielt ${n}."><i style="background:${c}">${n[0]}</i>${n}</button>`).join('')}</div>
      <input class="zs-in" id="zsName" maxlength="12" autocomplete="off" placeholder="oder ein anderer Name" value="${fest ? '' : esc(name)}" data-tip="Hier kannst du einen anderen Namen eintippen.">
      ${k ? `<button type="button" class="zs-b go" id="zsRein" data-tip="Tritt dem Spiel mit dem Code ${esc(k)} bei.">Mitspielen<small>Code ${esc(k)}</small></button>` : `<div class="zs-2">
        <button type="button" class="zs-b go" id="zsNeu" data-tip="Macht ein neues Spiel auf. Du bekommst einen Code, den die anderen auf ihrem Gerät eingeben.">Neues Spiel<small>Code bekommen</small></button>
        <button type="button" class="zs-b go" id="zsCode" data-tip="Öffnet das Feld für den Code von einem anderen Gerät.">Beitreten<small>Code eingeben</small></button></div>`}
      ${NETZ}<button type="button" class="zs-b" id="zsZu" data-tip="Schließt dieses Fenster.">Zurück</button>`);
    const inp = ov.querySelector('#zsName'), alle = [...ov.querySelectorAll('.zs-wer .zs-b')];
    alle.forEach(b => b.addEventListener('click', () => { name = b.dataset.n; inp.value = ''; alle.forEach(x => x.classList.toggle('on', x === b)); ton('klick'); }));
    inp.addEventListener('input', () => { name = sauber(inp.value); alle.forEach(x => x.classList.toggle('on', x.dataset.n.toLowerCase() === name.toLowerCase())); });
    const mitName = fn => () => { if (!name) { toast('Tipp zuerst an, wer du bist.'); return; } fn(); };
    klick('#zsNeu', mitName(neuesSpiel)); klick('#zsCode', mitName(zeigCode)); klick('#zsRein', mitName(() => beitreten(k))); klick('#zsWeiter', () => weiter(gemerkt())); klick('#zsZu', () => { urlSauber(); schliess(); });
  }
  function zeigCode() {
    auf('code', `<h1>Beitreten</h1><p>Gib den Code ein, der auf dem anderen Gerät steht.</p>
      <input class="zs-in zs-code" id="zsK" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Spiel-Code">
      <div class="zs-2"><button type="button" class="zs-b" id="zsZ" data-tip="Zurück zur Namenswahl.">Zurück</button><button type="button" class="zs-b go" id="zsL" data-tip="Verbindet dich mit dem Spiel zu diesem Code.">Los!</button></div>${NETZ}`);
    const i = ov.querySelector('#zsK'), los = () => { const k = i.value.trim().toUpperCase(); if (k.length !== 5) { toast('Der Code hat fünf Zeichen.'); return; } beitreten(k); };
    i.addEventListener('input', () => { i.value = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); }); i.addEventListener('keydown', e => { if (e.key === 'Enter') los(); });
    klick('#zsZ', () => oeffne()); klick('#zsL', los); setTimeout(() => i.focus(), 50);
  }
  function zeigSuche() {
    auf('suche', `<h1>Suche Spiel ${esc(code)} …</h1><div class="zs-radar"></div><p id="zsSuchInfo" style="text-align:center">Einen Moment, das dauert nur ein paar Sekunden.</p>${NETZ}<button type="button" class="zs-b" id="zsZ" data-tip="Bricht die Suche ab.">Abbrechen</button>`);
    klick('#zsZ', () => { abbruch(); oeffne(); });
  }
  function zeigRaum() {
    if (!R || R.an) return; frisch = true; const chef = istChef(), n = R.pl.filter(Boolean).length, sig = JSON.stringify([R.pl, R.opt, R.chef, id]); if (schirm === 'raum' && ov.dataset.sig === sig) return;
    const oben = ov && schirm === 'raum' ? ov.scrollTop : 0, chefN = nameVon(R.chef);
    const pl = R.pl.map((p, i) => { const q = o.plaetze && o.plaetze[i] || {}, bild = q.bild && q.bild(), c = p && !o.plaetze ? farbe(p.n) : q.c || '#9aa3c8';
      if (!p && !o.plaetze && i >= o.max) return '';
      const b = `<span class="bild" style="background-color:${q.l || c};${bild ? `background-image:url(${bild})` : ''}">${bild ? '' : p ? esc(p.n[0]) : '?'}</span>`;
      return `<button type="button" class="zs-b zs-pl${p ? '' : ' frei'}" data-i="${i}" style="border-left-color:${c}" ${p || !o.plaetze ? 'disabled' : ''} data-tip="${p ? esc(p.n) + ' spielt hier.' : 'Setz dich auf diesen Platz.'}" ${p ? 'data-da="1"' : ''}>${b}<span><b>${p ? esc(p.n) + (p.id === id ? ' (du)' : '') : 'Noch frei'}</b><small>${esc(q.n || (p && p.id === R.chef ? 'Gastgeber' : p ? 'spielt mit' : 'wartet auf Mitspieler'))}</small></span></button>`; }).join('');
    const stufe = r => { const [a, b] = r.stufen(R), w = Math.max(a, Math.min(b, R.opt[r.k] | 0)), sp = r.sprung || 0, k = (d, t, tip) => `<button type="button" data-w="${Math.max(a, Math.min(b, w + d))}" ${chef && (d < 0 ? w > a : w < b) ? '' : 'disabled'} data-tip="${tip}">${t}</button>`;
      return `<h3>${esc(r.titel)}</h3><div class="zs-seg zs-st" data-k="${r.k}">${sp ? k(-sp, '«', 'Springt ' + sp + ' zurück.') : ''}${k(-1, '‹', 'Eins zurück.')}<span>${esc(r.text(w, R))}</span>${k(1, '›', 'Eins weiter.')}${sp ? k(sp, '»', 'Springt ' + sp + ' weiter.') : ''}</div>`; };
    const regeln = (o.regeln || []).filter(r => !r.wenn || r.wenn(R)).map(r => r.stufen ? stufe(r) : `<h3>${esc(r.titel)}</h3><div class="zs-seg" data-k="${r.k}">${(typeof r.werte === 'function' ? r.werte(R) : r.werte).map(([w, t, tip]) => `<button type="button" data-w="${esc(JSON.stringify(w))}" class="${JSON.stringify(R.opt[r.k]) === JSON.stringify(w) ? 'on' : ''}" ${chef ? '' : 'disabled'} data-tip="${esc(tip)}">${esc(t)}</button>`).join('')}</div>`).join('');
    auf('raum', `${chef ? `<h1>Dein Spiel-Code</h1><div class="zs-t">${[...R.code].map(c => `<b>${c}</b>`).join('')}</div><p>${n < o.min ? 'Auf dem anderen Gerät: <b>' + esc(o.titel) + '</b> öffnen, <b>Zusammen spielen</b>, <b>Beitreten</b> und diesen Code eingeben.' : 'Alle da? Dann kann es losgehen.' + (n < o.max ? ' Weitere Mitspieler können noch dazukommen.' : '')}</p>` : `<h1>Du bist dabei!</h1><p>${esc(chefN)} startet gleich das Spiel. Code <b>${esc(R.code)}</b></p>`}
      <div class="zs-p">${pl}</div>${o.plaetze && R.pl.includes(null) ? '<small>Tipp einen freien Platz an, wenn du woanders sitzen willst.</small>' : ''}
      ${regeln}
      ${chef ? `<button type="button" class="zs-b go" id="zsStart" ${n < o.min ? 'disabled' : ''} data-tip="Startet das Spiel für alle, die oben stehen.">${n < o.min ? 'Warte auf Mitspieler …' : 'Losspielen!'}</button>` : ''}
      <div class="zs-2"><button type="button" class="zs-b" id="zsZ" data-tip="${chef ? 'Macht das Spiel wieder zu.' : 'Verlässt das Spiel wieder.'}">${chef ? 'Abbrechen' : 'Verlassen'}</button><button type="button" class="zs-b" id="zsT" data-tip="Öffnet das Teilen-Menü, damit du den Link zum Spiel per Nachricht schicken kannst.">Link schicken</button></div>${NETZ}`);
    ov.dataset.sig = sig; ov.scrollTop = oben;
    ov.querySelectorAll('.zs-pl').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.i; if (istChef()) setzUm(id, i); else N.send({ t: 'platz', i }); }));
    ov.querySelectorAll('.zs-seg button').forEach(b => b.addEventListener('click', () => { if (istChef()) aendere(r => { r.opt[b.parentNode.dataset.k] = JSON.parse(b.dataset.w); }); }));
    klick('#zsStart', losgehts); klick('#zsZ', () => { verlassen(); oeffne(); }); klick('#zsT', teilen);
  }
  async function teilen() {
    const url = location.origin + location.pathname + '?code=' + R.code, text = `Spiel mit mir ${o.titel}! Code: ${R.code}`;
    try { if (navigator.share) { await navigator.share({ title: o.titel, text, url }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast('Link kopiert. Jetzt in eine Nachricht einfügen.'); } catch (e) { toast('Code: ' + R.code); }
  }
  function hinweis(t, p) { auf('hinweis', `<h1>${esc(t)}</h1><p>${esc(p)}</p><button type="button" class="zs-b go" id="zsZ" data-tip="Schließt den Hinweis.">Okay</button>`); klick('#zsZ', () => oeffne()); }
  function frage(t, p, ja, nein, fn, sonst) { auf('frage', `<h1>${esc(t)}</h1><p>${esc(p)}</p><div class="zs-2"><button type="button" class="zs-b" id="zsN" data-tip="${esc(nein[1])}">${esc(nein[0])}</button><button type="button" class="zs-b go" id="zsJ" data-tip="${esc(ja[1])}">${esc(ja[0])}</button></div>`); klick('#zsN', () => { schliess(); if (sonst) sonst(); }); klick('#zsJ', () => { schliess(); fn(); }); }
  function fragVerlassen() { frage('Spiel verlassen?', 'Die Partie bleibt gemerkt. Über „Zusammen spielen“ kommst du später wieder hinein, wenn dein Mitspieler das Spiel auch offen hat.', ['Verlassen', 'Verlässt die gemeinsame Partie.'], ['Weiterspielen', 'Schließt diese Frage, du spielst weiter.'], verlassen); }

  // Kleine runde Knöpfe in der oberen Ecke des Spielfelds, zum Beispiel für Smileys. liste: [{t, tip, fn}]
  function ecke(feld, liste) { baue(); const d = document.createElement('div'); d.className = 'zs-ecke'; d.hidden = true; for (const k of liste) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = k.t; b.dataset.tip = k.tip; b.setAttribute('aria-label', k.tip); b.addEventListener('pointerdown', e => e.stopPropagation()); b.addEventListener('click', () => k.fn(b)); d.appendChild(b); k.b = b; } feld.appendChild(d); return d; }

  /* ---------- Smileys, Stupsen, Töne ---------- */
  function smileys() {
    if (!R) return;
    auf('emo', `<h1>Was willst du schicken?</h1><div class="zs-emo">${EMOS.map(e => `<button type="button" class="zs-b" data-e="${e}" data-tip="Schickt ${e} an alle Mitspieler.">${e}</button>`).join('')}</div><div class="zs-2">${(o.worte || WORTE).map(e => `<button type="button" class="zs-b" data-e="${esc(e)}" data-tip="Schickt „${esc(e)}“ an alle Mitspieler.">${esc(e)}</button>`).join('')}</div><div class="zs-2"><button type="button" class="zs-b" id="zsZ" data-tip="Schließt die Auswahl, ohne etwas zu schicken.">Schließen</button><button type="button" class="zs-b go" id="zsS" data-tip="Die anderen Geräte klingeln und vibrieren kurz.">⏰ Stupsen</button></div>`);
    ov.querySelectorAll('[data-e]').forEach(b => b.addEventListener('click', () => { N.send({ t: 'emo', e: b.dataset.e }); schliess(); ball(b.dataset.e, 'Du'); }));
    klick('#zsZ', schliess); klick('#zsS', () => { schliess(); if (Date.now() - stupsT < 4000) return; stupsT = Date.now(); N.send({ t: 'stups' }); toast('Angestupst!'); });
  }
  function ball(e, wer) { baue(); const d = document.createElement('div'), wort = /[a-zäöü]/i.test(e); d.className = 'zs-ball'; d.innerHTML = `<span class="${wort ? 'wort' : ''}">${esc(e)}</span><b>${esc(wer)}</b>`; d.style.marginLeft = (Math.random() * 60 - 30) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 2900); ton('plopp'); }
  function gestupst(von) { ball('⏰', nameVon(von) + ' stupst dich an!'); ton('stups'); vib([120, 60, 120, 60, 200]); }
  function toast(t) { baue(); let e = document.querySelector('.zs-toast'); if (!e) { e = document.createElement('div'); e.className = 'zs-toast'; document.body.appendChild(e); void e.offsetWidth; } e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2800); }
  let ac = null;
  function ton(k) {
    if (o.tonAn && !o.tonAn()) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { return; }
    const p = (f, d, w, v, ty) => { const a = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (w || 0); a.type = ty || 'triangle'; a.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .12, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d); a.connect(g); g.connect(ac.destination); a.start(t); a.stop(t + d + .05); };
    if (k === 'klick') p(500, .06, 0, .05); else if (k === 'plopp') { p(880, .1); p(1320, .12, .07); } else if (k === 'da') [523, 659, 784].forEach((f, i) => p(f, .18, i * .09)); else if (k === 'los') [523, 784, 1047].forEach((f, i) => p(f, .2, i * .1)); else if (k === 'stups') for (let i = 0; i < 6; i++) p(i % 2 ? 1175 : 988, .09, i * .1, .14, 'square');
    else if (k === 'dran') { p(660, .14); p(990, .2, .12); }
  }
  async function wachbleiben(an) { try { if (an) { if (!wach && navigator.wakeLock) { wach = await navigator.wakeLock.request('screen'); wach.addEventListener('release', () => { wach = null; }); } } else if (wach) { await wach.release(); wach = null; } } catch (e) { wach = null; } }

  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (R && R.an) N.send({ t: 'still' }); return; } N.kick(); melde(); if (R && R.an) wachbleiben(true); });
  window.addEventListener('online', () => N.kick());

  // Beim Laden: nach einem Neuladen gleich wieder ins laufende Spiel, bei einem geschickten Link direkt zum Mitspielen
  function boot() {
    let lief = null; try { lief = sessionStorage.getItem(LS + '-offen'); } catch (e) {}
    const s = gemerkt(), k = (params.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s && lief && s.raum.code === lief) weiter(s); else if (k.length === 5) oeffne(k);
  }
  return { oeffne, boot, verlassen, fragVerlassen, frage, revanche, schreib, smileys, toast, ton, schliess, aendere,
    raum: () => R, aktiv: () => !!R || suche, spielt: () => !!R && R.an, ich: () => platz(), id: () => id, da: i => { const p = R && R.pl[i]; return !!p && da(p.id); }, bin: () => leiter() === id, name: i => { const p = R && R.pl[i]; return p ? p.n : ''; }, chef: istChef,
    sende: (d, qos) => N.send({ t: 'post', d }, qos == null ? 0 : qos), offen: () => !!ov && !ov.hidden, farbe, ecke, kanal, direkt: () => Object.values(RTC).filter(c => c.dc && c.dc.readyState === 'open').length };
};
})();
