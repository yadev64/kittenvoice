// Shared rig state + the animator that brings it to life (contracts/avatar-rig.md).
// Avatars only read the rig; the widget feeds audio levels and pointer gaze in here.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const approach = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export const REACTIONS = { jump: 0.7, spin: 0.9, pounce: 0.6, happy: 1.2, surprised: 0.8 };

export function createRig() {
  return {
    mouthOpen: 0,
    mouthWide: 0.5,
    blink: 0,
    lookX: 0,
    lookY: 0,
    bob: 0,
    level: 0,
    speaking: false,
    walkPhase: 0,
    walking: 0,
    facing: 1,
    reaction: null,
    reactionT: 0,
    time: 0,
    // private animator state
    _nextBlink: 1.5,
    _blinkT: -1,
    _saccadeAt: 0,
    _sx: 0,
    _sy: 0,
  };
}

export function react(rig, kind) {
  if (!REACTIONS[kind]) return;
  rig.reaction = kind;
  rig.reactionT = 0;
}

/**
 * Advance the rig.
 * input: { rms, centroid, speaking, gaze: {x, y} | null (−1..1), walking, walkSpeed, facing }
 */
export function stepRig(rig, dt, input = {}) {
  dt = Math.min(dt, 0.1);
  rig.time += dt;
  rig.speaking = !!input.speaking;

  // ── lip-sync: fast attack, slower release, small noise gate ─────────────
  const rms = input.rms || 0;
  const open = rig.speaking ? clamp((rms - 0.012) * 7.5) ** 0.8 : 0;
  rig.mouthOpen = approach(rig.mouthOpen, open, open > rig.mouthOpen ? 38 : 16, dt);
  const wide = clamp(((input.centroid || 1500) - 900) / 2200);
  rig.mouthWide = approach(rig.mouthWide, rig.speaking ? wide : 0.5, 12, dt);
  rig.level = approach(rig.level, rig.speaking ? clamp(rms * 6) : 0, rig.speaking ? 18 : 4, dt);

  // ── blinking: every 2–6 s, sometimes a double blink ─────────────────────
  if (rig._blinkT < 0 && rig.time >= rig._nextBlink) rig._blinkT = 0;
  if (rig._blinkT >= 0) {
    rig._blinkT += dt;
    const d = 0.16;
    rig.blink = rig._blinkT < d / 2 ? rig._blinkT / (d / 2) : clamp(1 - (rig._blinkT - d / 2) / (d / 2));
    if (rig._blinkT >= d) {
      rig._blinkT = -1;
      rig.blink = 0;
      rig._nextBlink = rig.time + (Math.random() < 0.18 ? 0.18 : 2 + Math.random() * 4);
    }
  }
  if (rig.reaction === 'happy') rig.blink = Math.max(rig.blink, 0.75 * Math.sin(Math.PI * clamp(rig.reactionT * 1.4)));

  // ── gaze: follow the pointer, otherwise little idle glances ─────────────
  let gx, gy;
  if (input.gaze) {
    gx = clamp(input.gaze.x, -1, 1);
    gy = clamp(input.gaze.y, -1, 1);
  } else {
    if (rig.time > rig._saccadeAt) {
      rig._sx = Math.random() < 0.4 ? 0 : (Math.random() * 2 - 1) * 0.6;
      rig._sy = (Math.random() * 2 - 1) * 0.3;
      rig._saccadeAt = rig.time + 1.2 + Math.random() * 3;
    }
    gx = rig.speaking ? rig._sx * 0.3 : rig._sx;
    gy = rig.speaking ? 0 : rig._sy;
  }
  rig.lookX = approach(rig.lookX, gx, 10, dt);
  rig.lookY = approach(rig.lookY, gy, 10, dt);

  // ── body: breathing bob, walking blend, facing ──────────────────────────
  rig.bob = Math.sin(rig.time * (rig.speaking ? 3.2 : 1.8)) * (rig.speaking ? 0.6 + rig.level * 0.4 : 1);
  rig.walking = approach(rig.walking, input.walking ? 1 : 0, 8, dt);
  rig.walkPhase += dt * (input.walkSpeed ?? 7) * rig.walking;
  if (input.facing === 1 || input.facing === -1) rig.facing = input.facing;

  // ── one-shot reactions ──────────────────────────────────────────────────
  if (rig.reaction) {
    rig.reactionT += dt / REACTIONS[rig.reaction];
    if (rig.reactionT >= 1) {
      rig.reaction = null;
      rig.reactionT = 0;
    }
  }
  return rig;
}

/** A fake voice for previews and the settings gallery: syllable-like bursts. */
export function fakeVoice(t) {
  const syll = Math.max(0, Math.sin(t * 13.0) * 0.6 + Math.sin(t * 5.3) * 0.5);
  const phrase = Math.sin(t * 0.9) > -0.6 ? 1 : 0;
  return { rms: 0.012 + syll * 0.12 * phrase, centroid: 1200 + 1400 * (0.5 + 0.5 * Math.sin(t * 3.1)) };
}

/** Helpers avatars can use for reaction motion. */
export function reactionOffset(rig) {
  const t = rig.reactionT;
  switch (rig.reaction) {
    case 'jump':
      return { y: Math.sin(Math.PI * t) * 0.35, rot: 0, squash: t < 0.15 ? 1 - t * 1.2 : 1, spin: 0 };
    case 'pounce':
      return { y: Math.sin(Math.PI * t) * 0.5, rot: Math.sin(Math.PI * t) * -0.35, squash: 1, spin: 0 };
    case 'spin':
      return { y: Math.sin(Math.PI * t) * 0.15, rot: 0, squash: 1, spin: t * Math.PI * 2 };
    case 'surprised':
      return { y: Math.sin(Math.PI * Math.min(1, t * 2)) * 0.12, rot: 0, squash: 1 + Math.sin(Math.PI * t) * 0.08, spin: 0 };
    case 'happy':
      return { y: Math.abs(Math.sin(t * Math.PI * 3)) * 0.08, rot: Math.sin(t * Math.PI * 4) * 0.08, squash: 1, spin: 0 };
    default:
      return { y: 0, rot: 0, squash: 1, spin: 0 };
  }
}
