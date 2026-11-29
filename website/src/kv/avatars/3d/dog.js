// Dog — anime toon 3D shiba pup: cel-shaded body with outlines; the face (cream mask included) is painted with the
// same code as the 2D dog.
import { defineAvatar3D, THREE, FLOOR } from './kit.js';
import { toon, part, ball, faceDecal, toonLights } from '../anime/toon.js';
import { C, paintFace } from '../2d/dog.js';

const LINE = C.line;

function ear(side) {
  const g = new THREE.Group();
  const outer = part(new THREE.ConeGeometry(0.46, 0.86, 28), C.fur, LINE, 0.03);
  outer.scale.set(1, 1, 0.45);
  g.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.29, 0.56, 24), toon(C.ear));
  inner.scale.set(1, 1, 0.3);
  inner.position.set(0, -0.08, 0.13);
  g.add(inner);
  g.position.set(side * 0.56, 0.96, -0.02);
  g.rotation.z = -side * 0.32;
  return g;
}

/** Curled shiba tail: up from the rump, then one loop. */
function tail() {
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.28, 0.08, -0.04), new THREE.Vector3(0.42, 0.34, -0.08)];
  const c = new THREE.Vector3(0.24, 0.42, -0.1);
  for (let i = 1; i <= 9; i++) {
    const a = -0.4 + (i / 9) * Math.PI * 1.7;
    pts.push(new THREE.Vector3(c.x + Math.cos(a) * 0.19, c.y + Math.sin(a) * 0.19, c.z - i * 0.012));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.Group();
  g.add(part(new THREE.TubeGeometry(curve, 48, 0.1, 12, false), C.fur, LINE, 0.025));
  const tip = ball(0.1, C.cream, LINE, 0.02);
  tip.position.copy(curve.getPoint(1));
  g.add(tip);
  return g;
}

export default defineAvatar3D(
  { id: 'dog', name: 'Pumi', kind: 'Dog', tagline: 'Loyal pair-programmer', palette: { primary: C.fur, secondary: C.cream, eye: C.eye } },
  ({ variant }) => {
    const root = new THREE.Group();
    const full = variant === 'full';

    // Head
    const headPivot = new THREE.Group();
    const head = ball(1, C.fur, LINE, 0.035);
    head.scale.set(1.12, 0.95, 0.95);
    headPivot.add(head);
    const face = faceDecal(1, (ctx, rig, size, k) => paintFace(ctx, rig, size / 2, size / 2, k), { span: 2.4, size: 640 });
    head.add(face);
    const ears = [ear(-1), ear(1)];
    headPivot.add(...ears);
    root.add(headPivot);

    // Body
    const bodyG = new THREE.Group();
    const body = ball(0.62, C.fur, LINE, 0.03);
    body.scale.set(1, 0.9, 0.85);
    bodyG.add(body);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), toon(C.cream));
    chest.scale.set(0.95, 1.05, 0.5);
    chest.position.set(0, -0.02, 0.36);
    bodyG.add(chest);
    const tl = tail();
    tl.position.set(0.44, -0.16, -0.3);
    bodyG.add(tl);
    root.add(bodyG);

    const legs = [];
    const paws = [];
    if (full) {
      headPivot.position.y = 0.72;
      headPivot.scale.setScalar(0.82);
      bodyG.position.y = -0.38;
      for (const s of [-1, 1]) {
        const leg = part(new THREE.CapsuleGeometry(0.15, 0.22, 6, 14), C.fur, LINE, 0.025);
        leg.position.set(s * 0.26, -0.95, 0.02);
        root.add(leg);
        legs.push({ leg, s });
        const paw = ball(0.13, C.cream, LINE, 0.02);
        paw.scale.set(1, 0.8, 1);
        paw.position.set(s * 0.3, -0.42, 0.5);
        root.add(paw);
        paws.push({ paw, s });
      }
      root.scale.setScalar(0.9);
      root.position.y = FLOOR + 1.25 * 0.9;
    } else {
      bodyG.position.set(0, -1.3, -0.2);
      bodyG.scale.setScalar(1.25);
      root.scale.setScalar(0.8);
      root.position.y = -0.04;
    }

    return {
      root,
      update(rig) {
        face.paint(rig);
        headPivot.rotation.z = Math.sin(rig.time * 1.3) * 0.04;
        const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * Math.min(1, rig.reactionT)) : 0;
        const perk = rig.level * 0.14 + surprised * 0.16;
        ears.forEach((e, i) => {
          const s = i ? 1 : -1;
          const twitch = s < 0 ? Math.max(0, Math.sin(rig.time * 1.5) ** 40) * 0.3 : 0;
          e.rotation.z = -s * (0.32 - perk) + s * twitch;
        });
        // wag: lazy sway at rest, quick happy wag while speaking
        const lv = Math.min(1, rig.level * 1.5);
        tl.rotation.z = Math.sin(rig.time * 3) * 0.2 * (1 - lv) + Math.sin(rig.time * 11) * 0.3 * lv + Math.sin(rig.walkPhase * 2) * 0.2 * rig.walking;
        tl.rotation.y = Math.sin(rig.time * 1.4) * 0.25;
        for (const { leg, s } of legs) {
          const ph = rig.walkPhase + (s > 0 ? Math.PI : 0);
          leg.rotation.x = Math.sin(ph) * 0.5 * rig.walking;
          leg.position.y = -0.95 + Math.max(0, Math.cos(ph)) * 0.06 * rig.walking;
        }
        for (const { paw, s } of paws) paw.position.z = 0.5 + Math.sin(rig.walkPhase + (s > 0 ? 0 : Math.PI)) * 0.08 * rig.walking;
      },
    };
  },
  { toon: true, lights: toonLights },
);
