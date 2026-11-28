// Generates the app/tray icons as PNGs with no dependencies (signed-distance shapes → zlib PNG).
// Run: node scripts/make-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets');

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel((x + 0.5) / size, (y + 0.5) / size, size);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const cov = (d, px) => Math.max(0, Math.min(1, 0.5 - d * px)); // signed distance → coverage

// A stylised owl/cat face: round head with two ear tips, two big eyes. Coordinates in 0..1.
function face(u, v, size, { fg, bg, eyes, glow }) {
  const px = size;
  const cx = u - 0.5, cy = v - 0.54;
  const head = Math.hypot(cx, cy) - 0.36;
  const earL = Math.max(Math.abs(u - 0.25 - (v - 0.1) * 0.35) * 2.2 - (v - 0.1) * 0.9, 0.1 - v, v - 0.42);
  const earR = Math.max(Math.abs(u - 0.75 + (v - 0.1) * 0.35) * 2.2 - (v - 0.1) * 0.9, 0.1 - v, v - 0.42);
  const shape = Math.min(head, earL, earR);
  const eyeL = Math.hypot(u - 0.36, v - 0.52) - 0.1;
  const eyeR = Math.hypot(u - 0.64, v - 0.52) - 0.1;
  const pupilL = Math.hypot(u - 0.37, v - 0.53) - 0.045;
  const pupilR = Math.hypot(u - 0.65, v - 0.53) - 0.045;
  let a = cov(shape, px);
  let col = fg;
  const e = cov(Math.min(eyeL, eyeR), px);
  const p = cov(Math.min(pupilL, pupilR), px);
  if (eyes === 'cut') {
    // template icons: eyes are holes
    a = a * (1 - e) + e * p;
  } else {
    col = mix(fg, eyes, e);
    col = mix(col, [10, 14, 22], p);
  }
  if (glow && a < 1) {
    const g = Math.max(0, 1 - Math.max(0, shape) / 0.12) * 0.55;
    const ga = Math.max(a, g * (1 - a));
    col = a > 0 ? col : glow;
    return [...col, Math.round(ga * 255)];
  }
  if (bg) {
    const bgShape = cov(Math.hypot(u - 0.5, v - 0.5) - 0.48, px);
    const c = mix(bg, col, a);
    return [...c, Math.round(Math.max(bgShape, a) * 255)];
  }
  return [...col, Math.round(a * 255)];
}
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'trayTemplate.png'), png(22, (u, v, s) => face(u, v, s, { fg: [0, 0, 0], eyes: 'cut' })));
fs.writeFileSync(path.join(OUT, 'trayTemplate@2x.png'), png(44, (u, v, s) => face(u, v, s, { fg: [0, 0, 0], eyes: 'cut' })));
fs.writeFileSync(path.join(OUT, 'tray.png'), png(32, (u, v, s) => face(u, v, s, { fg: [56, 225, 255], eyes: [8, 18, 30] })));
fs.writeFileSync(path.join(OUT, 'icon.png'), png(512, (u, v, s) => face(u, v, s, { fg: [56, 225, 255], eyes: [235, 252, 255], bg: [7, 12, 22] })));
console.log('icons written to', OUT);
