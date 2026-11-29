import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { SettingsStore } from '../../app/main/settings.js';
import { SessionRegistry } from '../../app/main/sessions.js';
import { SpeechQueue } from '../../app/main/speech-queue.js';
import { SpeechService } from '../../app/main/service.js';
import { createServer } from '../../app/main/server.js';

class FakeEngine extends EventEmitter {
  state = { state: 'ready', model: 'fake', voices: { en: ['Otis'] }, sampleRate: 24000 };
  spoken = [];
  cancelled = [];
  speak(j) { this.spoken.push(j); }
  cancel(id) { this.cancelled.push(id); }
}

let api, engine, service, actions;
const call = (method, p, body, headers = {}) =>
  new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const req = http.request({ host: '127.0.0.1', port: api.port, method, path: p, headers: { 'Content-Type': 'application/json', ...headers } }, (res) => {
      let s = '';
      res.on('data', (c) => (s += c));
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(s) }));
    });
    req.on('error', reject);
    req.end(data);
  });

before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-'));
  engine = new FakeEngine();
  service = new SpeechService({ settings: new SettingsStore(path.join(dir, 's.json')), sessions: new SessionRegistry(), queue: new SpeechQueue(), engine });
  actions = { modes: [], setMode: (m) => actions.modes.push(m), openUi: (w) => (actions.ui = w) };
  api = createServer({ service, actions, version: '9.9.9' });
  await api.listen(0, 1);
});
after(() => api.close());

test('health', async () => {
  const r = await call('GET', '/v1/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.name, 'kittenvoice');
  assert.equal(r.body.version, '9.9.9');
  assert.equal(r.body.engine.state, 'ready');
});

test('rejects browser origins and foreign hosts', async () => {
  assert.equal((await call('POST', '/v1/say', { text: 'hi' }, { Origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('GET', '/v1/health', null, { Host: 'evil.example' })).status, 403);
});

test('say cleans markdown, labels the session and starts synthesis', async () => {
  const r = await call('POST', '/v1/say', { text: '**Done.** ```x```', session: { id: 's1', agent: 'claude-code', cwd: '/x/proj' } });
  assert.equal(r.status, 202);
  assert.equal(r.body.text, 'Done.');
  assert.equal(r.body.session, 'Claude Code · proj');
  assert.equal(engine.spoken.at(-1).text, 'Done.');
});

test('say validation and skips', async () => {
  assert.equal((await call('POST', '/v1/say', {})).status, 400);
  const r = await call('POST', '/v1/say', { text: '```only code```' });
  assert.deepEqual(r.body, { ok: true, skipped: true, reason: 'empty' });
});

test('stop by agent session id cancels the active utterance', async () => {
  const r = await call('POST', '/v1/stop', { sessionId: 's1' });
  assert.equal(r.body.cancelled, 1);
  assert.ok(engine.cancelled.length >= 1);
});

test('settings patch, mode, mute, ui, 404', async () => {
  assert.equal((await call('POST', '/v1/settings', { speed: 5 })).status, 400);
  assert.equal((await call('POST', '/v1/settings', { voice: 'Otis' })).body.settings.voice, 'Otis');
  assert.equal((await call('POST', '/v1/mode', { mode: 'micro' })).status, 200);
  assert.deepEqual(actions.modes, ['micro']);
  assert.equal((await call('POST', '/v1/mute', {})).body.muted, true);
  assert.equal((await call('POST', '/v1/mute', { muted: false })).body.muted, false);
  await call('POST', '/v1/ui', { open: 'settings' });
  assert.equal(actions.ui, 'settings');
  assert.equal((await call('POST', '/v1/nope', {})).status, 404);
});

test('agent can be disabled', async () => {
  await call('POST', '/v1/settings', { agents: { opencode: false } });
  const r = await call('POST', '/v1/say', { text: 'hello', session: { id: 'o1', agent: 'opencode' } });
  assert.equal(r.body.reason, 'agent-disabled');
});
