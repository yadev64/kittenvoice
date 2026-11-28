import { defineAvatar2D, applyBody, eye, softShadow, halo, bodyFill, shade, legs, clamp } from './kit.js';

const C = { body: '#f29a4a', stripe: '#c8612a', cream: '#fdebd3', pink: '#ff9fb4', nose: '#f0758f', iris: '#7fd35a', mouth: '#4a1424', tongue: '#ff7f95' };

// Head outline with fluffy cheek tufts. (x, y) = head centre.
function headPath(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y - 50);
  ctx.bezierCurveTo(x + 42, y - 50, x + 64, y - 30, x + 65, y);
  ctx.lineTo(x + 76, y + 12);
  ctx.lineTo(x + 64, y + 17);
  ctx.lineTo(x + 70, y + 28);
  ctx.lineTo(x + 54, y + 31);
  ctx.bezierCurveTo(x + 40, y + 47, x + 22, y + 50, x, y + 50);
  ctx.bezierCurveTo(x - 22, y + 50, x - 40, y + 47, x - 54, y + 31);
  ctx.lineTo(x - 70, y + 28);
  ctx.lineTo(x - 64, y + 17);
  ctx.lineTo(x - 76, y + 12);
  ctx.lineTo(x - 65, y);
  ctx.bezierCurveTo(x - 64, y - 30, x - 42, y - 50, x, y - 50);
  ctx.closePath();
}

function ear(ctx, x, y, s, rig, surprised) {
  const t = rig.time;
  const twitch = Math.max(0, Math.sin(t * 0.9 + (s > 0 ? 0 : 2.6))) ** 40 * 0.35;
  const perk = rig.level * 0.6 + surprised;
  ctx.save();
  ctx.translate(x + s * 38, y - 30);
  ctx.rotate(s * (0.36 - perk * 0.16 + twitch));
  const tip = -48 - perk * 7;
  ctx.fillStyle = bodyFill(ctx, C.body, tip, 6, 0.1, -0.05);
  ctx.beginPath();
  ctx.moveTo(-21, 8);
  ctx.quadraticCurveTo(-13, -26, -1, tip);
  ctx.quadraticCurveTo(3, tip - 1, 5, tip + 3);
  ctx.quadraticCurveTo(15, -26, 21, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.pink;
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.quadraticCurveTo(-7, -20, 1, tip + 14);
  ctx.quadraticCurveTo(9, -20, 12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = C.cream; // fluffy ear tufts
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(k * 4, 2);
    ctx.quadraticCurveTo(k * 2, -8, k * 6 + 1, -14);
    ctx.stroke();
  }
  ctx.restore();
}

function tail(ctx, rig, x0, y0, x1, y1, w) {
  const sw = Math.sin(rig.time * (2.2 + rig.walking * 7)) * (0.6 + rig.walking * 0.5 + rig.level * 0.3);
  const tx = x1 + sw * 14;
  const ty = y1 + Math.abs(sw) * 4;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(x0 + 40, y0 + 4, x1 + 16 + sw * 4, y1 + 40, tx, ty);
  };
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.body;
  ctx.lineWidth = w;
  path();
  ctx.stroke();
  ctx.strokeStyle = C.stripe;
  ctx.setLineDash([4, 8]);
  ctx.lineCap = 'butt';
  path();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = shade(C.stripe, -0.05);
  ctx.beginPath();
  ctx.arc(tx, ty, w / 2, 0, Math.PI * 2);
  ctx.fill();
}

function face(ctx, rig, x, y) {
  const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
  const happy = rig.reaction === 'happy' ? Math.sin(Math.PI * clamp(rig.reactionT * 1.15)) : 0;
  for (const s of [-1, 1]) ear(ctx, x, y, s, rig, surprised);

  ctx.fillStyle = bodyFill(ctx, C.body, y - 50, y + 50, 0.1, -0.08);
  headPath(ctx, x, y);
  ctx.fill();

  // tabby markings + cream lower face, clipped to the head
  ctx.save();
  headPath(ctx, x, y);
  ctx.clip();
  ctx.fillStyle = C.stripe;
  for (const [dx, len, rot] of [[0, 24, 0], [-13, 18, 0.22], [13, 18, -0.22]]) {
    ctx.save();
    ctx.translate(x + dx, y - 52);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-4.5, 0);
    ctx.quadraticCurveTo(0, len * 0.6, 0, len);
    ctx.quadraticCurveTo(0, len * 0.6, 4.5, 0);
    ctx.fill();
    ctx.restore();
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + s * 70, y - 6 + i * 10);
      ctx.quadraticCurveTo(x + s * 58, y - 4 + i * 10, x + s * 50, y + i * 9);
      ctx.quadraticCurveTo(x + s * 58, y + 2 + i * 10, x + s * 70, y + 1 + i * 10);
      ctx.fill();
    }
  }
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.ellipse(x, y + 44, 40, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // blush
  ctx.fillStyle = `rgba(255,120,140,${0.28 + happy * 0.35 + rig.level * 0.1})`;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + s * 42, y + 18, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // eyes (happy = closed ^ ^ arcs)
  for (const s of [-1, 1]) {
    const ex = x + s * 26;
    const ey = y - 4;
    if (happy > 0.35) {
      ctx.strokeStyle = shade(C.stripe, -0.35);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 12, ey + 4);
      ctx.quadraticCurveTo(ex, ey - 12, ex + 12, ey + 4);
      ctx.stroke();
      continue;
    }
    eye(ctx, ex, ey, {
      r: 17 + surprised * 3,
      squashY: 1.08,
      iris: C.iris,
      irisR: 0.82,
      slit: true,
      lookX: rig.lookX,
      lookY: rig.lookY,
      blink: Math.max(rig.blink, happy),
      lid: C.body,
      outline: shade(C.stripe, -0.3),
      outlineW: 2,
    });
  }

  // muzzle
  const open = clamp(Math.max(rig.mouthOpen, surprised * 0.5));
  const wide = surprised ? 0 : clamp(rig.mouthWide);
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.ellipse(x, y + 34 + open * 7, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + s * 10, y + 22, 12.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // open mouth cavity drops below the "w"
  const my = y + 23;
  const mw = 8 + wide * 7 + open * 4;
  if (open > 0.04) {
    const mh = 3 + open * 26 * (1.15 - wide * 0.35);
    ctx.fillStyle = C.mouth;
    ctx.beginPath();
    ctx.moveTo(x - mw, my);
    ctx.quadraticCurveTo(x, my - 3, x + mw, my);
    ctx.bezierCurveTo(x + mw, my + mh * 1.25, x - mw, my + mh * 1.25, x - mw, my);
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C.tongue;
    ctx.beginPath();
    ctx.ellipse(x, my + mh * 0.95, mw * 0.7, mh * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * (mw - 4), my - 1);
      ctx.lineTo(x + s * (mw - 2.2), my + 3.5);
      ctx.lineTo(x + s * (mw - 0.5), my - 1);
      ctx.fill();
    }
    ctx.restore();
  }
  // "w" lips
  const curl = happy * 4;
  const lw = Math.max(12, mw + 3);
  ctx.strokeStyle = shade(C.stripe, -0.4);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, my - 6);
  ctx.lineTo(x, my - 1);
  for (const s of [-1, 1]) {
    ctx.moveTo(x, my - 1);
    ctx.quadraticCurveTo(x + s * lw * 0.45, my + 6 - open * 3, x + s * lw, my - 1 - curl);
  }
  ctx.stroke();

  // nose
  ctx.fillStyle = C.nose;
  ctx.beginPath();
  ctx.moveTo(x - 7, y + 11);
  ctx.quadraticCurveTo(x, y + 8, x + 7, y + 11);
  ctx.quadraticCurveTo(x + 2, y + 18, x, y + 18);
  ctx.quadraticCurveTo(x - 2, y + 18, x - 7, y + 11);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.ellipse(x - 2, y + 11.5, 2.2, 1.1, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // whiskers wiggle with speech
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 1.3;
  const wig = Math.sin(rig.time * 3) * 1.5 + open * 3;
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + s * 20, y + 22 + i * 4);
      ctx.quadraticCurveTo(x + s * 44, y + 18 + i * 7 + wig * 0.5, x + s * 70, y + 16 + i * 11 + wig);
      ctx.stroke();
    }
  }
}

export default defineAvatar2D(
  { id: 'kitten', name: 'Kitten', tagline: 'Curious, a little chaotic', palette: { primary: C.body, secondary: C.cream, eye: C.iris } },
  (ctx, rig, { accent, variant }) => {
    const full = variant === 'full';
    if (full) {
      softShadow(ctx, 100, 190, 40 - (rig.reaction ? 6 : 0));
      ctx.translate(100, 114);
      ctx.scale(0.76, 0.76);
      ctx.translate(-100, -100);
      applyBody(ctx, rig, { pivotX: 100, pivotY: 196, variant, bobAmp: 2 });

      tail(ctx, rig, 118, 168, 168, 104, 11);
      legs(ctx, rig, { x: 100, y: 168, spread: 15, len: 18, w: 14, color: C.body, foot: C.cream });
      ctx.fillStyle = bodyFill(ctx, C.body, 112, 180, 0.06, -0.12);
      ctx.beginPath();
      ctx.ellipse(100, 146, 36, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.ellipse(100, 152, 22, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(100 + s * 30, 136);
        ctx.rotate(s * -0.35 + Math.sin(rig.walkPhase + (s > 0 ? 0 : Math.PI)) * 0.45 * rig.walking);
        ctx.fillStyle = shade(C.body, -0.04);
        ctx.beginPath();
        ctx.ellipse(0, 14, 9, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = C.cream;
        ctx.beginPath();
        ctx.ellipse(0, 27, 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      face(ctx, rig, 100, 78);
    } else {
      halo(ctx, 100, 104, 82, accent, rig.level);
      applyBody(ctx, rig, { pivotX: 100, pivotY: 170, variant, bobAmp: 2.5 });
      tail(ctx, rig, 128, 186, 172, 120, 12);
      ctx.fillStyle = bodyFill(ctx, C.body, 140, 200, 0.04, -0.12);
      ctx.beginPath();
      ctx.ellipse(100, 198, 60, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.cream;
      ctx.beginPath();
      ctx.ellipse(100, 192, 30, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      face(ctx, rig, 100, 98);
    }
  },
);
