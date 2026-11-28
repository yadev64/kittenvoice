import { EventEmitter } from 'node:events';
import { speakable } from '../shared/speakable.js';

/**
 * The speech service without any Electron: settings + sessions + queue + engine.
 *
 * Emits for the UI layer:
 *  'play'   ({id, text, session, sampleRate})  — an utterance starts; audio chunks follow
 *  'chunk'  ({id, seq, pcm, sampleRate})
 *  'eos'    ({id})                              — no more chunks for this utterance
 *  'halt'   ({id})                              — stop playing this utterance now
 *  'state'  ()                                  — something visible changed
 * The UI calls `playbackEnded(id)` when the last chunk finished playing.
 */
export class SpeechService extends EventEmitter {
  constructor({ settings, sessions, queue, engine }) {
    super();
    Object.assign(this, { settings, sessions, queue, engine });
    this.samples = new Map(); // id → samples received (for the safety timer)
    this.timers = new Map();

    queue.on('start', (u) => {
      const s = this.settings.get();
      this.samples.set(u.id, 0);
      this.emit('play', { id: u.id, text: u.text, session: u.session, sampleRate: engine.state.sampleRate || 24000 });
      engine.speak({ id: u.id, text: u.text, voice: u.voice || s.voice, speed: u.speed ?? s.speed, language: u.language || s.language });
    });
    queue.on('cancel', (u) => {
      engine.cancel(u.id);
      this.#clear(u.id);
      this.emit('halt', { id: u.id });
    });
    queue.on('change', () => this.emit('state'));

    engine.on('chunk', (m) => {
      this.samples.set(m.id, (this.samples.get(m.id) || 0) + Math.floor((m.pcm.length * 3) / 8));
      this.emit('chunk', { id: m.id, seq: m.seq, pcm: m.pcm, sampleRate: m.sampleRate });
    });
    engine.on('done', (id) => {
      this.emit('eos', { id });
      // If the UI never reports the end (window gone), move on anyway.
      const secs = (this.samples.get(id) || 0) / (engine.state.sampleRate || 24000);
      this.timers.set(id, setTimeout(() => this.playbackEnded(id), (secs + 4) * 1000));
    });
    engine.on('error', (id, err) => {
      this.lastError = err;
      this.emit('halt', { id });
      this.#clear(id);
      queue.finished(id, 'error');
    });
    engine.on('state', () => this.emit('state'));
  }

  #clear(id) {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.samples.delete(id);
  }

  playbackEnded(id) {
    this.#clear(id);
    this.queue.finished(id, 'done');
  }

  /** Handle a say request body. Returns {status, body}. */
  say(body = {}) {
    if (typeof body.text !== 'string' || !body.text.trim()) return { status: 400, body: { ok: false, error: 'text is required' } };
    if (body.text.length > 200_000) return { status: 400, body: { ok: false, error: 'text too long' } };
    const s = this.settings.get();
    const session = this.sessions.touch(body.session && typeof body.session === 'object' ? body.session : { id: 'cli', agent: 'cli' });
    if (s.agents[session.agent] === false) return { status: 200, body: { ok: true, skipped: true, reason: 'agent-disabled' } };
    const limit = Number.isInteger(body.maxChars) && body.maxChars >= 20 ? Math.min(body.maxChars, 4000) : s.maxChars;
    const text = body.raw ? body.text.replace(/\s+/g, ' ').trim().slice(0, limit) : speakable(body.text, limit);
    if (!text) return { status: 200, body: { ok: true, skipped: true, reason: 'empty' } };
    const speed = typeof body.speed === 'number' && body.speed >= 0.5 && body.speed <= 2 ? body.speed : undefined;
    const voice = typeof body.voice === 'string' && body.voice.length <= 60 ? body.voice : undefined;
    const language = typeof body.language === 'string' && /^[a-z]{2,3}$/.test(body.language) ? body.language : undefined;
    const u = this.queue.enqueue({ sessionKey: session.key, session, text, voice, speed, language });
    return { status: 202, body: { ok: true, id: u.id, text, session: session.displayName } };
  }

  /** Stop by agent session id / session key, or everything. */
  stop(sessionId) {
    if (!sessionId) return this.queue.stop();
    const keys = new Set(this.sessions.findById(String(sessionId)).map((s) => s.key));
    keys.add(String(sessionId));
    return this.queue.stop((u) => keys.has(u.sessionKey));
  }

  health() {
    const s = this.settings.get();
    const snap = this.queue.snapshot();
    const e = this.engine.state;
    return {
      ok: true,
      name: 'kittenvoice',
      engine: { state: e.state, model: e.model, loadingModel: e.loadingModel || null, detail: e.detail || null, voices: e.voices, error: e.error },
      speaking: snap.active,
      queued: snap.queue.length,
      muted: s.muted,
      mode: s.mode,
    };
  }

  state() {
    return { settings: this.settings.get(), sessions: this.sessions.list(), ...this.queue.snapshot(), engine: this.engine.state };
  }
}
