import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { lastReplyFromTranscript, lastReply } from '../../cli/claude.mjs';

const L = (o) => JSON.stringify(o);
const user = (content) => L({ type: 'user', message: { role: 'user', content } });
const asst = (id, ...blocks) => blocks.map((b) => L({ type: 'assistant', message: { id, role: 'assistant', content: [b] } }));

test('takes every text block of the final assistant message only', () => {
  const t = [
    user('old question'),
    ...asst('m0', { type: 'text', text: 'old answer' }),
    user('new question'),
    ...asst('m1', { type: 'text', text: 'Let me look.' }, { type: 'tool_use', id: 't', name: 'Read', input: {} }),
    user([{ type: 'tool_result', tool_use_id: 't', content: 'file' }]),
    ...asst('m2', { type: 'text', text: 'Found it.' }, { type: 'text', text: 'All fixed.' }),
    '',
  ].join('\n');
  assert.equal(lastReplyFromTranscript(t), 'Found it.\nAll fixed.');
});

test('stops at the prompt: no reply in this turn means nothing', () => {
  const t = [...asst('m0', { type: 'text', text: 'old' }), user('hi'), ...asst('m1', { type: 'tool_use', id: 'x' })].join('\n');
  assert.equal(lastReplyFromTranscript(t), '');
});

test('skips sidechain (subagent) messages and bad lines', () => {
  const t = [user('q'), ...asst('m1', { type: 'text', text: 'main' }), L({ type: 'assistant', isSidechain: true, message: { id: 's', content: [{ type: 'text', text: 'sub' }] } }), '{bad json'].join('\n');
  assert.equal(lastReplyFromTranscript(t), 'main');
});

test('reads from a file and tolerates a missing one', async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kv-')), 't.jsonl');
  fs.writeFileSync(f, [user('q'), ...asst('m', { type: 'text', text: 'hello' })].join('\n'));
  assert.equal(await lastReply(f), 'hello');
  assert.equal(await lastReply(f + 'nope', { retries: 0 }), '');
});
