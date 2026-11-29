// Micro-mode behaviour: a tiny state machine for the pet that lives on the taskbar edge.
// Pure and deterministic given `rand`, so it is unit-tested (tests/unit/pet-brain.test.js).
//
// Coordinates are window pixels of the strip: x grows right, y grows down, the pet stands on the bottom.
// Modes: walk → idle/sit → walk …; chase/pounce when the pointer is near; talk while speaking; react on click.

export const TUNING = {
  walkSpeed: 55, // px/s
  chaseSpeed: 150,
  noticeDist: 220, // start chasing within this distance of the pet's centre
  giveUpDist: 340,
  pounceDist: 70,
  pounceTime: 0.6,
  pounceCooldown: 1.4,
  margin: 10,
};

export function createPet({ width, size = 140, rand = Math.random } = {}) {
  const half = size / 2;
  return {
    x: Math.max(half, width * (0.25 + rand() * 0.5)),
    facing: rand() < 0.5 ? -1 : 1,
    mode: 'idle',
    timer: 1 + rand() * 2,
    target: null,
    cooldown: 0,
    walking: false,
    speed: 0,
    size,
    lastEvent: null,
  };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function pickTarget(p, width, rand) {
  const half = p.size / 2 + TUNING.margin;
  // Prefer a decent stroll, not a twitch.
  let t;
  for (let i = 0; i < 4; i++) {
    t = half + rand() * Math.max(1, width - half * 2);
    if (Math.abs(t - p.x) > 120) break;
  }
  return t;
}

/**
 * Advance one tick.
 * env: { width, pointer: {x, y} | null, speaking, chase (bool), speedMul, clicked (bool) }
 * Returns the pet with `lastEvent` set to 'pounce' | 'caught' | 'gaveup' | 'clicked' | null for this tick.
 */
export function stepPet(p, dt, env, rand = Math.random) {
  const { width, pointer, speaking, chase = true, speedMul = 1, clicked } = env;
  const half = p.size / 2 + TUNING.margin;
  const centre = { x: p.x, y: env.height ? env.height - p.size / 2 : 0 };
  const dist = pointer ? Math.hypot(pointer.x - centre.x, (pointer.y - centre.y) * 0.8) : Infinity;
  p.lastEvent = null;
  p.cooldown = Math.max(0, p.cooldown - dt);
  p.timer -= dt;

  const go = (mode, timer = 0) => {
    p.mode = mode;
    p.timer = timer;
  };

  // Priority 1: talking freezes everything else.
  if (speaking) {
    if (p.mode !== 'talk') go('talk');
  } else if (p.mode === 'talk') {
    go('idle', 0.8 + rand() * 0.8);
  }

  // Priority 2: clicks trigger a reaction (not while talking).
  if (clicked && p.mode !== 'talk') {
    go('react', 0.9);
    p.lastEvent = 'clicked';
  }

  // Priority 3: chase a nearby pointer.
  if (chase && p.mode !== 'talk' && p.mode !== 'react' && p.mode !== 'pounce' && p.cooldown === 0 && dist < TUNING.noticeDist) {
    if (p.mode !== 'chase') go('chase');
  }

  switch (p.mode) {
    case 'talk':
    case 'react':
      p.speed = 0;
      if (p.mode === 'react' && p.timer <= 0) go('idle', 0.6);
      break;
    case 'idle':
    case 'sit':
      p.speed = 0;
      if (p.timer <= 0) {
        p.target = pickTarget(p, width, rand);
        go('walk');
      }
      break;
    case 'walk': {
      if (p.target == null) p.target = pickTarget(p, width, rand);
      const dx = p.target - p.x;
      p.facing = dx < 0 ? -1 : 1;
      p.speed = TUNING.walkSpeed * speedMul;
      p.x += Math.sign(dx) * Math.min(Math.abs(dx), p.speed * dt);
      if (Math.abs(p.target - p.x) < 1) {
        p.target = null;
        if (rand() < 0.3) go('sit', 4 + rand() * 6);
        else go('idle', 1.2 + rand() * 3.5);
      }
      break;
    }
    case 'chase': {
      if (!pointer || dist > TUNING.giveUpDist) {
        p.lastEvent = 'gaveup';
        go('idle', 0.7 + rand());
        break;
      }
      const dx = pointer.x - p.x;
      p.facing = dx < 0 ? -1 : 1;
      p.speed = TUNING.chaseSpeed * Math.max(0.6, speedMul);
      p.x += Math.sign(dx) * Math.min(Math.abs(dx), p.speed * dt);
      if (dist < TUNING.pounceDist) {
        go('pounce', TUNING.pounceTime);
        p.lastEvent = 'pounce';
      }
      break;
    }
    case 'pounce':
      p.speed = 0;
      if (p.timer <= 0) {
        p.cooldown = TUNING.pounceCooldown;
        p.lastEvent = pointer && dist < TUNING.pounceDist ? 'caught' : null;
        go('idle', 0.5 + rand() * 0.6);
      }
      break;
  }

  p.x = clamp(p.x, half, Math.max(half, width - half));
  p.walking = p.speed > 0;
  return p;
}
