// Owl — anime chibi style: snowy-lilac fluff ball, heart-shaped cream face, big amber eyes, a tiny beak that talks.
import { defineAvatar2D } from './kit.js';
import { drawFace, expression } from '../anime/face.js';
import { silhouette, celShadow, ellipse, pose, groundShadow } from '../anime/draw2d.js';

export const C = {
  body: '#ece0fc',
  shade: '#d3c0f0',
  wing: '#b9a2e8',
  wingShade: '#9f86d8',
  disc: '#fffaf3',
  rim: '#dccbf5',
  line: '#5b4380',
  eye: '#e89a2a',
  lash: '#3d2a55',
  beak: '#ffbe55',
  beakLow: '#f39242',
  mouth: '#6e2440',
  tongue: '#ff8f9c',
  feet: '#ffa24c',
  blush: '#ff9a8c',
};

// Face spec in the 200×200 box, head centred at (100, 100) with radius ~62 (shared with the 3D face decal).
export function faceSpec(cx, cy, k = 1) {
  return {
    cx,
    cy,
    eye: { dx: 27 * k, y: -4 * k, w: 32 * k, h: 36 * k, iris: C.eye, lash: C.lash, slit: false },
    brow: null,
    mouth: null,
    blush: { dx: 41 * k, y: 17 * k, rx: 10 * k, color: C.blush },
  };
}

/** Upper beak fixed; the lower beak drops and an anime mouth opens beneath it (mouthOpen / mouthWide). */
function beak(ctx, rig, cx, cy, k) {
  const ex = expression(rig);
  let open = ex.open;
  if (ex.surprised > 0.3) open = Math.max(open, 0.5 * ex.surprised);
  const wide = ex.surprised > 0.3 ? 0.15 : ex.wide;
  const y0 = cy + 11 * k;
  const drop = open * 15 * k;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1.6 * k;
  if (open > 0.06) {
    const mw = (6.5 + wide * 7 - open * 1.5) * k * (1 + ex.happy * 0.2);
    const top = y0 + 5 * k;
    const bot = y0 + 13 * k + drop;
    const mouth = (c) => {
      c.moveTo(cx - mw, top + 2 * k);
      c.quadraticCurveTo(cx, top - 5 * k, cx + mw, top + 2 * k);
      c.bezierCurveTo(cx + mw * 1.05, bot - (bot - top) * 0.2, cx + mw * 0.5, bot, cx, bot);
      c.bezierCurveTo(cx - mw * 0.5, bot, cx - mw * 1.05, bot - (bot - top) * 0.2, cx - mw, top);
      c.closePath();
    };
    ctx.fillStyle = C.mouth;
    ctx.beginPath();
    mouth(ctx);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C.tongue;
    ctx.beginPath();
    ctx.ellipse(cx, bot, mw * 0.62, (bot - top) * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    mouth(ctx);
    ctx.stroke();
  }
  // lower beak (a small orange chin piece that rides on the jaw)
  const ly = y0 + 9 * k + drop;
  ctx.fillStyle = C.beakLow;
  ctx.beginPath();
  ctx.moveTo(cx - 6 * k, ly);
  ctx.bezierCurveTo(cx - 5 * k, ly + 6 * k, cx + 5 * k, ly + 6 * k, cx + 6 * k, ly);
  ctx.quadraticCurveTo(cx, ly - 2.5 * k, cx - 6 * k, ly);
  ctx.fill();
  ctx.stroke();
  // upper beak
  const bw = 8.5 * k;
  ctx.fillStyle = C.beak;
  ctx.beginPath();
  ctx.moveTo(cx - bw, y0);
  ctx.quadraticCurveTo(cx, y0 - 4 * k, cx + bw, y0);
  ctx.quadraticCurveTo(cx + bw * 0.55, y0 + 8 * k, cx, y0 + 14 * k);
  ctx.quadraticCurveTo(cx - bw * 0.55, y0 + 8 * k, cx - bw, y0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(cx - 3 * k, y0 + 1.5 * k, 2.6 * k, 1.3 * k, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Everything painted on the face: heart-shaped facial disc, eyes, blush, beak (also the 3D decal). */
export function paintFace(ctx, rig, cx, cy, k) {
  const disc = (c) => {
    c.moveTo(cx, cy - 33 * k);
    c.bezierCurveTo(cx - 18 * k, cy - 54 * k, cx - 58 * k, cy - 48 * k, cx - 53 * k, cy - 4 * k);
    c.bezierCurveTo(cx - 50 * k, cy + 28 * k, cx - 22 * k, cy + 41 * k, cx, cy + 46 * k);
    c.bezierCurveTo(cx + 22 * k, cy + 41 * k, cx + 50 * k, cy + 28 * k, cx + 53 * k, cy - 4 * k);
    c.bezierCurveTo(cx + 58 * k, cy - 48 * k, cx + 18 * k, cy - 54 * k, cx, cy - 33 * k);
    c.closePath();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = C.disc;
  ctx.strokeStyle = C.rim;
  ctx.lineWidth = 3 * k;
  ctx.beginPath();
  disc(ctx);
  ctx.fill();
  ctx.stroke();
  // three little forehead feathers in the dip of the heart
  ctx.fillStyle = C.wing;
  for (const [x, y, r] of [[-7, -42, 3.2], [0, -38, 3.6], [7, -42, 3.2]]) {
    ctx.beginPath();
    ctx.ellipse(cx + x * k, cy + y * k, r * 0.8 * k, r * 1.3 * k, x * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawFace(ctx, rig, faceSpec(cx, cy, k));
  beak(ctx, rig, cx, cy, k);
}

/** Ear tuft: two stacked leaf-shaped feathers leaning outwards (one silhouette). */
const tuft = (cx, cy, k, s, perk) => [
  ellipse(cx + s * 50 * k, cy - 62 * k - perk * 0.6, 9 * k, 22 * k + perk * 0.4, s * 0.55),
  ellipse(cx + s * 36 * k, cy - 58 * k - perk * 0.3, 7.5 * k, 16 * k, s * 0.3),
];

/** Wing "hand": a teardrop hanging from the shoulder, fluttering with the voice level. */
function wing(ctx, rig, x, y, s, k, len) {
  const ex = expression(rig);
  const flap = Math.sin(rig.time * 16) * 0.14 * ex.level + Math.sin(rig.time * 1.6 + s) * 0.04 + ex.happy * 0.5 + ex.surprised * 0.35 + rig.walking * Math.sin(rig.walkPhase + (s > 0 ? Math.PI : 0)) * 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s * (0.18 + flap));
  const shape = (c) => {
    c.moveTo(0, -4 * k);
    c.bezierCurveTo(s * 16 * k, -2 * k, s * 15 * k, len * 0.7, s * 4 * k, len);
    c.bezierCurveTo(s * -4 * k, len * 0.75, s * -5 * k, len * 0.3, 0, -4 * k);
    c.closePath();
  };
  silhouette(ctx, [shape], C.wing, C.line, 2.2 * k);
  celShadow(ctx, shape, C.wingShade, -s * 4 * k, -6 * k);
  ctx.strokeStyle = C.wingShade;
  ctx.lineWidth = 1.6 * k;
  ctx.lineCap = 'round';
  for (const t of [0.45, 0.65]) {
    ctx.beginPath();
    ctx.moveTo(s * 3 * k, len * t);
    ctx.quadraticCurveTo(s * 7 * k, len * t + 3 * k, s * 10 * k, len * t - 1 * k);
    ctx.stroke();
  }
  ctx.restore();
}

/** Belly patch with little V feather marks. */
function belly(ctx, x, y, rx, ry, k) {
  ctx.fillStyle = C.disc;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.rim;
  ctx.lineWidth = 2 * k;
  ctx.lineCap = 'round';
  for (const [dx, dy] of [[-10, -6], [10, -6], [0, 6]]) {
    const px = x + dx * k;
    const py = y + dy * k;
    ctx.beginPath();
    ctx.moveTo(px - 4 * k, py - 2 * k);
    ctx.lineTo(px, py + 2 * k);
    ctx.lineTo(px + 4 * k, py - 2 * k);
    ctx.stroke();
  }
}

/** The whole owl: tufts, one fluffy egg silhouette (head + body), shadows, belly, wings, face. */
function owl(ctx, rig, { cx, cy, k, body, wingY, wingLen, bellyY, bellyR }) {
  const ex = expression(rig);
  const perk = (ex.level * 4 + ex.surprised * 6) * k;
  const tilt = Math.sin(rig.time * 0.9) * 0.05 + ex.lookX * 0.06 + Math.max(0, Math.sin(rig.time * 0.37)) ** 30 * 0.18;
  const head = ellipse(cx, cy, 68 * k, 60 * k);
  const turn = (fn) => {
    ctx.save();
    ctx.translate(cx, cy + 40 * k);
    ctx.rotate(tilt);
    ctx.translate(-cx, -(cy + 40 * k));
    fn();
    ctx.restore();
  };
  turn(() => silhouette(ctx, [...tuft(cx, cy, k, -1, perk), ...tuft(cx, cy, k, 1, perk)], C.wing, C.line, 2.4 * k));
  silhouette(ctx, [body], C.body, C.line, 2.6 * k);
  celShadow(ctx, body, C.shade, -10 * k, -10 * k);
  belly(ctx, cx, bellyY, bellyR[0], bellyR[1], k);
  turn(() => {
    silhouette(ctx, [head], C.body, C.line, 2.6 * k);
    celShadow(ctx, head, C.shade, -12 * k, -14 * k);
    paintFace(ctx, rig, cx, cy, k);
  });
  for (const s of [-1, 1]) wing(ctx, rig, cx + s * (wingY[1]), wingY[0], s, k, wingLen);
}

function feet(ctx, rig, x, y) {
  for (const s of [-1, 1]) {
    const ph = rig.walkPhase + (s > 0 ? Math.PI : 0);
    const lift = Math.max(0, Math.cos(ph)) * 5 * rig.walking;
    const fx = x + s * 14 + Math.sin(ph) * 4 * rig.walking;
    const toes = [-5, 0, 5].map((d) => ellipse(fx + d, y - lift, 3.6, 5));
    silhouette(ctx, toes, C.feet, C.line, 2);
  }
}

export default defineAvatar2D(
  { id: 'owl', name: 'Hoshi', kind: 'Owl', tagline: 'Wise night-shift co-pilot', palette: { primary: C.body, secondary: C.wing, eye: C.eye } },
  (ctx, rig, { variant }) => {
    if (variant === 'full') {
      groundShadow(ctx, 100, 192, 38);
      pose(ctx, rig, { variant, pivotY: 190 });
      feet(ctx, rig, 100, 186);
      owl(ctx, rig, { cx: 100, cy: 98, k: 0.74, body: ellipse(100, 150, 40, 36), wingY: [138, 37], wingLen: 30, bellyY: 158, bellyR: [22, 20] });
      return;
    }
    // face variant: head and shoulders
    pose(ctx, rig, { variant, pivotY: 200 });
    owl(ctx, rig, { cx: 100, cy: 98, k: 1, body: ellipse(100, 206, 64, 52), wingY: [168, 50], wingLen: 40, bellyY: 210, bellyR: [34, 34] });
  },
);
