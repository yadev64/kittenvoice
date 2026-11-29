import { defineAvatar2D, applyBody, eye, softShadow, halo, bodyFill, shade, clamp } from './kit.js';

const C = { body: '#e8954a', dark: '#b8662a', white: '#fff6ea', iris: '#7a4520', nose: '#1d1514', inner: '#f2a7a0', tongue: '#ff6f86', mouth: '#4a1420', brow: '#fbe3c2' };
const TAU = Math.PI * 2;

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
  ctx.fill();
}

/** Puppy head drawn around (0,0); radius ≈ 58 units. */
function head(ctx, rig) {
  const t = rig.time;
  const open = clamp(rig.mouthOpen);
  const wide = clamp(rig.mouthWide);
  const happy = rig.reaction === 'happy' ? Math.sin(Math.PI * clamp(rig.reactionT)) : 0;
  const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
  const perk = clamp(rig.level * 1.3 + surprised * 1.2);

  // ears — soft triangles that flop outward at rest and perk up with voice/surprise
  for (const s of [-1, 1]) {
    const bounce = Math.sin(t * 2.1 + s) * 0.04 + Math.sin(t * 17 + s) * 0.07 * rig.level + Math.sin(rig.walkPhase * 2) * 0.08 * rig.walking + happy * Math.sin(t * 20) * 0.1;
    ctx.save();
    ctx.translate(s * 34, -38);
    ctx.rotate(s * (0.42 - perk * 0.4 + bounce));
    ctx.fillStyle = bodyFill(ctx, C.body, -50, 10, 0.08, -0.14);
    ctx.beginPath();
    ctx.moveTo(-s * 20, 6);
    ctx.quadraticCurveTo(-s * 14, -34, s * 4, -52);
    ctx.quadraticCurveTo(s * 12, -56, s * 18, -46);
    ctx.quadraticCurveTo(s * 28, -18, s * 22, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.inner;
    ctx.beginPath();
    ctx.moveTo(-s * 10, 2);
    ctx.quadraticCurveTo(-s * 6, -28, s * 6, -42);
    ctx.quadraticCurveTo(s * 18, -18, s * 14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // head shape: wide cheeks, soft crown
  ctx.fillStyle = bodyFill(ctx, C.body, -58, 56, 0.1, -0.1);
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.bezierCurveTo(40, -56, 60, -30, 62, 6);
  ctx.bezierCurveTo(64, 40, 36, 54, 0, 54);
  ctx.bezierCurveTo(-36, 54, -64, 40, -62, 6);
  ctx.bezierCurveTo(-60, -30, -40, -56, 0, -56);
  ctx.fill();
  const mo = Math.max(clamp(rig.mouthOpen), happy * 0.5);
  const drop = mo * 18;
  ctx.fillStyle = shade(C.body, -0.06);
  ellipse(ctx, 0, 42 + drop * 0.55, 24, 12 + drop * 0.2); // lower jaw fur

  // white blaze + cheeks + muzzle
  ctx.fillStyle = C.white;
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.quadraticCurveTo(0, -56, 4, -52);
  ctx.quadraticCurveTo(10, -14, 22, 6);
  ctx.lineTo(-22, 6);
  ctx.quadraticCurveTo(-10, -14, -4, -52);
  ctx.fill();
  for (const s of [-1, 1]) ellipse(ctx, s * 30, 30, 24, 18, s * 0.25);
  ellipse(ctx, 0, 22, 32, 22);

  // eyebrow dots
  const browLift = rig.level * 4 + surprised * 7 + happy * 3;
  ctx.fillStyle = C.brow;
  for (const s of [-1, 1]) ellipse(ctx, s * 23, -27 - browLift, 6.5, 4.2, s * -0.25);

  // eyes
  for (const s of [-1, 1]) {
    const ex = s * 24, ey = -6;
    if (happy > 0.15) {
      ctx.strokeStyle = C.nose;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 9, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      continue;
    }
    eye(ctx, ex, ey, {
      r: 11.5 + surprised * 2,
      iris: C.iris,
      irisR: 0.84,
      pupilR: 0.62 - surprised * 0.2,
      lookX: rig.lookX,
      lookY: rig.lookY,
      blink: rig.blink,
      lid: C.body,
    });
    const r = 11.5 + surprised * 2;
    ctx.strokeStyle = C.nose;
    ctx.lineCap = 'round';
    if (rig.blink > 0.6) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, ey - 4, 9, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    } else {
      ctx.globalAlpha = 1 - rig.blink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // jaw: chin drops, dark mouth opens beneath the nose
  const mw = 13 + wide * 8 - open + happy * 4;
  ctx.fillStyle = shade(C.white, -0.06);
  ellipse(ctx, 0, 41 + drop * 0.62, 17 + wide * 3, 9 + drop * 0.12);
  if (mo > 0.04) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-mw, 27);
    ctx.quadraticCurveTo(0, 23, mw, 27);
    ctx.bezierCurveTo(mw + 1, 30 + drop, -mw - 1, 30 + drop, -mw, 27);
    ctx.bezierCurveTo(-mw * 0.95, 34 + drop * 1.45, mw * 0.95, 34 + drop * 1.45, mw, 27);
    ctx.closePath();
    ctx.fillStyle = C.mouth;
    ctx.fill();
    ctx.clip();
    // tongue rises from the floor of the mouth
    ctx.fillStyle = C.tongue;
    ellipse(ctx, 0, 31 + drop * 1.1, mw * 0.72, 4 + drop * 0.42);
    ctx.restore();
    // tongue tip peeks over the lower lip
    if (mo > 0.35) {
      ctx.fillStyle = C.tongue;
      ctx.beginPath();
      ctx.ellipse(0, 30 + drop * 1.18, mw * 0.45, 3 + mo * 4, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = shade(C.tongue, -0.2);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, 30 + drop * 1.1);
      ctx.lineTo(0, 33 + drop * 1.18 + mo * 2);
      ctx.stroke();
    }
  }

  // upper lip "w" + philtrum
  ctx.strokeStyle = C.nose;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(0, 26);
  ctx.moveTo(-mw - 2, 24 - happy * 3);
  ctx.quadraticCurveTo(-mw * 0.5, 31 - mo * 2, 0, 26);
  ctx.quadraticCurveTo(mw * 0.5, 31 - mo * 2, mw + 2, 24 - happy * 3);
  ctx.stroke();

  // shiny black nose
  const sniff = Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 0.7) > 0.6 ? 1 : 0) * 0.08;
  ctx.save();
  ctx.translate(0, 12);
  ctx.scale(1 + sniff, 1 - sniff * 0.5);
  const ng = ctx.createLinearGradient(0, -8, 0, 8);
  ng.addColorStop(0, '#3a2f2c');
  ng.addColorStop(1, C.nose);
  ctx.fillStyle = ng;
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.quadraticCurveTo(0, -10, 12, -6);
  ctx.quadraticCurveTo(14, 0, 0, 8);
  ctx.quadraticCurveTo(-14, 0, -12, -6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ellipse(ctx, -4, -4, 4, 2, -0.2);
  ctx.restore();

  // blush when talking or happy
  ctx.fillStyle = `rgba(255,120,120,${0.12 + rig.level * 0.2 + happy * 0.25})`;
  for (const s of [-1, 1]) ellipse(ctx, s * 42, 16, 8, 5);
}

function tail(ctx, rig, x, y) {
  const happy = rig.reaction === 'happy' ? 1 : 0;
  const speed = 6 + rig.level * 14 + happy * 16 + rig.walking * 4;
  const amp = 0.25 + rig.level * 0.3 + happy * 0.35;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5 + Math.sin(rig.time * speed) * amp);
  ctx.fillStyle = bodyFill(ctx, C.body, -40, 0, 0.1, -0.12);
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.quadraticCurveTo(-22, -16, -12, -40);
  ctx.quadraticCurveTo(0, -38, 6, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = C.white;
  ellipse(ctx, -12, -36, 6, 7, -0.3);
  ctx.restore();
}

function leg(ctx, rig, x, y, phase, far) {
  const swing = Math.sin(rig.walkPhase + phase) * 0.55 * rig.walking;
  const lift = Math.max(0, Math.cos(rig.walkPhase + phase)) * 4 * rig.walking;
  ctx.save();
  ctx.translate(x, y - lift);
  ctx.rotate(swing);
  ctx.fillStyle = far ? C.dark : bodyFill(ctx, C.body, -4, 26, 0.04, -0.12);
  ctx.beginPath();
  ctx.roundRect(-6, -4, 12, 28, 6);
  ctx.fill();
  ctx.fillStyle = far ? shade(C.white, -0.18) : C.white;
  ellipse(ctx, 1.5, 24, 8, 5);
  ctx.restore();
}

export default defineAvatar2D(
  { id: 'dog', name: 'Dog', tagline: 'Loyal pair-programmer', palette: { primary: C.body, secondary: C.white, eye: C.iris } },
  (ctx, rig, { accent, variant }) => {
    if (variant !== 'full') {
      halo(ctx, 100, 104, 82, accent, rig.level);
      applyBody(ctx, rig, { pivotX: 100, pivotY: 170, variant, bobAmp: 2.5 });
      ctx.translate(100, 108);
      ctx.scale(1.12, 1.12);
      head(ctx, rig);
      return;
    }

    softShadow(ctx, 100, 191, 56 - (rig.reaction ? 6 : 0));
    applyBody(ctx, rig, { pivotX: 100, pivotY: 188, variant, bobAmp: 1.5 });
    const breathe = Math.sin(rig.time * 2) * 0.8;

    // far legs (behind the body)
    leg(ctx, rig, 66, 160, Math.PI, true);
    leg(ctx, rig, 118, 160, 0, true);
    tail(ctx, rig, 50, 146);

    // body
    ctx.fillStyle = bodyFill(ctx, C.body, 124, 176, 0.1, -0.1);
    ctx.beginPath();
    ctx.ellipse(92, 152, 46, 24 + breathe, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = C.white;
    ctx.beginPath();
    ctx.ellipse(94, 166, 30, 9, 0, 0, TAU);
    ctx.fill();
    ellipse(ctx, 124, 152, 16, 20, -0.2); // chest fluff

    // near legs
    leg(ctx, rig, 74, 162, 0, false);
    leg(ctx, rig, 124, 162, Math.PI, false);

    // collar in the accent colour with a little tag
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128, 112, 24, Math.PI * 0.2, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ellipse(ctx, 124 + Math.sin(rig.walkPhase) * 2 * rig.walking, 140, 4.5, 4.5);

    // head bobs with the trot
    ctx.save();
    ctx.translate(130, 106 + Math.sin(rig.walkPhase * 2) * 1.5 * rig.walking);
    ctx.rotate(Math.sin(rig.time * 1.3) * 0.04);
    ctx.scale(0.62, 0.62);
    head(ctx, rig);
    ctx.restore();
  },
);
