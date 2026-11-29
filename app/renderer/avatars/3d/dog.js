import { defineAvatar3D, THREE, mat, sphere, makeEye, makeMouth, FLOOR } from './kit.js';

const C = { body: '#e0802f', dark: '#b8622a', white: '#fff6ea', iris: '#7a4520', nose: '#1d1514', inner: '#f2a7a0', tongue: '#ff6f86', mouth: '#4a1420', brow: '#fbe3c2' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export default defineAvatar3D(
  { id: 'dog', name: 'Dog', tagline: 'Loyal pair-programmer', palette: { primary: C.body, secondary: C.white, eye: C.iris } },
  ({ variant, accent }) => {
    const root = new THREE.Group();
    const full = variant === 'full';
    const fur = mat(C.body, { roughness: 0.78, sheen: 0.5, sheenColor: '#ffb878', clearcoat: 0.05 });
    const darkFur = mat(C.dark, { roughness: 0.8, sheen: 0.8, sheenColor: '#ffd9b0', clearcoat: 0.05 });
    const white = mat(C.white, { roughness: 0.85, sheen: 0.6, clearcoat: 0 });
    const add = (m, x, y, z, sx = 1, sy = 1, sz = 1, parent = head) => {
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      parent.add(m);
      return m;
    };

    // ── head ────────────────────────────────────────────────────────────
    const head = new THREE.Group();
    root.add(head);
    add(sphere(1, fur, 48), 0, 0, 0, 1.0, 0.88, 0.9);
    add(sphere(0.42, white, 32), 0, 0.28, 0.55, 0.3, 0.95, 0.7); // blaze
    for (const s of [-1, 1]) add(sphere(0.3, white, 32), s * 0.32, -0.32, 0.52, 1, 0.8, 0.8); // cheeks
    add(sphere(0.44, white, 40), 0, -0.24, 0.72, 1.05, 0.72, 0.82); // muzzle

    // shiny black nose
    const nose = add(sphere(0.14, mat(C.nose, { roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0 }), 32), 0, -0.07, 1.06, 1.35, 0.9, 0.85);
    const lipMat = mat(C.nose, { roughness: 0.5, clearcoat: 0.2, sheen: 0 });
    const philtrum = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.1, 4, 8), lipMat), 0, -0.24, 1.07);
    philtrum.rotation.x = -0.35;

    // mouth + hinged chin that drops with speech
    const mouth = makeMouth({ w: 0.44, color: C.mouth, tongue: C.tongue });
    add(mouth, 0, -0.42, 1.02);
    mouth.rotation.x = -0.25;
    const jaw = new THREE.Group();
    add(jaw, 0, -0.38, 0.55);
    const chin = sphere(0.26, mat('#f3e6d6', { roughness: 0.85, sheen: 0.6, clearcoat: 0 }), 32);
    chin.position.set(0, -0.1, 0.24);
    chin.scale.set(1, 0.55, 1);
    jaw.add(chin);
    const tongueTip = sphere(0.09, mat(C.tongue, { roughness: 0.35, clearcoat: 0.6 }), 20);
    tongueTip.position.set(0, -0.04, 0.46);
    tongueTip.scale.set(1.1, 0.45, 0.8);
    jaw.add(tongueTip);

    // eyes, eyebrow dots
    const eyes = [];
    const brows = [];
    for (const s of [-1, 1]) {
      const e = makeEye({ r: 0.2, iris: C.iris, irisR: 0.84, pupilR: 0.62, lid: C.body });
      add(e, s * 0.36, 0.1, 0.74);
      e.rotation.y = s * 0.18;
      eyes.push(e);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 24, Math.PI), lipMat); // happy ^ eye
      add(arc, s * 0.36, 0.06, 0.95);
      arc.visible = false;
      e.happyArc = arc;
      const b = add(sphere(0.075, mat(C.brow, { roughness: 0.8, clearcoat: 0 }), 16), s * 0.34, 0.47, 0.72, 1.2, 0.75, 0.5);
      brows.push(b);
      add(sphere(0.1, mat('#ff8f8f', { opacity: 0.35, roughness: 0.9, clearcoat: 0 }), 16), s * 0.62, -0.18, 0.72, 1, 0.6, 0.4); // blush
    }

    // ears: soft cones that flop outward and perk up with voice
    const ears = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      add(pivot, s * 0.5, 0.58, -0.1);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.9, 24), fur);
      outer.position.y = 0.4;
      outer.scale.z = 0.42;
      pivot.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.66, 20), mat(C.inner, { roughness: 0.7, clearcoat: 0 }));
      inner.position.set(0, 0.33, 0.09);
      inner.scale.z = 0.3;
      pivot.add(inner);
      return { pivot, s };
    });

    // ── body (full) ─────────────────────────────────────────────────────
    let legs = [];
    let tail = null;
    let collarMat = null;
    let tag = null;
    if (full) {
      const body = new THREE.Group();
      root.add(body);
      add(sphere(1, fur, 40), 0, -1.15, -0.75, 0.72, 0.62, 1.2, body);
      add(sphere(0.5, white, 32), 0, -1.0, 0.2, 1, 1.15, 0.6, body); // chest fluff
      add(sphere(0.6, white, 32), 0, -1.48, -0.7, 0.85, 0.35, 1.35, body); // belly
      collarMat = mat(accent.getHex(), { roughness: 0.4, clearcoat: 0.8 });
      const collar = add(new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.07, 12, 40), collarMat), 0, -0.72, 0.05, 1, 1, 1, body);
      collar.rotation.x = Math.PI / 2 - 0.35;
      tag = add(sphere(0.08, mat('#ffd34d', { roughness: 0.25, metalness: 0.6, clearcoat: 1 }), 16), 0, -0.95, 0.5, 1, 1, 0.4, body);

      const pawMat = white;
      for (const [x, z, ph] of [[-0.4, 0.05, 0], [0.4, 0.05, Math.PI], [-0.4, -1.45, Math.PI], [0.4, -1.45, 0]]) {
        const hip = new THREE.Group();
        hip.position.set(x, -1.45, z);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.3, 8, 16), z < 0 ? darkFur : fur);
        leg.position.y = -0.24;
        hip.add(leg);
        const paw = sphere(0.2, pawMat, 24);
        paw.scale.set(1, 0.6, 1.25);
        paw.position.set(0, -0.5, 0.07);
        hip.add(paw);
        body.add(hip);
        legs.push({ hip, ph });
      }

      tail = new THREE.Group();
      tail.position.set(0, -0.85, -1.85);
      body.add(tail);
      const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.5, 8, 16), fur);
      t1.position.y = 0.32;
      tail.add(t1);
      const tip = sphere(0.14, white, 20);
      tip.position.y = 0.66;
      tail.add(tip);

      root.scale.setScalar(0.8);
      root.position.set(0, FLOOR + 2.07 * 0.8, 0.25);
    } else {
      root.scale.setScalar(0.9);
      root.position.y = -0.08;
    }

    return {
      root,
      setAccent(hex) {
        collarMat?.color.set(hex);
      },
      update(rig) {
        const t = rig.time;
        const open = clamp(rig.mouthOpen);
        const happy = rig.reaction === 'happy' ? Math.sin(Math.PI * clamp(rig.reactionT)) : 0;
        const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
        const perk = clamp(rig.level * 1.3 + surprised * 1.2);
        const blink = Math.max(rig.blink, happy > 0.15 ? 0.95 : 0);
        for (const e of eyes) {
          e.update(rig.lookX, rig.lookY, blink);
          e.happyArc.visible = happy > 0.15;
          e.visible = !(happy > 0.15);
          e.scale.setScalar(1 + surprised * 0.18);
        }
        brows.forEach((b) => (b.position.y = 0.47 + rig.level * 0.05 + surprised * 0.08 + happy * 0.03));

        const mo = Math.max(open, happy * 0.5);
        jaw.rotation.x = mo * 0.6;
        mouth.update(mo, rig.mouthWide);
        mouth.position.y = -0.42 - mo * 0.08;
        tongueTip.visible = mo > 0.3;
        nose.scale.x = 1.35 + Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 0.7) > 0.6 ? 0.08 : 0);

        for (const { pivot, s } of ears) {
          const bounce = Math.sin(t * 2.1 + s) * 0.05 + Math.sin(t * 17 + s) * 0.08 * rig.level + Math.sin(rig.walkPhase * 2) * 0.1 * rig.walking + happy * Math.sin(t * 20) * 0.12;
          pivot.rotation.z = -s * (0.42 - perk * 0.4 + bounce);
          pivot.rotation.x = -0.15 + perk * 0.15;
        }
        head.rotation.z = Math.sin(t * 1.3) * 0.04;

        if (full) {
          head.position.y = Math.sin(rig.walkPhase * 2) * 0.04 * rig.walking;
          for (const { hip, ph } of legs) {
            const p = rig.walkPhase + ph;
            hip.rotation.x = Math.sin(p) * 0.6 * rig.walking;
            hip.position.y = -1.45 + Math.max(0, Math.cos(p)) * 0.08 * rig.walking;
          }
          const speed = 6 + rig.level * 14 + happy * 16 + rig.walking * 4;
          const amp = 0.3 + rig.level * 0.35 + happy * 0.4;
          tail.rotation.z = Math.sin(t * speed) * amp;
          tail.rotation.x = -0.5;
          tag.position.x = Math.sin(rig.walkPhase) * 0.04 * rig.walking;
        }
      },
    };
  },
);
