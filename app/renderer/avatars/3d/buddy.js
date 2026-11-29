import { defineAvatar3D, THREE, mat, sphere, makeEye, FLOOR } from './kit.js';

// Buddy: a friendly stylised cartoon person — warm skin, dark wavy quiff, round accent-rimmed glasses, hoodie.
const C = {
  skin: '#d89a6e', blush: '#e8806a', hair: '#2b1c17', iris: '#6b4226', lip: '#b0584e', mouth: '#4a141c',
  tongue: '#e0646f', hoodie: '#4f63c9', jeans: '#2c3654', shoe: '#f3f1ee', sole: '#d9d4cc',
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => Math.sin(Math.PI * clamp(t));
const basic = (color) => new THREE.MeshBasicMaterial({ color });
const capsule = (r, len, m) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 20), m);
const at = (m, x, y, z, sx = 1, sy = sx, sz = sx) => (m.position.set(x, y, z), m.scale.set(sx, sy, sz), m);

export default defineAvatar3D(
  { id: 'buddy', name: 'Buddy', tagline: 'Friendly cartoon face', palette: { primary: C.skin, secondary: C.hoodie, eye: C.iris } },
  ({ variant, accent }) => {
    const root = new THREE.Group();
    const full = variant === 'full';
    const skin = mat(C.skin, { roughness: 0.62, clearcoat: 0.12, sheen: 0.5, sheenColor: '#ffd9c2' });
    const hairM = mat(C.hair, { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.6, sheenColor: '#8a6a5c' });
    const hoodM = mat(C.hoodie, { roughness: 0.85, sheen: 1, sheenColor: '#a9b6ff', clearcoat: 0 });
    const accM = mat(accent.clone(), { roughness: 0.3, metalness: 0.35, clearcoat: 1 });

    // ── head ────────────────────────────────────────────────────────────────
    const headG = new THREE.Group();
    root.add(headG);
    const face = new THREE.Group(); // tilts/nods
    headG.add(face);
    face.add(at(sphere(1, skin, 56), 0, 0, 0, 0.95, 1.0, 0.9));
    face.add(at(sphere(0.72, skin, 40), 0, -0.3, 0.16, 1.12, 0.92, 1.0)); // full cheeks + soft chin
    for (const s of [-1, 1]) {
      const ear = at(sphere(0.2, skin, 24), s * 0.92, 0.0, -0.02, 0.6, 1, 0.75);
      ear.rotation.y = s * 0.3;
      face.add(ear);
      const blush = at(sphere(0.16, mat(C.blush, { opacity: 0.35, roughness: 0.9, clearcoat: 0 }), 20), s * 0.52, -0.3, 0.71, 1.2, 0.8, 0.35);
      blush.renderOrder = 2;
      face.add(blush);
    }
    // nose
    face.add(at(sphere(0.1, mat('#c98a5e', { roughness: 0.55, clearcoat: 0.2 }), 24), 0, -0.2, 0.95, 1.15, 0.85, 0.9));

    // hair: tilted cap + wavy fringe lumps + springy quiff
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.04, 56, 28, 0, Math.PI * 2, 0, 1.45), hairM);
    cap.scale.set(0.97, 1.02, 0.95);
    cap.rotation.x = -0.55;
    cap.position.set(0, 0.04, -0.02);
    face.add(cap);
    // swept fringe across the forehead + side pieces over the temples
    for (const [x, y, z, sx, sy, rz] of [[-0.38, 0.7, 0.46, 1.05, 0.44, 0.3], [0.08, 0.74, 0.5, 0.95, 0.42, -0.05], [0.44, 0.74, 0.4, 1.0, 0.46, -0.45]]) {
      const lock = at(sphere(0.42, hairM, 36), x, y, z, sx, sy, 0.85);
      lock.rotation.z = rz;
      face.add(lock);
    }
    for (const sd of [-1, 1]) face.add(at(sphere(0.3, hairM, 28), sd * 0.78, 0.36, 0.2, 0.62, 1, 0.95));
    const quiff = new THREE.Group();
    quiff.position.set(0.05, 0.86, 0.3);
    face.add(quiff);
    const q1 = at(sphere(0.38, hairM, 32), 0.08, 0.04, 0.05, 1.35, 0.6, 0.9);
    q1.rotation.z = -0.35;
    quiff.add(q1);
    const q2 = at(sphere(0.24, hairM, 28), 0.4, 0.14, 0.12, 1.2, 0.55, 0.8);
    q2.rotation.z = -0.7;
    quiff.add(q2);

    // eyes + happy arcs
    const eyes = [];
    const arcs = [];
    for (const s of [-1, 1]) {
      const e = makeEye({ r: 0.215, iris: C.iris, irisR: 0.74, pupilR: 0.5, lid: C.skin });
      e.position.set(s * 0.33, 0.08, 0.74);
      face.add(e);
      eyes.push(e);
      const a = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 10, 24, Math.PI), basic('#2a1712'));
      a.position.set(s * 0.33, 0.02, 0.92);
      a.visible = false;
      face.add(a);
      arcs.push(a);
    }

    // round glasses
    for (const s of [-1, 1]) {
      const rimR = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 12, 48), accM);
      rimR.position.set(s * 0.33, 0.08, 0.95);
      face.add(rimR);
      const a0 = new THREE.Vector3(s * 0.6, 0.1, 0.9);
      const a1 = new THREE.Vector3(s * 0.9, 0.12, 0.05);
      const dir = a1.clone().sub(a0);
      const arm = capsule(0.02, dir.length(), accM);
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      arm.position.copy(a0).add(a1).multiplyScalar(0.5);
      face.add(arm);
    }
    const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 16, Math.PI), accM);
    bridge.position.set(0, 0.1, 0.98);
    face.add(bridge);

    // brows
    const browM = mat('#1e1410', { roughness: 0.8, clearcoat: 0, sheen: 0 });
    const brows = [-1, 1].map((s) => {
      const g = new THREE.Group();
      g.position.set(s * 0.34, 0.44, 0.89);
      const b = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.052, 10, 28, 1.2), browM);
      b.rotation.z = Math.PI / 2 - 0.6;
      b.position.y = -0.26;
      g.add(b);
      face.add(g);
      return { b: g, s };
    });

    // mouth: dark cavity, upper/lower teeth, tongue, lip ring; a smile curve when closed
    const mouthG = new THREE.Group();
    mouthG.position.set(0, -0.47, 0.86);
    mouthG.rotation.x = 0.3;
    face.add(mouthG);
    const cavity = sphere(1, basic(C.mouth), 40);
    mouthG.add(cavity);
    const teethM = mat('#fbf7f2', { roughness: 0.3, clearcoat: 0.6, sheen: 0 });
    const upT = sphere(1, teethM, 24);
    const loT = sphere(1, teethM, 24);
    const tongue = sphere(1, mat(C.tongue, { roughness: 0.45 }), 24);
    mouthG.add(upT, loT, tongue);
    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 12, 48), mat(C.lip, { roughness: 0.45, clearcoat: 0.5 }));
    mouthG.add(lipRing);
    const smileLine = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 10, 32, 1.1), mat(C.lip, { roughness: 0.5 }));
    smileLine.rotation.z = -Math.PI / 2 - 0.55;
    smileLine.position.set(0, 0.3, 0.02);
    mouthG.add(smileLine);

    // ── body ────────────────────────────────────────────────────────────────
    const neck = capsule(0.2, 0.25, skin);
    neck.position.set(0, -0.98, -0.08);
    root.add(neck);
    const legs = [];
    const arms = [];
    if (!full) {
      root.scale.setScalar(0.86);
      root.position.y = 0.02;
      root.add(at(sphere(1, hoodM, 48), 0, -1.78, -0.1, 1.45, 0.62, 0.85));
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.12, 14, 40), hoodM);
      collar.rotation.x = Math.PI / 2 - 0.15;
      collar.position.set(0, -1.18, -0.05);
      root.add(collar);
    } else {
      headG.scale.setScalar(0.64);
      headG.position.y = 0.0;
      neck.scale.setScalar(0.6);
      neck.position.set(0, -0.62, -0.04);
      const torso = capsule(0.36, 0.22, hoodM);
      torso.scale.set(1, 1, 0.82);
      torso.position.set(0, -1.02, 0);
      root.add(torso);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.08, 12, 32), hoodM);
      collar.rotation.x = Math.PI / 2 - 0.2;
      collar.position.set(0, -0.68, 0);
      root.add(collar);
      root.add(at(sphere(0.2, mat('#4256b0', { roughness: 0.9, clearcoat: 0 }), 24), 0, -1.17, 0.27, 1.25, 0.6, 0.35)); // pocket
      for (const s of [-1, 1]) {
        const str = capsule(0.014, 0.14, accM);
        str.position.set(s * 0.08, -0.84, 0.3);
        root.add(str);
        root.add(at(sphere(0.026, accM, 12), s * 0.08, -0.93, 0.3));
        // arm: shoulder pivot, sleeve, hand
        const sh = new THREE.Group();
        sh.position.set(s * 0.36, -0.82, 0);
        const sleeve = capsule(0.1, 0.26, hoodM);
        sleeve.position.y = -0.18;
        sh.add(sleeve);
        sh.add(at(sphere(0.09, skin, 20), 0, -0.4, 0));
        root.add(sh);
        arms.push({ sh, s });
        // leg: hip pivot, jeans, sneaker
        const hip = new THREE.Group();
        hip.position.set(s * 0.15, -1.36, 0);
        const leg = capsule(0.1, 0.12, mat(C.jeans, { roughness: 0.85, clearcoat: 0 }));
        leg.position.y = -0.1;
        hip.add(leg);
        const shoe = new THREE.Group();
        shoe.position.set(0, -0.2, 0.06);
        shoe.add(at(sphere(0.14, mat(C.shoe, { roughness: 0.4 }), 24), 0, 0.02, 0, 0.9, 0.62, 1.35));
        shoe.add(at(sphere(0.145, mat(C.sole, { roughness: 0.7 }), 24), 0, -0.02, 0.01, 0.95, 0.3, 1.4));
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 8, 20, Math.PI), accM);
        stripe.rotation.y = Math.PI / 2;
        stripe.position.set(s * 0.12, 0.01, 0);
        shoe.add(stripe);
        hip.add(shoe);
        root.add(hip);
        legs.push({ hip, s });
      }
      // shoe soles sit at hip.y - 0.2 - 0.06 ≈ -1.62 → put the soles on the floor
      root.scale.setScalar(1.12);
      root.position.y = FLOOR + 1.62 * 1.12;
    }

    return {
      root,
      setAccent: (hex) => accM.color.set(hex),
      update(rig) {
        const t = rig.time;
        const surprised = rig.reaction === 'surprised' ? ease(rig.reactionT) : 0;
        const happy = rig.reaction === 'happy' ? ease(rig.reactionT * 1.15) : 0;

        // head life: gentle sway, nods while talking
        face.rotation.z = Math.sin(t * 1.1) * 0.04 + Math.sin(rig.walkPhase) * 0.05 * rig.walking;
        face.rotation.x = (rig.speaking ? Math.sin(t * 5.2) * 0.04 * rig.level : 0) - surprised * 0.06;
        face.rotation.y = rig.lookX * 0.12;
        quiff.rotation.z = Math.sin(t * 2.2) * 0.04 + Math.sin(rig.walkPhase * 2) * 0.08 * rig.walking;

        const showArcs = happy > 0.35;
        eyes.forEach((e, i) => {
          e.visible = !showArcs;
          e.update(rig.lookX, rig.lookY, rig.blink);
          e.scale.setScalar(1 + surprised * 0.15);
          arcs[i].visible = showArcs;
        });
        for (const { b, s } of brows) {
          const lift = rig.level * 0.05 + surprised * 0.07 + happy * 0.03;
          b.position.y = 0.44 + lift;
          b.rotation.z = s * (0.06 + rig.level * 0.1 + surprised * 0.06);
        }

        // mouth shapes: wide = "ee" (flat, teeth), narrow + open = "oh" (round)
        let open = clamp(rig.mouthOpen);
        let wide = clamp(rig.mouthWide);
        open = Math.max(open, surprised * 0.7, happy * 0.35);
        wide += (0 - wide) * surprised;
        wide += (0.85 - wide) * happy;
        const hw = 0.16 + wide * 0.13 - open * 0.04 * (1.5 - wide);
        const hh = open * (0.1 + 0.08 * (1 - wide));
        const isOpen = hh > 0.012;
        cavity.visible = lipRing.visible = isOpen;
        smileLine.visible = !isOpen;
        smileLine.scale.set(0.8 + wide * 0.5 + happy * 0.3, 1 + happy * 0.4, 1);
        cavity.scale.set(hw, hh, 0.05);
        cavity.position.y = -hh * 0.2;
        lipRing.scale.set(hw * 1.02, Math.max(hh, 0.02) * 1.04, 0.2);
        lipRing.position.y = -hh * 0.2;
        upT.visible = loT.visible = tongue.visible = isOpen;
        upT.scale.set(hw * 0.78, Math.min(hh * 0.3, 0.012 + wide * 0.02), 0.03);
        upT.position.set(0, hh * 0.58, 0.02);
        loT.visible = isOpen && wide > 0.55;
        loT.scale.set(hw * 0.7, 0.012 + (wide - 0.55) * 0.03, 0.03);
        loT.position.set(0, -hh * 0.95, 0.02);
        tongue.scale.set(hw * 0.6, hh * 0.38, 0.035);
        tongue.position.set(0, -hh * 0.65, 0.02);

        for (const { hip, s } of legs) {
          const ph = rig.walkPhase + (s > 0 ? Math.PI : 0);
          hip.rotation.x = Math.sin(ph) * 0.6 * rig.walking;
          hip.position.y = -1.36 + Math.max(0, Math.cos(ph)) * 0.05 * rig.walking;
        }
        for (const { sh, s } of arms) {
          const ph = rig.walkPhase + (s > 0 ? 0 : Math.PI);
          sh.rotation.x = Math.sin(ph) * 0.6 * rig.walking;
          sh.rotation.z = s * (0.22 + rig.level * 0.08);
          if (s > 0 && happy > 0) sh.rotation.z = 0.22 + happy * (2.4 + Math.sin(t * 18) * 0.25);
        }
      },
    };
  },
);
