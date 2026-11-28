import { defineAvatar2D, applyBody, eye, softShadow, halo, bodyFill, shade, legs, clamp } from './kit.js';

const C = { body: '#7a5c8f', belly: '#efe3d0', disc: '#f6ecdc', iris: '#ffb324', beak: '#ffa23a', tuft: '#5d4472', feet: '#ff9d2e' };

export default defineAvatar2D(
  { id: 'owl', name: 'Owl', tagline: 'Wise night-shift co-pilot', palette: { primary: C.body, secondary: C.belly, eye: C.iris } },
  (ctx, rig, { accent, variant }) => {
    const full = variant === 'full';
    if (full) {
      softShadow(ctx, 100, 192, 42 - (rig.reaction ? 6 : 0));
      ctx.translate(100, 112);
      ctx.scale(0.78, 0.78);
      ctx.translate(-100, -100);
    } else {
      halo(ctx, 100, 104, 82, accent, rig.level);
      ctx.translate(100, 108);
      ctx.scale(1.08, 1.08);
      ctx.translate(-100, -100);
    }
    applyBody(ctx, rig, { pivotX: 100, pivotY: 170, variant, bobAmp: 2.5 });

    if (full) legs(ctx, rig, { x: 100, y: 176, spread: 18, len: 14, w: 5, color: C.feet, foot: C.feet });

    // wings (behind body), flap gently when talking or walking
    const flap = Math.sin(rig.time * 9) * 0.12 * Math.max(rig.walking, rig.level) + (rig.reaction === 'happy' ? Math.sin(rig.time * 22) * 0.25 : 0);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(100 + s * 56, 112);
      ctx.rotate(s * (0.18 + flap));
      ctx.fillStyle = bodyFill(ctx, shade(C.body, -0.04), -20, 75);
      ctx.beginPath();
      ctx.ellipse(0, 28, 20, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = shade(C.body, -0.2);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 40 + i * 12, 12, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }

    // ear tufts
    for (const s of [-1, 1]) {
      ctx.fillStyle = C.tuft;
      ctx.beginPath();
      ctx.moveTo(100 + s * 34, 44);
      ctx.quadraticCurveTo(100 + s * 64, 8 - rig.level * 6, 100 + s * 70, 14 - rig.level * 6);
      ctx.quadraticCurveTo(100 + s * 66, 44, 100 + s * 56, 58);
      ctx.closePath();
      ctx.fill();
    }

    // body/head (owls are mostly head)
    ctx.fillStyle = bodyFill(ctx, C.body, 30, 180, 0.12, -0.1);
    ctx.beginPath();
    ctx.moveTo(100, 30);
    ctx.bezierCurveTo(160, 30, 172, 90, 166, 130);
    ctx.bezierCurveTo(160, 172, 130, 182, 100, 182);
    ctx.bezierCurveTo(70, 182, 40, 172, 34, 130);
    ctx.bezierCurveTo(28, 90, 40, 30, 100, 30);
    ctx.fill();

    // belly with little chevrons
    ctx.fillStyle = C.belly;
    ctx.beginPath();
    ctx.ellipse(100, 146, 38, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = shade(C.belly, -0.22);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let row = 0; row < 3; row++) {
      for (let i = -1; i <= 1; i++) {
        const x = 100 + i * 16 + (row % 2 ? 8 : 0);
        const y = 134 + row * 11;
        if (Math.abs(x - 100) > 30 - row * 3) continue;
        ctx.beginPath();
        ctx.moveTo(x - 4, y);
        ctx.lineTo(x, y + 4);
        ctx.lineTo(x + 4, y);
        ctx.stroke();
      }
    }

    // facial disc (heart shape) — two overlapping circles
    ctx.fillStyle = C.disc;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(100 + s * 26, 86, 32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(62, 100);
    ctx.quadraticCurveTo(100, 136, 138, 100);
    ctx.fill();

    // eyes
    const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
    for (const s of [-1, 1]) {
      ctx.fillStyle = shade(C.disc, -0.08);
      ctx.beginPath();
      ctx.arc(100 + s * 26, 86, 24 + surprised * 2, 0, Math.PI * 2);
      ctx.fill();
      eye(ctx, 100 + s * 26, 86, {
        r: 19 + surprised * 3,
        iris: C.iris,
        irisR: 0.8,
        pupilR: 0.5 - surprised * 0.15 + rig.level * 0.05,
        lookX: rig.lookX,
        lookY: rig.lookY,
        blink: rig.blink,
        lid: C.body,
        outline: shade(C.body, -0.25),
        outlineW: 2,
      });
    }
    // brows give the face some attitude while talking
    ctx.strokeStyle = shade(C.body, -0.15);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      const lift = rig.level * 4 + surprised * 6;
      ctx.beginPath();
      ctx.moveTo(100 + s * 12, 62 - lift);
      ctx.quadraticCurveTo(100 + s * 26, 54 - lift, 100 + s * 42, 62 - lift * 0.5);
      ctx.stroke();
    }

    // beak: upper is fixed, lower drops with mouthOpen
    const open = clamp(rig.mouthOpen);
    ctx.fillStyle = shade(C.beak, -0.35);
    ctx.beginPath();
    ctx.ellipse(100, 112 + open * 4, 8 + rig.mouthWide * 3, 2 + open * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(C.beak, -0.12);
    ctx.beginPath();
    ctx.moveTo(92, 108 + open * 2);
    ctx.quadraticCurveTo(100, 124 + open * 12, 108, 108 + open * 2);
    ctx.closePath();
    ctx.fill();
    const g = ctx.createLinearGradient(0, 96, 0, 114);
    g.addColorStop(0, shade(C.beak, 0.12));
    g.addColorStop(1, C.beak);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(90, 100);
    ctx.quadraticCurveTo(100, 94, 110, 100);
    ctx.quadraticCurveTo(106, 112, 100, 118);
    ctx.quadraticCurveTo(94, 112, 90, 100);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(97, 101, 3, 1.6, -0.3, 0, Math.PI * 2);
    ctx.fill();
  },
);
