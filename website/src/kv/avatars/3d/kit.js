// three.js kit shared by all 3D avatars: renderer/camera/lights, framing per variant, reaction motion,
// and reusable parts (eyes, mouth, legs). Units: the head is ~1 unit in radius, centred at the origin.
// Full-body variants stand with their feet on y = FLOOR.
import * as THREE from 'three';
import { reactionOffset } from '../rig.js';

export { THREE };
export const FLOOR = -1.6;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function mat(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: o.roughness ?? 0.55,
    metalness: o.metalness ?? 0,
    clearcoat: o.clearcoat ?? 0.35,
    clearcoatRoughness: o.clearcoatRoughness ?? 0.4,
    sheen: o.sheen ?? 0.4,
    sheenColor: new THREE.Color(o.sheenColor ?? '#ffffff'),
    emissive: new THREE.Color(o.emissive ?? '#000000'),
    emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: o.opacity !== undefined,
    opacity: o.opacity ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
}

export function sphere(r, material, seg = 40) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), material);
}

/**
 * Cartoon eye. Group origin = eye centre; it looks down +Z.
 * opts: { r, iris, pupil='#0b0f16', sclera='#ffffff', lid, irisR=0.62, slit=false }
 * returns group with .update(lookX, lookY, blink)
 */
export function makeEye(o) {
  const g = new THREE.Group();
  const r = o.r;
  const ball = new THREE.Group();
  g.add(ball);
  ball.add(sphere(r, mat(o.sclera ?? '#ffffff', { roughness: 0.25, clearcoat: 1, sheen: 0 })));
  const irisFrac = o.irisR ?? 0.62;
  // Iris and pupil are spherical caps hugging the eyeball, facing +Z.
  const cap = (radius, frac, material) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 12, 0, Math.PI * 2, 0, Math.asin(Math.min(0.99, frac))), material);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  if (o.iris) ball.add(cap(r * 1.006, irisFrac, mat(o.iris, { roughness: 0.3, clearcoat: 1, sheen: 0, emissive: o.iris, emissiveIntensity: 0.3 })));
  const pupil = cap(r * 1.012, irisFrac * (o.pupilR ?? 0.55), new THREE.MeshBasicMaterial({ color: o.pupil ?? '#0b0f16' }));
  if (o.slit) pupil.scale.set(0.4, 1, 1.5);
  ball.add(pupil);
  const hl = sphere(r * irisFrac * 0.2, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 12);
  hl.position.set(-r * 0.24, r * 0.26, r * 0.95);
  ball.add(hl);
  let lid = null;
  if (o.lid) {
    lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(o.lid, { side: THREE.DoubleSide }));
    g.add(lid);
  }
  g.update = (lx, ly, blink) => {
    ball.rotation.y = clamp(lx, -1, 1) * 0.45;
    ball.rotation.x = -clamp(ly, -1, 1) * 0.35;
    const b = clamp(blink);
    if (lid) {
      lid.visible = b > 0.03; // hidden while open so it never bulges over the eye
      lid.rotation.x = -1.6 + b * 3.1; // tucked back (open) → forward (closed)
    }
    hl.visible = b < 0.35;
  };
  g.pupil = pupil;
  g.update(0, 0, 0);
  return g;
}

/**
 * Mouth driven by open/wide: dark cavity + tongue, optional lips ring. Faces +Z.
 * opts: { w=0.5, color='#3a0d16', tongue='#ff7a8a', lip }
 */
export function makeMouth(o = {}) {
  const g = new THREE.Group();
  const w = o.w ?? 0.5;
  const cavity = sphere(w / 2, new THREE.MeshBasicMaterial({ color: o.color ?? '#3a0d16' }), 32);
  cavity.scale.z = 0.35;
  g.add(cavity);
  const tongue = sphere(w * 0.28, mat(o.tongue ?? '#ff7a8a', { roughness: 0.4 }), 24);
  tongue.position.set(0, -w * 0.16, w * 0.04);
  tongue.scale.set(1.1, 0.6, 0.5);
  g.add(tongue);
  let lip = null;
  if (o.lip) {
    lip = new THREE.Mesh(new THREE.TorusGeometry(w / 2, w * 0.07, 12, 40), mat(o.lip, { roughness: 0.4 }));
    g.add(lip);
  }
  g.update = (open, wide) => {
    open = clamp(open);
    wide = clamp(wide ?? 0.5);
    const sx = 0.72 + wide * 0.45 - open * 0.1;
    const sy = 0.1 + open * 0.95 * (1.1 - wide * 0.3);
    cavity.scale.set(sx, sy, 0.35);
    tongue.visible = open > 0.15;
    tongue.position.y = -w * 0.5 * sy * 0.45;
    tongue.scale.set(sx * 0.9, Math.min(0.6, sy * 0.7), 0.5);
    if (lip) lip.scale.set(sx, Math.max(sy, 0.16), 1);
  };
  g.update(0, 0.5);
  return g;
}

/** Two legs with feet; returns group with .update(rig). Origin at hip centre. */
export function makeLegs({ color, foot, spread = 0.32, len = 0.45, r = 0.11, footColor }) {
  const g = new THREE.Group();
  const m = mat(color);
  const fm = mat(footColor ?? foot ?? color);
  const legs = [-1, 1].map((side) => {
    const hip = new THREE.Group();
    hip.position.x = side * spread;
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 16), m);
    leg.position.y = -len / 2 - r * 0.5;
    hip.add(leg);
    const f = sphere(r * 1.35, fm, 24);
    f.scale.set(1, 0.55, 1.5);
    f.position.set(0, -len - r * 1.1, r * 0.6);
    hip.add(f);
    g.add(hip);
    return { hip, side };
  });
  g.update = (rig) => {
    for (const { hip, side } of legs) {
      const ph = rig.walkPhase + (side > 0 ? Math.PI : 0);
      hip.rotation.x = Math.sin(ph) * 0.55 * rig.walking;
      hip.position.y = Math.max(0, Math.cos(ph)) * 0.06 * rig.walking;
    }
  };
  return g;
}

/** Soft round shadow on the floor (full variant). */
function blobShadow() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.38)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = FLOOR + 0.005;
  return m;
}

/**
 * Standard create(): renderer, scene, lights, framing, reactions. `build(env)` returns
 * { root: THREE.Object3D, update(rig, env, dt) } and should add body parts to `root`.
 * env = { THREE, accent: THREE.Color, variant, scene }
 */
export function defineAvatar3D(meta, build, style = {}) {
  return {
    ...meta,
    create(container, opts = {}) {
      const isToon = !!style.toon;
      const variant = opts.variant || 'face';
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = isToon ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(variant === 'full' ? 30 : 28, 1, 0.1, 50);
      if (variant === 'full') {
        camera.position.set(0, 0.1, 8.2);
        camera.lookAt(0, -0.35, 0);
      } else {
        camera.position.set(0, 0.1, 5.4);
        camera.lookAt(0, 0, 0);
      }

      const accent = new THREE.Color(opts.accent || '#38e1ff');
      if (isToon) style.lights(scene);
      else scene.add(new THREE.HemisphereLight('#dfe9ff', '#2a2440', 1.25));
      const key = new THREE.DirectionalLight('#fff4e6', isToon ? 0 : 2.2);
      key.position.set(2.5, 3.5, 4);
      scene.add(key);
      const fill = new THREE.DirectionalLight('#b8c8ff', isToon ? 0 : 0.6);
      fill.position.set(-3, 0.5, 2);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(accent, isToon ? 0 : 2.4);
      rim.position.set(-1.5, 2, -3.5);
      scene.add(rim);
      const rim2 = new THREE.DirectionalLight(accent, isToon ? 0 : 1.4);
      rim2.position.set(2.5, -0.5, -3);
      scene.add(rim2);

      const env = { THREE, accent, variant, scene, camera };
      const holder = new THREE.Group(); // reactions + facing
      scene.add(holder);
      const built = build(env);
      holder.add(built.root);
      if (variant === 'full') scene.add(blobShadow());

      const size = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      size();

      let last = performance.now();
      return {
        update(rig) {
          const now = performance.now();
          const dt = Math.min(0.1, (now - last) / 1000);
          last = now;
          const r = reactionOffset(rig);
          holder.position.y = r.y + rig.bob * 0.025 + (variant === 'full' ? Math.abs(Math.sin(rig.walkPhase)) * 0.06 * rig.walking : 0);
          holder.rotation.z = r.rot * (rig.facing || 1);
          holder.scale.set(1 / Math.sqrt(r.squash), r.squash, 1 / Math.sqrt(r.squash));
          const turn = variant === 'full' ? rig.facing * 0.75 * rig.walking : 0;
          holder.rotation.y = r.spin + turn + rig.lookX * 0.22 * (1 - rig.walking);
          holder.rotation.x = -rig.lookY * 0.1;
          built.update(rig, env, dt);
          renderer.render(scene, camera);
        },
        resize: size,
        setAccent(hex) {
          accent.set(hex);
          if (!isToon) {
            rim.color.set(hex);
            rim2.color.set(hex);
          }
          built.setAccent?.(hex);
        },
        dispose() {
          scene.traverse((o) => {
            o.geometry?.dispose();
            const m = o.material;
            (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => {
              x.map?.dispose();
              x.dispose();
            });
          });
          renderer.dispose();
          renderer.forceContextLoss?.();
          renderer.domElement.remove();
        },
      };
    },
  };
}
