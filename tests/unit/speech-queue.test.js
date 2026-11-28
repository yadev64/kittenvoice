import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SpeechQueue } from '../../app/main/speech-queue.js';

function rec(q) {
  const ev = [];
  q.on('start', (u) => ev.push(['start', u.text]));
  q.on('cancel', (u) => ev.push(['cancel', u.text]));
  return ev;
}

test('FIFO across sessions', () => {
  const q = new SpeechQueue();
  const ev = rec(q);
  const a = q.enqueue({ sessionKey: 'a', text: 'A1' });
  q.enqueue({ sessionKey: 'b', text: 'B1' });
  assert.deepEqual(ev, [['start', 'A1']]);
  q.finished(a.id);
  assert.deepEqual(ev.at(-1), ['start', 'B1']);
  assert.equal(q.history[0].text, 'A1');
});

test('same session: latest wins (cancels active and queued)', () => {
  const q = new SpeechQueue();
  const ev = rec(q);
  q.enqueue({ sessionKey: 'a', text: 'A1' });
  q.enqueue({ sessionKey: 'b', text: 'B1' });
  q.enqueue({ sessionKey: 'b', text: 'B2' });
  assert.deepEqual(q.items.map((u) => u.text), ['B2']);
  q.enqueue({ sessionKey: 'a', text: 'A2' });
  assert.deepEqual(ev, [['start', 'A1'], ['cancel', 'A1'], ['start', 'B2']]);
  assert.deepEqual(q.items.map((u) => u.text), ['A2']);
});

test('stop one session or all', () => {
  const q = new SpeechQueue();
  q.enqueue({ sessionKey: 'a', text: 'A1' });
  q.enqueue({ sessionKey: 'b', text: 'B1' });
  q.enqueue({ sessionKey: 'c', text: 'C1' });
  assert.equal(q.stop('b'), 1);
  assert.equal(q.active.text, 'A1');
  assert.equal(q.stop(), 2);
  assert.equal(q.active, null);
  assert.equal(q.items.length, 0);
});

test('finished ignores stale ids', () => {
  const q = new SpeechQueue();
  const a = q.enqueue({ sessionKey: 'a', text: 'A1' });
  q.finished('nope');
  assert.equal(q.active.id, a.id);
});
