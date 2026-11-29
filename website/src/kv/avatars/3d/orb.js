import { defineAvatar3D, THREE, FLOOR } from './kit.js';

// Magic Orb: plasma core (custom shader) inside a glass shell with a fresnel rim, glowing face
// features that slide across the sphere toward gaze, orbiting rings and an additive particle cloud.
// All colour comes from the shared `accent` THREE.Color and is re-applied every frame.

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hash = (i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const glowMat = (o = {}) =>
  new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...o });

const CORE_VS = `varying vec3 vN; varying vec3 vP;
void main(){ vN = normalize(normalMatrix * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const CORE_FS = `uniform vec3 uColor; uniform float uTime; uniform float uLevel; varying vec3 vN; varying vec3 vP;
void main(){
  float facing = clamp(dot(normalize(vN), vec3(0.0,0.0,1.0)), 0.0, 1.0);
  vec3 p = vP * 3.2; float t = uTime * (0.6 + uLevel * 1.8);
  float n = sin(p.x * 1.7 + t + sin(p.y * 2.3 - t * 0.7) * 1.6)
          + sin(p.y * 1.9 - t * 1.1 + sin(p.z * 2.1 + t) * 1.4)
          + sin(p.z * 2.3 + t * 0.8 + sin(p.x * 1.6 - t * 0.5) * 1.8);
  float swirl = pow(0.5 + 0.5 * sin(n * 1.6), 3.0);
  vec3 deep = uColor * 0.06;
  vec3 col = mix(deep, uColor * 1.4, swirl * (0.45 + uLevel * 0.7));
  col += uColor * pow(facing, 8.0) * (0.15 + uLevel * 0.9);
  col += uColor * pow(1.0 - facing, 2.0) * 0.8;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;
const RIM_FS = `uniform vec3 uColor; uniform float uPow; uniform float uAmt; varying vec3 vN; varying vec3 vP;
void main(){ float f = 1.0 - abs(dot(normalize(vN), vec3(0.0,0.0,1.0))); gl_FragColor = vec4(uColor * pow(f, uPow) * uAmt, 1.0);
  #include <colorspace_fragment>
}`;

export default defineAvatar3D(
  { id: 'orb', name: 'Aurel', kind: 'Magic Orb', tagline: 'Pure Jarvis energy', palette: { primary: '#38e1ff', secondary: '#0b2a4a', eye: '#e8fbff' } },
  ({ accent, variant }) => {
    const full = variant === 'full';
    const root = new THREE.Group();
    const orb = new THREE.Group();
    root.add(orb);
    const tex = dotTexture();
    const white = new THREE.Color('#ffffff');
    const bright = new THREE.Color();

    // ── aura + core + glass shell ──
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    orb.add(aura);
    const coreU = { uColor: { value: new THREE.Color() }, uTime: { value: 0 }, uLevel: { value: 0 } };
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.6, 48, 36), new THREE.ShaderMaterial({ uniforms: coreU, vertexShader: CORE_VS, fragmentShader: CORE_FS, toneMapped: false }));
    orb.add(core);
    const haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false, opacity: 0.35 }));
    haze.scale.setScalar(1.9);
    haze.renderOrder = 2;
    orb.add(haze);
    const shellMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.045, depthWrite: false });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), shellMat);
    shell.renderOrder = 3;
    orb.add(shell);
    const rimU = { uColor: { value: new THREE.Color() }, uPow: { value: 2.6 }, uAmt: { value: 1 } };
    const rim = new THREE.Mesh(new THREE.SphereGeometry(1.005, 64, 48), new THREE.ShaderMaterial({ uniforms: rimU, vertexShader: CORE_VS, fragmentShader: RIM_FS, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    rim.renderOrder = 4;
    orb.add(rim);

    // ── face: lives on a pivot that rotates toward gaze so features glide over the sphere ──
    const face = new THREE.Group();
    orb.add(face);
    const featMat = glowMat({ opacity: 1 });
    const featGlow = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, opacity: 0.8 });
    const onSphere = (x, y, r = 1.02) => new THREE.Vector3(x, y, Math.sqrt(Math.max(0.02, 1 - x * x - y * y))).multiplyScalar(r);
    const Z = new THREE.Vector3(0, 0, 1);
    const eyes = [-1, 1].map((s) => {
      const g = new THREE.Group();
      const p = onSphere(s * 0.3, 0.16);
      g.position.copy(p);
      g.quaternion.setFromUnitVectors(Z, p.clone().normalize());
      const slit = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.13, 6, 16), featMat);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 8, 24, Math.PI * 0.75), featMat);
      arc.rotation.z = Math.PI * 0.125;
      arc.position.y = -0.05;
      const glow = new THREE.Sprite(featGlow);
      glow.scale.setScalar(0.55);
      g.add(slit, arc, glow);
      face.add(g);
      return { g, slit, arc };
    });

    // mouth: dynamic waveform ribbons (upper/lower edge + soft fill) projected onto the sphere
    const N = 40;
    const strip = (verts) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 2 * 3), 3));
      const idx = [];
      for (let i = 0; i < verts - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      geo.setIndex(idx);
      return geo;
    };
    const fillMat = glowMat({ opacity: 0.5 });
    const mouthFill = new THREE.Mesh(strip(N + 1), fillMat);
    const lips = [0, 1, 2].map(() => new THREE.Mesh(strip(N + 1), featMat));
    for (const m of [mouthFill, ...lips]) (m.frustumCulled = false), face.add(m);
    const mouthGlow = new THREE.Sprite(featGlow);
    mouthGlow.position.copy(onSphere(0, -0.3, 1.03));
    face.add(mouthGlow);
    const put = (arr, i, x, y, r) => {
      const v = onSphere(x, y, r);
      arr[i * 3] = v.x;
      arr[i * 3 + 1] = v.y;
      arr[i * 3 + 2] = v.z;
    };

    // ── rings ──
    const ringMat = glowMat({ opacity: 0.9 });
    const ringSoft = glowMat({ opacity: 0.18 });
    const mkRing = (r, arc, tilt) => {
      const g = new THREE.Group();
      g.rotation.set(tilt[0], tilt[1], tilt[2]);
      const spinner = new THREE.Group();
      g.add(spinner);
      spinner.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.009, 6, 160, arc), ringMat));
      spinner.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 8, 120, arc), ringSoft));
      const bead = new THREE.Sprite(featGlow);
      bead.scale.setScalar(0.22);
      bead.position.set(r, 0, 0);
      spinner.add(bead);
      orb.add(g);
      return { g, spinner };
    };
    const rings = [mkRing(1.38, TAU, [1.25, 0, -0.3]), mkRing(1.24, Math.PI * 1.4, [1.0, 0.5, 0.6]), mkRing(1.55, Math.PI * 0.6, [1.45, -0.3, 0.2])];
    // dashed outer ring segments
    for (let i = 0; i < 10; i++) {
      const seg = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.007, 4, 16, 0.28), ringMat);
      seg.rotation.z = (i / 10) * TAU;
      rings[2].spinner.add(seg);
    }

    // ── particles ──
    const COUNT = 360;
    const pos = new Float32Array(COUNT * 3);
    const col = new Float32Array(COUNT * 3);
    const P = Array.from({ length: COUNT }, (_, i) => ({
      r: 1.12 + hash(i) ** 1.5 * 0.75,
      sp: (0.2 + hash(i + 900) * 0.7) * (hash(i + 7) > 0.35 ? 1 : -1),
      ph: hash(i + 99) * TAU,
      inc: (hash(i + 3) - 0.5) * 1.6,
      node: hash(i + 31) * TAU,
      tw: hash(i + 13) * TAU,
      kick: 0.3 + hash(i + 5) * 1.2,
    }));
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.075, map: tex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    points.frustumCulled = false;
    orb.add(points);

    // ── full variant: hover above a glow pool ──
    let pool = null;
    if (full) {
      pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), glowMat({ map: tex, opacity: 0.6 }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = FLOOR + 0.02;
      root.add(pool);
      orb.scale.setScalar(0.8);
    } else orb.scale.setScalar(0.8);

    const applyAccent = () => {
      bright.copy(accent).lerp(white, 0.75);
      coreU.uColor.value.copy(accent);
      rimU.uColor.value.copy(accent).lerp(white, 0.25);
      shellMat.color.copy(accent).lerp(white, 0.3);
      aura.material.color.copy(accent);
      haze.material.color.copy(accent);
      featMat.color.copy(bright);
      featGlow.color.copy(accent);
      fillMat.color.copy(accent);
      ringMat.color.copy(accent).lerp(white, 0.35);
      ringSoft.color.copy(accent);
      pool?.material.color.copy(accent);
    };
    applyAccent();

    return {
      root,
      setAccent: applyAccent,
      update(rig, _env, dt = 0.016) {
        applyAccent();
        const t = rig.time;
        const lv = clamp(rig.level);
        const happy = rig.reaction === 'happy' ? Math.sin(Math.PI * rig.reactionT) : 0;
        const surp = rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;
        const burst = rig.reaction === 'happy' || rig.reaction === 'surprised' ? Math.sin(Math.PI * rig.reactionT) : 0;

        // hover-glide in place of legs
        const hover = Math.sin(t * 1.6) * 0.06 + Math.sin(rig.walkPhase * 0.5) * 0.08 * rig.walking;
        if (full) {
          orb.position.y = FLOOR + 1.5 + hover;
          orb.rotation.z = -rig.facing * 0.22 * rig.walking;
          orb.rotation.x = 0.18 * rig.walking;
          pool.scale.setScalar(1 - hover * 0.8);
          pool.material.opacity = 0.4 + lv * 0.4 + burst * 0.3;
        } else orb.position.y = hover * 0.5;

        coreU.uTime.value = t;
        coreU.uLevel.value = lv + happy * 0.3;
        core.scale.setScalar(1 + lv * 0.1 + Math.sin(t * 2.2) * 0.02 + surp * 0.12);
        aura.scale.setScalar(2.7 + lv * 0.8 + burst * 0.8);
        aura.material.opacity = 0.4 + lv * 0.4;
        haze.material.opacity = 0.18 + lv * 0.3;
        rimU.uAmt.value = 1.1 + lv * 0.8 + surp;

        face.rotation.y = clamp(rig.lookX, -1, 1) * 0.5;
        face.rotation.x = clamp(rig.lookY, -1, 1) * 0.38;
        const blink = clamp(rig.blink);
        for (const e of eyes) {
          const smiling = rig.reaction === 'happy' && happy > 0.15;
          e.slit.visible = !smiling;
          e.arc.visible = smiling;
          e.slit.scale.set(1 + surp * 0.5, Math.max(0.12, (1 + surp * 0.5) * (1 - blink)), 1);
        }

        // waveform mouth: height = mouthOpen, width = mouthWide
        const open = clamp(rig.mouthOpen) * (1 + surp * 0.5);
        const mw = 0.2 + clamp(rig.mouthWide) * 0.18 - open * 0.04;
        const mh = 0.008 + open * 0.19;
        const smile = 0.025 * (1 - open) + happy * 0.03;
        const wave = (u, side) => {
          if (!side) return -0.3 - smile * Math.sin(Math.PI * u) - mh * 0.22 + Math.sin(u * 22 - t * 30) * Math.sin(u * 7 + t * 9) * mh * 0.55 * Math.sin(Math.PI * u);
          const env = Math.sin(Math.PI * u) ** 0.5;
          return -0.3 + side * mh * env * (side > 0 ? 0.55 : 1) - smile * Math.sin(Math.PI * u);
        };
        const fa = mouthFill.geometry.attributes.position.array;
        const [ua, la, ta] = lips.map((m) => m.geometry.attributes.position.array);
        const th = 0.016;
        for (let i = 0; i <= N; i++) {
          const u = i / N;
          const x = -mw + u * mw * 2;
          const yu = wave(u, 1), yl = wave(u, -1);
          put(fa, i * 2, x, yu, 1.012);
          put(fa, i * 2 + 1, x, yl, 1.012);
          put(ua, i * 2, x, yu + th, 1.016);
          put(ua, i * 2 + 1, x, yu - th, 1.016);
          put(la, i * 2, x, yl + th, 1.016);
          put(la, i * 2 + 1, x, yl - th, 1.016);
          const yt = open > 0.08 ? wave(u, 0) : yu;
          put(ta, i * 2, x, yt + th * 0.6, 1.014);
          put(ta, i * 2 + 1, x, yt - th * 0.6, 1.014);
        }
        for (const m of [mouthFill, ...lips]) m.geometry.attributes.position.needsUpdate = true;
        fillMat.opacity = 0.25 + open * 0.6;
        mouthGlow.scale.set(0.6 + mw * 2, 0.35 + open * 0.6, 1);

        // rings spin faster with voice, flare on reactions
        const spin = 0.5 + lv * 2.8 + burst * 4;
        rings.forEach((r, i) => {
          r.spinner.rotation.z += dt * spin * (i % 2 ? -1.3 : 1) * (1 + i * 0.25);
          r.g.rotation.y += dt * 0.12 * (i - 1);
          r.g.scale.setScalar(1 + surp * 0.12 + happy * 0.06);
        });
        ringMat.opacity = 0.6 + lv * 0.4;
        ringSoft.opacity = 0.12 + lv * 0.25 + burst * 0.3;

        // particles orbit on inclined circles; voice makes them flare, reactions burst outward
        const pv = t * (1 + lv * 2.2);
        for (let i = 0; i < COUNT; i++) {
          const p = P[i];
          const a = p.ph + pv * p.sp;
          const r = p.r + burst * p.kick + lv * 0.12 * Math.sin(t * 9 + i);
          const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
          const ci = Math.cos(p.inc), si = Math.sin(p.inc), cn = Math.cos(p.node), sn = Math.sin(p.node);
          const y = cz * si;
          const z0 = cz * ci;
          pos[i * 3] = cx * cn - z0 * sn;
          pos[i * 3 + 1] = y;
          pos[i * 3 + 2] = cx * sn + z0 * cn;
          const b = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.5 + p.tw))) * (0.55 + lv * 0.7 + burst * 0.5);
          const w = 0.3 + 0.4 * hash(i + 77);
          col[i * 3] = (accent.r + (1 - accent.r) * w) * b;
          col[i * 3 + 1] = (accent.g + (1 - accent.g) * w) * b;
          col[i * 3 + 2] = (accent.b + (1 - accent.b) * w) * b;
        }
        pGeo.attributes.position.needsUpdate = true;
        pGeo.attributes.color.needsUpdate = true;
        points.material.size = 0.075 * (1 + lv * 0.6 + burst * 0.5);
      },
    };
  },
);
