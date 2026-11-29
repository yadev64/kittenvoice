import { defineAvatar3D, THREE, mat, sphere, makeEye, makeLegs, FLOOR } from './kit.js';

const C = { body: '#7a5c8f', belly: '#efe3d0', disc: '#f6ecdc', iris: '#ffb324', beak: '#ffa23a', tuft: '#5d4472', feet: '#ff9d2e' };

export default defineAvatar3D(
  { id: 'owl', name: 'Owl', tagline: 'Wise night-shift co-pilot', palette: { primary: C.body, secondary: C.belly, eye: C.iris } },
  ({ variant }) => {
    const root = new THREE.Group();
    const full = variant === 'full';
    const fur = mat(C.body, { roughness: 0.75, sheen: 1, sheenColor: '#d9c4ff', clearcoat: 0.05 });

    // Owls are mostly head: one egg-shaped body.
    const body = sphere(1, fur, 48);
    body.scale.set(1.0, 1.08, 0.92);
    root.add(body);

    const belly = sphere(0.62, mat(C.belly, { roughness: 0.85, sheen: 0.6, clearcoat: 0 }), 40);
    belly.position.set(0, -0.42, 0.52);
    belly.scale.set(1, 0.85, 0.55);
    root.add(belly);
    // little chevrons on the belly
    const chevMat = mat('#c9b79c', { roughness: 0.9, clearcoat: 0 });
    for (let row = 0; row < 3; row++) {
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.2 + (row % 2 ? 0.1 : 0);
        if (Math.abs(x) > 0.34 - row * 0.05) continue;
        const v = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 12, Math.PI), chevMat);
        v.position.set(x, -0.28 - row * 0.15, 0.86 - row * 0.02);
        v.rotation.set(0.25, 0, Math.PI);
        root.add(v);
      }
    }

    // Facial disc: two flattened discs make the heart-shaped face.
    const discMat = mat(C.disc, { roughness: 0.8, sheen: 0.5, clearcoat: 0 });
    const eyes = [];
    for (const s of [-1, 1]) {
      const d = sphere(0.42, discMat, 40);
      d.position.set(s * 0.3, 0.18, 0.66);
      d.scale.set(1, 1, 0.35);
      root.add(d);
      const e = makeEye({ r: 0.27, iris: C.iris, irisR: 0.78, pupilR: 0.52, lid: C.body });
      e.position.set(s * 0.3, 0.2, 0.74);
      root.add(e);
      eyes.push(e);
      // tuft
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 20), mat(C.tuft, { roughness: 0.8, sheen: 0.3, sheenColor: '#b89ad6' }));
      tuft.position.set(s * 0.58, 0.92, 0.05);
      tuft.rotation.z = -s * 0.55;
      root.add(tuft);
      eyes[`tuft${s}`] = tuft;
    }

    // Brows
    const browMat = mat('#4e3a60', { roughness: 0.8 });
    const brows = [-1, 1].map((s) => {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.26, 4, 8), browMat);
      b.rotation.z = Math.PI / 2 + s * 0.25;
      b.position.set(s * 0.32, 0.55, 0.82);
      root.add(b);
      return b;
    });

    // Beak: fixed upper, hinged lower that opens with speech
    const beakMat = mat(C.beak, { roughness: 0.35, clearcoat: 0.8 });
    const upper = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 24), beakMat);
    upper.rotation.x = Math.PI; // point down
    upper.scale.z = 0.7;
    upper.position.set(0, -0.06, 0.97);
    root.add(upper);
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.02, 0.92);
    root.add(jaw);
    const lower = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 20), mat('#e07f1c', { roughness: 0.4 }));
    lower.rotation.x = Math.PI;
    lower.position.set(0, -0.12, 0.02);
    lower.scale.z = 0.6;
    jaw.add(lower);
    const cavity = sphere(0.08, new THREE.MeshBasicMaterial({ color: '#3a0d16' }), 20);
    cavity.position.set(0, -0.1, 0.96);
    cavity.scale.set(1, 0.2, 0.4);
    root.add(cavity);

    // Wings
    const wingMat = mat('#6a4e7e', { roughness: 0.75, sheen: 1, sheenColor: '#d9c4ff' });
    const wings = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.88, 0.0, 0);
      const w = sphere(0.5, wingMat, 32);
      w.scale.set(0.35, 1, 0.7);
      w.position.set(0, -0.42, 0);
      pivot.add(w);
      root.add(pivot);
      return { pivot, s };
    });

    let legs = null;
    if (full) {
      legs = makeLegs({ color: C.feet, foot: C.feet, spread: 0.28, len: 0.18, r: 0.07 });
      legs.position.set(0, -1.02, 0.1);
      root.add(legs);
      root.scale.setScalar(0.92);
      root.position.y = FLOOR + 1.02 * 0.92 + 0.38 * 0.92;
    }

    return {
      root,
      update(rig) {
        for (const e of eyes) e.update(rig.lookX, rig.lookY, rig.blink);
        const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
        const happy = rig.reaction === 'happy' ? 1 : 0;
        jaw.rotation.x = rig.mouthOpen * 0.75;
        cavity.scale.set(0.8 + rig.mouthWide * 0.6, 0.2 + rig.mouthOpen * 1.2, 0.4);
        cavity.position.y = -0.1 - rig.mouthOpen * 0.05;
        brows.forEach((b, i) => {
          b.position.y = 0.55 + rig.level * 0.05 + surprised * 0.08;
          b.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (0.25 - rig.level * 0.15);
        });
        const flap = Math.sin(rig.time * 9) * 0.25 * Math.max(rig.walking, rig.level) + happy * Math.sin(rig.time * 24) * 0.5;
        for (const { pivot, s } of wings) pivot.rotation.z = s * (0.12 + flap);
        eyes.tuft1 && (eyes.tuft1.rotation.z = -0.55 - rig.level * 0.2);
        eyes['tuft-1'] && (eyes['tuft-1'].rotation.z = 0.55 + rig.level * 0.2);
        legs?.update(rig);
      },
    };
  },
);
