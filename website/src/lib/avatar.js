// Live characters and stills from the app's own avatar code (src/kv, synced from app/renderer).
// A live avatar draws only while it is on screen; a still is one frame drawn and kept as a PNG, so the
// page never holds more than three live WebGL contexts (hero, cast stage, pet).
import { useEffect, useRef, useState } from 'react';
import { AVATARS, loadAvatar } from '../kv/avatars/registry.js';
import { createRig, stepRig, react } from '../kv/avatars/rig.js';
import { levels, speakingId, subscribe } from './voice.js';

export { AVATARS, react };

export const byId = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0];

export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── the pointer, shared ──────────────────────────────────────────────
export const pointer = { x: 0, y: 0, at: -1e9 };
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.at = performance.now();
    },
    { passive: true },
  );
}

/**
 * Mount a live avatar in `ref`'s element.
 * opts: { id, style, variant, voice (the clip id it lip-syncs to; default its own id), step(dt, input, rig, now) }
 * Returns a ref whose .current is { rig, poke(kind) } once mounted.
 */
export function useLiveAvatar(ref, { id, style = '3d', variant = 'face', voice, step, near = 420 } = {}) {
  const api = useRef(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const voiceId = voice === undefined ? id : voice;
  useEffect(() => {
    const box = ref.current;
    if (!box) return undefined;
    let dead = false;
    let inst = null;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    const rig = createRig();
    const reduce = reducedMotion();
    const still = () => reduce && !rig.reaction && speakingId() !== voiceId;

    const frame = (now) => {
      raf = 0;
      if (dead || !inst) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const speaking = voiceId != null && speakingId() === voiceId;
      const lv = speaking ? levels() : { rms: 0, centroid: 1500 };
      let gaze = null;
      if (!reduce && now - pointer.at < 4000) {
        const r = box.getBoundingClientRect();
        gaze = { x: (pointer.x - (r.left + r.width / 2)) / near, y: (pointer.y - (r.top + r.height / 2)) / near };
      }
      const input = { rms: lv.rms, centroid: lv.centroid, speaking, gaze };
      stepRef.current?.(dt, input, rig, now);
      stepRig(rig, dt, input);
      inst.update(rig, dt);
      if (visible && !document.hidden && !still()) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf && visible && inst && !dead) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) wake();
      },
      { rootMargin: '80px' },
    );
    io.observe(box);
    const unsub = subscribe(wake);
    const onVis = () => wake();
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(() => {
      inst?.resize?.();
      if (inst && !raf) {
        stepRig(rig, 0.016, {});
        inst.update(rig, 0.016);
      }
    });
    ro.observe(box);

    loadAvatar(id, style).then((mod) => {
      if (dead) return;
      inst = mod.create(box, { accent: byId(id).theme.accent, variant });
      stepRig(rig, 0.016, {});
      inst.update(rig, 0.016); // one frame at once, so the character shows even before it is on screen
      api.current = {
        rig,
        poke(kind) {
          react(rig, kind);
          wake();
        },
        wake,
      };
      wake();
    });

    return () => {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      unsub();
      document.removeEventListener('visibilitychange', onVis);
      inst?.dispose();
      api.current = null;
    };
  }, [id, style, variant, voiceId]);
  return api;
}

/** True once the element comes within `margin` of the viewport (and stays true). */
export function useNear(ref, margin = '600px') {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (near || !el) return;
    if (typeof IntersectionObserver !== 'function') return setNear(true);
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setNear(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin, near]);
  return near;
}

// ── stills ───────────────────────────────────────────────────────────
const stills = new Map();
let queue = Promise.resolve();

/** A PNG of one frame of a character (drawn off screen, its context released at once). */
export function snapshot(id, style, variant, w, h) {
  const key = `${id}/${style}/${variant}/${w}x${h}`;
  if (stills.has(key)) return stills.get(key);
  const p = (queue = queue.then(async () => {
    const box = document.createElement('div');
    box.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px;pointer-events:none`;
    box.setAttribute('aria-hidden', 'true');
    document.body.appendChild(box);
    try {
      const mod = await loadAvatar(id, style);
      const inst = mod.create(box, { accent: byId(id).theme.accent, variant });
      const rig = createRig();
      stepRig(rig, 0.016, {});
      inst.update(rig, 0.016);
      const url = box.querySelector('canvas')?.toDataURL('image/png') || '';
      inst.dispose();
      return url;
    } catch (e) {
      console.error('still failed', key, e);
      return '';
    } finally {
      box.remove();
    }
  }));
  stills.set(key, p);
  return p;
}
