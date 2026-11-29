// Buddy — anime toon 3D: cel-shaded chibi kid with outlined hair locks and hoodie; the face is painted with the same
// code as the 2D Buddy.
import { defineAvatar3D, THREE, FLOOR } from './kit.js';
import { toon, part, ball, faceDecal, toonLights } from '../anime/toon.js';
import { C, paintFace } from '../2d/buddy.js';

const HL = C.hairLine;
const SL = C.skinLine;
const BL = C.hoodieLine;

/** Teardrop lathe (point at the bottom, round top), baked to width `w`, length `len` and depth `w * flat`. */
function teardrop(w, len, flat) {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * Math.PI;
    pts.push(new THREE.Vector2(Math.sin(a) * Math.sin(a / 2) ** 1.6, -Math.cos(a)));
  }
  const g = new THREE.LatheGeometry(pts, 20);
  g.scale(w, len / 2, w * flat);
  return g;
}

/**
 * A hair lock lying on the head surface. `az` = angle around the head from the front, `th` = polar angle of the lock's
 * centre (0 = top), `len` its length, `tilt` a sideways sweep, `w` its half-width.
 */
function lock({ az, th, len, w = 0.2, tilt = 0, flat = 0.45, r = 1.03, lean = 0 }) {
  const m = part(teardrop(w, len, flat), C.hair, HL, 0.02);
  m.rotation.z = tilt;
  const mid = new THREE.Group();
  mid.position.set(0, Math.cos(th) * r, Math.sin(th) * r);
  mid.rotation.x = th - Math.PI / 2 + lean; // lean < 0 tucks the top in and lets the tip flare out
  mid.add(m);
  const g = new THREE.Group();
  g.rotation.y = az;
  g.add(mid);
  g.userData = { m, tilt };
  return g;
}

function ahoge() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.02, 0.22, 0.02),
    new THREE.Vector3(0.1, 0.42, 0.04),
    new THREE.Vector3(0.3, 0.44, 0.04),
  ]);
  const g = new THREE.Group();
  g.add(part(new THREE.TubeGeometry(curve, 24, 0.05, 10, false), C.hair, HL, 0.02));
  const tip = ball(0.05, C.hair, HL, 0.02);
  tip.position.copy(curve.getPoint(1));
  g.add(tip);
  return g;
}

function hoodieTop() {
  const g = new THREE.Group();
  // Rounded bell-shaped torso (a lathe stays convex, so the inverted-hull outline is clean).
  const prof = [[0, -0.5], [0.45, -0.5], [0.58, -0.42], [0.6, -0.2], [0.56, 0.1], [0.46, 0.34], [0.3, 0.44], [0, 0.46]];
  const torso = part(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 40), C.hoodie, BL, 0.03);
  torso.scale.set(1, 1, 0.78);
  g.add(torso);
  const hood = part(new THREE.TorusGeometry(0.3, 0.11, 14, 32), C.hoodieShade, BL, 0.02);
  hood.rotation.x = Math.PI / 2 - 0.3;
  hood.position.set(0, 0.48, -0.04);
  g.add(hood);
  const neck = part(new THREE.CylinderGeometry(0.17, 0.19, 0.4, 20), C.skin, SL, 0.02);
  neck.position.set(0, 0.6, 0.02);
  g.add(neck);
  for (const s of [-1, 1]) {
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 8), toon(C.string));
    str.position.set(s * 0.12, 0.28, 0.42);
    str.rotation.x = -0.3;
    g.add(str);
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.04, 4, 8), toon(C.string));
    tip.position.set(s * 0.12, 0.12, 0.47);
    g.add(tip);
  }
  return g;
}

export default defineAvatar3D(
  { id: 'buddy', name: 'Tavi', kind: 'Buddy', tagline: 'Friendly anime sidekick', palette: { primary: C.hoodie, secondary: C.hair, eye: C.eye } },
  ({ variant }) => {
    const root = new THREE.Group();
    const full = variant === 'full';

    // Head + face decal
    const headPivot = new THREE.Group();
    const head = ball(1, C.skin, SL, 0.035);
    head.scale.set(1.06, 1, 0.97);
    headPivot.add(head);
    const face = faceDecal(1, (ctx, rig, size, k) => paintFace(ctx, rig, size / 2, size / 2, k), { span: 2.4, size: 640 });
    head.add(face);
    for (const s of [-1, 1]) {
      const ear = ball(0.16, C.skin, SL, 0.015);
      ear.scale.set(0.5, 1, 0.75);
      ear.position.set(s * 0.98, -0.04, -0.06);
      head.add(ear);
    }

    // Hair: a cap over the top, a longer piece at the back, fringe locks, side locks, ahoge
    const hair = new THREE.Group();
    // An offset sphere: it pokes out over the top and back of the head; where it dips under the skin is the hairline.
    const cap = ball(1.08, C.hair, HL, 0.032);
    cap.position.set(0, 0.1, -0.17);
    hair.add(cap);
    const bangs = [
      { az: 0.8, th: 0.98, len: 0.72, w: 0.24, tilt: -0.12 },
      { az: 0.5, th: 0.94, len: 0.66, w: 0.24, tilt: -0.3 },
      { az: 0.2, th: 0.94, len: 0.64, w: 0.24, tilt: -0.34 },
      { az: -0.1, th: 0.95, len: 0.68, w: 0.24, tilt: -0.32 },
      { az: -0.42, th: 0.96, len: 0.7, w: 0.25, tilt: -0.24 },
      { az: -0.74, th: 1.0, len: 0.72, w: 0.25, tilt: -0.05 },
    ].map(lock);
    const sides = [-1, 1].map((s) => lock({ az: s * 1.02, th: 1.5, len: 1.3, w: 0.22, tilt: -s * 0.12, flat: 0.5, r: 1.0, lean: -0.32 }));
    const backs = [-1, 1].map((s) => lock({ az: s * 1.9, th: 1.7, len: 0.9, w: 0.3, tilt: s * 0.45, flat: 0.5, r: 0.98, lean: -0.25 }));
    hair.add(...bangs, ...sides, ...backs);
    const aho = ahoge();
    aho.position.set(0.05, 1.03, 0.05);
    hair.add(aho);
    hair.scale.copy(head.scale);
    headPivot.add(hair);
    root.add(headPivot);

    // Body
    const bodyG = hoodieTop();
    root.add(bodyG);

    const legs = [];
    const arms = [];
    if (full) {
      headPivot.position.y = 0.62;
      headPivot.scale.setScalar(0.8);
      bodyG.position.y = -0.55;
      bodyG.scale.set(0.82, 1.0, 0.82);
      for (const s of [-1, 1]) {
        const leg = new THREE.Group();
        const thigh = part(new THREE.CapsuleGeometry(0.14, 0.24, 6, 14), C.pants, C.pantsLine, 0.02);
        thigh.position.y = -0.18;
        const shoe = ball(0.17, C.shoe, BL, 0.02);
        shoe.scale.set(0.95, 0.6, 1.25);
        shoe.position.set(0, -0.42, 0.06);
        const sole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 20), toon(C.sole));
        sole.scale.set(1, 1, 1.25);
        sole.position.set(0, -0.48, 0.06);
        leg.add(thigh, shoe, sole);
        leg.position.set(s * 0.2, -0.95, 0);
        root.add(leg);
        legs.push({ leg, s });

        const arm = new THREE.Group();
        const sleeve = part(new THREE.CapsuleGeometry(0.12, 0.3, 6, 14), C.hoodie, BL, 0.02);
        sleeve.position.y = -0.2;
        const hand = ball(0.11, C.skin, SL, 0.018);
        hand.position.y = -0.44;
        arm.add(sleeve, hand);
        arm.position.set(s * 0.5, -0.25, 0);
        arm.rotation.z = s * 0.28;
        root.add(arm);
        arms.push({ arm, s });
      }
      root.scale.setScalar(0.92);
      root.position.y = FLOOR + 1.53 * 0.92;
    } else {
      bodyG.position.set(0, -1.38, -0.15);
      bodyG.scale.set(1.5, 1.3, 1.3);
      root.scale.setScalar(0.78);
      root.position.y = -0.06;
    }

    return {
      root,
      update(rig) {
        face.paint(rig);
        const t = rig.time;
        headPivot.rotation.z = Math.sin(t * 1.3) * 0.04;
        const lvl = rig.level;
        const sur = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
        aho.rotation.z = Math.sin(t * 2.1) * 0.12 + lvl * Math.sin(t * 15) * 0.3 - sur * 0.4;
        aho.rotation.x = Math.sin(t * 1.7) * 0.08;
        const sway = Math.sin(t * 1.6) * 0.05 + Math.sin(rig.walkPhase) * 0.06 * rig.walking;
        for (const l of [...sides, ...backs]) l.userData.m.rotation.z = l.userData.tilt + sway;
        for (const { leg, s } of legs) {
          const ph = rig.walkPhase + (s > 0 ? Math.PI : 0);
          leg.rotation.x = Math.sin(ph) * 0.5 * rig.walking;
          leg.position.y = -0.95 + Math.max(0, Math.cos(ph)) * 0.06 * rig.walking;
        }
        for (const { arm, s } of arms) {
          const ph = rig.walkPhase + (s > 0 ? 0 : Math.PI);
          arm.rotation.x = Math.sin(ph) * 0.6 * rig.walking;
          arm.rotation.z = s * (0.28 + (s > 0 ? lvl * 0.25 * (0.5 + 0.5 * Math.sin(t * 6)) : 0));
        }
      },
    };
  },
  { toon: true, lights: toonLights },
);
