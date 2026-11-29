import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { normalize, validatePatch, SettingsStore, DEFAULTS, coerce } from '../../app/main/settings.js';

test('normalize keeps valid, drops invalid individually, preserves unknown keys', () => {
  const s = normalize({ speed: 9, voice: 'Serena', avatar: 'dragon', custom: 1, agents: { opencode: false } });
  assert.equal(s.speed, DEFAULTS.speed);
  assert.equal(s.voice, 'Serena');
  assert.equal(s.avatar, DEFAULTS.avatar);
  assert.equal(s.custom, 1);
  assert.deepEqual(s.agents, { 'claude-code': true, opencode: false, cli: true });
});

test('validatePatch rejects the whole patch on one bad value', () => {
  assert.equal(validatePatch({ voice: 'Max', mode: 'huge' }).ok, false);
  assert.equal(validatePatch({ voice: 'Max', mode: 'mini' }).ok, true);
});

test('store persists and emits changed keys', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-'));
  const file = path.join(dir, 'settings.json');
  const st = new SettingsStore(file);
  let changed;
  st.on('change', (_, keys) => (changed = keys));
  st.update({ mode: 'micro', voice: 'Serena' });
  assert.deepEqual(changed, ['mode']);
  assert.equal(new SettingsStore(file).get().mode, 'micro');
  assert.throws(() => st.update({ speed: 'fast' }), /invalid speed/);
});

test('coerce CLI strings', () => {
  assert.equal(coerce('speed', '1.2'), 1.2);
  assert.equal(coerce('muted', 'on'), true);
  assert.equal(coerce('voice', 'Max'), 'Max');
});

test('switching character brings its voice, unless a voice is chosen in the same patch', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-'));
  const st = new SettingsStore(path.join(dir, 's.json'));
  assert.equal(st.get().voice, 'Serena', 'default kitten speaks with Serena');
  assert.equal(st.update({ avatar: 'owl' }).voice, 'Edith');
  assert.equal(st.update({ avatar: 'orb' }).voice, 'Otis');
  assert.equal(st.update({ avatar: 'robot' }).voice, 'Max');
  assert.equal(st.update({ voice: 'Iris' }).voice, 'Iris', 'manual choice sticks');
  assert.equal(st.update({ avatar: 'robot' }).voice, 'Iris', 'same character: no change');
  assert.equal(st.update({ avatar: 'dog', voice: 'Vincent' }).voice, 'Vincent');
});
