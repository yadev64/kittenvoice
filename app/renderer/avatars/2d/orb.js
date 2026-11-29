import { defineAvatar2D, clamp, lerp } from './kit.js';
import { reactionOffset } from '../rig.js';

// Magic Orb: a hovering plasma core inside a glass shell, ringed by orbiting energy. Every colour is
// derived from the accent each frame; glows use additive ('lighter') compositing.

const TAU = Math.PI * 2;
const rgbOf = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** rgba() of the accent mixed toward white (w>0) or black (w<0). */
const tint = (rgb, w, a) => {
  const m = rgb.map((c) => Math.round(w >= 0 ? lerp(c, 255, w) : c * (1 + w)));
  return `rgba(${m[0]},${m[1]},${m[2]},${a})`;
};
const hash = (i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const PARTICLES = Array.from({ length: 70 }, (_, i) => ({
  r: 1.18 + hash(i) * 0.5,
  speed: (0.25 + hash(i + 50) * 0.6) * (hash(i + 7) > 0.5 ? 1 : -1),
  phase: hash(i + 99) * TAU,
  tilt: (hash(i + 3) - 0.5) * 2.2,
  size: 0.6 + hash(i + 21) * 1.6,
  tw: hash(i + 13) * TAU,
}));

function glowDot(ctx, x, y, r, rgb, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, tint(rgb, 0.85, a));
  g.addColorStop(0.35, tint(rgb, 0.2, a * 0.6));
  g.addColorStop(1, tint(rgb, 0, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** One orbital ring as a tilted ellipse; draws either the back or front half. */
function ring(ctx, cx, cy, R, rgb, o, front) {
  const rx = R * o.scale;
  const ry = rx * o.flat;
  const [a0, a1] = front ? [0, Math.PI] : [Math.PI, TAU];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = tint(rgb, 0.1, (front ? 0.22 : 0.1) * o.glow);
  ctx.lineWidth = o.w * 4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, o.rot, a0, a1);
  ctx.stroke();
  ctx.strokeStyle = tint(rgb, 0.6, (front ? 0.85 : 0.35) * o.glow);
  ctx.lineWidth = o.w;
  // dashed energy segments that travel around the ring
  ctx.setLineDash(o.dash);
  ctx.lineDashOffset = -o.spin * R;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, o.rot, a0, a1);
  ctx.stroke();
  ctx.setLineDash([]);
  // a bright bead riding the ring
  const ba = o.spin * 1.3;
  const sb = Math.sin(ba);
  if (front === sb > 0) {
    const px = Math.cos(ba) * rx, py = sb * ry;
    const x = cx + px * Math.cos(o.rot) - py * Math.sin(o.rot);
    const y = cy + px * Math.sin(o.rot) + py * Math.cos(o.rot);
    glowDot(ctx, x, y, 5 + o.glow * 3, rgb, front ? 0.95 : 0.5);
  }
  ctx.restore();
}

export default defineAvatar2D(
  { id: 'orb', name: 'Aurel', kind: 'Magic Orb', tagline: 'Pure Jarvis energy', palette: { primary: '#38e1ff', secondary: '#0b2a4a', eye: '#e8fbff' } },
  (ctx, rig, { accent, variant }) => {
    const rgb = rgbOf(/^#[0-9a-f]{6}$/i.test(accent) ? accent : '#38e1ff');
    const full = variant === 'full';
    const t = rig.time;
    const lv = clamp(rig.level);
    const ro = reactionOffset(rig);
    const happy = rig.reaction === 'happy' ? Math.sin(Math.PI * rig.reactionT) : 0;
    const surp = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
    const burst = rig.reaction === 'happy' || rig.reaction === 'surprised' ? rig.reactionT : -1;

    // Hover-glide: bob + walk drift/tilt; no legs.
    const hover = Math.sin(t * 1.6) * 3 + rig.bob * 1.5 + Math.sin(rig.walkPhase * 0.5) * 3 * rig.walking;
    const R = (full ? 40 : 58) * (1 + lv * 0.04 + surp * 0.08);
    const cx = 100 + (full ? Math.sin(rig.walkPhase * 0.5) * 2 * rig.walking : 0);
    const cy = (full ? 118 : 100) + hover - ro.y * 50;
    const tiltA = ro.rot + (full ? rig.facing * 0.22 * rig.walking : 0);
    const spinX = Math.cos(ro.spin);

    if (full) {
      // glow pool on the floor, tighter/brighter as the orb dips
      const near = 1 - clamp((cy - 108) / -30 + 0.5) * 0.3;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cx, 186, 0, cx, 186, 46);
      g.addColorStop(0, tint(rgb, 0.3, (0.6 + lv * 0.35) * near));
      g.addColorStop(0.4, tint(rgb, 0, (0.25 + lv * 0.2) * near));
      g.addColorStop(1, tint(rgb, 0, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, 186, 46, 10, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    ctx.translate(cx, cy);
    ctx.rotate(tiltA);
    ctx.scale(spinX, 1);
    ctx.translate(-cx, -cy);

    // ── outer aura ──
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(cx, cy, R * 0.6, cx, cy, Math.min(96, R * (1.6 + lv * 0.3 + happy * 0.25)));
    aura.addColorStop(0, tint(rgb, 0, 0.28 + lv * 0.25));
    aura.addColorStop(0.45, tint(rgb, 0, 0.08 + lv * 0.1));
    aura.addColorStop(1, tint(rgb, 0, 0));
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 100, 0, TAU);
    ctx.fill();

    // ── rings and particles (back halves first) ──
    const flare = 1 + happy * 0.8 + surp * 1.2;
    const ringSpin = t * (0.6 + lv * 2.4) + burst * 3 * (burst >= 0);
    const rings = [
      { scale: 1.42 + surp * 0.12, flat: 0.26, rot: -0.32 + Math.sin(t * 0.4) * 0.06, w: 1.4, dash: [18, 7, 3, 7], spin: ringSpin, glow: (0.8 + lv * 0.6) * flare },
      { scale: 1.26 + happy * 0.1, flat: 0.5, rot: 0.55 + Math.sin(t * 0.3 + 1) * 0.08, w: 1, dash: [4, 6], spin: -ringSpin * 0.8 + 2, glow: (0.55 + lv * 0.5) * flare },
    ];
    const parts = PARTICLES.map((p, i) => {
      const a = p.phase + t * p.speed * (1 + lv * 2.5);
      const rr = R * (p.r + (burst >= 0 ? Math.sin(Math.PI * burst) * (0.4 + hash(i + 5) * 0.8) : 0) + lv * 0.12 * Math.sin(t * 9 + i));
      const x = Math.cos(a) * rr;
      const z = Math.sin(a);
      const y = Math.sin(a) * rr * 0.35 * Math.cos(p.tilt) + Math.cos(a) * rr * 0.3 * Math.sin(p.tilt);
      return { x: cx + x, y: cy + y, z, s: p.size * (1 + lv * 0.9 + (burst >= 0) * 0.6), tw: 0.5 + 0.5 * Math.sin(t * 4 + p.tw) };
    });
    const drawParts = (front) => {
      for (const p of parts) {
        if (front !== p.z > 0) continue;
        const a = (front ? 0.9 : 0.4) * (0.35 + p.tw * 0.65) * (0.7 + lv * 0.6);
        glowDot(ctx, p.x, p.y, p.s * 1.7, rgb, a);
      }
    };
    for (const o of rings) ring(ctx, cx, cy, R, rgb, o, false);
    drawParts(false);

    // ── core sphere: deep body, bright plasma centre ──
    ctx.globalCompositeOperation = 'source-over';
    const body = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.3, R * 0.05, cx, cy, R);
    body.addColorStop(0, tint(rgb, -0.35, 0.95));
    body.addColorStop(0.7, tint(rgb, -0.7, 0.95));
    body.addColorStop(1, tint(rgb, -0.55, 0.9));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.55 + lv * 0.45 + Math.sin(t * 2.2) * 0.06 + happy * 0.2;
    const core = ctx.createRadialGradient(cx, cy + R * 0.05, 0, cx, cy, R * (0.75 + lv * 0.2));
    core.addColorStop(0, tint(rgb, 0.75, 0.75 * pulse));
    core.addColorStop(0.3, tint(rgb, 0.15, 0.55 * pulse));
    core.addColorStop(1, tint(rgb, 0, 0));
    ctx.fillStyle = core;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    // swirling plasma filaments
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const sp = (i % 2 ? 1 : -0.7) * (0.5 + i * 0.09) * (1 + lv * 1.5);
      const a0 = t * sp + i * 0.9;
      const rr = R * (0.3 + 0.55 * hash(i + 40));
      ctx.strokeStyle = tint(rgb, 0.35 + hash(i) * 0.4, (0.16 + lv * 0.22) * (0.6 + 0.4 * Math.sin(t * 1.7 + i)));
      ctx.lineWidth = 1.2 + hash(i + 2) * 2.5 + lv * 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rr, rr * (0.35 + 0.5 * hash(i + 8)), a0 * 0.6 + i, a0, a0 + 1.6 + hash(i + 4) * 1.8);
      ctx.stroke();
    }
    ctx.restore();

    // ── face: projected onto the sphere, sliding toward gaze ──
    const fx = clamp(rig.lookX, -1, 1) * 0.42;
    const fy = clamp(rig.lookY, -1, 1) * 0.32 + 0.02;
    const proj = (u, v) => {
      // u,v are offsets on the sphere front (in R units) before gaze rotation
      const px = clamp(u + fx, -0.95, 0.95), py = clamp(v + fy, -0.95, 0.95);
      const k = Math.sqrt(Math.max(0.05, 1 - px * px - py * py));
      return { x: cx + px * R, y: cy + py * R, k };
    };
    const eyeH = 0.17 * (1 + surp * 0.45) * (1 - clamp(rig.blink) * 0.9);
    for (const s of [-1, 1]) {
      const p = proj(s * 0.3, -0.16);
      const w = R * 0.07 * (1 + surp * 0.6) * (0.55 + p.k * 0.45);
      const h = Math.max(R * 0.025, R * eyeH * (0.6 + p.k * 0.4));
      glowDot(ctx, p.x, p.y, R * 0.32, rgb, 0.5 + lv * 0.3);
      ctx.fillStyle = tint(rgb, 0.9, 0.98);
      ctx.beginPath();
      if (rig.reaction === 'happy' && happy > 0.15) {
        // ^ ^ smiling eyes
        ctx.strokeStyle = tint(rgb, 0.9, 0.98);
        ctx.lineWidth = R * 0.06;
        ctx.lineCap = 'round';
        ctx.arc(p.x, p.y + R * 0.06, R * 0.1, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else {
        ctx.ellipse(p.x, p.y, w, h, 0, 0, TAU);
        ctx.fill();
      }
    }

    // mouth: a glowing voice waveform — height = mouthOpen, width = mouthWide
    const open = clamp(rig.mouthOpen) * (1 + surp * 0.5);
    const wide = clamp(rig.mouthWide);
    const mc = proj(0, 0.3);
    const mw = R * (0.34 + wide * 0.3 - open * 0.06) * (0.6 + mc.k * 0.4);
    const mh = R * (0.015 + open * 0.3);
    const smile = R * 0.05 * (1 - open) + happy * R * 0.06;
    const N = 36;
    const wave = (u, side) => {
      const env = Math.sin(Math.PI * u) ** 0.5;
      return side * mh * env * (side < 0 ? 0.55 : 1) + smile * Math.sin(Math.PI * u);
    };
    glowDot(ctx, mc.x, mc.y, mw * 1.5, rgb, 0.25 + open * 0.5);
    ctx.fillStyle = tint(rgb, 0.3, 0.35 + open * 0.4);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tint(rgb, 0.9, 0.95);
    ctx.lineWidth = Math.max(1.4, R * 0.035);
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const x = mc.x - mw + u * mw * 2;
      i ? ctx.lineTo(x, mc.y + wave(u, -1)) : ctx.moveTo(x, mc.y + wave(u, -1));
    }
    for (let i = N; i >= 0; i--) ctx.lineTo(mc.x - mw + (i / N) * mw * 2, mc.y + wave(i / N, 1));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (open > 0.08) {
      // inner oscilloscope trace
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = tint(rgb, 0.8, 0.8);
      ctx.lineWidth = Math.max(1, R * 0.022);
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const y = mc.y + smile * Math.sin(Math.PI * u) + mh * 0.22 + Math.sin(u * 22 - t * 30) * Math.sin(u * 7 + t * 9) * mh * 0.55 * Math.sin(Math.PI * u);
        i ? ctx.lineTo(mc.x - mw + u * mw * 2, y) : ctx.moveTo(mc.x - mw, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // ── glass shell: rim light + specular ──
    ctx.globalCompositeOperation = 'source-over';
    const rim = ctx.createRadialGradient(cx, cy, R * 0.82, cx, cy, R * 1.04);
    rim.addColorStop(0, tint(rgb, 0.4, 0));
    rim.addColorStop(0.85, tint(rgb, 0.5, 0.5 + lv * 0.3));
    rim.addColorStop(1, tint(rgb, 0.5, 0));
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.04, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - R * 0.36, cy - R * 0.52, R * 0.32, R * 0.14, -0.55, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(cx - R * 0.5, cy - R * 0.5, R * 0.07, R * 0.035, -0.7, 0, TAU);
    ctx.fill();

    ctx.globalCompositeOperation = 'lighter';
    for (const o of rings) ring(ctx, cx, cy, R, rgb, o, true);
    drawParts(true);
    ctx.globalCompositeOperation = 'source-over';
  },
);
