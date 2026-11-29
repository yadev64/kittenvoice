// Kitten — anime chibi style: apricot fur, cream muzzle, big teal eyes, ω mouth.
import { defineAvatar2D } from './kit.js';
import { drawFace } from '../anime/face.js';
import { silhouette, celShadow, ellipse, pose, groundShadow, chibiLegs } from '../anime/draw2d.js';

export const C = {
  fur: '#ffc08a',
  shade: '#f4a26a',
  cream: '#fff3e4',
  creamShade: '#f6dcc4',
  stripe: '#ef9a5c',
  ear: '#ffb0bd',
  line: '#8c4f3a',
  eye: '#2fb59b',
  lash: '#4b2a2a',
  nose: '#ff8a9e',
  blush: '#ff7f98',
};

// Face spec in the 200×200 box, head centred at (100, 100) with radius ~62 (shared with the 3D face decal).
export function faceSpec(cx, cy, k = 1) {
  return {
    cx,
    cy,
    eye: { dx: 29 * k, y: -2 * k, w: 30 * k, h: 34 * k, iris: C.eye, lash: C.lash, slit: false },
    brow: null,
    mouth: { y: 27 * k, w: 30 * k, style: 'cat', line: C.line, color: '#7a2433', tongue: '#ff8fa3', fang: true, teeth: false },
    blush: { dx: 44 * k, y: 18 * k, rx: 11 * k, color: C.blush },
    nose(ctx) {
      ctx.fillStyle = C.nose;
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1.4 * k;
      ctx.beginPath();
      ctx.moveTo(cx - 4.5 * k, cy + 17 * k);
      ctx.quadraticCurveTo(cx, cy + 15 * k, cx + 4.5 * k, cy + 17 * k);
      ctx.quadraticCurveTo(cx + 1 * k, cy + 22.5 * k, cx, cy + 22.5 * k);
      ctx.quadraticCurveTo(cx - 1 * k, cy + 22.5 * k, cx - 4.5 * k, cy + 17 * k);
      ctx.fill();
      ctx.stroke();
    },
  };
}

function head(ctx, rig, cx, cy, k) {
  const perk = rig.level * 3 * k;
  const twitch = Math.max(0, Math.sin(rig.time * 1.7) ** 40) * 0.25;
  // Ear triangle: inner base, tip, outer base (rounded by quadratic curves).
  const earPts = (s) => [
    [cx + s * 12 * k, cy - 44 * k],
    [cx + s * 50 * k, cy - 86 * k - perk],
    [cx + s * 63 * k, cy - 14 * k],
  ];
  const ear = (s, inset = 1, drop = 0) => (c) => {
    const p = earPts(s);
    const g = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
    const q = p.map(([x, y]) => [g[0] + (x - g[0]) * inset, g[1] + (y - g[1]) * inset + drop]);
    c.moveTo(q[0][0], q[0][1]);
    c.quadraticCurveTo((q[0][0] + q[1][0]) / 2 - s * 3 * k, (q[0][1] + q[1][1]) / 2, q[1][0], q[1][1]);
    c.quadraticCurveTo((q[1][0] + q[2][0]) / 2 + s * 5 * k, (q[1][1] + q[2][1]) / 2, q[2][0], q[2][1]);
    c.closePath();
  };
  const skull = ellipse(cx, cy, 64 * k, 56 * k);
  const cheek = (s) => (c) => {
    c.moveTo(cx + s * 50 * k, cy + 12 * k);
    c.lineTo(cx + s * 72 * k, cy + 22 * k);
    c.lineTo(cx + s * 56 * k, cy + 28 * k);
    c.lineTo(cx + s * 66 * k, cy + 36 * k);
    c.lineTo(cx + s * 40 * k, cy + 44 * k);
    c.closePath();
  };
  ctx.save();
  // left ear twitches now and then
  const shapes = [ear(-1), ear(1), skull, cheek(-1), cheek(1)];
  ctx.translate(0, 0);
  silhouette(ctx, shapes, C.fur, C.line, 2.6 * k);
  celShadow(ctx, skull, C.shade, -12 * k, -14 * k);
  // inner ears
  ctx.fillStyle = C.ear;
  for (const sd of [-1, 1]) {
    ctx.save();
    if (sd < 0 && twitch > 0.01) {
      ctx.translate(cx - 40 * k, cy - 40 * k);
      ctx.rotate(-twitch);
      ctx.translate(-(cx - 40 * k), -(cy - 40 * k));
    }
    ctx.beginPath();
    ear(sd, 0.58, 6 * k)(ctx);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  paintFace(ctx, rig, cx, cy, k);
}

/** Everything painted on the face: stripes, muzzle, eyes, nose, mouth, blush, whiskers (also the 3D decal). */
export function paintFace(ctx, rig, cx, cy, k) {
  // forehead stripes
  ctx.fillStyle = C.stripe;
  for (const [x, w, h] of [[-14, 5, 15], [0, 6, 19], [14, 5, 15]]) {
    ctx.beginPath();
    ctx.ellipse(cx + x * k, cy - 48 * k, w * k * 0.5, h * k * 0.5, x * 0.02, 0, Math.PI * 2);
    ctx.fill();
  }
  // muzzle
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.ellipse(cx - 11 * k, cy + 26 * k, 16 * k, 12 * k, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 11 * k, cy + 26 * k, 16 * k, 12 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFace(ctx, rig, faceSpec(cx, cy, k));

  // whiskers
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1.3 * k;
  ctx.lineCap = 'round';
  const wig = Math.sin(rig.time * 9) * rig.level * 2 * k;
  for (const s of [-1, 1]) {
    for (const [dy, len] of [[-2, 20], [5, 18]]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 52 * k, cy + (20 + dy) * k);
      ctx.lineTo(cx + s * (52 + len) * k, cy + (17 + dy * 1.6) * k + wig);
      ctx.stroke();
    }
  }
}

function tail(ctx, rig, x, y, k, speed = 1) {
  const sw = Math.sin(rig.time * 2.2 * speed) * 0.35 + rig.walking * Math.sin(rig.walkPhase) * 0.25;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sw);
  ctx.lineCap = 'round';
  const path = (c) => {
    c.moveTo(0, 0);
    c.bezierCurveTo(26 * k, -4 * k, 30 * k, -34 * k, 18 * k, -48 * k);
  };
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 15 * k;
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
  ctx.strokeStyle = C.fur;
  ctx.lineWidth = 10 * k;
  ctx.beginPath();
  path(ctx);
  ctx.stroke();
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.arc(18 * k, -48 * k, 5 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export default defineAvatar2D(
  { id: 'kitten', name: 'Saffi', kind: 'Kitten', tagline: 'Curious, a little chaotic', palette: { primary: C.fur, secondary: C.cream, eye: C.eye } },
  (ctx, rig, { variant }) => {
    if (variant === 'full') {
      groundShadow(ctx, 100, 192, 38);
      pose(ctx, rig, { variant, pivotY: 190 });
      tail(ctx, rig, 122, 168, 1, 1 + rig.walking);
      chibiLegs(ctx, rig, { x: 100, y: 172, spread: 12, len: 14, w: 14, fill: C.fur, line: C.line });
      // body
      const body = ellipse(100, 150, 30, 28);
      silhouette(ctx, [body], C.fur, C.line, 2.4);
      celShadow(ctx, body, C.shade, -8, -8);
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.ellipse(100, 156, 17, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // front paws
      for (const s of [-1, 1]) {
        const sw = Math.sin(rig.walkPhase + (s > 0 ? 0 : Math.PI)) * 4 * rig.walking;
        silhouette(ctx, [ellipse(100 + s * 15 + sw, 168, 8, 6.5)], C.cream, C.line, 2.2);
      }
      ctx.save();
      ctx.translate(100, 80);
      ctx.rotate(Math.sin(rig.time * 1.3) * 0.04);
      ctx.translate(-100, -80);
      head(ctx, rig, 100, 80, 0.8);
      ctx.restore();
      return;
    }
    // face variant: head and shoulders
    pose(ctx, rig, { variant, pivotY: 200 });
    tail(ctx, rig, 146, 196, 1.15);
    const body = (c) => c.ellipse(100, 206, 52, 40, 0, 0, Math.PI * 2);
    silhouette(ctx, [body], C.fur, C.line, 2.6);
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.ellipse(100, 206, 28, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(100, 100);
    ctx.rotate(Math.sin(rig.time * 1.3) * 0.035 + rig.lookX * 0.05);
    ctx.translate(-100, -100);
    head(ctx, rig, 100, 100, 1);
    ctx.restore();
  },
);
