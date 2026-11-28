import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPet, stepPet, TUNING } from '../../app/shared/pet-brain.js';

const seq = (vals) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};
const run = (p, secs, env, rand = () => 0.5) => {
  for (let t = 0; t < secs; t += 1 / 30) stepPet(p, 1 / 30, env, rand);
  return p;
};
const ENV = { width: 1200, height: 200, pointer: null, speaking: false };

test('wanders: idle → walk toward a target, stays inside the strip', () => {
  const p = createPet({ width: 1200, rand: () => 0.5 });
  p.timer = 0.1;
  run(p, 0.2, ENV, seq([0.95]));
  assert.equal(p.mode, 'walk');
  run(p, 30, ENV, seq([0.95, 0.1, 0.9, 0.2]));
  assert.ok(p.x >= 80 && p.x <= 1120, `x=${p.x}`);
});

test('chases a nearby pointer and pounces', () => {
  const p = createPet({ width: 1200, rand: () => 0.5 });
  p.x = 600;
  const pointer = { x: 760, y: 150 };
  stepPet(p, 1 / 30, { ...ENV, pointer });
  assert.equal(p.mode, 'chase');
  assert.equal(p.facing, 1);
  const events = [];
  for (let i = 0; i < 60; i++) {
    stepPet(p, 1 / 30, { ...ENV, pointer });
    if (p.lastEvent) events.push(p.lastEvent);
  }
  assert.ok(events.includes('pounce'), events.join());
});

test('gives up when the pointer leaves', () => {
  const p = createPet({ width: 1200 });
  p.x = 600;
  stepPet(p, 0.03, { ...ENV, pointer: { x: 700, y: 150 } });
  stepPet(p, 0.03, { ...ENV, pointer: { x: 700 + TUNING.giveUpDist + 50, y: 150 } });
  assert.equal(p.lastEvent, 'gaveup');
  assert.equal(p.mode, 'idle');
});

test('stops to talk and resumes afterwards', () => {
  const p = createPet({ width: 1200 });
  p.mode = 'walk';
  p.target = 1000;
  stepPet(p, 0.1, { ...ENV, speaking: true });
  assert.equal(p.mode, 'talk');
  const x = p.x;
  run(p, 2, { ...ENV, speaking: true, pointer: { x: p.x + 20, y: 150 } });
  assert.equal(p.x, x, 'does not move or chase while talking');
  stepPet(p, 0.1, ENV);
  assert.equal(p.mode, 'idle');
});

test('click triggers a reaction; chase can be disabled', () => {
  const p = createPet({ width: 1200 });
  stepPet(p, 0.03, { ...ENV, clicked: true });
  assert.equal(p.mode, 'react');
  assert.equal(p.lastEvent, 'clicked');
  const q = createPet({ width: 1200 });
  q.x = 600;
  stepPet(q, 0.03, { ...ENV, chase: false, pointer: { x: 610, y: 150 } });
  assert.notEqual(q.mode, 'chase');
});
