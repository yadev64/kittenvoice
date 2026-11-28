// Anime facial features drawn with Canvas 2D. Shared by the 2D characters and by the painted face decal on the
// 3D characters, so a character's face is identical in both styles.
//
// Everything is drawn relative to a face spec in the caller's coordinate space:
//   drawFace(ctx, rig, {
//     cx, cy,                 // face centre
//     eye: { dx, y, w, h, iris, lash, sclera?, tilt? },  // eye half-spacing, centre y offset, size, colours
//     brow?: { y, w, color, thick },
//     mouth: { y, w, style: 'smile'|'cat'|'beak'|'dog', color?, tongue?, line?, fang? },
//     blush?: { dx, y, rx, color },
//     line,                   // general outline/ink colour
//   })

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const c = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, t));
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}
export const darken = (hex, t) => mix(hex, '#000000', t);
export const lighten = (hex, t) => mix(hex, '#ffffff', t);

/** Expression values derived from the rig (one place, so 2D and 3D agree). */
export function expression(rig) {
  const r = rig.reaction;
  const t = rig.reactionT || 0;
  const pulse = Math.sin(Math.PI * clamp(t));
  return {
    happy: r === 'happy' || r === 'jump' ? pulse : 0,
    surprised: r === 'surprised' || r === 'pounce' ? pulse : 0,
    blink: clamp(rig.blink),
    open: clamp(rig.mouthOpen),
    wide: clamp(rig.mouthWide ?? 0.5),
    lookX: clamp(rig.lookX, -1, 1),
    lookY: clamp(rig.lookY, -1, 1),
    level: clamp(rig.level),
    speaking: rig.speaking,
  };
}

// ── eyes ──────────────────────────────────────────────────────────────────
function eyeShape(ctx, x, y, w, h, side) {
  // Anime eye: flatter, slightly slanted top; rounder bottom. `side` = -1 left, 1 right (outer corner side).
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - h * 0.05);
  ctx.bezierCurveTo(x - w * 0.42, y - h * 0.62 - (side < 0 ? h * 0.04 : 0), x + w * 0.42, y - h * 0.62 - (side > 0 ? h * 0.04 : 0), x + w / 2, y - h * 0.05);
  ctx.bezierCurveTo(x + w * 0.5, y + h * 0.6, x - w * 0.5, y + h * 0.6, x - w / 2, y - h * 0.05);
  ctx.closePath();
}

export function drawEye(ctx, x, y, side, e, ex) {
  const { w, h, iris, lash } = e;
  const lw = Math.max(1.2, w * 0.11);
  // Closed states: happy ^ arc, or blink ‿ curve.
  if (ex.happy > 0.35) {
    ctx.strokeStyle = lash;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.45, y + h * 0.12);
    ctx.quadraticCurveTo(x, y - h * 0.42, x + w * 0.45, y + h * 0.12);
    ctx.stroke();
    return;
  }
  const open = 1 - ex.blink;
  if (open < 0.22) {
    ctx.strokeStyle = lash;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.quadraticCurveTo(x, y + h * 0.2, x + w * 0.5, y);
    ctx.stroke();
    // little outer lash flick
    ctx.beginPath();
    ctx.moveTo(x + side * w * 0.5, y);
    ctx.lineTo(x + side * w * 0.62, y - h * 0.08);
    ctx.stroke();
    return;
  }
  const sur = ex.surprised;
  const hh = h * (0.25 + 0.75 * open) * (1 + sur * 0.12);
  const yy = y + (h - hh) * 0.35; // the lid comes down from the top
  ctx.save();
  eyeShape(ctx, x, yy, w, hh, side);
  ctx.fillStyle = e.sclera || '#ffffff';
  ctx.fill();
  ctx.clip();
  // Iris: tall, dark at the top, bright at the bottom.
  const ix = x + ex.lookX * w * 0.16;
  const iy = y + h * 0.06 + ex.lookY * h * 0.1;
  const irx = w * 0.36 * (1 - sur * 0.18);
  const iry = h * 0.46 * (1 - sur * 0.12);
  const g = ctx.createLinearGradient(0, iy - iry, 0, iy + iry);
  g.addColorStop(0, darken(iris, 0.55));
  g.addColorStop(0.45, iris);
  g.addColorStop(1, lighten(iris, 0.45));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = darken(iris, 0.5);
  ctx.lineWidth = Math.max(0.8, w * 0.035);
  ctx.stroke();
  // Pupil
  ctx.fillStyle = darken(iris, 0.8);
  ctx.beginPath();
  ctx.ellipse(ix, iy - iry * 0.05, irx * (e.slit ? 0.22 : 0.45) * (1 - sur * 0.4), iry * (e.slit ? 0.8 : 0.5) * (1 - sur * 0.3), 0, 0, Math.PI * 2);
  ctx.fill();
  // Lower iris glow
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.ellipse(ix, iy + iry * 0.55, irx * 0.6, iry * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  // Highlights: a big one upper-left, a small one lower-right.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(ix - irx * 0.35, iy - iry * 0.42, irx * 0.36, iry * 0.26, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ix + irx * 0.4, iy + iry * 0.3, irx * 0.14, 0, Math.PI * 2);
  ctx.fill();
  // Shadow of the upper lid on the eye.
  ctx.fillStyle = 'rgba(40,20,60,0.13)';
  ctx.beginPath();
  ctx.ellipse(x, yy - hh * 0.5, w * 0.6, hh * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Upper lash line: thick, with a flick at the outer corner.
  ctx.strokeStyle = lash;
  ctx.fillStyle = lash;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw * 1.15;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.52, yy - hh * 0.02);
  ctx.bezierCurveTo(x - w * 0.42, yy - hh * 0.64, x + w * 0.42, yy - hh * 0.64, x + w * 0.52, yy - hh * 0.02);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + side * w * 0.44, yy - hh * 0.28);
  ctx.quadraticCurveTo(x + side * w * 0.62, yy - hh * 0.3, x + side * w * 0.7, yy - hh * 0.48);
  ctx.lineWidth = lw * 0.9;
  ctx.stroke();
  // Lower lash hint at the outer half.
  ctx.lineWidth = lw * 0.45;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.moveTo(x + side * w * 0.08, yy + hh * 0.5);
  ctx.quadraticCurveTo(x + side * w * 0.32, yy + hh * 0.46, x + side * w * 0.46, yy + hh * 0.2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// ── brows, blush ─────────────────────────────────────────────────────────
export function drawBrows(ctx, cx, cy, spec, ex) {
  const b = spec.brow;
  if (!b) return;
  const lift = ex.level * b.w * 0.18 + ex.surprised * b.w * 0.35;
  ctx.strokeStyle = b.color;
  ctx.lineWidth = b.thick;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x = cx + s * spec.eye.dx;
    const y = cy + b.y - lift;
    ctx.beginPath();
    ctx.moveTo(x - s * b.w * 0.45, y + b.w * 0.06 - (ex.level > 0.4 ? b.w * 0.05 : 0));
    ctx.quadraticCurveTo(x, y - b.w * 0.14, x + s * b.w * 0.45, y + b.w * 0.08);
    ctx.stroke();
  }
}

export function drawBlush(ctx, cx, cy, spec, ex) {
  const b = spec.blush;
  if (!b) return;
  const a = 0.45 + ex.happy * 0.35 + ex.level * 0.1;
  for (const s of [-1, 1]) {
    const x = cx + s * b.dx;
    const y = cy + b.y;
    const g = ctx.createRadialGradient(x, y, 0, x, y, b.rx);
    g.addColorStop(0, hexA(b.color, a));
    g.addColorStop(1, hexA(b.color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, b.rx, b.rx * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // classic anime hatch marks
    ctx.strokeStyle = hexA('#ffffff', 0.7);
    ctx.lineWidth = Math.max(0.8, b.rx * 0.09);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * b.rx * 0.32 + b.rx * 0.08, y - b.rx * 0.2);
      ctx.lineTo(x + i * b.rx * 0.32 - b.rx * 0.08, y + b.rx * 0.2);
      ctx.stroke();
    }
  }
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ── mouth ────────────────────────────────────────────────────────────────
export function drawMouth(ctx, x, y, m, ex) {
  const line = m.line;
  const lw = Math.max(1, m.w * 0.09);
  let open = ex.open;
  if (ex.surprised > 0.3) open = Math.max(open, 0.45 * ex.surprised);
  const wide = ex.surprised > 0.3 ? 0.15 : ex.wide;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = line;
  ctx.lineWidth = lw;

  if (open < 0.08) {
    // Closed mouth shapes.
    const smile = 0.5 + ex.happy * 0.5;
    ctx.beginPath();
    if (m.style === 'cat' || m.style === 'dog') {
      // ω
      const w = m.w * 0.5;
      ctx.moveTo(x - w, y - w * 0.15);
      ctx.quadraticCurveTo(x - w * 0.5, y + w * 0.55 * smile + w * 0.2, x, y);
      ctx.quadraticCurveTo(x + w * 0.5, y + w * 0.55 * smile + w * 0.2, x + w, y - w * 0.15);
    } else {
      const w = m.w * (0.36 + ex.happy * 0.14);
      ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x, y + w * 0.55 * smile, x + w, y);
    }
    ctx.stroke();
    return;
  }

  // Open: a rounded "D" whose width follows `wide` (ee) and height follows `open` (ah/oh).
  const w = m.w * (0.5 + wide * 0.42 - open * 0.06) * (1 + ex.happy * 0.15);
  const h = m.w * (0.16 + open * 0.66) * (1.1 - wide * 0.35);
  const top = y - h * 0.18;
  const mouthPath = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top);
    ctx.quadraticCurveTo(x, top - h * 0.12 + (m.style === 'cat' || m.style === 'dog' ? h * 0.12 : 0), x + w / 2, top);
    ctx.bezierCurveTo(x + w * 0.52, top + h * 0.75, x + w * 0.25, top + h, x, top + h);
    ctx.bezierCurveTo(x - w * 0.25, top + h, x - w * 0.52, top + h * 0.75, x - w / 2, top);
    ctx.closePath();
  };
  mouthPath();
  ctx.fillStyle = m.color || '#6b1d2a';
  ctx.fill();
  ctx.save();
  ctx.clip();
  // tongue
  ctx.fillStyle = m.tongue || '#ff8a9a';
  ctx.beginPath();
  ctx.ellipse(x, top + h * 0.95, w * 0.34, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // upper teeth hint for wide shapes
  if (m.teeth !== false && wide > 0.45 && open > 0.25) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - w / 2, top - 1, w, h * 0.16);
  }
  ctx.restore();
  mouthPath(); // the tongue replaced the current path; outline the mouth itself
  ctx.stroke();
  if (m.fang) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.28, top + lw * 0.3);
    ctx.lineTo(x - w * 0.16, top + h * 0.28 + lw);
    ctx.lineTo(x - w * 0.06, top + lw * 0.3);
    ctx.fill();
  }
}

/** Draw the whole face. */
export function drawFace(ctx, rig, spec) {
  const ex = expression(rig);
  const { cx, cy } = spec;
  drawBlush(ctx, cx, cy, spec, ex);
  for (const s of [-1, 1]) {
    const e = spec.eye;
    ctx.save();
    const ex2 = { ...ex };
    ctx.translate(cx + s * e.dx, cy + e.y);
    if (e.tilt) ctx.rotate(-s * e.tilt);
    drawEye(ctx, 0, 0, s, { ...e, w: e.w, h: e.h }, ex2);
    ctx.restore();
  }
  drawBrows(ctx, cx, cy + spec.eye.y, spec, ex);
  if (spec.nose) spec.nose(ctx, ex);
  if (spec.mouth) drawMouth(ctx, cx, cy + spec.mouth.y, spec.mouth, ex);
}
