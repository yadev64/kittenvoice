import { defineAvatar2D, applyBody, softShadow, halo, bodyFill, shade, hexA, clamp } from './kit.js';

const C = { pearl: '#eef2f7', chrome: '#a9b3c1', steel: '#5d6676', visor: '#0b1322', joint: '#3e4654' };

const rr = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};

/** Brushed-chrome horizontal gradient. */
function chromeFill(ctx, x0, x1) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, shade(C.chrome, -0.22));
  g.addColorStop(0.3, shade(C.chrome, 0.2));
  g.addColorStop(0.5, shade(C.chrome, 0.02));
  g.addColorStop(0.72, shade(C.chrome, 0.24));
  g.addColorStop(1, shade(C.chrome, -0.26));
  return g;
}

function glow(ctx, accent, blur) {
  ctx.shadowColor = accent;
  ctx.shadowBlur = blur;
}

/** Head in local coords: centred at 0,0, roughly 130×110 (+antenna and ear discs). */
function head(ctx, rig, accent) {
  const t = rig.time;
  const lvl = clamp(rig.level);
  const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
  const happy = rig.reaction === 'happy';

  // antenna: stem + pulsing glowing tip
  const sway = Math.sin(t * 1.7) * 3 + rig.lookX * 2;
  const tipY = -82 + Math.sin(t * 2.3) * 1.5 - lvl * 3;
  ctx.strokeStyle = chromeFill(ctx, -3, 3);
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.quadraticCurveTo(sway * 0.2, -68, sway, tipY);
  ctx.stroke();
  ctx.fillStyle = chromeFill(ctx, -10, 10);
  rr(ctx, -10, -62, 20, 9, 4);
  ctx.fill();
  const pulse = 0.55 + 0.25 * Math.sin(t * 3.2) + lvl * 0.45;
  ctx.fillStyle = hexA(accent, clamp(0.18 * pulse + 0.1));
  ctx.beginPath();
  ctx.arc(sway, tipY, 9 + lvl * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  glow(ctx, accent, 10 + lvl * 10);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(sway, tipY, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = `rgba(255,255,255,${0.5 + pulse * 0.3})`;
  ctx.beginPath();
  ctx.arc(sway - 1.5, tipY - 1.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // ear discs
  for (const s of [-1, 1]) {
    const x = s * 66;
    ctx.fillStyle = chromeFill(ctx, x - 14, x + 14);
    ctx.beginPath();
    ctx.ellipse(x, 0, 11, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(C.steel, -0.05);
    ctx.beginPath();
    ctx.ellipse(x + s * 3, 0, 6, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    glow(ctx, accent, 6 + lvl * 10);
    ctx.strokeStyle = hexA(accent, 0.55 + lvl * 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x + s * 3, 0, 4, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // shell: pearl rounded box with chrome rim
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = bodyFill(ctx, C.pearl, -56, 56, 0.06, -0.2);
  rr(ctx, -62, -56, 124, 110, 38);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = chromeFill(ctx, -62, 62);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // top sheen
  const sh = ctx.createLinearGradient(0, -54, 0, -30);
  sh.addColorStop(0, 'rgba(255,255,255,0.9)');
  sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh;
  rr(ctx, -42, -52, 84, 20, 10);
  ctx.fill();

  // visor: dark glass
  const vx = -50, vy = -36, vw = 100, vh = 72;
  ctx.fillStyle = chromeFill(ctx, vx - 3, vx + vw + 3);
  rr(ctx, vx - 3, vy - 3, vw + 6, vh + 6, 27);
  ctx.fill();
  const vg = ctx.createLinearGradient(0, vy, 0, vy + vh);
  vg.addColorStop(0, '#1a2840');
  vg.addColorStop(0.55, C.visor);
  vg.addColorStop(1, '#05080f');
  ctx.fillStyle = vg;
  rr(ctx, vx, vy, vw, vh, 24);
  ctx.fill();
  ctx.save();
  ctx.clip();
  // faint inner accent wash + scanline sweep
  const wash = ctx.createRadialGradient(0, 4, 4, 0, 4, 60);
  wash.addColorStop(0, hexA(accent, 0.12 + lvl * 0.18));
  wash.addColorStop(1, hexA(accent, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(vx, vy, vw, vh);
  const sy = vy + ((t * 22) % (vh + 20)) - 10;
  const sl = ctx.createLinearGradient(0, sy - 6, 0, sy + 6);
  sl.addColorStop(0, hexA(accent, 0));
  sl.addColorStop(0.5, hexA(accent, 0.14));
  sl.addColorStop(1, hexA(accent, 0));
  ctx.fillStyle = sl;
  ctx.fillRect(vx, sy - 6, vw, 12);
  ctx.fillStyle = 'rgba(140,200,255,0.05)';
  for (let y = vy + 2; y < vy + vh; y += 3) ctx.fillRect(vx, y, vw, 1);

  // eyes
  const ex = rig.lookX * 8, ey = rig.lookY * 5;
  ctx.save();
  glow(ctx, accent, 12 + lvl * 8);
  ctx.fillStyle = accent;
  ctx.strokeStyle = accent;
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x = s * 23 + ex, y = -8 + ey;
    if (happy) {
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 5);
      ctx.quadraticCurveTo(x, y - 12, x + 10, y + 5);
      ctx.stroke();
    } else if (surprised > 0.05) {
      const r = 10 + surprised * 4;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (1 - rig.blink * 0.9), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const w = 17, h = Math.max(2.5, 24 * (1 - rig.blink * 0.92));
      rr(ctx, x - w / 2, y - h / 2, w, h, 7);
      ctx.fill();
    }
  }
  ctx.restore();
  // eye glints
  if (!happy && surprised <= 0.05 && rig.blink < 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const s of [-1, 1]) {
      rr(ctx, s * 23 + ex - 5, -8 + ey - 8, 4, 6, 2);
      ctx.fill();
    }
  }

  // LED equalizer mouth: bar height = mouthOpen, spread = mouthWide
  const open = clamp(rig.mouthOpen), wide = clamp(rig.mouthWide);
  const n = 7, c = (n - 1) / 2;
  const gap = 5.6 + wide * 3 - open * 0.6;
  ctx.save();
  glow(ctx, accent, 8 + lvl * 8);
  ctx.fillStyle = accent;
  for (let i = 0; i < n; i++) {
    const d = (i - c) / c;
    const prof = 1 - d * d * (0.75 - wide * 0.3);
    const jit = 0.72 + 0.28 * Math.sin(t * 21 + i * 1.9);
    const h = 2.6 + open * 26 * prof * jit * (1.05 - wide * 0.25) + surprised * 4 * prof;
    const y = 19 - d * d * 3.2 * (1 - open) + (happy ? -d * d * 2 : 0);
    rr(ctx, i * gap - c * gap - 1.8, y - h / 2, 3.6, h, 1.8);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore(); // visor clip

  // glass reflection
  const rf = ctx.createLinearGradient(vx, vy, vx + 40, vy + 40);
  rf.addColorStop(0, 'rgba(255,255,255,0.22)');
  rf.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rf;
  ctx.beginPath();
  ctx.moveTo(vx + 6, vy + 20);
  ctx.quadraticCurveTo(vx + 4, vy + 2, vx + 30, vy + 2);
  ctx.lineTo(vx + 46, vy + 2);
  ctx.quadraticCurveTo(vx + 16, vy + 8, vx + 6, vy + 20);
  ctx.fill();

  // cheek status LEDs
  for (const s of [-1, 1]) {
    ctx.fillStyle = happy ? hexA(accent, 0.9) : hexA(accent, 0.25 + lvl * 0.5);
    rr(ctx, s * 44 - 4, 44, 8, 3, 1.5);
    ctx.fill();
  }
}

export default defineAvatar2D(
  { id: 'robot', name: 'Chromwell', kind: 'Robot', tagline: 'Polished chrome butler', palette: { primary: C.pearl, secondary: C.chrome, eye: '#38e1ff' } },
  (ctx, rig, { accent, variant }) => {
    const full = variant === 'full';
    if (!full) {
      halo(ctx, 100, 104, 82, accent, rig.level);
      applyBody(ctx, rig, { pivotX: 100, pivotY: 160, variant, bobAmp: 2.5 });
      ctx.translate(100, 112);
      ctx.scale(1.05, 1.05);
      ctx.rotate(rig.lookX * 0.05);
      head(ctx, rig, accent);
      return;
    }

    const hover = Math.sin(rig.time * 2.2) * 1.2 * (1 - rig.walking);
    softShadow(ctx, 100, 191, 34 - hover, 0.28);
    applyBody(ctx, rig, { pivotX: 100, pivotY: 186, variant, bobAmp: 1.5 });
    const ph = rig.walkPhase, wk = rig.walking;
    const happy = rig.reaction === 'happy';

    // legs + hover feet
    for (const s of [-1, 1]) {
      const p = ph + (s > 0 ? Math.PI : 0);
      const swing = Math.sin(p) * 7 * wk;
      const lift = Math.max(0, Math.cos(p)) * 5 * wk;
      const hx = 100 + s * 12, fx = hx + swing, fy = 181 - lift + hover * 0.5;
      ctx.strokeStyle = C.joint;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx, 160);
      ctx.lineTo(fx, fy);
      ctx.stroke();
      ctx.fillStyle = bodyFill(ctx, C.pearl, fy - 4, fy + 6, 0.05, -0.2);
      rr(ctx, fx - 11, fy - 4, 23, 10, 5);
      ctx.fill();
      ctx.save();
      glow(ctx, accent, 6);
      ctx.fillStyle = hexA(accent, 0.8);
      rr(ctx, fx - 7, fy + 5, 15, 2, 1);
      ctx.fill();
      ctx.restore();
    }

    // arms (behind torso edge), swing opposite to legs, wave when happy
    for (const s of [-1, 1]) {
      const swing = -Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.45 * wk;
      const talk = s > 0 ? Math.sin(rig.time * 4) * 0.12 * rig.level : 0;
      const wave = happy && s > 0 ? -2.3 + Math.sin(rig.time * 18) * 0.35 : 0;
      ctx.save();
      ctx.translate(100 + s * 30, 113);
      ctx.rotate(s * (0.18 + talk) + swing + wave);
      ctx.fillStyle = chromeFill(ctx, -5, 5);
      rr(ctx, -5, -4, 10, 30, 5);
      ctx.fill();
      ctx.fillStyle = bodyFill(ctx, C.pearl, 24, 40, 0.05, -0.2);
      ctx.beginPath();
      ctx.arc(0, 31, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // torso capsule
    ctx.fillStyle = bodyFill(ctx, C.pearl, 104, 164, 0.06, -0.22);
    rr(ctx, 72, 104, 56, 60, 26);
    ctx.fill();
    ctx.strokeStyle = chromeFill(ctx, 72, 128);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = chromeFill(ctx, 72, 128);
    rr(ctx, 73, 146, 54, 6, 3);
    ctx.fill();
    // chest light
    const lvl = clamp(rig.level);
    ctx.fillStyle = C.visor;
    ctx.beginPath();
    ctx.arc(100, 125, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    glow(ctx, accent, 8 + lvl * 14);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.6 + 0.2 * Math.sin(rig.time * 2.6) + lvl * 0.3;
    ctx.beginPath();
    ctx.arc(100, 125, 5 + lvl * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = chromeFill(ctx, 90, 110);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(100, 125, 9, 0, Math.PI * 2);
    ctx.stroke();

    // neck + head
    ctx.fillStyle = chromeFill(ctx, 92, 108);
    rr(ctx, 92, 96, 16, 10, 3);
    ctx.fill();
    ctx.translate(100, 65);
    ctx.scale(0.6, 0.6);
    ctx.rotate(rig.lookX * 0.06 * (1 - wk));
    head(ctx, rig, accent);
  },
);
