// Anime / cel-shaded helpers for three.js characters: toon materials, inverted-hull outlines, and a face decal whose
// texture is painted with the same Canvas-2D code as the 2D characters (anime/face.js).
import * as THREE from 'three';
import { drawFace, expression } from './face.js';

let gradient = null;
function gradientMap() {
  if (gradient) return gradient;
  // Three tones: shadow, mid, lit. Nearest filtering gives the hard cel edges.
  const data = new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  gradient = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
}

const matCache = new Map();
export function toon(color) {
  if (!matCache.has(color)) matCache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: gradientMap() }));
  return matCache.get(color);
}
const lineCache = new Map();
function lineMat(color) {
  if (!lineCache.has(color)) lineCache.set(color, new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }));
  return lineCache.get(color);
}

/** Add an inverted-hull outline to a mesh (works best on convex, smooth shapes). */
export function outline(mesh, color = '#3a2a3a', thickness = 0.035) {
  const shell = new THREE.Mesh(mesh.geometry, lineMat(color));
  // Scale in local units so thin parts keep a similar line width.
  const s = mesh.geometry.boundingSphere || (mesh.geometry.computeBoundingSphere(), mesh.geometry.boundingSphere);
  const k = 1 + thickness / Math.max(0.05, s.radius);
  shell.scale.setScalar(k);
  shell.renderOrder = -1;
  mesh.add(shell);
  return mesh;
}

/** Toon mesh with an outline. */
export function part(geometry, color, lineColor, thickness) {
  const m = new THREE.Mesh(geometry, toon(color));
  if (lineColor !== null) outline(m, lineColor, thickness);
  return m;
}

export const ball = (r, color, line, t) => part(new THREE.SphereGeometry(r, 40, 28), color, line, t);

/**
 * A face decal: a spherical patch hugging the front of a unit-ish head of radius `r`. `paint(ctx, rig, size, k)` draws
 * the face on a size×size canvas, where `k` converts the 2D characters' units (head radius 62) to canvas pixels, and
 * (size/2, size/2) is the front of the head. Repaints only when the expression changes.
 */
export function faceDecal(r, paint, { size = 512, span = 1.7, lift = 1.012 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const geo = new THREE.SphereGeometry(r * lift, 48, 32, Math.PI / 2 - span / 2, span, Math.PI / 2 - span / 2, span);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 2;
  const k = size / span / 62; // one radian of head = 62 units in the 2D drawings
  let lastKey = '';
  mesh.paint = (rig) => {
    const ex = expression(rig);
    const q = (v, n = 24) => Math.round(v * n);
    const key = [q(ex.open), q(ex.wide, 8), q(ex.blink, 10), q(ex.lookX, 12), q(ex.lookY, 12), q(ex.happy, 6), q(ex.surprised, 6), q(ex.level, 4)].join();
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, size, size);
    paint(ctx, rig, size, k);
    tex.needsUpdate = true;
  };
  return mesh;
}

export { drawFace };

/** Soft light rig for toon characters (replaces the glossy studio lights). */
export function toonLights(scene) {
  scene.add(new THREE.AmbientLight('#ffffff', 0.95));
  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(1.8, 3, 4);
  scene.add(key);
  const back = new THREE.DirectionalLight('#ffffff', 0.6);
  back.position.set(-2, 1, -3);
  scene.add(back);
}
