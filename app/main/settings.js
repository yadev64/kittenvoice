import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { voiceFor } from '../shared/characters.js';

export const AVATARS = ['kitten', 'owl', 'robot', 'orb', 'dog', 'buddy'];
export const MODES = ['normal', 'mini', 'micro'];

export const DEFAULTS = Object.freeze({
  model: 'KittenML/kitten-tts-2-nano',
  voice: 'Serena',
  language: 'en',
  speed: 1.0,
  maxChars: 500,
  avatar: 'kitten',
  style: '3d',
  mode: 'normal',
  accent: '#38e1ff',
  muted: false,
  greeting: true,
  microChase: true,
  microSpeed: 1.0,
  launchAtLogin: false,
  engineIdleMinutes: 15,
  stopShortcut: 'CommandOrControl+Shift+.',
  agents: { 'claude-code': true, opencode: true, cli: true },
  windows: {},
});

const num = (min, max) => (v) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const str = (max = 300) => (v) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const bool = (v) => typeof v === 'boolean';

const VALIDATORS = {
  model: str(300),
  voice: str(60),
  language: (v) => typeof v === 'string' && /^[a-z]{2,3}$/.test(v),
  speed: num(0.5, 2),
  maxChars: (v) => Number.isInteger(v) && v >= 80 && v <= 4000,
  avatar: (v) => AVATARS.includes(v),
  style: (v) => v === '2d' || v === '3d',
  mode: (v) => MODES.includes(v),
  accent: (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v),
  muted: bool,
  greeting: bool,
  microChase: bool,
  microSpeed: num(0.3, 2.5),
  launchAtLogin: bool,
  engineIdleMinutes: (v) => Number.isInteger(v) && v >= 0 && v <= 1440,
  stopShortcut: str(60),
  agents: (v) => v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(bool),
  windows: (v) => v && typeof v === 'object' && !Array.isArray(v),
};

/** Merge raw values over defaults, dropping invalid known keys individually and keeping unknown keys. */
export function normalize(raw) {
  const out = structuredClone(DEFAULTS);
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw)) {
    if (!(k in VALIDATORS)) out[k] = v;
    else if (VALIDATORS[k](v)) out[k] = k === 'agents' ? { ...DEFAULTS.agents, ...v } : v;
  }
  return out;
}

/** Validate a patch strictly: any invalid known key rejects the whole patch. Returns {ok, errors}. */
export function validatePatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return { ok: false, errors: ['patch must be an object'] };
  const errors = [];
  for (const [k, v] of Object.entries(patch)) {
    if (k in VALIDATORS && !VALIDATORS[k](v)) errors.push(`invalid ${k}: ${JSON.stringify(v)}`);
  }
  return { ok: errors.length === 0, errors };
}

/** Coerce CLI strings ("1.2", "true") into the type a key expects. */
export function coerce(key, value) {
  const d = DEFAULTS[key];
  if (typeof d === 'number') return Number(value);
  if (typeof d === 'boolean') return ['1', 'true', 'on', 'yes'].includes(String(value).toLowerCase());
  return value;
}

export class SettingsStore extends EventEmitter {
  constructor(file) {
    super();
    this.file = file;
    this.data = normalize(this.#read());
  }

  #read() {
    try {
      return JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch {
      return null;
    }
  }

  get() {
    return structuredClone(this.data);
  }

  /** Apply a validated patch. Throws on invalid input. Emits 'change' with (settings, changedKeys). */
  update(patch) {
    const { ok, errors } = validatePatch(patch);
    if (!ok) {
      const e = new Error(errors.join('; '));
      e.status = 400;
      throw e;
    }
    patch = { ...patch, ...voiceFor(patch, this.data) }; // each character brings its own voice
    const changed = Object.keys(patch).filter((k) => JSON.stringify(this.data[k]) !== JSON.stringify(patch[k]));
    if (!changed.length) return this.get();
    this.data = normalize({ ...this.data, ...patch });
    this.save();
    this.emit('change', this.get(), changed);
    return this.get();
  }

  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
}
