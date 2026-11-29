// Buddy — anime chibi kid sidekick: big round head, glossy chestnut hair with swept bangs and a bouncy ahoge,
// huge violet-blue eyes, tiny smile, purple hoodie. The face is shared with the 3D Buddy's face decal.
import { defineAvatar2D } from './kit.js';
import { drawFace, drawBrows, expression } from '../anime/face.js';
import { silhouette, celShadow, ellipse, pose, groundShadow } from '../anime/draw2d.js';

export const C = {
  skin: '#ffe0cc',
  skinShade: '#f7c3ab',
  skinLine: '#b0705a',
  hair: '#6b3f33',
  hairShade: '#542f28',
  hairHi: '#93604c',
  hairLine: '#38201b',
  eye: '#6a63ff',
  lash: '#3a2024',
  brow: '#5a332b',
  blush: '#ff8fa3',
  hoodie: '#7b6cff',
  hoodieShade: '#6656e6',
  hoodieLine: '#3f3592',
  string: '#fff6fb',
  pants: '#3b3d6b',
  pantsLine: '#22234a',
  shoe: '#ffffff',
  sole: '#ffb3c8',
};

// Face spec in the 200×200 box, head centred at (100, 100) with radius ~62 (shared with the 3D face decal).
export function faceSpec(cx, cy, k = 1) {
  return {
    cx,
    cy,
    eye: { dx: 27 * k, y: 7 * k, w: 29 * k, h: 35 * k, iris: C.eye, lash: C.lash },
    brow: { y: -23 * k, w: 17 * k, color: C.brow, thick: 2.6 * k },
    mouth: { y: 36 * k, w: 22 * k, style: 'smile', line: C.skinLine, color: '#8a2a3c', tongue: '#ff8fa3' },
    blush: { dx: 41 * k, y: 26 * k, rx: 11 * k, color: C.blush },
    nose(ctx) {
      ctx.strokeStyle = C.skinLine;
      ctx.lineWidth = 1.6 * k;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 0.5 * k, cy + 22 * k);
      ctx.lineTo(cx - 1.5 * k, cy + 25 * k);
      ctx.stroke();
    },
  };
}

/** Everything painted on the face: blush, eyes, brows, nose, mouth (also the 3D decal). */
export function paintFace(ctx, rig, cx, cy, k) {
  drawFace(ctx, rig, faceSpec(cx, cy, k));
}

// ── head pieces (all relative to the head centre and scale k) ────────────
const skull = (cx, cy, k) => (c) => {
  c.moveTo(cx, cy - 62 * k);
  c.bezierCurveTo(cx + 40 * k, cy - 62 * k, cx + 62 * k, cy - 36 * k, cx + 61 * k, cy + 2 * k);
  c.bezierCurveTo(cx + 60 * k, cy + 34 * k, cx + 36 * k, cy + 58 * k, cx, cy + 59 * k);
  c.bezierCurveTo(cx - 36 * k, cy + 58 * k, cx - 60 * k, cy + 34 * k, cx - 61 * k, cy + 2 * k);
  c.bezierCurveTo(cx - 62 * k, cy - 36 * k, cx - 40 * k, cy - 62 * k, cx, cy - 62 * k);
  c.closePath();
};

// Bang lock tips and the notches between them (side-swept to the left), right → left.
const BANGS = [
  [60, -20], [55, -2], [46, -34], [27, -17], [18, -42], [0, -21], [-6, -44], [-25, -15], [-30, -38], [-50, -4], [-60, -20],
];

const fringe = (cx, cy, k, sway) => (c) => {
  const P = (x, y) => [cx + x * k, cy + y * k];
  // outer crown arc, left → right, slightly bigger than the skull
  c.moveTo(...P(-60, -20));
  c.bezierCurveTo(...P(-70, -56), ...P(-42, -80), ...P(0, -80));
  c.bezierCurveTo(...P(42, -80), ...P(70, -56), ...P(60, -20));
  // zig-zag lower edge, right → left: curved strokes down to each tip, straighter strokes back up
  for (let i = 1; i < BANGS.length; i++) {
    const [x0, y0] = BANGS[i - 1];
    const [x1, y1] = BANGS[i];
    const tip = i % 2 === 1;
    const sx = tip ? sway * (1 - Math.abs(x1) / 80) : 0;
    if (tip) c.quadraticCurveTo(...P(x0 - 2, (y0 + y1) / 2 + 6), ...P(x1 + sx, y1));
    else c.quadraticCurveTo(...P((x0 + x1) / 2 + 3, (y0 + y1) / 2), ...P(x1, y1));
  }
  c.closePath();
};

const sideLock = (cx, cy, k, s, sway) => (c) => {
  const P = (x, y) => [cx + s * x * k, cy + y * k];
  c.moveTo(...P(54, -34));
  c.quadraticCurveTo(...P(70, 4), ...P(58 + sway * 0.5, 50));
  c.quadraticCurveTo(...P(52, 22), ...P(42, 0));
  c.closePath();
};

function ahoge(ctx, rig, cx, cy, k) {
  const ex = expression(rig);
  const bounce = Math.sin(rig.time * 2.1) * 0.08 + ex.level * Math.sin(rig.time * 15) * 0.22 + ex.surprised * 0.35 - ex.happy * 0.15;
  ctx.save();
  ctx.translate(cx + 6 * k, cy - 76 * k);
  ctx.rotate(bounce);
  const strand = (c) => {
    c.moveTo(-4 * k, 4 * k);
    c.bezierCurveTo(-8 * k, -18 * k, 4 * k, -30 * k, 20 * k, -28 * k);
    c.bezierCurveTo(10 * k, -24 * k, 2 * k, -14 * k, 4 * k, 4 * k);
    c.closePath();
  };
  silhouette(ctx, [strand], C.hair, C.hairLine, 1.8 * k);
  ctx.restore();
}

function head(ctx, rig, cx, cy, k) {
  const sway = Math.sin(rig.time * 1.6) * 2.2 + Math.sin(rig.walkPhase) * 2 * rig.walking;
  const hairLw = 2.4 * k;
  // back hair (short bob behind the head)
  const back = (c) => {
    const P = (x, y) => [cx + x * k, cy + y * k];
    c.moveTo(...P(-68, -6));
    c.bezierCurveTo(...P(-74, -64), ...P(74, -64), ...P(68, -6));
    c.quadraticCurveTo(...P(76, 18), ...P(76 + sway * 0.3, 42));
    c.quadraticCurveTo(...P(66, 34), ...P(60, 30));
    c.quadraticCurveTo(...P(62, 46), ...P(54 + sway * 0.3, 56));
    c.quadraticCurveTo(...P(44, 40), ...P(30, 36));
    c.lineTo(...P(-30, 36));
    c.quadraticCurveTo(...P(-44, 40), ...P(-54 + sway * 0.3, 56));
    c.quadraticCurveTo(...P(-62, 46), ...P(-60, 30));
    c.quadraticCurveTo(...P(-66, 34), ...P(-76 + sway * 0.3, 42));
    c.quadraticCurveTo(...P(-76, 18), ...P(-68, -6));
    c.closePath();
  };
  silhouette(ctx, [back], C.hairShade, C.hairLine, hairLw);
  ahoge(ctx, rig, cx, cy, k);
  // face
  const face = skull(cx, cy, k);
  silhouette(ctx, [face], C.skin, C.skinLine, 2.4 * k);
  // cel shadow cast by the hair along the hairline
  ctx.save();
  ctx.beginPath();
  face(ctx);
  ctx.clip();
  ctx.translate(0, 7 * k);
  ctx.fillStyle = C.skinShade;
  ctx.beginPath();
  fringe(cx, cy, k, sway)(ctx);
  ctx.fill();
  ctx.restore();
  paintFace(ctx, rig, cx, cy, k);
  // front hair: fringe + side locks as one silhouette
  const front = [fringe(cx, cy, k, sway), sideLock(cx, cy, k, -1, sway), sideLock(cx, cy, k, 1, -sway)];
  silhouette(ctx, front, C.hair, C.hairLine, hairLw);
  celShadow(ctx, front[0], C.hairShade, -8 * k, -9 * k);
  // glossy "angel ring": little leaf-shaped highlights along the crown
  ctx.fillStyle = C.hairHi;
  for (const [x, y, r] of [[-38, -52, -0.7], [-16, -63, -0.25], [8, -65, 0.12], [30, -58, 0.5]]) {
    ctx.save();
    ctx.translate(cx + x * k, cy + y * k);
    ctx.rotate(r);
    ctx.beginPath();
    ctx.moveTo(-10 * k, 0);
    ctx.quadraticCurveTo(0, -6 * k, 10 * k, 0);
    ctx.quadraticCurveTo(0, 3 * k, -10 * k, 0);
    ctx.fill();
    ctx.restore();
  }
  // anime brows read through the fringe
  drawBrows(ctx, cx, cy + 7 * k, faceSpec(cx, cy, k), expression(rig));
}

/** A round-capped limb with an outline (sleeves, legs). */
function limb(ctx, x1, y1, x2, y2, w, fill, line, lw = 2.2) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [col, ww] of [[line, w + lw * 2], [fill, w]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = ww;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawstrings(ctx, x, y, len, k = 1) {
  ctx.strokeStyle = C.string;
  ctx.lineCap = 'round';
  ctx.lineWidth = 2.2 * k;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 7 * k, y);
    ctx.quadraticCurveTo(x + s * 8 * k, y + len * 0.6, x + s * 6 * k, y + len);
    ctx.stroke();
    ctx.fillStyle = C.string;
    ctx.beginPath();
    ctx.roundRect(x + s * 6 * k - 1.8 * k, y + len - 1, 3.6 * k, 5 * k, 1.5 * k);
    ctx.fill();
  }
}

export default defineAvatar2D(
  { id: 'buddy', name: 'Tavi', kind: 'Buddy', tagline: 'Friendly anime sidekick', palette: { primary: C.hoodie, secondary: C.hair, eye: C.eye } },
  (ctx, rig, { variant }) => {
    const tilt = Math.sin(rig.time * 1.3) * 0.035;
    if (variant === 'full') {
      groundShadow(ctx, 100, 192, 36);
      pose(ctx, rig, { variant, pivotY: 190 });
      // legs + sneakers
      for (const s of [-1, 1]) {
        const ph = rig.walkPhase + (s > 0 ? Math.PI : 0);
        const sw = Math.sin(ph) * 6 * rig.walking;
        const lift = Math.max(0, Math.cos(ph)) * 4 * rig.walking;
        limb(ctx, 100 + s * 9, 160, 100 + s * 9 + sw, 180 - lift, 11, C.pants, C.pantsLine);
        const shoe = ellipse(100 + s * 10 + sw + s * 1.5, 185 - lift, 9.5, 6);
        silhouette(ctx, [shoe], C.shoe, C.hoodieLine, 2);
        ctx.fillStyle = C.sole;
        ctx.fillRect(100 + s * 10 + sw + s * 1.5 - 9, 187.5 - lift, 18, 2.5);
      }
      // arms (behind the torso's outline so they read as sleeves)
      const arm = (s) => {
        const sw = Math.sin(rig.walkPhase + (s > 0 ? 0 : Math.PI)) * 7 * rig.walking;
        const wave = s > 0 ? rig.level * Math.sin(rig.time * 6) * 2 : 0;
        return [100 + s * 22, 122, 100 + s * 30 + sw * 0.4, 148 + wave, sw];
      };
      for (const s of [-1, 1]) {
        const [x1, y1, x2, y2] = arm(s);
        limb(ctx, x1, y1, x2, y2, 12, C.hoodie, C.hoodieLine);
      }
      // torso
      const torso = (c) => c.roundRect(76, 108, 48, 56, [16, 16, 10, 10]);
      silhouette(ctx, [torso], C.hoodie, C.hoodieLine, 2.2);
      celShadow(ctx, torso, C.hoodieShade, -7, -6);
      // kangaroo pocket
      ctx.strokeStyle = C.hoodieLine;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(86, 160);
      ctx.lineTo(89, 144);
      ctx.lineTo(111, 144);
      ctx.lineTo(114, 160);
      ctx.stroke();
      // hood collar + drawstrings
      silhouette(ctx, [ellipse(100, 110, 20, 8)], C.hoodieShade, C.hoodieLine, 1.8);
      drawstrings(ctx, 100, 112, 18, 0.8);
      // hands
      for (const s of [-1, 1]) {
        const [, , x2, y2] = arm(s);
        silhouette(ctx, [ellipse(x2, y2 + 5, 5.5, 5.5)], C.skin, C.skinLine, 1.8);
      }
      ctx.save();
      ctx.translate(100, 108);
      ctx.rotate(tilt);
      ctx.translate(-100, -108);
      head(ctx, rig, 100, 71, 0.62);
      ctx.restore();
      return;
    }
    // face variant: head and shoulders
    pose(ctx, rig, { variant, pivotY: 200 });
    const body = ellipse(100, 212, 62, 44);
    silhouette(ctx, [body], C.hoodie, C.hoodieLine, 2.6);
    celShadow(ctx, body, C.hoodieShade, -9, -8);
    // hood collar around the neck
    silhouette(ctx, [ellipse(100, 167, 34, 12)], C.hoodieShade, C.hoodieLine, 2.2);
    // neck with the chin's shadow
    const neck = (c) => c.roundRect(88, 146, 24, 28, 9);
    silhouette(ctx, [neck], C.skin, C.skinLine, 2);
    ctx.save();
    ctx.beginPath();
    neck(ctx);
    ctx.clip();
    ctx.fillStyle = C.skinShade;
    ctx.fillRect(85, 140, 30, 24);
    ctx.restore();
    drawstrings(ctx, 100, 171, 24);
    ctx.save();
    ctx.translate(100, 100);
    ctx.rotate(tilt + rig.lookX * 0.05);
    ctx.translate(-100, -100);
    head(ctx, rig, 100, 105, 0.9);
    ctx.restore();
  },
);
