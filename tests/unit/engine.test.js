import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { Engine } from '../../app/main/engine.js';

/** A fake worker that answers load/speak like the Python one. */
function fakeSpawn(spawned) {
  return () => {
    const p = new EventEmitter();
    p.stdin = new PassThrough();
    p.stdout = new PassThrough();
    p.stderr = new PassThrough();
    p.kill = () => p.emit('exit', 0);
    let buf = '';
    p.stdin.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const m = JSON.parse(buf.slice(0, i));
        buf = buf.slice(i + 1);
        const out = (o) => p.stdout.write(JSON.stringify(o) + '\n');
        if (m.op === 'load') setTimeout(() => out({ op: 'ready', model: m.model, voices: { en: ['Otis'] }, sampleRate: 24000 }), 5);
        if (m.op === 'speak') setTimeout(() => (out({ op: 'chunk', id: m.id, seq: 0, pcm: 'AAAA', sampleRate: 24000 }), out({ op: 'done', id: m.id })), 5);
      }
    });
    spawned.push(p);
    return p;
  };
}

const once = (em, ev) => new Promise((r) => em.once(ev, r));

test('sleeps to free memory and wakes up for the next utterance', async () => {
  const spawned = [];
  const e = new Engine({ engineDir: '/nonexistent', log: () => {}, spawnImpl: fakeSpawn(spawned) });
  e.start('m1');
  await new Promise((r) => e.on('state', (s) => s.state === 'ready' && r()));
  assert.equal(e.awake, true);

  e.sleep();
  assert.equal(e.awake, false);
  assert.equal(e.state.state, 'sleeping');
  assert.deepEqual(e.state.voices, { en: ['Otis'] }, 'voices stay known for the settings UI');

  const done = once(e, 'done');
  e.speak({ id: 'u1', text: 'hello' });
  assert.equal(await done, 'u1');
  assert.equal(spawned.length, 2, 'a fresh worker was started');
  assert.equal(e.state.state, 'ready');
  e.stop();
});
