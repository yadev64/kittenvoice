import { defineAvatar3D, THREE, mat, sphere, FLOOR } from './kit.js';

const C = { pearl: '#eef2f7', chrome: '#d4dbe5', joint: '#4a5262', visor: '#060a14' };
const P = 0.55; // superellipsoid exponent: lower = boxier
const Q = 2 / P;

/** Rounded-box "squircle" from a deformed sphere (seam rotated to the back). */
function squircle(rx, ry, rz, material, seg = 64) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  g.rotateY(-Math.PI / 2);
  const p = g.attributes.position;
  const f = (v) => Math.sign(v) * Math.abs(v) ** P;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * rx, f(p.getY(i)) * ry, f(p.getZ(i)) * rz);
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}
/** Front-surface depth of a squircle at (x, y). */
const surfZ = (rx, ry, rz, x, y) => rz * Math.max(0, 1 - Math.abs(x / rx) ** Q - Math.abs(y / ry) ** Q) ** (1 / Q);

function canvasTex(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Studio-ish environment so chrome has something to reflect. */
function studioEnv() {
  const t = canvasTex(256, 128, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.38, '#c9d3e2');
    g.addColorStop(0.52, '#59626f');
    g.addColorStop(1, '#141820');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffffff';
    x.fillRect(30, 14, 50, 22);
    x.fillRect(150, 10, 70, 16);
    x.fillStyle = 'rgba(160,220,255,0.7)';
    x.fillRect(0, 58, w, 3);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
const glowTex = () =>
  canvasTex(64, 64, (x) => {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
  });

function rrShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return new THREE.ShapeGeometry(s, 6);
}

export default defineAvatar3D(
  { id: 'robot', name: 'Chromwell', kind: 'Robot', tagline: 'Polished chrome butler', palette: { primary: C.pearl, secondary: '#a9b3c1', eye: '#38e1ff' } },
  ({ variant, accent }) => {
    const root = new THREE.Group();
    const full = variant === 'full';
    const envMap = studioEnv();
    const gTex = glowTex();
    const withEnv = (m, k) => Object.assign(m, { envMap, envMapIntensity: k });
    const pearl = withEnv(mat(C.pearl, { roughness: 0.3, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0 }), 0.75);
    const chrome = withEnv(mat(C.chrome, { roughness: 0.18, metalness: 0.85, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0 }), 1.1);
    const joint = withEnv(mat(C.joint, { roughness: 0.35, metalness: 0.7, sheen: 0 }), 0.8);
    const glass = withEnv(mat(C.visor, { roughness: 0.06, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.03, sheen: 0 }), 0.9);
    const accMats = [];
    const lit = (opacity) => {
      const m = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false, transparent: opacity < 1, opacity, side: THREE.DoubleSide });
      accMats.push(m);
      return m;
    };
    const glow = (scale, opacity) => {
      const m = new THREE.SpriteMaterial({ map: gTex, color: accent, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity });
      accMats.push(m);
      const s = new THREE.Sprite(m);
      s.scale.setScalar(scale);
      return s;
    };

    // ── head ────────────────────────────────────────────────────────────────
    const head = new THREE.Group();
    root.add(head);
    const H = [1.02, 0.86, 0.84];
    head.add(squircle(...H, pearl));
    const V = [0.8, 0.58, 0.3, 0.62]; // visor rx, ry, rz, z-offset
    const rim = squircle(V[0] + 0.04, V[1] + 0.04, V[2], chrome);
    rim.position.z = V[3] - 0.02;
    head.add(rim);
    const visor = squircle(V[0], V[1], V[2], glass);
    visor.position.z = V[3];
    head.add(visor);
    const vz = (x, y) => V[3] + surfZ(V[0], V[1], V[2], x, y) + 0.012;

    // eyes: rounded bars (normal), ^ arcs (happy), rings (surprised)
    const face = new THREE.Group();
    head.add(face);
    const eyes = [-1, 1].map((s) => {
      const g = new THREE.Group();
      g.position.set(s * 0.29, 0.1, vz(s * 0.29, 0.1));
      g.rotation.y = s * 0.12;
      const bar = new THREE.Mesh(rrShape(0.19, 0.27, 0.08), lit(1));
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 8, 24, Math.PI), lit(1));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 32), lit(1));
      ring.add(new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), lit(1)));
      const halo = glow(0.62, 0.45);
      halo.position.z = 0.02;
      g.add(bar, arc, ring, halo);
      face.add(g);
      return { g, bar, arc, ring, halo };
    });
    // equalizer mouth
    const N = 7, MC = (N - 1) / 2;
    const barGeo = new THREE.BoxGeometry(0.042, 1, 0.012);
    const bars = Array.from({ length: N }, () => {
      const m = new THREE.Mesh(barGeo, lit(1));
      face.add(m);
      return m;
    });
    const mouthGlow = glow(0.75, 0.25);
    mouthGlow.position.set(0, -0.27, vz(0, -0.27) + 0.02);
    face.add(mouthGlow);
    // scanline sweep
    const scan = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.035), lit(0.06));
    scan.material.blending = THREE.AdditiveBlending;
    head.add(scan);

    // antenna
    const ant = new THREE.Group();
    ant.position.y = H[1] - 0.02;
    head.add(ant);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 32), chrome);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.36, 16), chrome);
    stem.position.y = 0.2;
    const tip = sphere(0.07, lit(1), 24);
    tip.position.y = 0.42;
    const tipGlow = glow(0.45, 0.6);
    tipGlow.position.y = 0.42;
    ant.add(base, stem, tip, tipGlow);

    // ear discs with glowing rings
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 40), chrome);
      ear.rotation.z = Math.PI / 2;
      ear.position.x = s * (H[0] + 0.02);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), joint);
      inner.rotation.z = Math.PI / 2;
      inner.position.x = s * (H[0] + 0.085);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 32), lit(1));
      ring.rotation.y = Math.PI / 2;
      ring.position.x = s * (H[0] + 0.097);
      head.add(ear, inner, ring);
    }

    // ── body (full variant) ─────────────────────────────────────────────────
    let arms = [], legs = [], chest = null, chestGlow = null, feetGlow = [];
    if (full) {
      head.scale.setScalar(0.6);
      head.position.y = 0.76;
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.3, 12, 32), pearl);
      torso.position.y = -0.45;
      torso.scale.z = 0.85;
      root.add(torso);
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.375, 0.03, 12, 48), chrome);
      belt.rotation.x = Math.PI / 2;
      belt.scale.y = 0.85;
      belt.position.y = -0.66;
      root.add(belt);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.26, 24), chrome);
      neck.position.y = 0.16;
      root.add(neck);
      const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 12, 32), chrome);
      cRing.position.set(0, -0.36, 0.322);
      chest = new THREE.Mesh(new THREE.CircleGeometry(0.09, 32), lit(1));
      chest.position.set(0, -0.36, 0.326);
      chestGlow = glow(0.6, 0.5);
      chestGlow.position.set(0, -0.36, 0.36);
      root.add(cRing, chest, chestGlow);
      arms = [-1, 1].map((s) => {
        const pivot = new THREE.Group();
        pivot.position.set(s * 0.44, -0.12, 0);
        const shoulder = sphere(0.09, chrome, 20);
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.28, 8, 16), chrome);
        arm.position.y = -0.2;
        const hand = sphere(0.095, pearl, 24);
        hand.position.y = -0.43;
        pivot.add(shoulder, arm, hand);
        root.add(pivot);
        return { pivot, s };
      });
      legs = [-1, 1].map((s) => {
        const hip = new THREE.Group();
        hip.position.set(s * 0.17, -0.95, 0);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.32, 8, 16), joint);
        leg.position.y = -0.25;
        const foot = squircle(0.15, 0.075, 0.21, pearl, 32);
        foot.position.set(0, -0.55, 0.05);
        const jet = glow(0.4, 0.55);
        jet.position.set(0, -0.64, 0.05);
        jet.scale.set(0.4, 0.14, 1);
        feetGlow.push(jet.material);
        hip.add(leg, foot, jet);
        root.add(hip);
        return { hip, s };
      });
      root.scale.setScalar(1.02);
      root.position.y = FLOOR + 1.58 * 1.02;
    } else {
      head.scale.setScalar(0.92);
      head.position.y = -0.1;
    }

    return {
      root,
      setAccent(hex) {
        for (const m of accMats) m.color.set(hex);
      },
      update(rig) {
        const t = rig.time, lvl = rig.level;
        for (const m of accMats) m.color.copy(accent);
        const surprised = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
        const happy = rig.reaction === 'happy';
        const round = surprised > 0.05 && !happy;
        face.position.set(rig.lookX * 0.07, -rig.lookY * 0.05, 0);
        for (const e of eyes) {
          e.bar.visible = !happy && !round;
          e.arc.visible = happy;
          e.ring.visible = round;
          e.bar.scale.y = Math.max(0.1, 1 - rig.blink * 0.92);
          e.ring.scale.set(1 + surprised * 0.25, (1 + surprised * 0.25) * (1 - rig.blink * 0.85), 1);
          e.halo.material.opacity = 0.35 + lvl * 0.35;
        }
        const open = Math.min(1, rig.mouthOpen), wide = Math.min(1, rig.mouthWide);
        const gap = 0.068 + wide * 0.036 - open * 0.006;
        bars.forEach((b, i) => {
          const d = (i - MC) / MC;
          const prof = 1 - d * d * (0.75 - wide * 0.3);
          const jit = 0.72 + 0.28 * Math.sin(t * 21 + i * 1.9);
          const h = 0.032 + open * 0.3 * prof * jit * (1.05 - wide * 0.25) + surprised * 0.05 * prof;
          const x = (i - MC) * gap;
          const y = -0.27 + d * d * 0.035 * (1 - open) + (happy ? d * d * 0.025 : 0);
          b.position.set(x, y, vz(x, y));
          b.scale.y = h;
        });
        mouthGlow.material.opacity = 0.12 + open * 0.4;
        mouthGlow.scale.set(0.5 + wide * 0.35, 0.3 + open * 0.4, 1);
        const sy = 0.5 - ((t * 0.35) % 1.1);
        scan.position.set(0, sy, vz(0, sy) + 0.004);
        scan.visible = Math.abs(sy) < V[1] - 0.06;

        ant.rotation.z = Math.sin(t * 1.7) * 0.08 - rig.lookX * 0.06;
        ant.rotation.x = Math.sin(t * 2.3) * 0.04 - surprised * 0.15;
        const pulse = 0.55 + 0.25 * Math.sin(t * 3.2) + lvl * 0.5;
        tip.scale.setScalar(1 + lvl * 0.3);
        tipGlow.material.opacity = Math.min(1, 0.35 + pulse * 0.45);
        tipGlow.scale.setScalar(0.4 + pulse * 0.25);

        if (full) {
          const ph = rig.walkPhase, wk = rig.walking;
          head.rotation.y = rig.lookX * 0.15 * (1 - wk);
          head.rotation.z = Math.sin(ph) * 0.04 * wk;
          for (const { hip, s } of legs) {
            const p = ph + (s > 0 ? Math.PI : 0);
            hip.rotation.x = Math.sin(p) * 0.5 * wk;
            hip.position.y = -0.95 + Math.max(0, Math.cos(p)) * 0.06 * wk + Math.sin(t * 2.2) * 0.01 * (1 - wk);
          }
          for (const { pivot, s } of arms) {
            const p = ph + (s > 0 ? 0 : Math.PI);
            pivot.rotation.x = Math.sin(p) * 0.45 * wk + (s > 0 ? -Math.sin(t * 4) * 0.15 * lvl : 0);
            pivot.rotation.z = s * (0.14 + lvl * 0.05) + (happy && s > 0 ? 2.3 + Math.sin(t * 16) * 0.3 : 0);
          }
          chest.scale.setScalar(1 + lvl * 0.15);
          chestGlow.material.opacity = 0.35 + 0.15 * Math.sin(t * 2.6) + lvl * 0.5;
          for (const m of feetGlow) m.opacity = 0.4 + 0.2 * Math.sin(t * 6) + wk * 0.2;
        }
      },
    };
  },
);
