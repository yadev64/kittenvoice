// Drawing kit shared by all 2D avatars. Coordinates: the avatar draws in a virtual 200×200 box
// (face variant: head centred at 100,100; full variant: feet on y=190) and the kit scales it to the canvas.
import { reactionOffset } from '../rig.js';

export function setupCanvas(container) {
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const state = { canvas, ctx, w: 1, h: 1, dpr: 1 };
  state.resize = (w = container.clientWidth, h = container.clientHeight) => {
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.w = Math.max(1, w);
    state.h = Math.max(1, h);
    canvas.width = Math.round(state.w * state.dpr);
    canvas.height = Math.round(state.h * state.dpr);
  };
  state.resize();
  /** Clear and set a transform so the avatar can draw in a 200×200 virtual box. */
  state.begin = () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const s = (Math.min(state.w, state.h) / 200) * state.dpr;
    ctx.setTransform(s, 0, 0, s, (canvas.width - 200 * s) / 2, (canvas.height - 200 * s) / 2);
  };
  state.dispose = () => canvas.remove();
  return state;
}

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Translate/rotate/squash for bob, reactions, and facing (full variant). Call inside save/restore. */
export function applyBody(ctx, rig, { pivotX = 100, pivotY = 150, bobAmp = 2.5, variant = 'face' } = {}) {
  const r = reactionOffset(rig);
  const walkBounce = variant === 'full' ? Math.abs(Math.sin(rig.walkPhase)) * -4 * rig.walking : 0;
  ctx.translate(pivotX, pivotY + rig.bob * bobAmp - r.y * 60 + walkBounce);
  ctx.rotate(r.rot + (variant === 'full' ? Math.sin(rig.walkPhase) * 0.04 * rig.walking : 0));
  const spinScale = Math.cos(r.spin); // a 2D "spin" is a flip around the vertical axis
  ctx.scale(spinScale * (variant === 'full' && rig.facing < 0 && rig.walking > 0.3 ? -1 : 1), r.squash);
  ctx.translate(-pivotX, -pivotY);
}

export function softShadow(ctx, x, y, rx, alpha = 0.25) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, rx * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Accent halo that swells with voice level. */
export function halo(ctx, x, y, r, accent, level) {
  const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * (1.15 + level * 0.35));
  g.addColorStop(0, hexA(accent, 0.0));
  g.addColorStop(0.6, hexA(accent, 0.12 + level * 0.25));
  g.addColorStop(1, hexA(accent, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * (1.15 + level * 0.35), 0, Math.PI * 2);
  ctx.fill();
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Lighten (+) or darken (−) a '#rrggbb' colour. Only accepts hex input. */
export function shade(hex, amt) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`shade() needs #rrggbb, got ${hex}`);
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(clamp(c + amt * 255, 0, 255));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Vertical body gradient: light top, darker bottom. */
export function bodyFill(ctx, hex, y0, y1, light = 0.12, dark = -0.12) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, shade(hex, light));
  g.addColorStop(1, shade(hex, dark));
  return g;
}

/**
 * A big cartoon eye: sclera, iris, pupil, highlights, and an eyelid that closes with blink.
 * opts: { r, iris, pupil = '#0b0f16', lid, sclera = '#fff', irisR = 0.62, lookX, lookY, blink, angry = 0 }
 */
export function eye(ctx, x, y, o) {
  const r = o.r;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * (o.squashY ?? 1), 0, 0, Math.PI * 2);
  ctx.fillStyle = o.sclera ?? '#ffffff';
  ctx.fill();
  ctx.clip();
  const ix = x + (o.lookX || 0) * r * 0.35;
  const iy = y + (o.lookY || 0) * r * 0.3;
  const ir = r * (o.irisR ?? 0.62);
  if (o.iris) {
    const g = ctx.createRadialGradient(ix - ir * 0.3, iy - ir * 0.3, ir * 0.1, ix, iy, ir);
    g.addColorStop(0, shade(o.iris, 0.18));
    g.addColorStop(1, shade(o.iris, -0.12));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(ix, iy, ir, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = o.pupil ?? '#0b0f16';
  ctx.beginPath();
  if (o.slit) ctx.ellipse(ix, iy, ir * 0.22, ir * 0.85, 0, 0, Math.PI * 2);
  else ctx.arc(ix, iy, ir * (o.pupilR ?? 0.55), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(ix - ir * 0.32, iy - ir * 0.36, ir * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix + ir * 0.28, iy + ir * 0.3, ir * 0.1, 0, Math.PI * 2);
  ctx.fill();
  // eyelid
  const b = clamp(o.blink || 0);
  if (b > 0.01 && o.lid) {
    ctx.fillStyle = o.lid;
    ctx.beginPath();
    ctx.rect(x - r - 1, y - r - 1, r * 2 + 2, (r * 2 + 2) * b);
    ctx.fill();
    ctx.strokeStyle = shade(o.lid, -0.25);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - r, y - r + (r * 2 + 2) * b);
    ctx.lineTo(x + r, y - r + (r * 2 + 2) * b);
    ctx.stroke();
  }
  ctx.restore();
  if (o.outline) {
    ctx.strokeStyle = o.outline;
    ctx.lineWidth = o.outlineW ?? 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (o.squashY ?? 1), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/**
 * A cartoon mouth driven by mouthOpen/mouthWide. Closed = a smile line; open = a rounded shape with
 * tongue. opts: { w, open, wide, smile = 0.5, color = '#3a0d16', tongue = '#ff7a8a', line = '#2a1a1a', teeth }
 */
export function mouth(ctx, x, y, o) {
  const open = clamp(o.open);
  const wide = clamp(o.wide ?? 0.5);
  const w = o.w * (0.72 + wide * 0.45 - open * 0.12);
  const h = o.w * (0.06 + open * 0.62) * (1.15 - wide * 0.3);
  const smile = (o.smile ?? 0.5) * o.w * 0.18;
  ctx.save();
  if (open < 0.06) {
    ctx.strokeStyle = o.line ?? '#2a1a1a';
    ctx.lineWidth = o.lineW ?? 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.quadraticCurveTo(x, y + smile * 2, x + w / 2, y);
    ctx.stroke();
    ctx.restore();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y);
  ctx.bezierCurveTo(x - w / 2, y - h * 0.35 + smile * 0.3, x + w / 2, y - h * 0.35 + smile * 0.3, x + w / 2, y);
  ctx.bezierCurveTo(x + w / 2, y + h * 1.1 + smile, x - w / 2, y + h * 1.1 + smile, x - w / 2, y);
  ctx.closePath();
  ctx.fillStyle = o.color ?? '#3a0d16';
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (o.teeth) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - w / 2, y - h * 0.4, w, h * 0.28);
  }
  ctx.fillStyle = o.tongue ?? '#ff7a8a';
  ctx.beginPath();
  ctx.ellipse(x, y + h * 0.85 + smile * 0.6, w * 0.32, h * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (o.outline) {
    ctx.strokeStyle = o.outline;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** Two little walking legs/feet for full-body variants. */
export function legs(ctx, rig, { x = 100, y = 172, spread = 16, len = 16, w = 9, color = '#333', foot }) {
  const ph = rig.walkPhase;
  for (const side of [-1, 1]) {
    const swing = Math.sin(ph + (side > 0 ? Math.PI : 0)) * 7 * rig.walking;
    const lift = Math.max(0, Math.cos(ph + (side > 0 ? Math.PI : 0))) * 4 * rig.walking;
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + side * spread, y);
    ctx.lineTo(x + side * spread + swing, y + len - lift);
    ctx.stroke();
    if (foot) {
      ctx.fillStyle = foot;
      ctx.beginPath();
      ctx.ellipse(x + side * spread + swing + 3, y + len - lift + 2, w * 0.9, w * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Standard create() wrapper: handles canvas, resize, accent and dispose; `draw(ctx, rig, env)` does the art. */
export function defineAvatar2D(meta, draw) {
  return {
    ...meta,
    create(container, opts = {}) {
      const c = setupCanvas(container);
      const env = { accent: opts.accent || '#38e1ff', variant: opts.variant || 'face' };
      return {
        update(rig) {
          c.begin();
          c.ctx.save();
          draw(c.ctx, rig, env);
          c.ctx.restore();
        },
        resize: (w, h) => c.resize(w, h),
        setAccent: (hex) => (env.accent = hex),
        dispose: () => c.dispose(),
      };
    },
  };
}
