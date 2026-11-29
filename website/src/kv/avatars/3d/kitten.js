// Kitten — anime toon 3D: cel-shaded body with outlines; the face is painted with the same code as the 2D kitten.
import { defineAvatar3D, THREE, FLOOR } from './kit.js';
import { toon, part, ball, faceDecal, toonLights } from '../anime/toon.js';
import { C, paintFace } from '../2d/kitten.js';

const LINE = C.line;

function ear(side) {
  const g = new THREE.Group();
  const shape = new THREE.ConeGeometry(0.4, 0.78, 28);
  const outer = part(shape, C.fur, LINE, 0.03);
  outer.scale.set(1, 1, 0.42);
  g.add(outer);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 24), toon(C.ear));
  inner.scale.set(1, 1, 0.3);
  inner.position.set(0, -0.08, 0.12);
  g.add(inner);
  g.position.set(side * 0.58, 0.92, -0.05);
  g.rotation.z = -side * 0.38;
  return g;
}

function tail() {
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.35, 0.1, -0.05), new THREE.Vector3(0.5, 0.5, -0.1), new THREE.Vector3(0.38, 0.85, -0.12)]);
  const t = part(new THREE.TubeGeometry(curve, 24, 0.09, 12, false), C.fur, LINE, 0.025);
  const tip = ball(0.1, C.cream, LINE, 0.02);
  tip.position.copy(curve.getPoint(1));
  const g = new THREE.Group();
  g.add(t, tip);
  return g;
}

export default defineAvatar3D(
  { id: 'kitten', name: 'Saffi', kind: 'Kitten', tagline: 'Curious, a little chaotic', palette: { primary: C.fur, secondary: C.cream, eye: C.eye } },
  ({ variant }) => {
    const root = new THREE.Group();
    const full = variant === 'full';

    // Head
    const headPivot = new THREE.Group();
    const head = ball(1, C.fur, LINE, 0.035);
    head.scale.set(1.1, 0.95, 0.95);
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
    chest.scale.set(0.95, 1, 0.5);
    chest.position.set(0, -0.02, 0.36);
    bodyG.add(chest);
    const tl = tail();
    tl.position.set(0.42, -0.25, -0.3);
    bodyG.add(tl);
    root.add(bodyG);

    let legs = [];
    let paws = [];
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
      root.position.y = -0.02;
    }

    return {
      root,
      update(rig) {
        face.paint(rig);
        headPivot.rotation.z = Math.sin(rig.time * 1.3) * 0.04;
        const perk = rig.level * 0.12 + (rig.reaction === 'surprised' ? 0.15 : 0);
        ears.forEach((e, i) => {
          const s = i ? 1 : -1;
          const twitch = s < 0 ? Math.max(0, Math.sin(rig.time * 1.7) ** 40) * 0.3 : 0;
          e.rotation.z = -s * (0.38 - perk) + s * twitch;
        });
        tl.rotation.z = Math.sin(rig.time * 2.2 * (1 + rig.walking)) * 0.3;
        tl.rotation.y = Math.sin(rig.time * 1.4) * 0.3;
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
