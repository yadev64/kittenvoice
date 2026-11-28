import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SessionRegistry } from '../../app/main/sessions.js';

test('labels from cwd and agent display names', () => {
  const r = new SessionRegistry();
  const s = r.touch({ id: 'abc123', agent: 'claude-code', cwd: '/Users/me/Repos/HootVoice/' });
  assert.equal(s.label, 'HootVoice');
  assert.equal(s.displayName, 'Claude Code · HootVoice');
  assert.match(s.color, /^hsl\(\d+ 85% 62%\)$/);
});

test('twins get an id suffix', () => {
  const r = new SessionRegistry();
  r.touch({ id: 'aaaa1111', agent: 'claude-code', label: 'proj' });
  const b = r.touch({ id: 'bbbb2222', agent: 'claude-code', label: 'proj' });
  assert.equal(b.displayName, 'Claude Code · proj #2222');
});

test('cli sessions use the given name; unknown agents become other', () => {
  const r = new SessionRegistry();
  assert.equal(r.touch({ id: 'build', agent: 'cli' }).displayName, 'build');
  assert.equal(r.touch({ id: 'x', agent: 'cursor' }).agent, 'other');
});

test('stale sessions are pruned', () => {
  let now = 0;
  const r = new SessionRegistry(() => now);
  r.touch({ id: 'old', agent: 'cli' });
  now = 7 * 3600e3;
  r.touch({ id: 'new', agent: 'cli' });
  assert.deepEqual(r.list().map((s) => s.id), ['new']);
});
