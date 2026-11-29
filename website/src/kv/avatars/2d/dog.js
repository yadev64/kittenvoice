// Dog — anime chibi shiba-inu pup: orange-tan fur, cream mask and eyebrow dots, big warm-brown eyes, ω mouth.
import { defineAvatar2D } from './kit.js';
import { drawFace, expression } from '../anime/face.js';
import { silhouette, celShadow, ellipse, pose, groundShadow, chibiLegs } from '../anime/draw2d.js';

export const C = {
  fur: '#f3a85c',
  shade: '#e48c43',
  cream: '#fff4e2',
  creamShade: '#f3dcc0',
  ear: '#ffe6cf',
  line: '#8a4b2a',
  eye: '#a0582a',
  lash: '#4a2618',
  nose: '#2e2220',
  tongue: '#ff8597',
  blush: '#ff8f7a',
};

// Face spec in the 200×200 box, head centred at (100, 100) with radius ~62 (shared with the 3D face decal).
export function faceSpec(cx, cy, k = 1) {
  return {
    cx,
    cy,
    eye: { dx: 28 * k, y: -4 * k, w: 29 * k, h: 33 * k, iris: C.eye, lash: C.lash, slit: false },
    brow: null,
    mouth: { y: 29 * k, w: 28 * k, style: 'dog', line: C.line, color: '#7a2433', tongue: C.tongue, fang: false, teeth: false },
    blush: { dx: 43 * k, y: 17 * k, rx: 11 * k, color: C.blush },
    nose(ctx) {
      // glossy black button: rounded inverted triangle with a highlight
      ctx.fillStyle = C.nose;
      ctx.beginPath();
      ctx.moveTo(cx - 7.5 * k, cy + 14 * k);
      ctx.quadraticCurveTo(cx, cy + 11 * k, cx + 7.5 * k, cy + 14 * k);
      ctx.quadraticCurveTo(cx + 7 * k, cy + 20 * k, cx, cy + 22 * k);
      ctx.quadraticCurveTo(cx - 7 * k, cy + 20 * k, cx - 7.5 * k, cy + 14 * k);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(cx - 2.5 * k, cy + 14.6 * k, 2.6 * k, 1.4 * k, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // philtrum down to the ω
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1.6 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 22 * k);
      ctx.lineTo(cx, cy + 27 * k);
      ctx.stroke();
    },
  };
}

/** Cream shiba mask (cheeks + muzzle) and eyebrow dots, painted under the features. */
export function paintMask(ctx, cx, cy, k) {
  const P = (x, y) => [cx + x * k, cy + y * k];
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.moveTo(...P(-74, 2));
  ctx.bezierCurveTo(...P(-52, 24), ...P(-26, 24), ...P(-13, 10));
  ctx.quadraticCurveTo(...P(0, -2), ...P(13, 10));
  ctx.bezierCurveTo(...P(26, 24), ...P(52, 24), ...P(74, 2));
  ctx.bezierCurveTo(...P(78, 48), ...P(40, 74), ...P(0, 74));
  ctx.bezierCurveTo(...P(-40, 74), ...P(-78, 48), ...P(-74, 2));
  ctx.fill();
  // eyebrow dots
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * 23 * k, cy - 33 * k, 7 * k, 4.6 * k, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Eyes, nose, mouth, blush — plus a little tongue peeking out when happy. */
export function paintFeatures(ctx, rig, cx, cy, k) {
  drawFace(ctx, rig, faceSpec(cx, cy, k));
  const ex = expression(rig);
  if (ex.happy > 0.3 && ex.open < 0.08) {
    const x = cx + 5 * k;
    const y = cy + 31 * k;
    ctx.fillStyle = C.tongue;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1.4 * k;
    ctx.beginPath();
    ctx.moveTo(x - 5 * k, y);
    ctx.lineTo(x - 5 * k, y + 4 * k);
    ctx.arc(x, y + 4 * k, 5 * k, Math.PI, 0, true);
    ctx.lineTo(x + 5 * k, y);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + 1 * k);
    ctx.lineTo(x, y + 5 * k);
    ctx.lineWidth = 1 * k;
    ctx.stroke();
  }
}

/** Everything painted on the face (also the 3D decal). */
export function paintFace(ctx, rig, cx, cy, k) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4 * k, 72 * k, 68 * k, 0, 0, Math.PI * 2);
  ctx.clip();
  paintMask(ctx, cx, cy, k);
  ctx.restore();
  paintFeatures(ctx, rig, cx, cy, k);
}

function head(ctx, rig, cx, cy, k) {
  const ex = expression(rig);
  const perk = (ex.level * 4 + ex.surprised * 6) * k;
  const twitch = Math.max(0, Math.sin(rig.time * 1.5) ** 40) * 0.22;
  const earPts = (s) => [
    [cx + s * 16 * k, cy - 46 * k],
    [cx + s * 46 * k, cy - 88 * k - perk],
    [cx + s * 66 * k, cy - 18 * k],
  ];
  const ear = (s, inset = 1, drop = 0) => (c) => {
    const p = earPts(s);
    const g = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
    const q = p.map(([x, y]) => [g[0] + (x - g[0]) * inset, g[1] + (y - g[1]) * inset + drop]);
    c.moveTo(q[0][0], q[0][1]);
    c.quadraticCurveTo((q[0][0] + q[1][0]) / 2 - s * 5 * k, (q[0][1] + q[1][1]) / 2, q[1][0] - s * 2 * k, q[1][1] + 3 * k);
    c.quadraticCurveTo(q[1][0], q[1][1] - 2 * k, q[1][0] + s * 3 * k, q[1][1] + 4 * k);
    c.quadraticCurveTo((q[1][0] + q[2][0]) / 2 + s * 7 * k, (q[1][1] + q[2][1]) / 2, q[2][0], q[2][1]);
    c.closePath();
  };
  const skull = ellipse(cx, cy, 66 * k, 57 * k);
  const cheek = (s) => (c) => {
    c.moveTo(cx + s * 52 * k, cy + 10 * k);
    c.quadraticCurveTo(cx + s * 70 * k, cy + 18 * k, cx + s * 76 * k, cy + 30 * k);
    c.quadraticCurveTo(cx + s * 64 * k, cy + 30 * k, cx + s * 66 * k, cy + 38 * k);
    c.quadraticCurveTo(cx + s * 52 * k, cy + 48 * k, cx + s * 30 * k, cy + 52 * k);
    c.closePath();
  };
  // ears (drawn with their own outline so the twitching one can rotate)
  for (const s of [-1, 1]) {
    ctx.save();
    if (s < 0 && twitch > 0.01) {
      ctx.translate(cx - 40 * k, cy - 46 * k);
      ctx.rotate(-twitch);
      ctx.translate(-(cx - 40 * k), -(cy - 46 * k));
    }
    silhouette(ctx, [ear(s)], C.fur, C.line, 2.6 * k);
    ctx.fillStyle = C.ear;
    ctx.beginPath();
    ear(s, 0.55, 7 * k)(ctx);
    ctx.fill();
    ctx.restore();
  }
  silhouette(ctx, [skull, cheek(-1), cheek(1)], C.fur, C.line, 2.6 * k);
  ctx.fillStyle = C.cream;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    cheek(s)(ctx);
    ctx.fill();
  }
  ctx.save();
  ctx.beginPath();
  skull(ctx);
  ctx.clip();
  paintMask(ctx, cx, cy, k);
  ctx.restore();
  celShadow(ctx, skull, 'rgba(200,100,40,0.2)', -12 * k, -14 * k);
  paintFeatures(ctx, rig, cx, cy, k);
}

/** Curled shiba tail; wags faster while speaking. */
function tail(ctx, rig, x, y, k) {
  const lv = Math.min(1, rig.level * 1.5);
  const sw = Math.sin(rig.time * 3) * 0.18 * (1 - lv) + Math.sin(rig.time * 11) * 0.22 * lv + rig.walking * Math.sin(rig.walkPhase * 2) * 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sw);
  ctx.lineCap = 'round';
  // a donut curl: up from the rump, then one loop
  const path = (c) => {
    c.moveTo(0, 0);
    c.quadraticCurveTo(26 * k, -2 * k, 28 * k, -26 * k);
    c.arc(15 * k, -28 * k, 13 * k, 0.15, -4.3, true);
  };
  for (const [col, w] of [[C.line, 18], [C.fur, 12.5]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w * k;
    ctx.beginPath();
    path(ctx);
    ctx.stroke();
  }
  // cream underside along the inside of the curl
  ctx.strokeStyle = C.cream;
  ctx.lineWidth = 4 * k;
  ctx.beginPath();
  ctx.arc(15 * k, -28 * k, 9.5 * k, -0.2, -3.6, true);
  ctx.stroke();
  ctx.restore();
}

export default defineAvatar2D(
  { id: 'dog', name: 'Pumi', kind: 'Dog', tagline: 'Loyal pair-programmer', palette: { primary: C.fur, secondary: C.cream, eye: C.eye } },
  (ctx, rig, { variant }) => {
    if (variant === 'full') {
      groundShadow(ctx, 100, 192, 38);
      pose(ctx, rig, { variant, pivotY: 190 });
      tail(ctx, rig, 120, 160, 0.95);
      chibiLegs(ctx, rig, { x: 100, y: 172, spread: 12, len: 14, w: 14, fill: C.fur, line: C.line });
      const body = ellipse(100, 150, 30, 28);
      silhouette(ctx, [body], C.fur, C.line, 2.4);
      celShadow(ctx, body, C.shade, -8, -8);
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.ellipse(100, 154, 18, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const s of [-1, 1]) {
        const sw = Math.sin(rig.walkPhase + (s > 0 ? 0 : Math.PI)) * 4 * rig.walking;
        silhouette(ctx, [ellipse(100 + s * 15 + sw, 168, 8, 6.5)], C.cream, C.line, 2.2);
      }
      ctx.save();
      ctx.translate(100, 82);
      ctx.rotate(Math.sin(rig.time * 1.3) * 0.04);
      ctx.translate(-100, -82);
      head(ctx, rig, 100, 82, 0.78);
      ctx.restore();
      return;
    }
    // face variant: head and shoulders
    pose(ctx, rig, { variant, pivotY: 200 });
    tail(ctx, rig, 140, 194, 1.1);
    const body = (c) => c.ellipse(100, 206, 52, 40, 0, 0, Math.PI * 2);
    silhouette(ctx, [body], C.fur, C.line, 2.6);
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.ellipse(100, 206, 30, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(100, 102);
    ctx.rotate(Math.sin(rig.time * 1.3) * 0.035 + rig.lookX * 0.05);
    ctx.translate(-100, -102);
    head(ctx, rig, 100, 102, 1);
    ctx.restore();
  },
);
