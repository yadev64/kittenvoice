// Owl — anime toon 3D: a cel-shaded lilac fluff ball with outlines; the face is painted with the same code as the 2D owl.
import { defineAvatar3D, THREE, FLOOR } from './kit.js';
import { toon, part, ball, faceDecal, toonLights } from '../anime/toon.js';
import { expression } from '../anime/face.js';
import { C, paintFace } from '../2d/owl.js';

const LINE = C.line;
// Toon lights brighten flat colours, so the 3D fills sit a touch deeper than the 2D ones.
const BODY = '#d8c4f4';
const WING = '#a98fe0';
const BELLY = '#f6ece4';

/** Ear tuft: two stacked leaf-shaped feathers leaning outwards. */
function tuft(side) {
  const g = new THREE.Group();
  for (const [x, y, r, len, rz] of [[0.1, 0.28, 0.17, 1.6, -0.5], [-0.12, 0.18, 0.14, 1.35, -0.25]]) {
    const f = ball(r, WING, LINE, 0.03);
    f.scale.set(1, len * 1.5, 0.5);
    f.position.set(side * x, y, 0);
    f.rotation.z = side * rz;
    g.add(f);
  }
  g.position.set(side * 0.62, 0.62, -0.1);
  g.rotation.z = -side * 0.25;
  return g;
}

/** Wing "hand": a flattened teardrop hanging from a shoulder pivot. */
function wing(side) {
  const pivot = new THREE.Group();
  const w = ball(0.24, WING, LINE, 0.03);
  w.scale.set(0.62, 1.35, 0.55);
  w.position.set(side * 0.06, -0.26, 0);
  pivot.add(w);
  return pivot;
}

function foot(side) {
  const g = new THREE.Group();
  for (const d of [-1, 0, 1]) {
    const t = ball(0.075, C.feet, LINE, 0.018);
    t.scale.set(1, 0.7, 1.5);
    t.position.set(d * 0.085, 0, 0.04 + (d === 0 ? 0.03 : 0));
    t.rotation.y = d * 0.35;
    g.add(t);
  }
  g.position.x = side * 0.22;
  return g;
}

export default defineAvatar3D(
  { id: 'owl', name: 'Hoshi', kind: 'Owl', tagline: 'Wise night-shift co-pilot', palette: { primary: C.body, secondary: C.wing, eye: C.eye } },
  ({ variant }) => {
    const root = new THREE.Group();
    const full = variant === 'full';

    // Head
    const headPivot = new THREE.Group();
    const head = ball(1, BODY, LINE, 0.045);
    head.scale.set(1.12, 0.98, 0.95);
    headPivot.add(head);
    const face = faceDecal(1, (ctx, rig, size, k) => paintFace(ctx, rig, size / 2, size / 2, k), { span: 2.4, size: 640 });
    head.add(face);
    const tufts = [tuft(-1), tuft(1)];
    headPivot.add(...tufts);
    root.add(headPivot);

    // Body: a round fluff ball with a cream belly and wing hands.
    const bodyG = new THREE.Group();
    const body = ball(0.7, BODY, LINE, 0.04);
    body.scale.set(1, 0.95, 0.88);
    bodyG.add(body);
    const bellyM = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 20), toon(BELLY));
    bellyM.scale.set(0.95, 1, 0.42);
    bellyM.position.set(0, -0.06, 0.44);
    bodyG.add(bellyM);
    const wings = [wing(-1), wing(1)];
    wings.forEach((w, i) => {
      const s = i ? 1 : -1;
      w.position.set(s * 0.6, 0.16, 0.12);
      bodyG.add(w);
    });
    root.add(bodyG);

    const feet = [];
    if (full) {
      headPivot.position.y = 0.66;
      headPivot.scale.setScalar(0.82);
      bodyG.position.y = -0.42;
      for (const s of [-1, 1]) {
        const f = foot(s);
        f.position.set(s * 0.24, -1.07, 0.3);
        root.add(f);
        feet.push({ f, s });
      }
      root.scale.setScalar(0.9);
      root.position.y = FLOOR + 1.13 * 0.9;
    } else {
      bodyG.position.set(0, -1.3, -0.2);
      bodyG.scale.setScalar(1.25);
      root.scale.setScalar(0.8);
      root.position.y = -0.06;
    }

    return {
      root,
      update(rig) {
        face.paint(rig);
        const ex = expression(rig);
        const peek = Math.max(0, Math.sin(rig.time * 0.37)) ** 30 * 0.18;
        headPivot.rotation.z = Math.sin(rig.time * 0.9) * 0.05 - ex.lookX * 0.06 - peek;
        headPivot.rotation.y = ex.lookX * 0.12;
        const perk = ex.level * 0.15 + ex.surprised * 0.22;
        tufts.forEach((t, i) => {
          const s = i ? 1 : -1;
          t.rotation.z = -s * (0.25 - perk);
          t.position.y = 0.62 + perk * 0.25;
        });
        wings.forEach((w, i) => {
          const s = i ? 1 : -1;
          const flap = Math.sin(rig.time * 16) * 0.14 * ex.level + Math.sin(rig.time * 1.6 + s) * 0.04 + ex.happy * 0.6 + ex.surprised * 0.4 + rig.walking * Math.sin(rig.walkPhase + (s > 0 ? Math.PI : 0)) * 0.25;
          w.rotation.z = s * (0.15 + flap);
        });
        for (const { f, s } of feet) {
          const ph = rig.walkPhase + (s > 0 ? Math.PI : 0);
          f.position.y = -1.07 + Math.max(0, Math.cos(ph)) * 0.08 * rig.walking;
          f.position.z = 0.3 + Math.sin(ph) * 0.1 * rig.walking;
        }
      },
    };
  },
  { toon: true, lights: toonLights },
);
