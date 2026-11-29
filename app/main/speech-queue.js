import { EventEmitter } from 'node:events';

let counter = 0;
const newId = () => `u_${(++counter).toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

/**
 * Orders utterances across sessions. One utterance is active at a time.
 *
 * Events:
 *  - 'start' (utterance)          → begin synthesis + playback
 *  - 'cancel' (utterance)         → stop synthesis/playback of an active utterance
 *  - 'change' ()                  → queue/history changed (for UI)
 *
 * The owner calls `finished(id, status)` when playback ends ('done' | 'error').
 */
export class SpeechQueue extends EventEmitter {
  constructor({ historySize = 30, now = () => Date.now() } = {}) {
    super();
    this.items = [];
    this.active = null;
    this.history = [];
    this.historySize = historySize;
    this.now = now;
  }

  enqueue({ sessionKey, text, voice, speed, language, session }) {
    // Latest reply wins: drop this session's waiting items and cut off its active one.
    this.items = this.items.filter((u) => {
      if (u.sessionKey !== sessionKey) return true;
      u.status = 'cancelled';
      return false;
    });
    const u = { id: newId(), sessionKey, session, text, voice, speed, language, status: 'queued', createdAt: this.now() };
    this.items.push(u);
    if (this.active && this.active.sessionKey === sessionKey) this.#cancelActive();
    this.#pump();
    this.emit('change');
    return u;
  }

  /** Stop one session (by key or predicate) or everything. Returns number cancelled. */
  stop(match) {
    const hit = typeof match === 'function' ? match : match ? (u) => u.sessionKey === match : () => true;
    let n = 0;
    this.items = this.items.filter((u) => {
      if (!hit(u)) return true;
      u.status = 'cancelled';
      n++;
      return false;
    });
    if (this.active && hit(this.active)) {
      this.#cancelActive();
      n++;
    }
    this.#pump();
    this.emit('change');
    return n;
  }

  finished(id, status = 'done') {
    if (!this.active || this.active.id !== id) return;
    this.active.status = status;
    this.#remember(this.active);
    this.active = null;
    this.#pump();
    this.emit('change');
  }

  #cancelActive() {
    const a = this.active;
    a.status = 'cancelled';
    this.active = null;
    this.#remember(a);
    this.emit('cancel', a);
  }

  #remember(u) {
    if (u.status !== 'done' && u.status !== 'cancelled') return;
    this.history.unshift({ id: u.id, text: u.text, session: u.session, status: u.status, at: this.now() });
    this.history.length = Math.min(this.history.length, this.historySize);
  }

  #pump() {
    if (this.active || !this.items.length) return;
    this.active = this.items.shift();
    this.active.status = 'playing';
    this.emit('start', this.active);
  }

  snapshot() {
    return {
      active: this.active && { id: this.active.id, text: this.active.text, session: this.active.session },
      queue: this.items.map((u) => ({ id: u.id, session: u.session, text: u.text })),
      history: this.history,
    };
  }
}
