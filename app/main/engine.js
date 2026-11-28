import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import os from 'node:os';

const isWin = process.platform === 'win32';

/** Where to find a Python that can run the worker: the engine venv first, then `uv run`. */
export function workerCommand(engineDir) {
  const venvPy = isWin ? path.join(engineDir, '.venv', 'Scripts', 'python.exe') : path.join(engineDir, '.venv', 'bin', 'python');
  if (fs.existsSync(venvPy)) return { cmd: venvPy, args: ['-m', 'kittenvoice_engine.worker'] };
  const uvHome = path.join(os.homedir(), '.local', 'bin', isWin ? 'uv.exe' : 'uv');
  const uv = process.env.KITTENVOICE_UV || (fs.existsSync(uvHome) ? uvHome : 'uv');
  return { cmd: uv, args: ['run', '--project', engineDir, 'python', '-m', 'kittenvoice_engine.worker'] };
}

/**
 * Supervises the Python worker. Emits:
 *  'state' ({state, model, voices, error, detail}), 'chunk' (msg), 'done' (id), 'error' (id, message)
 */
export class Engine extends EventEmitter {
  constructor({ engineDir, log = console.error, spawnImpl = spawn }) {
    super();
    this.engineDir = engineDir;
    this.log = log;
    this.spawnImpl = spawnImpl;
    this.proc = null;
    this.state = { state: 'stopped', model: null, voices: {}, error: null, detail: null, sampleRate: 24000 };
    this.wantModel = null;
    this.backoff = 1000;
    this.quitting = false;
  }

  #set(patch) {
    this.state = { ...this.state, ...patch };
    this.emit('state', this.state);
  }

  start(model) {
    this.wantModel = model;
    if (this.proc) return;
    const { cmd, args } = workerCommand(this.engineDir);
    this.#set({ state: 'starting', error: null });
    let p;
    try {
      p = this.spawnImpl(cmd, args, {
        cwd: this.engineDir,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
        env: { ...process.env, PYTHONUNBUFFERED: '1', PYTHONIOENCODING: 'utf-8' },
      });
    } catch (e) {
      return this.#crashed(`could not start engine: ${e.message}`);
    }
    this.proc = p;
    p.on('error', (e) => this.#crashed(`could not start engine (${cmd}): ${e.message}`));
    p.on('exit', (code, sig) => {
      if (this.proc === p) this.#crashed(`engine exited (${sig || code})`);
    });
    p.stderr.on('data', (d) => this.log(String(d).trimEnd()));
    readline.createInterface({ input: p.stdout }).on('line', (line) => this.#onLine(line));
    this.#send({ op: 'load', model });
  }

  #crashed(msg) {
    this.proc = null;
    if (this.quitting) return;
    this.log(msg);
    this.#set({ state: 'error', error: msg });
    // Fail any active job so the queue moves on.
    if (this.activeId) this.emit('error', this.activeId, msg);
    const wait = this.backoff;
    this.backoff = Math.min(this.backoff * 2, 30000);
    clearTimeout(this.restartTimer);
    this.restartTimer = setTimeout(() => this.start(this.wantModel), wait);
  }

  #onLine(line) {
    let m;
    try {
      m = JSON.parse(line);
    } catch {
      return this.log('engine: ' + line);
    }
    switch (m.op) {
      case 'hello':
        break;
      case 'loading':
        this.#set({ state: this.state.model ? this.state.state : 'loading', loadingModel: m.model, detail: m.detail, error: null });
        break;
      case 'ready':
        this.backoff = 1000;
        this.#set({ state: 'ready', model: m.model, voices: m.voices, sampleRate: m.sampleRate, error: null, detail: null, loadingModel: null, defaultVoice: m.defaultVoice });
        break;
      case 'load_error':
        this.#set({ state: this.state.model ? 'ready' : 'error', error: `Could not load ${m.model}: ${m.error}`, loadingModel: null, detail: null });
        this.emit('load_error', m.model, m.error);
        break;
      case 'chunk':
        if (m.id === this.activeId) this.emit('chunk', m);
        break;
      case 'done':
        if (m.id === this.activeId) this.emit('done', m.id);
        break;
      case 'error':
        if (m.id === this.activeId) this.emit('error', m.id, m.error);
        break;
    }
  }

  #send(obj) {
    if (!this.proc?.stdin?.writable) return false;
    this.proc.stdin.write(JSON.stringify(obj) + '\n');
    return true;
  }

  loadModel(model) {
    this.wantModel = model;
    if (!this.proc) return this.start(model);
    this.#send({ op: 'load', model });
  }

  /** Release the worker's memory; the next speak() wakes it up again. */
  sleep() {
    const p = this.proc;
    if (!p) return;
    this.proc = null;
    try {
      p.stdin.write('{"op":"quit"}\n');
    } catch {}
    setTimeout(() => p.kill(), 1500).unref?.();
    this.#set({ state: 'sleeping', model: null, detail: null, loadingModel: null });
  }

  get awake() {
    return !!this.proc;
  }

  speak({ id, text, voice, speed, language }) {
    this.activeId = id;
    if (!this.proc || (this.state.state !== 'ready' && !this.state.model)) {
      // Not ready yet: wait for readiness, then speak (unless cancelled meanwhile).
      const onState = (s) => {
        if (this.activeId !== id) return this.off('state', onState);
        if (s.state === 'ready') {
          this.off('state', onState);
          this.#send({ op: 'speak', id, text, voice, speed, language });
        }
      };
      this.on('state', onState);
      if (!this.proc) this.start(this.wantModel);
      return;
    }
    if (!this.#send({ op: 'speak', id, text, voice, speed, language })) {
      setImmediate(() => this.emit('error', id, 'engine not running'));
    }
  }

  cancel(id) {
    if (this.activeId === id) this.activeId = null;
    this.#send({ op: 'cancel', id });
  }

  stop() {
    this.quitting = true;
    clearTimeout(this.restartTimer);
    this.#send({ op: 'quit' });
    const p = this.proc;
    this.proc = null;
    setTimeout(() => p?.kill(), 1500).unref?.();
  }
}
