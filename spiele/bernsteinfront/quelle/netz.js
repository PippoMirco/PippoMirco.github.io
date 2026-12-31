/* =====================================================================
   Verbindung zwischen den Rechnern.

   Zum Finden dienen zwei öffentliche Funk-Server gleichzeitig (MQTT, wie bei
   den anderen Spielen hier). Darüber handeln je zwei Rechner eine direkte
   Leitung aus (WebRTC). Klappt die nicht, läuft das Spiel einfach weiter über
   die Funk-Server, nur mit etwas mehr Verzögerung.

   Raum:  { code, v, ver, chef, an, plaetze: [Platz], opt }
   Platz: { art: 'mensch'|'ki'|'offen'|'zu', id, n, stufe, frak, farbe, team, ok }
   Der Gastgeber bestimmt, was im Raum steht. Gäste schicken nur Wünsche.
   ===================================================================== */
import { FARBEN } from './regeln.js';

const P = new URLSearchParams(location.search), BROKER = P.get('broker') ? P.get('broker').split(',') : ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
const TOPIC = 'pippomirco-spiele/bernsteinfront/v1/'; export const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rid = n => { let s = ''; for (let i = 0; i < n; i++) s += 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]; return s; };
const jetzt = () => performance.now(), b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, vb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const druecke = async t => b64(new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()));
const entpacke = async t => new Response(new Blob([vb64(t)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
export const sauber = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 14);

export class Netz {
  constructor(version) { this.v = version; this.id = rid(10); this.c = []; this.topic = null; this.seen = new Set(); this.sl = []; this.rtc = {}; this.zul = {}; this.rtt = {}; this.auf = {}; this.fern = []; this.raum = null; this.name = ''; this.T = null; this.teile = {}; this.zeiten = []; this.ohneDirekt = P.get('direkt') === '0'; addEventListener('pagehide', () => { if (this.raum) this.send({ t: 'weg' }); }); }
  melde(k, ...a) { const f = this.auf[k]; if (f) f(...a); }

  /* ---------- Funk ---------- */
  lade() { if (window.mqtt) return Promise.resolve(); return this.laedt || (this.laedt = new Promise((ok, nein) => { const s = document.createElement('script'); s.src = new URL('../gemeinsam/mqtt.js', location.href).href; s.onload = ok; s.onerror = () => { this.laedt = null; s.remove(); nein(new Error('Funk-Bibliothek fehlt')); }; document.head.appendChild(s); })); }
  async start() {
    if (this.c.length || this.startet) return; this.startet = 1; try { await this.lade(); } catch { this.startet = 0; setTimeout(() => this.start(), 4000); this.melde('status'); return; }
    for (const url of BROKER) { let c; try { c = window.mqtt.connect(url, { clientId: 'bf_' + rid(12), keepalive: 25, reconnectPeriod: 2500, connectTimeout: 9000, clean: true, protocolVersion: 4 }); } catch { continue; } c.on('connect', () => { if (this.topic) c.subscribe(this.topic, { qos: 1 }, () => this.verbunden()); this.melde('status'); }); for (const e of ['close', 'offline']) c.on(e, () => this.melde('status')); c.on('error', () => { }); c.on('message', (t, b) => { if (t === this.topic) this.empfang(new TextDecoder().decode(b), 0); }); this.c.push(c); }
    this.uhr = setInterval(() => this.schlag(), 1000); this.melde('status');
  }
  get funk() { return this.c.filter(c => c.connected).length; }
  verbunden() { if (this.sucht) this.send({ t: 'hallo', n: this.name, v: this.v }); else if (this.raum && this.istChef) this.send({ t: 'raum', r: this.raum }); else if (this.raum) this.send({ t: 'da' }); }
  betritt(code) { const t = TOPIC + code; if (this.topic === t) return; this.verlasseTopic(); this.topic = t; this.code = code; for (const c of this.c) if (c.connected) c.subscribe(t, { qos: 1 }, () => this.verbunden()); }
  verlasseTopic() { if (this.topic) for (const c of this.c) if (c.connected) c.unsubscribe(this.topic); this.topic = null; }
  /* m an alle oder nur an einen. Direkte Leitung zuerst, sonst Funk. An alle geht beides, Doppeltes fällt beim Empfang weg */
  send(m, an) { m.von = this.id; m.mid = rid(9); if (an) { m.an = an; if (this.direkt(an, m)) return; } else for (const p of this.partner()) this.direkt(p, m); this.funke(m, m.t === 'z' || m.t === 'pi' || m.t === 'po' ? 0 : 1); }
  /* Wahr, wenn die Nachricht sicher ankommt. Hört man von drüben nichts, bleibt es falsch und der Funk hilft mit */
  direkt(an, m) { const r = this.rtc[an]; if (!r || !r.dc || r.dc.readyState !== 'open' || r.dc.bufferedAmount > 4e5) return false; try { r.dc.send(JSON.stringify(m)); } catch { return false; } return jetzt() - r.hoer < 1800; }
  funke(m, qos) { if (!this.topic) return; const s = JSON.stringify(m); for (const c of this.c) if (c.connected) c.publish(this.topic, s, { qos }); }
  empfang(s, direkt) { let m; try { m = JSON.parse(s); } catch { return; } if (!m || m.von === this.id || !m.mid || (m.an && m.an !== this.id) || this.seen.has(m.mid)) return; this.seen.add(m.mid); this.sl.push(m.mid); if (this.sl.length > 1200) this.seen.delete(this.sl.shift()); this.zul[m.von] = jetzt(); try { this.post(m, direkt); } catch (e) { console.error(e); } }
  da(id, s = 9) { return id === this.id || jetzt() - (this.zul[id] ?? -1e9) < s * 1000; }

  /* ---------- Raum ---------- */
  get istChef() { return !!this.raum && this.raum.chef === this.id; }
  get platz() { return this.raum ? this.raum.plaetze.findIndex(p => p.id === this.id) : -1; }
  menschen() { return this.raum ? this.raum.plaetze.filter(p => p.art === 'mensch') : []; }
  andere() { return this.menschen().filter(p => p.id !== this.id); }
  eroeffne(name, raum) { this.name = sauber(name) || 'Gastgeber'; let c = ''; for (let i = 0; i < 5; i++) c += ABC[Math.random() * ABC.length | 0]; this.sucht = false; this.raum = { ...raum, code: c, v: this.v, ver: 1, chef: this.id, an: 0 }; this.raum.plaetze[0] = { ...this.raum.plaetze[0], art: 'mensch', id: this.id, n: this.name, ok: 1 }; this.start(); this.betritt(c); this.melde('raum'); return c; }
  tritt(code, name) { this.name = sauber(name) || 'Gast'; this.raum = null; this.sucht = true; this.seit = jetzt(); this.start(); this.betritt(code); this.verbunden(); }
  /* nur der Gastgeber ändert den Raum */
  aendere(fn) { if (!this.istChef) return; if (fn) fn(this.raum); this.raum.ver++; this.send({ t: 'raum', r: this.raum }); this.melde('raum'); }
  wunsch(w) { if (this.istChef) { this.erfuelle(this.id, w); } else this.send({ t: 'wunsch', w }); }
  erfuelle(id, w) { this.aendere(r => { const p = r.plaetze.find(p => p.id === id); if (!p || r.an) return; if (w.frak !== undefined) p.frak = w.frak | 0; if (w.team !== undefined) p.team = Math.max(0, Math.min(3, w.team | 0)); if (w.ok !== undefined) p.ok = w.ok ? 1 : 0; if (w.farbe !== undefined && FARBEN[w.farbe]) { const q = r.plaetze.find(q => q !== p && q.farbe === w.farbe && (q.art === 'mensch' || q.art === 'ki')); if (!q || q.art === 'ki') { if (q) q.farbe = p.farbe; p.farbe = w.farbe; } } }); }
  /* Partie zu Ende, zurück in den Raum. Der Gastgeber macht ihn für alle wieder auf */
  partieVorbei() { const weg = (this.ids || []).filter((id, p) => id && this.fern[p]); this.T = null; this.fragen = null; this.losMeldung = null; if (!this.raum) return; if (this.istChef) { this.ids = null; this.aendere(r => { r.an = 0; for (const p of r.plaetze) if (p.art === 'mensch') { if (weg.includes(p.id)) { p.art = 'offen'; p.id = null; p.n = ''; p.ok = 0; } else p.ok = p.id === r.chef ? 1 : 0; } }); } else { this.ids = null; if (!this.da(this.raum.chef, 25)) { this.schluss(true); } else this.send({ t: 'da' }); } }
  schluss(leise) { if (this.raum && !leise) this.send({ t: 'weg' }); this.sucht = false; this.raum = null; this.T = null; this.ids = null; for (const i in this.rtc) this.rtcZu(i); setTimeout(() => { if (!this.raum && !this.sucht) this.verlasseTopic(); }, 400); }
  chat(x) { x = String(x).slice(0, 160); if (!x.trim()) return; this.send({ t: 'chat', n: this.name, x }); this.melde('chat', this.name, x, this.id); }

  post(m) {
    const r = this.raum; switch (m.t) {
      case 'hallo': if (!this.istChef) return; if (m.v !== this.v) { this.send({ t: 'nein', g: 'version' }, m.von); return; } if (r.an) { const i = this.ids ? this.ids.indexOf(m.von) : -1; if (i < 0 && !this.ids?.length) this.send({ t: 'nein', g: 'laeuft' }, m.von); else if (i < 0) this.send({ t: 'nein', g: 'laeuft' }, m.von); return; } if (r.plaetze.some(p => p.id === m.von)) { this.send({ t: 'raum', r }); return; } { let i = r.plaetze.findIndex(p => p.art === 'offen'); if (i < 0) i = r.plaetze.findIndex(p => p.art === 'ki'); if (i < 0) { this.send({ t: 'nein', g: 'voll' }, m.von); return; } this.aendere(r => { r.plaetze[i] = { ...r.plaetze[i], art: 'mensch', id: m.von, n: sauber(m.n) || 'Gast', ok: 0 }; }); this.melde('kommt', sauber(m.n)); } break;
      case 'nein': if (this.sucht) { this.sucht = false; this.melde('nein', m.g); } break;
      case 'raum': if (this.istChef || (r && m.r.ver < r.ver) || (r && m.von !== r.chef)) return; if (this.sucht || r) { const drin = m.r.plaetze.some(p => p.id === this.id); if (!drin) { if (r && !this.ids) { this.schluss(true); this.melde('nein', 'raus'); } return; } this.sucht = false; this.raum = m.r; this.melde('raum'); this.rtcPflege(); } break;
      case 'wunsch': if (this.istChef) this.erfuelle(m.von, m.w || {}); break;
      case 'weg': if (!r) return; if (this.T) { this.gegangen(m.von); return; } if (m.von === r.chef) { this.schluss(true); this.melde('nein', 'zu'); } else if (this.istChef) { const p = r.plaetze.find(p => p.id === m.von); if (p) { this.melde('geht', p.n); this.raeume(m.von); } } this.rtcZu(m.von); break;
      case 'chat': if (r && r.plaetze.some(p => p.id === m.von) || this.ids?.includes(m.von)) this.melde('chat', sauber(m.n), String(m.x).slice(0, 160), m.von); break;
      case 'los': if (r && m.von === r.chef && m.runde !== this.zuletztLos && Array.isArray(m.ids) && m.ids.includes(this.id)) { this.zuletztLos = m.runde; this.ids = m.ids; r.an = 1; this.melde('los', m.cfg, m.ids, m.runde); } break;
      case 'geladen': if (this.losMeldung && this.ids) this.losOffen.delete(m.von); break;
      case 'da': break; case 'pi': this.send({ t: 'po', z: m.z }, m.von); if (this.T && m.r === this.runde && m.w) this.fremdeWelt(m); break; case 'po': { const d = jetzt() - m.z; this.rtt[m.von] = this.rtt[m.von] === undefined ? d : this.rtt[m.von] * .7 + d * .3; break; }
      case 'rtc': this.rtcPost(m); break;
      default: this.spielPost(m);
    }
  }
  raeume(id) { this.aendere(r => { const p = r.plaetze.find(p => p.id === id); if (p) { p.art = 'offen'; p.id = null; p.n = ''; p.ok = 0; } }); }
  /* Bei verdecktem Fenster bremst der Browser die Uhr, dann klopft hier zusätzlich haupt.js an */
  schlag() { if (!this.uhr || jetzt() - (this.zuletzt ?? -1e9) < 900) return; this.zuletzt = jetzt(); this.puls(); }
  /* jede Sekunde: Lebenszeichen, Leitungen pflegen, Verschwundene aufräumen */
  puls() { this.n = (this.n || 0) + 1; for (const c of this.c) if (!c.connected && !c.reconnecting) { try { c.reconnect(); } catch { } } if (this.sucht) { if (this.n % 2 === 0) this.verbunden(); if (jetzt() - this.seit > 14000 && this.funk) { this.sucht = false; this.melde('nein', 'leer'); } return; } if (!this.raum) return; if (!this.T && this.n % 3 === 0) this.send(this.istChef ? { t: 'raum', r: this.raum } : { t: 'da' }); if (this.n % 2 === 0) for (const p of this.partner()) this.send({ t: 'pi', z: jetzt(), ...this.lage(p) }, p); this.rtcPflege(); if (!this.T && this.istChef) for (const p of this.andere()) if (!this.da(p.id, 20)) { this.melde('geht', p.n); this.raeume(p.id); } if (!this.T && !this.istChef && !this.da(this.raum.chef, 25)) { this.schluss(true); this.melde('nein', 'zu'); } if (this.T) this.spielPuls(); this.melde('status'); }
  partner() { return this.ids ? this.ids.filter(i => i && i !== this.id) : this.andere().map(p => p.id); }
  istDirekt(id, s = 6) { const r = this.rtc[id]; return !!(r && r.dc && r.dc.readyState === 'open' && jetzt() - r.hoer < s * 1000); }

  /* ---------- direkte Leitungen ---------- */
  rtcNeu(i) { this.rtcZu(i); const pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] }), r = this.rtc[i] = { pc, dc: null, t: jetzt() }; pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' && this.rtc[i] === r) { this.rtcZu(i); this.melde('status'); } }; return r; }
  rtcZu(i) { const r = this.rtc[i]; if (r) { try { r.pc.close(); } catch { } delete this.rtc[i]; } }
  rtcDc(r, dc) { r.dc = dc; r.hoer = jetzt(); dc.onopen = () => { r.hoer = jetzt(); this.melde('status'); this.zuegeRaus(true); }; dc.onclose = () => this.melde('status'); dc.onmessage = e => { r.hoer = jetzt(); this.empfang(e.data, 1); }; }
  eis(pc) { return new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); }
  async rtcPflege() { if (!window.RTCPeerConnection || this.ohneDirekt) return; for (const i of this.partner()) { if (i < this.id || !this.da(i)) continue; const r = this.rtc[i]; if (r && (this.istDirekt(i) || jetzt() - r.t < 14000)) continue; const n = this.rtcNeu(i); try { this.rtcDc(n, n.pc.createDataChannel('spiel')); await n.pc.setLocalDescription(await n.pc.createOffer()); await this.eis(n.pc); if (this.rtc[i] === n) this.funke({ t: 'rtc', an: i, von: this.id, mid: rid(9), d: n.pc.localDescription }, 1); } catch { this.rtcZu(i); } } }
  async rtcPost(m) { if (!window.RTCPeerConnection || this.ohneDirekt || !m.d) return; try { if (m.d.type === 'offer') { const r = this.rtcNeu(m.von); r.pc.ondatachannel = e => this.rtcDc(r, e.channel); await r.pc.setRemoteDescription(m.d); await r.pc.setLocalDescription(await r.pc.createAnswer()); await this.eis(r.pc); if (this.rtc[m.von] === r) this.funke({ t: 'rtc', an: m.von, von: this.id, mid: rid(9), d: r.pc.localDescription }, 1); } else { const r = this.rtc[m.von]; if (r && r.pc.signalingState === 'have-local-offer') await r.pc.setRemoteDescription(m.d); } } catch { this.rtcZu(m.von); } }

  /* =====================================================================
     Während der Partie. ids[p] ist die Kennung des Menschen auf Spielplatz p,
     bei Computern null.
     ===================================================================== */
  los(cfg, ids, runde) { this.ids = ids; this.raum.an = 1; this.raum.ver++; this.send({ t: 'raum', r: this.raum }); this.losMeldung = { t: 'los', cfg, ids, runde }; this.losOffen = new Set(ids.filter(i => i && i !== this.id)); this.send({ ...this.losMeldung }); }
  spiele(takt, runde) { this.T = takt; this.runde = runde; this.ich = takt.ich; this.ack = this.ids.map(() => -1); this.raus_ = this.ids.map(() => -1); this.wann = this.ids.map(() => 0); this.vorrat = []; this.fremd = new Map(); this.meineSummen = []; this.fragen = null; this.fern = this.ids.map((_, p) => p !== this.ich && takt.weg(p)); this.ohne = []; this.wo = []; this.heim = -1e9; this.wd = null; this.abgl = 0; this.send({ t: 'geladen' }); }
  /* Wer gerade entscheidet, wenn einer fehlt: der erste Mensch, der noch da ist */
  leiter() { for (let p = 0; p < this.ids.length; p++) if (this.ids[p] && !this.fern[p] && (p === this.ich || this.da(this.ids[p], 6)) && !this.T.abwesend(p, this.T.zug)) return p; return this.ich; }
  /* eigene Züge an alle, die sie noch nicht bestätigt haben */
  zuegeRaus(alles) {
    const T = this.T; if (!T || this.ich < 0) return; const j = jetzt(); for (let p = 0; p < this.ids.length; p++) {
      const i = this.ids[p]; if (!i || p === this.ich) continue; if (this.fern[p]) continue; const dir = this.istDirekt(i, 1.8), nochmal = alles || !dir || j - this.wann[p] > 500, ab = nochmal ? this.ack[p] + 1 : Math.max(this.ack[p], this.raus_[p]) + 1, bis = Math.min(T.bis[this.ich], ab + 90); const l = []; for (let z = ab; z <= bis; z++) l.push(T.buch[this.ich][z] || []); if (!l.length && !nochmal) continue; if (nochmal) this.wann[p] = j; this.raus_[p] = Math.max(this.raus_[p], bis);
      this.send({ t: 'z', r: this.runde, v: ab, l, a: T.bis[p], m: T.bis[p] - T.zug, zg: T.zug, s: this.meineSummen }, i);
    }
  }
  summe(z, s) { this.meineSummen.push([z, s]); if (this.meineSummen.length > 3) this.meineSummen.shift(); this.vergleiche(z); }
  vergleiche(z) { const T = this.T, m = T.summen.get(z), f = this.fremd.get(z); if (m === undefined || !f) return; const l = this.leiter(); if (l !== this.ich && f[l] !== undefined && f[l] !== m && jetzt() - this.abgl > 6000) { this.abgl = jetzt(); console.warn('Abweichung in Zug', z, 'hole Stand'); this.melde('abgleich'); this.send({ t: 'stand?', r: this.runde }, this.ids[l]); } }
  spielPost(m) {
    const T = this.T; if (!T) { if (m.t === 'wieder') this.melde('wiederFrueh', m); if (m.t === 'stand' && this.holt) this.nimmTeil(m); return; } const p = this.ids.indexOf(m.von); if (m.t === 'wieder') { this.wiederda(m); return; } if (p < 0) return; if (m.r !== undefined && m.r !== this.runde) return; if (T.weg(p) && !(m.t === 'stand' && jetzt() - this.heim < 20000)) return;
    switch (m.t) {
      case 'z': { if (this.fern[p] && T.abwesend(p, T.zug)) { return; } this.fern[p] = false; T.rein(p, m.v, m.l || []); if (m.a > this.ack[p]) { this.ack[p] = m.a; this.wann[p] = jetzt(); } this.vorratLerne(p, m.m); this.wo[p] = [m.zg, jetzt() - Math.min(400, (this.rtt[m.von] ?? 60) / 2)]; for (const [z, s] of m.s || []) { let f = this.fremd.get(z); if (!f) { this.fremd.set(z, f = {}); if (this.fremd.size > 20) this.fremd.delete(this.fremd.keys().next().value); } if (f[p] === undefined) { f[p] = s; this.vergleiche(z); } } break; }
      case 'weiter': T.weiter(m.zug); break;
      case 'frage': { const l = {}; for (let z = Math.max(0, m.ab); z <= T.bis[m.wer]; z++) l[z] = T.buch[m.wer][z] || []; this.send({ t: 'antwort', r: this.runde, wer: m.wer, nr: m.nr, bis: T.bis[m.wer], l }, m.von); break; }
      case 'antwort': if (this.fragen && this.fragen.nr === m.nr) { Object.assign(this.fragen.l, m.l); this.fragen.bis = Math.max(this.fragen.bis, m.bis); this.fragen.von.delete(p); this.fragenFertig(); } break;
      case 'raus': if (m.wer !== this.ich) this.nimmRaus(m); break;
      case 'drin': T.holRein(m.wer, m.ab); this.fern[m.wer] = false; this.ack[m.wer] = Math.max(-1, m.zug - 1); this.raus_[m.wer] = this.ack[m.wer]; if (m.id) this.neueKennung(m.wer, m.id); this.melde('wiederDa', m.wer); this.zuegeRaus(true); break;
      case 'stand?': this.schickeStand(m.von, 0); break; case 'stand': this.nimmTeil(m); break;
    }
  }
  /* Wie viele Züge hinke ich hinter den anderen her, im Schnitt und höchstens? Unter null heißt, ich bin vorn */
  rueckstand() { const T = this.T; let s = 0, n = 0, hoch = 0; if (T) for (let p = 0; p < this.ids.length; p++) { const w = this.wo[p]; if (!w || p === this.ich || T.weg(p)) continue; const d = w[0] + Math.min(5, (jetzt() - w[1]) * T.tempo / 100) - T.zug - T.sub / 2; s += d; n++; if (d > hoch) hoch = d; } return [n ? s / n : 0, hoch]; }
  /* Wie viele Züge Vorrat haben die anderen von mir? Daraus ergibt sich, wie früh ich schicken muss */
  vorratLerne(p, m) { if (typeof m !== 'number') return; const V = this.vorrat, T = this.T; V.push(m); if (V.length < 12) return; const k = Math.min(...V); if (k < 1 && T.verz < 12) { T.verz++; V.length = 0; } else if (k >= 2 && V.length > 60) { if (T.verz > 2) T.verz--; V.length = 0; } else if (V.length > 160) V.splice(0, 60); }
  spielPuls() { this.zuegeRaus(true); const T = this.T; if (this.losMeldung && T.zug < 200 && this.n % 2 === 0) for (const i of this.losOffen) if (!T.menschen.some(p => this.ids[p] === i && T.bis[p] >= 0)) this.send({ ...this.losMeldung }, i); if (this.fragen && jetzt() - this.fragen.t > 2500) { this.fragen.von.clear(); this.fragenFertig(); } if (T.stockt > 1 && !this.fragen) for (const p of T.fehlen) if (this.fern[p] || (T.sp.S.pl[p].tot && !this.da(this.ids[p], 4))) { if (this.leiter() === this.ich) this.wirfRaus(p); break; } }
  gegangen(id) { const p = this.ids.indexOf(id); if (p < 0) return; this.fern[p] = true; this.rtcZu(id); this.melde('gegangen', p); if (!this.T.abwesend(p, this.T.zug + 40) && this.leiter() === this.ich) setTimeout(() => { if (this.T && this.fern[p]) this.wirfRaus(p); }, 700); }
  /* Der Leiter sammelt, wer wie weit Züge von p bekommen hat. Danach gilt für alle derselbe letzte Zug */
  wirfRaus(p) { const T = this.T; if (this.fragen || T.abwesend(p, T.bis[p] + 1)) return; this.fern[p] = true; const von = new Set(); for (let q = 0; q < this.ids.length; q++) if (this.ids[q] && q !== this.ich && q !== p && !this.fern[q] && !T.abwesend(q, T.zug)) von.add(q); const l = {}; for (let z = Math.max(0, T.zug - 60); z <= T.bis[p]; z++) l[z] = T.buch[p][z] || []; this.fragen = { nr: rid(5), wer: p, l, bis: T.bis[p], von, t: jetzt() }; for (const q of von) this.send({ t: 'frage', r: this.runde, wer: p, nr: this.fragen.nr, ab: Math.max(0, T.zug - 60) }, this.ids[q]); this.fragenFertig(); }
  fragenFertig() { const f = this.fragen; if (!f || f.von.size) return; this.fragen = null; const m = { t: 'raus', r: this.runde, wer: f.wer, ab: f.bis + 1, ki: 1, l: f.l }; this.send(m); this.nimmRaus(m); }
  nimmRaus(m) { this.fern[m.wer] = true; this.T.nimmRaus(m.wer, m.ab, m.ki, m.l); this.melde('raus', m.wer); }

  /* ---------- Wieder zusammenfinden ----------
     War die Leitung länger weg, hat jeder ohne den anderen weitergespielt, und es gibt zwei Partien. Jedes Lebenszeichen
     sagt deshalb, wie viele Menschen beim Absender noch dabei sind, wer dort vorn sitzt und ob der Empfänger raus ist.
     Es gilt die Partie mit mehr Menschen, sonst die mit dem vorderen Platz. Wer in der anderen sitzt, holt sich deren Stand. */
  welt() { const T = this.T; let n = 0, vorn = -1; for (let p = 0; p < this.ids.length; p++) if (p === this.ich || (this.ids[p] && !T.weg(p) && jetzt() - (this.ohne[p] ?? -1e9) > 7000)) { n++; if (vorn < 0) vorn = p; } return [n, vorn]; }
  lage(id) { const T = this.T; if (!T || !this.ids || T.sp.S.ende) return {}; const p = this.ids.indexOf(id); return p < 0 ? {} : { r: this.runde, w: this.welt(), du: T.weg(p) ? 1 : 0 }; }
  fremdeWelt(m) { const T = this.T, p = this.ids.indexOf(m.von); if (p < 0 || T.sp.S.ende) return; if (m.du) this.ohne[p] = jetzt(); if (!m.du && !T.weg(p)) return; const a = m.w, b = this.welt(); if (!(a[0] > b[0] || (a[0] === b[0] && a[1] < b[1])) || !this.ids[a[1]] || jetzt() - (this.rief || -1e9) < 1500) return; this.rief = jetzt(); if (this.rief - this.heim > 20000) this.melde('heim'); this.heim = this.rief; this.send({ t: 'wieder', alt: this.id, platz: this.ich, n: this.name, v: this.v }, this.ids[a[1]]); }

  /* ---------- Stand verschicken und holen ---------- */
  async schickeStand(an, extra) { const T = this.T; let d = T.stand(); if (!d) { setTimeout(() => this.schickeStand(an, extra), 30); return; } const z = await druecke(JSON.stringify({ ...d, cfg: T.sp.S.cfg, ids: this.ids, runde: this.runde, extra })), nr = rid(4), G = 14000, n = Math.ceil(z.length / G); for (let i = 0; i < n; i++) this.send({ t: 'stand', r: this.runde, nr, i, n, x: z.slice(i * G, i * G + G) }, an); }
  async nimmTeil(m) { const t = this.teile[m.nr] || (this.teile[m.nr] = { n: 0, l: [] }); if (t.l[m.i] === undefined) { t.l[m.i] = m.x; t.n++; } if (t.n < m.n) return; delete this.teile[m.nr]; let d; try { d = JSON.parse(await entpacke(t.l.join(''))); } catch (e) { console.error(e); return; } if (this.holt) { const f = this.holt; this.holt = null; f(d); return; } const T = this.T; if (!T) return; const heim = T.setze(d); this.fremd.clear(); this.meineSummen = []; if (heim) { this.fragen = null; this.ids = d.ids; if (d.extra?.raum) this.raum = d.extra.raum; this.fern = this.ids.map((_, p) => p !== this.ich && T.weg(p)); this.ack = this.ids.map(() => d.zug - 1); this.raus_ = this.ack.slice(); this.ohne = []; this.wo = []; this.heim = -1e9; this.melde('daheim'); } for (let p = 0; p < this.ids.length; p++) if (this.ids[p] && p !== this.ich) this.send({ t: 'z', r: this.runde, v: 0, l: [], a: T.bis[p], m: 9, zg: T.zug, s: [] }, this.ids[p]); this.melde('standNeu'); }
  /* Seite neu geladen oder rausgeflogen: mit alter Platznummer zurück */
  zurueck(code, name, alt, platz) { return new Promise((ok, nein) => { this.name = name; this.start(); this.betritt(code); let n = 0; const u = setInterval(() => { if (++n > 25) { clearInterval(u); this.holt = null; nein(new Error('Niemand mehr da')); return; } this.send({ t: 'wieder', alt, platz, n: name, v: this.v }); }, 1000); this.holt = d => { clearInterval(u); this.raum = d.extra?.raum || { code, v: this.v, ver: 0, chef: d.ids.find(i => i && i !== this.id), an: 1, plaetze: d.cfg.spieler.map((s, i) => ({ art: d.ids[i] ? 'mensch' : 'ki', id: d.ids[i], n: s.n })) }; this.ids = d.ids; ok(d); }; }); }
  wiederda(m) { const T = this.T, p = m.platz; if (!T || m.v !== this.v || p < 0 || p >= this.ids.length || !this.ids[p] || p === this.ich) return; if (this.ids[p] !== m.alt && this.ids[p] !== m.von) return; if (this.leiter() !== this.ich) return; /* Sitzt dort noch jemand und meldet sich, behält er seinen Platz */ if (m.von !== this.ids[p] && !this.fern[p] && !T.weg(p) && this.da(this.ids[p], 4)) return; if (this.wd && this.wd.p === p && this.wd.id === m.von && jetzt() - this.wd.t < 9000) return; if (!T.weg(p)) { this.wirfRaus(p); return; } if (T.sub) { setTimeout(() => this.wiederda(m), 30); return; } this.wd = { p, id: m.von, t: jetzt() }; this.neueKennung(p, m.von); const ab = Math.max(T.zug + T.verz + 25, T.raus[p][T.raus[p].length - 1][0] + 1), d = { t: 'drin', r: this.runde, wer: p, ab, zug: T.zug, id: m.von }; T.holRein(p, ab); this.fern[p] = false; this.ack[p] = T.zug - 1; this.raus_[p] = T.zug - 1; this.send(d); this.schickeStand(m.von, { platz: p, raum: this.raum }); this.melde('wiederDa', p); }
  /* Wer die Seite neu geladen hat, kommt mit neuer Kennung zurück. Sie gilt dann auch im Raum, selbst beim Gastgeber */
  neueKennung(p, neu) { const alt = this.ids[p], r = this.raum; if (alt === neu) return; this.ids[p] = neu; if (alt) this.rtcZu(alt); if (!r) return; for (const q of r.plaetze) if (q.id === alt) q.id = neu; if (r.chef === alt) r.chef = neu; }
}
