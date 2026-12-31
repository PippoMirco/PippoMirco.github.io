/* Kleiner PNG-Schreiber ohne fremde Bibliothek, nur für die Prüfbilder. */
import zlib from 'node:zlib'; import fs from 'node:fs';
const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const teil = (n, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(n, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
export function png(datei, w, h, farbe) { const roh = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = farbe(x, y), o = y * (w * 3 + 1) + 1 + x * 3; roh[o] = c[0]; roh[o + 1] = c[1]; roh[o + 2] = c[2]; } const k = Buffer.alloc(13); k.writeUInt32BE(w, 0); k.writeUInt32BE(h, 4); k[8] = 8; k[9] = 2; fs.writeFileSync(datei, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), teil('IHDR', k), teil('IDAT', zlib.deflateSync(roh)), teil('IEND', Buffer.alloc(0))])); }
