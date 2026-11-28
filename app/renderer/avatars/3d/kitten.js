import { defineAvatar3D, THREE, mat, sphere, makeEye, makeMouth, makeLegs, FLOOR } from './kit.js';

const C = { body: '#f29a4a', stripe: '#c8612a', cream: '#fdebd3', pink: '#ff9fb4', nose: '#f0758f', iris: '#7fd35a', mouth: '#4a1424', tongue: '#ff7f95' };
const HEAD = { a: 1.12, b: 0.95, c: 0.9 }; // head ellipsoid radii

export default defineAvatar3D(
  { id: 'kitten', name: 'Kitten', tagline: 'Curious, a little chaotic', palette: { primary: C.body, secondary: C.cream, eye: C.iris } },
  ({ variant }) => {
    const root = new THREE.Group();
    const full = variant === 'full';
    const fur = mat('#ec8433', { roughness: 0.8, sheen: 0.5, sheenColor: '#ffb070', clearcoat: 0.05 });
    const furDark = mat('#b4521d', { roughness: 0.85, sheen: 0.3, sheenColor: '#ffa060', clearcoat: 0 });
    const cream = mat(C.cream, { roughness: 0.85, sheen: 0.2, sheenColor: '#ffe2c0', clearcoat: 0, emissive: '#ffd2a0', emissiveIntensity: 0.12 });
    const pink = mat(C.pink, { roughness: 0.6, clearcoat: 0.1, emissive: C.pink, emissiveIntensity: 0.05 });
    const ink = new THREE.MeshBasicMaterial({ color: '#5a2414' });

    const head = new THREE.Group();
    root.add(head);
    const skull = sphere(1, fur, 56);
    skull.scale.set(HEAD.a, HEAD.b, HEAD.c);
    head.add(skull);

    // Place a mesh on the head surface, its local +Z along the surface normal.
    const onHead = (x, y, mesh, lift = 0) => {
      const z = HEAD.c * Math.sqrt(Math.max(0, 1 - (x / HEAD.a) ** 2 - (y / HEAD.b) ** 2));
      const g = new THREE.Group();
      g.position.set(x, y, z + lift);
      g.lookAt(x + x / HEAD.a ** 2, y + y / HEAD.b ** 2, z + lift + z / HEAD.c ** 2);
      g.add(mesh);
      head.add(g);
      return g;
    };
    // forehead tabby stripes
    for (const [x, rot, len] of [[0, 0, 0.26], [-0.2, 0.3, 0.2], [0.2, -0.3, 0.2]]) {
      const st = sphere(1, furDark, 20);
      st.scale.set(0.055, len, 0.03);
      st.rotation.z = rot;
      onHead(x, 0.62, st, -0.01);
    }
    // cheek stripes
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      const st = sphere(1, furDark, 16);
      st.scale.set(0.16, 0.035, 0.03);
      st.rotation.z = s * (0.15 - i * 0.25);
      onHead(s * 0.95, 0.02 - i * 0.14, st, -0.01);
    }
    // cheek fluff tufts
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 16), fur);
      tuft.position.set(s * 1.02, -0.18 - i * 0.18, 0.18);
      tuft.rotation.z = -s * (1.75 + i * 0.35);
      tuft.scale.z = 0.6;
      head.add(tuft);
    }
    // cream lower face
    const lowFace = sphere(0.62, cream, 40);
    lowFace.position.set(0, -0.46, 0.4);
    lowFace.scale.set(1.0, 0.66, 0.8);
    head.add(lowFace);

    // ears on pivots so they can perk and twitch
    const ears = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.56, 0.68, 0.02);
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.66, 28), fur);
      outer.position.y = 0.28;
      outer.scale.z = 0.5;
      pivot.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 24), pink);
      inner.position.set(0, 0.22, 0.09);
      inner.scale.z = 0.3;
      pivot.add(inner);
      head.add(pivot);
      return { pivot, s };
    });

    // eyes
    const eyes = [-1, 1].map((s) => {
      const e = makeEye({ r: 0.27, iris: C.iris, irisR: 0.8, slit: true, lid: '#ec8433' });
      const ball = e.children[0];
      e.glint = ball.children[ball.children.length - 1]; // hide the glint so it can't poke through a closed lid
      e.position.set(s * 0.38, 0.1, 0.645);
      e.rotation.y = s * 0.18;
      head.add(e);
      return e;
    });

    // blush
    const blushMat = new THREE.MeshBasicMaterial({ color: '#ff7f95', transparent: true, opacity: 0.35, depthWrite: false });
    for (const s of [-1, 1]) {
      const b = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), blushMat);
      b.scale.y = 0.55;
      onHead(s * 0.62, -0.2, b, 0.012);
    }

    // muzzle: two cream puffs, nose, "w" lips, and a jaw that drops while talking
    for (const s of [-1, 1]) {
      const m = sphere(0.19, cream, 28);
      m.position.set(s * 0.13, -0.3, 0.8);
      m.scale.set(1, 0.85, 0.8);
      head.add(m);
    }
    const nose = sphere(0.075, mat(C.nose, { roughness: 0.3, clearcoat: 0.9 }), 20);
    nose.position.set(0, -0.17, 0.95);
    nose.scale.set(1.25, 0.75, 0.8);
    head.add(nose);
    const lips = new THREE.Group();
    lips.position.set(0, -0.3, 0.97);
    head.add(lips);
    const lipGeo = new THREE.TorusGeometry(0.065, 0.013, 8, 20, Math.PI);
    for (const s of [-1, 1]) {
      const l = new THREE.Mesh(lipGeo, ink);
      l.rotation.z = Math.PI;
      l.position.x = s * 0.065;
      lips.add(l);
    }
    const philtrum = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), ink);
    philtrum.position.set(0, -0.23, 0.975);
    head.add(philtrum);
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.34, 0.86);
    head.add(jaw);
    const chin = sphere(0.13, cream, 24);
    chin.position.set(0, -0.08, 0.02);
    chin.scale.set(1, 0.7, 0.8);
    jaw.add(chin);
    const mouth = makeMouth({ w: 0.38, color: C.mouth, tongue: C.tongue });
    mouth.position.set(0, -0.38, 0.97);
    head.add(mouth);

    // whiskers
    const whiskerMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const whiskers = new THREE.Group();
    head.add(whiskers);
    for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.6, 6), whiskerMat);
      w.geometry.translate(0, 0.3, 0);
      w.position.set(s * 0.26, -0.3 + i * 0.05, 0.9);
      w.rotation.set(0, -s * 0.35, -s * (Math.PI / 2 - i * 0.18));
      whiskers.add(w);
    }

    // tail: a chain of ringed segments that sways (faster when walking)
    const tailRoot = new THREE.Group();
    const segs = [];
    let parent = tailRoot;
    for (let i = 0; i < 8; i++) {
      const j = new THREE.Group();
      j.position.y = i ? 0.15 : 0;
      const ball = sphere(0.13 - i * 0.006, i % 2 || i === 7 ? furDark : fur, 18);
      ball.scale.y = 1.25;
      ball.position.y = 0.07;
      j.add(ball);
      parent.add(j);
      segs.push(j);
      parent = j;
    }
    root.add(tailRoot);
    const tailBase = full ? -1.15 : -0.7;

    let legs = null;
    const arms = [];
    if (full) {
      const body = sphere(0.72, fur, 40);
      body.position.set(0, -1.18, -0.05);
      body.scale.set(0.95, 0.85, 0.85);
      root.add(body);
      const belly = sphere(0.48, cream, 32);
      belly.position.set(0, -1.22, 0.32);
      belly.scale.set(0.9, 0.95, 0.55);
      root.add(belly);
      for (const s of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(s * 0.5, -0.95, 0.2);
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.3, 8, 16), fur);
        arm.position.y = -0.2;
        pivot.add(arm);
        const paw = sphere(0.13, cream, 20);
        paw.position.y = -0.4;
        paw.scale.set(1, 0.8, 1);
        pivot.add(paw);
        pivot.rotation.z = s * 0.25;
        root.add(pivot);
        arms.push({ pivot, s });
      }
      legs = makeLegs({ color: C.body, foot: C.cream, spread: 0.28, len: 0.22, r: 0.14 });
      legs.position.set(0, -1.6, 0.05);
      root.add(legs);
      tailRoot.position.set(0.42, -1.5, -0.42);
      // feet bottom ≈ -1.6 - 0.22 - 0.14*1.1 - 0.14*0.55*1.35 ≈ -2.08
      root.scale.setScalar(0.84);
      root.position.y = FLOOR + 2.08 * 0.84;
    } else {
      const shoulders = sphere(0.95, fur, 40);
      shoulders.position.set(0, -1.55, -0.2);
      shoulders.scale.set(1.2, 0.8, 0.85);
      root.add(shoulders);
      const chest = sphere(0.55, cream, 32);
      chest.position.set(0, -1.38, 0.3);
      chest.scale.set(1, 0.9, 0.6);
      root.add(chest);
      root.scale.setScalar(0.86);
      root.position.y = -0.04;
      tailRoot.position.set(0.95, -1.35, -0.4);
    }

    return {
      root,
      update(rig) {
        const t = rig.time;
        const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
        const happy = rig.reaction === 'happy' ? Math.sin(Math.PI * Math.min(1, rig.reactionT * 1.15)) : 0;
        const es = 1 + surprised * 0.18;
        for (const e of eyes) {
          const bl = Math.max(rig.blink, happy * 0.8);
          e.update(rig.lookX, rig.lookY, bl);
          e.glint.visible = bl < 0.3;
          e.scale.setScalar(es);
        }
        const open = Math.max(rig.mouthOpen, surprised * 0.5);
        const wide = surprised ? 0 : rig.mouthWide;
        mouth.update(open, wide);
        mouth.visible = open > 0.04;
        mouth.position.y = -0.38 - open * 0.07;
        jaw.position.y = -0.34 - open * 0.16;
        lips.scale.set(1 + wide * 0.25 + open * 0.15, 1 - happy * 0.3 + open * 0.2, 1);
        lips.position.y = -0.3 + happy * 0.02;
        blushMat.opacity = 0.3 + happy * 0.4 + rig.level * 0.15;
        whiskers.rotation.z = Math.sin(t * 3) * 0.03;
        whiskers.position.y = -open * 0.02;
        for (const { pivot, s } of ears) {
          const twitch = Math.max(0, Math.sin(t * 0.9 + (s > 0 ? 0 : 2.6))) ** 40 * 0.35;
          pivot.rotation.z = -s * (0.32 - rig.level * 0.2 - surprised * 0.25 + twitch);
          pivot.rotation.x = -0.1 + rig.level * 0.15;
        }
        head.rotation.z = Math.sin(t * 0.7) * 0.04 + happy * Math.sin(t * 14) * 0.08;
        const sw = Math.sin(t * (2.2 + rig.walking * 7));
        const amp = 0.12 + rig.walking * 0.1 + rig.level * 0.06;
        segs.forEach((j, i) => {
          j.rotation.z = (i === 0 ? tailBase : 0) + sw * amp * (0.5 + i * 0.12) + (i > 4 ? 0.2 : 0);
          j.rotation.x = i === 0 ? -0.5 : i > 4 ? 0.12 : 0;
        });
        for (const { pivot, s } of arms) pivot.rotation.x = Math.sin(rig.walkPhase + (s > 0 ? 0 : Math.PI)) * 0.5 * rig.walking;
        legs?.update(rig);
      },
    };
  },
);
