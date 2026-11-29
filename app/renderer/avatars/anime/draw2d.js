// Small Canvas-2D helpers for the anime characters: unified outlines, cel shadows, and the body pose.
import { reactionOffset } from '../rig.js';

/**
 * Draw several shapes as one silhouette with a single outline: stroke all of them thick in the line colour first,
 * then fill all of them. `shapes` = array of (ctx) => void that build a path (no fill/stroke).
 */
export function silhouette(ctx, shapes, fill, line, width = 3) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = line;
  ctx.lineWidth = width * 2;
  for (const s of shapes) {
    ctx.beginPath();
    s(ctx);
    ctx.stroke();
  }
  ctx.fillStyle = fill;
  for (const s of shapes) {
    ctx.beginPath();
    s(ctx);
    ctx.fill();
  }
  ctx.restore();
}

/** Hard-edged cel shadow inside `clipShape`: the clip shape minus the same shape shifted towards the light. */
export function celShadow(ctx, clipShape, color, dx = -10, dy = -12) {
  ctx.save();
  ctx.beginPath();
  clipShape(ctx);
  ctx.clip();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.rect(-1000, -1000, 3000, 3000);
  ctx.translate(dx, dy);
  clipShape(ctx);
  ctx.fill('evenodd');
  ctx.restore();
}

export const ellipse = (x, y, rx, ry, rot = 0) => (ctx) => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);

/** Bob, reactions, walk bounce and facing flip for a 2D character drawn in the 200×200 box. */
export function pose(ctx, rig, { pivotY = 190, variant = 'face' } = {}) {
  const r = reactionOffset(rig);
  const full = variant === 'full';
  const bounce = full ? -Math.abs(Math.sin(rig.walkPhase)) * 5 * rig.walking : 0;
  ctx.translate(100, pivotY + rig.bob * 1.6 - r.y * 55 + bounce);
  ctx.rotate(r.rot + (full ? Math.sin(rig.walkPhase) * 0.035 * rig.walking : 0));
  ctx.scale(Math.cos(r.spin) * (full && rig.facing < 0 && rig.walking > 0.3 ? -1 : 1), r.squash);
  ctx.translate(-100, -pivotY);
}

export function groundShadow(ctx, x, y, rx, a = 0.18) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(40,20,50,${a})`);
  g.addColorStop(1, 'rgba(40,20,50,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Stubby chibi legs that walk. */
export function chibiLegs(ctx, rig, { x = 100, y = 170, spread = 13, len = 14, w = 13, fill, line, lw = 2.5 }) {
  for (const s of [-1, 1]) {
    const ph = rig.walkPhase + (s > 0 ? Math.PI : 0);
    const swing = Math.sin(ph) * 6 * rig.walking;
    const lift = Math.max(0, Math.cos(ph)) * 4 * rig.walking;
    silhouette(ctx, [(c) => c.roundRect(x + s * spread - w / 2 + swing, y - 4 - lift, w, len + 4, w / 2)], fill, line, lw);
  }
}
