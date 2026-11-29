import { defineAvatar2D, applyBody, eye, softShadow, halo, bodyFill, shade, hexA, clamp, lerp } from './kit.js';

// Buddy: a friendly stylised cartoon person — warm skin, dark wavy quiff, round accent-rimmed glasses, hoodie.
const C = {
  skin: '#d89a6e', blush: '#e8806a', hair: '#2b1c17', iris: '#6b4226', lip: '#a4524a', mouth: '#4a141c',
  tongue: '#e0646f', hoodie: '#4f63c9', jeans: '#2c3654', shoe: '#f3f1ee', sole: '#d9d4cc',
};

const ease = (t) => Math.sin(Math.PI * clamp(t));
const ell = (ctx, fill, x, y, rx, ry, rot = 0) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fill();
};
/** Set a round pen and begin a new path. */
const pen = (ctx, color, w) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
};

/** The head, drawn around (0,0); ~60 units in radius (hair reaches y≈-84, chin y≈64). */
function head(ctx, rig, accent) {
  const { lookX, lookY, time } = rig;
  const surprised = rig.reaction === 'surprised' ? ease(rig.reactionT) : 0;
  const happy = rig.reaction === 'happy' ? ease(rig.reactionT * 1.15) : 0;
  const px = lookX * 3; // the face shifts a touch toward the gaze for a "turn" feel
  const py = lookY * 2;

  // back hair (behind ears and head)
  ctx.fillStyle = shade(C.hair, -0.04);
  ctx.beginPath();
  ctx.ellipse(0, -22, 66, 58, 0, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();

  // ears
  for (const s of [-1, 1]) {
    ell(ctx, shade(C.skin, -0.04), s * 58 + px * 0.3, 8, 11, 15, s * 0.15);
    ell(ctx, shade(C.skin, -0.14), s * 60 + px * 0.3, 9, 5, 9, s * 0.15);
  }

  // head shape: broad cheeks, soft chin
  const sg = ctx.createRadialGradient(-16 + px, -20 + py, 10, 0, 0, 78);
  sg.addColorStop(0, shade(C.skin, 0.1));
  sg.addColorStop(0.65, C.skin);
  sg.addColorStop(1, shade(C.skin, -0.12));
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(0, -66);
  ctx.bezierCurveTo(38, -66, 60, -42, 60, -4);
  ctx.bezierCurveTo(60, 32, 36, 64, 0, 64);
  ctx.bezierCurveTo(-36, 64, -60, 32, -60, -4);
  ctx.bezierCurveTo(-60, -42, -38, -66, 0, -66);
  ctx.fill();

  // cheeks
  for (const s of [-1, 1]) {
    const g = ctx.createRadialGradient(s * 36 + px, 26 + py - happy * 3, 0, s * 36 + px, 26 + py - happy * 3, 14);
    g.addColorStop(0, hexA(C.blush, 0.38 + happy * 0.25));
    g.addColorStop(1, hexA(C.blush, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s * 36 + px, 26 + py - happy * 3, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // eyes (smile-arcs when happy)
  const er = 14 + surprised * 2;
  for (const s of [-1, 1]) {
    const ex = s * 22 + px;
    const ey = 4 + py;
    if (happy > 0.35) {
      pen(ctx, '#2a1712', 4);
      ctx.arc(ex, ey + 6, 10, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      eye(ctx, ex, ey, {
        r: er, squashY: 1.1, iris: C.iris, irisR: 0.76, pupilR: 0.5 - surprised * 0.14,
        lookX, lookY, blink: rig.blink, lid: C.skin, outline: hexA('#3a2018', 0.55), outlineW: 1.4,
      });
      // upper lash line
      const ly = ey - er * 1.1 + rig.blink * er * 2.1;
      pen(ctx, '#2a1712', 2.6);
      ctx.moveTo(ex - er * 0.95, ly + er * 0.45);
      ctx.quadraticCurveTo(ex, ly - 2, ex + er * 0.95, ly + er * 0.45);
      ctx.stroke();
    }
  }

  // round glasses with an accent rim
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = shade(accent, -0.22);
  for (const s of [-1, 1]) {
    ctx.fillStyle = 'rgba(200,230,255,0.08)';
    ctx.beginPath();
    ctx.arc(s * 22 + px, 5 + py, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    pen(ctx, 'rgba(255,255,255,0.35)', 2);
    ctx.arc(s * 22 + px, 5 + py, 14, Math.PI * 1.15, Math.PI * 1.4);
    ctx.stroke();
    pen(ctx, shade(accent, -0.22), 2.6); // temple arm to the ear
    ctx.moveTo(s * 41 + px, 2 + py);
    ctx.lineTo(s * 57 + px * 0.3, -2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-4 + px, 2 + py);
  ctx.quadraticCurveTo(px, -2 + py, 4 + px, 2 + py);
  ctx.stroke();

  // brows: rise with emphasis and surprise
  for (const s of [-1, 1]) {
    const lift = rig.level * 4 + surprised * 9 + happy * 3 + Math.max(0, Math.sin(time * 0.7)) ** 8 * 2;
    const inner = rig.level * 3 + surprised * 2; // inner ends lift: eager, never cross
    pen(ctx, C.hair, 5.5);
    ctx.moveTo(s * 11 + px, -27 + py - lift - inner);
    ctx.quadraticCurveTo(s * 22 + px, -33 + py - lift - inner * 0.5, s * 35 + px, -27 + py - lift * 0.8);
    ctx.stroke();
  }

  // nose
  ell(ctx, shade(C.skin, -0.1), px * 1.3, 24 + py, 7, 5);
  ell(ctx, shade(C.skin, 0.12), -2 + px * 1.3, 22 + py, 2.6, 1.8, -0.3);

  // mouth: wide = "ee" (teeth, flat), narrow+open = "oh" (round)
  let open = clamp(rig.mouthOpen);
  let wide = clamp(rig.mouthWide);
  open = Math.max(open, surprised * 0.7, happy * 0.35);
  wide = lerp(wide, 0, surprised);
  wide = lerp(wide, 0.85, happy);
  const smile = 0.5 + happy * 0.6 - surprised * 0.6;
  const mx = px * 1.1;
  const my = 41 + py;
  const hw = 11 + wide * 11 - open * (1.5 - wide);
  const h = open * (15 + 5 * (1 - wide));
  const lc = smile * 4; // how far the corners curl up
  ctx.save();
  ctx.translate(mx, my);
  if (h < 1.8) {
    pen(ctx, C.lip, 2.8);
    ctx.moveTo(-hw, -lc);
    ctx.quadraticCurveTo(0, lc * 1.4, hw, -lc);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-hw, -lc);
    ctx.bezierCurveTo(-hw * 0.6, -h * 0.35 - 1, hw * 0.6, -h * 0.35 - 1, hw, -lc);
    ctx.bezierCurveTo(hw * 0.95, h * 0.95 + lc * 0.4, -hw * 0.95, h * 0.95 + lc * 0.4, -hw, -lc);
    ctx.closePath();
    ctx.fillStyle = C.mouth;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#fbf7f2';
    ctx.fillRect(-hw, -h * 0.35 - 3, hw * 2, 3.5 + wide * 3);
    if (wide > 0.55) ctx.fillRect(-hw, h * 0.75 - (wide - 0.55) * 6, hw * 2, 6);
    ell(ctx, C.tongue, 0, h * 0.8, hw * 0.62, Math.max(2, h * 0.38));
    ctx.restore();
    ctx.strokeStyle = C.lip;
    ctx.lineWidth = 2;
    ctx.stroke();
    // lower-lip sheen
    pen(ctx, hexA('#ffd2c4', 0.45), 1.5);
    ctx.moveTo(-hw * 0.35, h * 0.95 + 3);
    ctx.quadraticCurveTo(0, h * 0.95 + 4.5, hw * 0.35, h * 0.95 + 3);
    ctx.stroke();
  }
  ctx.restore();

  // front hair: wavy hairline + a springy quiff
  const sway = Math.sin(time * 2.2) * 1.2 + Math.sin(rig.walkPhase * 2) * 2 * rig.walking;
  ctx.fillStyle = bodyFill(ctx, C.hair, -90, -10, 0.08, -0.04);
  ctx.beginPath();
  ctx.moveTo(-61, 2);
  ctx.bezierCurveTo(-66, -46, -40, -78, 2, -78);
  ctx.bezierCurveTo(42, -78, 66, -54, 61, 0);
  ctx.quadraticCurveTo(56, -22, 50, -30);
  ctx.quadraticCurveTo(38, -40, 22, -38);
  ctx.quadraticCurveTo(8, -36, -2, -46);
  ctx.quadraticCurveTo(-18, -34, -36, -36);
  ctx.quadraticCurveTo(-52, -32, -61, 2);
  ctx.fill();
  ctx.beginPath(); // quiff
  ctx.moveTo(-30, -66);
  ctx.bezierCurveTo(-24, -94 + sway, 34, -102 + sway, 52, -70 + sway * 0.5);
  ctx.bezierCurveTo(38, -80 + sway, 14, -80, 2, -70);
  ctx.closePath();
  ctx.fill();
  for (const [x0, y0, x1, y1, cx, cy] of [[-34, -60, 14, -84, -16, -82], [-10, -56, 34, -80, 8, -78], [-50, -38, -28, -66, -48, -58], [30, -48, 52, -42, 46, -54]]) {
    pen(ctx, hexA('#8a6a5c', 0.55), 2.4);
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy + sway * 0.5, x1, y1 + sway * 0.5);
    ctx.stroke();
  }
}

function hoodieTop(ctx, accent, y, w, h) {
  ctx.fillStyle = bodyFill(ctx, C.hoodie, y, y + h, 0.1, -0.14);
  ctx.beginPath();
  ctx.moveTo(-w, y + h);
  ctx.bezierCurveTo(-w, y + h * 0.2, -w * 0.6, y, 0, y);
  ctx.bezierCurveTo(w * 0.6, y, w, y + h * 0.2, w, y + h);
  ctx.closePath();
  ctx.fill();
  // hood collar around the neck
  ell(ctx, shade(C.hoodie, -0.12), 0, y + 4, w * 0.42, h * 0.2);
  ell(ctx, shade(C.skin, -0.16), 0, y + 2, w * 0.25, h * 0.11);
  // drawstrings
  for (const s of [-1, 1]) {
    pen(ctx, accent, 2.2);
    ctx.moveTo(s * w * 0.18, y + h * 0.22);
    ctx.lineTo(s * w * 0.2, y + h * 0.55);
    ctx.stroke();
    ctx.fillStyle = shade(accent, 0.15);
    ctx.beginPath();
    ctx.arc(s * w * 0.2, y + h * 0.58, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sneakerLegs(ctx, rig, accent) {
  for (const side of [-1, 1]) {
    const ph = rig.walkPhase + (side > 0 ? Math.PI : 0);
    const swing = Math.sin(ph) * 8 * rig.walking;
    const lift = Math.max(0, Math.cos(ph)) * 5 * rig.walking;
    const hx = 100 + side * 10;
    const fx = hx + swing;
    const fy = 182 - lift;
    pen(ctx, C.jeans, 11);
    ctx.moveTo(hx, 164);
    ctx.lineTo(fx, fy - 2);
    ctx.stroke();
    ell(ctx, C.sole, fx + 3, fy + 5, 10, 3.2);
    ctx.fillStyle = C.shoe;
    ctx.beginPath();
    ctx.ellipse(fx + 3, fy + 2, 9.5, 5.5, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(fx + 12.5, fy + 4);
    ctx.lineTo(fx - 6.5, fy + 4);
    ctx.fill();
    pen(ctx, accent, 1.8);
    ctx.moveTo(fx - 2, fy + 1);
    ctx.quadraticCurveTo(fx + 4, fy - 2, fx + 8, fy + 2);
    ctx.stroke();
  }
}

export default defineAvatar2D(
  { id: 'buddy', name: 'Buddy', tagline: 'Friendly cartoon face', palette: { primary: C.skin, secondary: C.hoodie, eye: C.iris } },
  (ctx, rig, env) => {
    const { variant } = env;
    const accent = /^#[0-9a-f]{6}$/i.test(env.accent) ? env.accent : '#38e1ff'; // shade() needs #rrggbb
    const full = variant === 'full';
    const tilt = Math.sin(rig.time * 1.1) * 0.03 + (rig.speaking ? Math.sin(rig.time * 4.3) * 0.02 * rig.level : 0) + rig.lookX * 0.04;
    if (!full) {
      halo(ctx, 100, 100, 84, accent, rig.level);
      applyBody(ctx, rig, { pivotX: 100, pivotY: 170, variant, bobAmp: 1.8 });
      ctx.save();
      ctx.translate(100, 0);
      hoodieTop(ctx, accent, 154, 76, 56);
      ctx.fillStyle = shade(C.skin, -0.08); // neck
      ctx.fillRect(-15, 132, 30, 26);
      ctx.restore();
      ctx.translate(100, 90);
      ctx.rotate(tilt);
      ctx.scale(0.9, 0.9);
      head(ctx, rig, accent);
      return;
    }

    softShadow(ctx, 100, 191, 34 - (rig.reaction === 'jump' ? 8 : 0));
    applyBody(ctx, rig, { pivotX: 100, pivotY: 178, variant, bobAmp: 1.5 });
    sneakerLegs(ctx, rig, accent);

    // torso hoodie
    ctx.save();
    ctx.translate(100, 0);
    ctx.fillStyle = bodyFill(ctx, C.hoodie, 124, 170, 0.1, -0.16);
    ctx.beginPath();
    ctx.moveTo(-18, 128);
    ctx.bezierCurveTo(-27, 132, -27, 160, -22, 168);
    ctx.quadraticCurveTo(0, 173, 22, 168);
    ctx.bezierCurveTo(27, 160, 27, 132, 18, 128);
    ctx.quadraticCurveTo(0, 122, -18, 128);
    ctx.fill();
    ctx.fillStyle = shade(C.hoodie, -0.15); // ribbed hem
    ctx.fillRect(-22, 164, 44, 4);
    pen(ctx, shade(C.hoodie, -0.12), 1.4); // kangaroo pocket seam
    ctx.moveTo(-13, 162);
    ctx.quadraticCurveTo(-11, 152, -8, 151);
    ctx.lineTo(8, 151);
    ctx.quadraticCurveTo(11, 152, 13, 162);
    ctx.stroke();
    hoodieTop(ctx, accent, 124, 26, 22);
    ctx.restore();

    // arms swing opposite the legs
    for (const side of [-1, 1]) {
      const sw = Math.sin(rig.walkPhase + (side > 0 ? 0 : Math.PI)) * 0.5 * rig.walking;
      const wave = rig.reaction === 'happy' && side > 0 ? -2.2 + Math.sin(rig.time * 18) * 0.3 : 0;
      ctx.save();
      ctx.translate(100 + side * 21, 133);
      ctx.rotate(-side * 0.38 + sw + wave * side);
      for (const [c, w] of [[shade(C.hoodie, -0.2), 12.5], [shade(C.hoodie, -0.04), 10]]) {
        pen(ctx, c, w);
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 20);
        ctx.stroke();
      }
      ell(ctx, C.skin, 0, 26, 5.5, 5.5);
      ctx.restore();
    }

    // big head
    ctx.translate(100, 80);
    ctx.rotate(tilt + Math.sin(rig.walkPhase) * 0.04 * rig.walking);
    ctx.scale(0.62, 0.62);
    head(ctx, rig, accent);
  },
);
