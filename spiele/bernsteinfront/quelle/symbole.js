/* =====================================================================
   Alle kleinen Zeichnungen der Oberfläche: Knöpfe, Mauszeiger, Rangabzeichen.
   Jede ist ein SVG im Raster 24 mal 24 und nimmt die Textfarbe an.
   f = gefüllte Teile, sonst Strich.
   ===================================================================== */
const Z = {
  bernstein: '<path class="f" d="M12 2.2 18.6 7l-1.5 9.6L12 21.8l-5.1-5.2L5.4 7z"/><path d="M5.4 7 12 9.8 18.6 7M12 9.8v12" stroke="rgba(40,16,0,.55)" stroke-width="1.3"/>',
  strom: '<path class="f" d="M13.6 1.8 4.8 13.6h5.6L8.9 22.2 19.2 9.6h-6.1z"/>',
  bau: '<path d="M3 21V11l5 3v-3l5 3V5h5v16M2 21h20M7 17.5h2M12 17.5h2"/><path class="f" d="M14.4 2.5h2.4v2.2h-2.4z"/>',
  abwehr: '<path d="M7 21l1.6-10h6.8L17 21M6 10.8h12V6.6h-2.6v1.8h-2V6.6h-2.8v1.8h-2V6.6H6zM3.5 21h17"/><path class="f" d="M11 13.6h2v3.4h-2z"/>',
  inf: '<path d="M6.8 9.6a5.2 5.2 0 0 1 10.4 0zM5.4 9.6h13.2M8.4 10v1.6a3.6 3.6 0 0 0 7.2 0V10M4.6 21c.3-4 3-5.8 7.4-5.8s7.1 1.8 7.4 5.8"/>',
  fzg: '<path d="M4.4 14.4h15.2a3 3 0 0 1 0 6H4.4a3 3 0 0 1 0-6zM5.6 14.2l1.2-3.4h9.4l2.2 3.4M8.4 10.6l.8-3.2h5l.9 3.2M14.4 8.8H22"/><path class="f" d="M5.2 16.6h1.7v1.7H5.2zM11.1 16.6h1.7v1.7h-1.7zM17 16.6h1.7v1.7H17z"/>',
  luft: '<path d="M1.8 9.2c4-2 7.2-1 10.2 3.6 3-4.6 6.2-5.6 10.2-3.6-3.6.2-5.6 2-7 6l-3.2 3.4-3.2-3.4c-1.4-4-3.4-5.8-7-6z"/>',
  lab: '<path d="M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1" stroke-width="2.6"/>',
  marsch: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="6.4"/><path class="f" d="M12 10.4 13.6 12 12 13.6 10.4 12z"/>',
  stopp: '<path class="f" d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M8.4 12h7.2" stroke="var(--dunkel,#0b1622)" stroke-width="2.6"/>',
  halten: '<path d="M12 2.6 4 5.6v6c0 5 3.4 8.2 8 9.8 4.6-1.6 8-4.8 8-9.8v-6z"/><path d="M8.6 12.2l2.5 2.5 4.6-5"/>',
  aufbau: '<path d="M3 20.6h18M6 20V9.6l6-4 6 4V20M9.6 20v-5h4.8v5"/><path class="f" d="M12 .8l3 3.4H9z"/>',
  rep: '<path d="M14.6 6.2a4.2 4.2 0 0 1 5.4-1.5l-2.9 2.9.5 2.1 2.1.5 1.8-2.9a4.4 4.4 0 0 1-5.9 5.1l-7.3 7.4a2 2 0 0 1-2.9-2.9l7.4-7.3a4.4 4.4 0 0 1 1.8-3.4z"/>',
  abriss: '<path d="M5 21 15 9.4M12.2 6.6l5.6 4.8 2.6-2.8-1.4-3.4-3.8-1.6z"/><path class="f" d="M3 17.4h3v3H3zM9 18.4h2.4v2.4H9z"/>',
  sammel: '<path d="M6 21.4V3.2M6 3.8c4-2 7 1.8 12 0v8.4c-5 1.8-8-2-12 0"/>',
  haupt: '<path class="f" d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.3l-5.9 3.2 1.2-6.6L2.5 9.3l6.6-.9z"/>',
  basis: '<path d="M3 12l9-8 9 8M5.6 10v10.4h12.8V10"/><path class="f" d="M10 14.4h4v6h-4z"/>',
  alle: '<circle cx="8" cy="7" r="2.6"/><circle cx="16.4" cy="7.6" r="2.2"/><path d="M2.6 19c.2-4.2 2-6.2 5.4-6.2s5.2 2 5.4 6.2M15 13c3.8-.6 6 1.4 6.4 5.6"/>',
  menue: '<path d="M4 6.5h16M4 12h16M4 17.5h16" stroke-width="2.4"/>',
  pause: '<path class="f" d="M6.4 4.4h4v15.2h-4zM13.6 4.4h4v15.2h-4z"/>',
  los: '<path class="f" d="M7 3.8 20 12 7 20.2z"/>',
  chat: '<path d="M3.4 4.6h17.2v11.6H11l-5 4.4v-4.4H3.4z"/><path d="M7.4 8.8h9.2M7.4 12h6"/>',
  voll: '<path d="M3.6 9V3.6H9M15 3.6h5.4V9M20.4 15v5.4H15M9 20.4H3.6V15" stroke-width="2.2"/>',
  ton: '<path class="f" d="M3 9.2h4l5-4.4v14.4l-5-4.4H3z"/><path d="M15.4 8.4a5 5 0 0 1 0 7.2M18 5.6a9 9 0 0 1 0 12.8"/>',
  stumm: '<path class="f" d="M3 9.2h4l5-4.4v14.4l-5-4.4H3z"/><path d="M15.6 9.2l5.6 5.6M21.2 9.2l-5.6 5.6"/>',
  hilfe: '<circle cx="12" cy="12" r="9.2"/><path d="M9.2 9.4a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1-1.4 2"/><path class="f" d="M11 16.4h2v2h-2z"/>',
  schloss: '<path d="M7 10.6V7.4a5 5 0 0 1 10 0v3.2"/><path class="f" d="M4.8 10.6h14.4v10H4.8z"/>',
  uhr: '<circle cx="12" cy="12" r="9"/><path d="M12 6.4V12l3.8 2.4"/>',
  zu: '<path d="M5 5l14 14M19 5L5 19" stroke-width="2.6"/>',
  plus: '<path d="M12 4.4v15.2M4.4 12h15.2" stroke-width="2.6"/>',
  haken: '<path d="M4.4 12.6l5 5L19.8 6.6" stroke-width="2.8"/>',
  mensch: '<circle cx="12" cy="7.6" r="4"/><path d="M4 21c.4-5 3-7.4 8-7.4s7.6 2.4 8 7.4"/>',
  rechner: '<path d="M4 4.4h16v11H4zM9 20h6M12 15.6V20"/><path class="f" d="M8 8.6h2.2v2.6H8zM13.8 8.6H16v2.6h-2.2z"/>',
  punkt: '<circle class="f" cx="12" cy="12" r="5"/>',
  /* Kommandobefehle */
  fernrohr: '<path d="M2.8 14.6l12-6.2 2.4 4.6-12 5zM15 8.6l4.8-2.6 2.6 5-5 2.2M9.6 15.8 7.4 21M11.4 15.2l3.2 5.8"/>',
  nebel: '<path d="M3 9.4c2-2.4 4 .8 6-.8s3.6-1.2 5.4.4 3.8.6 6.6-1M3 14c2-2.4 4 .8 6-.8s3.6-1.2 5.4.4 3.8.6 6.6-1M3 18.6c2-2.4 4 .8 6-.8s3.6-1.2 5.4.4 3.8.6 6.6-1M7 5.2c2-1.6 3.6.4 5.4-.6s2.8-.6 4.6 0" stroke-width="2"/>',
  schwarm: '<path d="M12 5.4v13.2M5.4 12h13.2" stroke-width="3.4"/><circle class="f" cx="4.6" cy="4.6" r="1.8"/><circle class="f" cx="19.4" cy="4.6" r="1.8"/><circle class="f" cx="4.6" cy="19.4" r="1.8"/><circle class="f" cx="19.4" cy="19.4" r="1.8"/>',
  sprung: '<path d="M2.8 11.4a9.2 8.6 0 0 1 18.4 0c-1.6-1.4-3-1.4-4.6 0-1.6-1.4-3-1.4-4.6 0-1.6-1.4-3-1.4-4.6 0-1.6-1.4-3-1.4-4.6 0zM3.4 11.8l7.2 6.4M20.6 11.8l-7.2 6.4"/><path class="f" d="M10.2 17.4h3.6v4.2h-3.6z"/>',
  hagel: '<path d="M20 3 9.6 13.4M21.6 9.2l-6.2 6.2M14.6 2.6 8.4 8.8"/><path class="f" d="M7.6 10.8l1.4 3 3.2.5-2.4 2.3.6 3.2-2.8-1.6-2.9 1.6.6-3.2L3 14.3l3.2-.5z"/>',
  moewe: '<path d="M1.8 8.4c4.4-2.6 7.6-1 10.2 3.4 2.6-4.4 5.8-6 10.2-3.4-3.8.4-6 2.4-7.4 6.4h-5.6C7.8 10.800 5.600 8.800 1.800 8.400z"/><circle cx="12" cy="18.200" r="2.600"/>',
  dampf: '<path d="M6 21V9.600h4V21M14 21v-8.400h4V21M4 21h16"/><path d="M8 7.200c-2.400-1.400 0-3 -.6-4.800M8.400 7c3-.4 2.200-3 4.600-3.600M16 10.200c-1.600-1.400.4-2.600 0-4.200M16.400 10c2.600-.2 2-2.400 4-3"/>',
  minen: '<circle class="f" cx="12" cy="13" r="5.600"/><path d="M12 3.400v4M12 18.600v3M2.600 13h4M17.400 13h4M5.400 6.400l2.800 2.800M18.600 6.400l-2.800 2.800" stroke-width="2.200"/>',
  fracht: '<path d="M4 9.600a8 7 0 0 1 16 0zM4.600 10l4.400 5M19.400 10 15 15M12 10v5"/><path class="f" d="M7 15h10v6H7z"/>',
  bomben: '<path d="M8.200 8.600h7.600v9.400a3.800 3.800 0 0 1-7.600 0zM8.200 12.400h7.600M8.200 16h7.600"/><path class="f" d="M7.400 3h9.200l-2 4H9.400z"/>',
  flut: '<path d="M2 17.600c3.400 0 4.400-1.400 5.800-4.600C9.400 9.200 12 5.400 17.400 5.600c-2.800 1-3.600 3-2.800 5 .7 1.800 2.600 2.400 4.600 1.600M2 21h20M13 17.600h9"/>',
  bohrer: '<path d="M7 3h10v4.600H7zM8 7.600h8L12 22zM8.800 11.200l6.200-1.600M10 15l4-1.200"/>',
  stern: '<path class="f" d="M12 2.4l2.900 6 6.600.9-4.800 4.600 1.200 6.600L12 17.300l-5.900 3.200 1.200-6.600L2.500 9.300l6.600-.9z"/>'
};
export const sym = (n, k = '') => `<svg class="sy ${k}" viewBox="0 0 24 24" aria-hidden="true">${Z[n] || ''}</svg>`;

/* Zeichen der Spielerfarben auf der Seekarte, in Listen und in der Lobby */
export function zeichenPfad(c, art, x, y, r) {
  c.beginPath(); switch (art) {
    case 'raute': c.moveTo(x, y - r * 1.2); c.lineTo(x + r * 1.2, y); c.lineTo(x, y + r * 1.2); c.lineTo(x - r * 1.2, y); break;
    case 'quadrat': c.rect(x - r * .9, y - r * .9, r * 1.8, r * 1.8); break;
    case 'dreieck': c.moveTo(x, y - r * 1.15); c.lineTo(x + r * 1.15, y + r * .9); c.lineTo(x - r * 1.15, y + r * .9); break;
    case 'kreuz': { const a = r * .42, b = r * 1.1; c.moveTo(x - a, y - b); c.lineTo(x + a, y - b); c.lineTo(x + a, y - a); c.lineTo(x + b, y - a); c.lineTo(x + b, y + a); c.lineTo(x + a, y + a); c.lineTo(x + a, y + b); c.lineTo(x - a, y + b); c.lineTo(x - a, y + a); c.lineTo(x - b, y + a); c.lineTo(x - b, y - a); c.lineTo(x - a, y - a); break; }
    case 'stern': for (let i = 0; i < 10; i++) { const w = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .55 : r * 1.3; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * q, y + Math.sin(w) * q); } break;
    default: c.arc(x, y, r, 0, 7);
  } c.closePath();
}
const FORM = { kreis: '<circle cx="12" cy="12" r="8"/>', raute: '<path d="M12 2.400 21.600 12 12 21.600 2.400 12z"/>', quadrat: '<path d="M4.600 4.600h14.800v14.800H4.600z"/>', dreieck: '<path d="M12 3 21.400 20H2.600z"/>', kreuz: '<path d="M8.800 3h6.400v5.800H21v6.400h-5.800V21H8.800v-5.800H3V8.800h5.800z"/>', stern: '<path d="M12 2l3 6.300 6.900.9-5 4.800 1.200 6.900L12 17.600l-6.100 3.300 1.200-6.900-5-4.800L9 8.300z"/>' };
export const farbZeichen = (F, k = '') => `<svg class="fz ${k}" viewBox="0 0 24 24" aria-hidden="true" fill="${F.c}" stroke="rgba(0,0,0,.55)" stroke-width="1.400" stroke-linejoin="round">${FORM[F.z]}</svg>`;

/* Winkel für erfahrene Einheiten und das Abzeichen des Spielers */
export const winkel = n => { let s = ''; for (let i = 0; i < n; i++) s += `<path d="M3 ${9 + i * 5}l9-5 9 5" />`; return `<svg class="wi" viewBox="0 0 24 ${8 + n * 5}" aria-hidden="true">${s}</svg>`; };
export const abzeichen = r => { let s = '<path d="M12 1.600 21.400 5v8.200c0 5-3.800 8-9.400 9.600-5.600-1.600-9.400-4.600-9.400-9.600V5z" class="g"/>'; for (let i = 0; i < Math.min(4, r + 1); i++) s += `<path d="M6.400 ${17 - i * 3.200}h11.200" class="b"/>`; if (r >= 4) s += '<path class="s" d="M12 3.600l1 2 2.200.3-1.600 1.500.4 2.200-2-1-2 1 .4-2.200-1.600-1.500 2.200-.3z"/>'; return `<svg class="ab" viewBox="0 0 24 24" aria-hidden="true">${s}</svg>`; };

/* ---------- Mauszeiger ----------
   Zwei Farben: Blau heißt gehen oder wählen, Orange heißt Angriff. Dazu immer eine eigene Form. */
const C = (svg, x = 16, y = 16, ersatz = 'crosshair', g = 32) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${g}" height="${g}" viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`)}") ${x} ${y}, ${ersatz}`;
const doppelt = (p, f, w = 2.4) => `<g stroke="#07111c" stroke-width="${w + 2.600}">${p}</g><g stroke="${f}" stroke-width="${w}">${p}</g>`;
const BL = '#7fd0ff', OR = '#ffa53a', WE = '#f4f8fc', BE = '#ffc24a';
export const ZEIGER = {
  normal: C('<path d="M4 2.500 24 13.500l-9 2.200-4.600 8.600z" fill="#f4f8fc" stroke="#07111c" stroke-width="2.200"/><path d="M8 7l5.800 3.400" stroke="#ffb238" stroke-width="2"/>', 4, 3, 'default'),
  waehlen: C(doppelt('<path d="M4 10V4h6M22 4h6v6M28 22v6h-6M10 28H4v-6"/>', WE), 16, 16, 'pointer'),
  gehen: C(doppelt('<path d="M16 5v0M9 10l7 7 7-7M9 18l7 7 7-7"/>', BL, 3), 16, 20),
  sammeln: C(doppelt('<path d="M16 5l8 6-2 11-6 5-6-5-2-11z"/><path d="M8 11l8 3 8-3M16 14v13"/>', BE, 2), 16, 16),
  angriff: C(doppelt('<circle cx="16" cy="16" r="9.500"/><path d="M16 2.500v8M16 21.500v8M2.500 16h8M21.500 16h8"/>', OR), 16, 16),
  marsch: C(doppelt('<path d="M8 8l16 16M24 8 8 24"/><circle cx="16" cy="16" r="12"/>', OR), 16, 16),
  boden: C(doppelt('<circle cx="16" cy="16" r="12" stroke-dasharray="5 4"/><path d="M16 9v14M9 16h14"/>', OR), 16, 16),
  technik: C(doppelt('<path d="M10 28V5M10 6c5-3 8 2 14 0v10c-6 2-9-3-14 0"/>', BE), 10, 27),
  rep: C(doppelt('<path d="M19 9a6 6 0 0 1 7-2l-4 4 1 3 3 1 2-4a6 6 0 0 1-8 7L10 28a3 3 0 0 1-4-4L16 14a6 6 0 0 1 3-5z"/>', BL, 2), 8, 26),
  abriss: C(doppelt('<path d="M6 27 19 12M15 8l9 8 4-5-2-5-6-2z"/>', OR), 8, 26),
  nein: C(doppelt('<circle cx="16" cy="16" r="10.500"/><path d="M9 23 23 9"/>', '#c3ccd6'), 16, 16, 'not-allowed'),
  bauen: C(doppelt('<path d="M16 6v20M6 16h20"/>', BL, 2.600), 16, 16),
  ziel: C(doppelt('<path d="M16 3v7M16 22v7M3 16h7M22 16h7"/><circle cx="16" cy="16" r="5"/>', BE), 16, 16),
  flagge: C(doppelt('<path d="M9 28V5M9 6c5-3 9 2 15 0v9c-6 2-10-3-15 0"/>', BL), 9, 27),
  ziehen: C(doppelt('<path d="M16 4v24M4 16h24M12 8l4-4 4 4M12 24l4 4 4-4M8 12l-4 4 4 4M24 12l4 4-4 4"/>', WE, 2), 16, 16, 'grabbing')
};
