import path from 'node:path';

export const AGENT_NAMES = { 'claude-code': 'Claude Code', opencode: 'OpenCode', cli: 'CLI', other: 'Agent', app: 'KittenVoice' };
const MAX_IDLE_MS = 6 * 60 * 60 * 1000;

export function hashHue(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 360;
}

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export class SessionRegistry {
  constructor(now = () => Date.now()) {
    this.now = now;
    this.map = new Map();
  }

  /** Register or refresh a session from a request's `session` object. Returns the stored session. */
  touch(input = {}) {
    const agent = input.agent in AGENT_NAMES ? input.agent : input.agent ? 'other' : 'cli';
    const id = clean(input.id, 128) || (agent === 'cli' ? clean(input.label, 60) || 'cli' : 'default');
    const key = `${agent}:${id}`;
    const cwd = input.cwd ? clean(input.cwd, 1024) : undefined;
    const label = clean(input.label, 60) || (cwd ? path.basename(cwd.replace(/[\\/]+$/, '')) : '') || (agent === 'cli' && id !== 'cli' ? id : AGENT_NAMES[agent]);
    const prev = this.map.get(key);
    const s = {
      key,
      id,
      agent,
      label,
      cwd: cwd ?? prev?.cwd,
      color: `hsl(${hashHue(key)} 85% 62%)`,
      hue: hashHue(key),
      lastActive: this.now(),
    };
    this.map.set(key, s);
    this.prune();
    return this.view(s);
  }

  prune() {
    const cutoff = this.now() - MAX_IDLE_MS;
    for (const [k, s] of this.map) if (s.lastActive < cutoff) this.map.delete(k);
  }

  /** Session with its display name, disambiguated when two live sessions share agent+label. */
  view(s) {
    const twins = [...this.map.values()].filter((o) => o.agent === s.agent && o.label === s.label);
    const agentName = AGENT_NAMES[s.agent];
    const base = s.agent === 'cli' || s.agent === 'app' ? s.label : `${agentName} · ${s.label}`;
    const displayName = twins.length > 1 ? `${base} #${s.id.replace(/[^a-z0-9]/gi, '').slice(-4)}` : base;
    return { ...s, agentName, displayName };
  }

  get(key) {
    const s = this.map.get(key);
    return s ? this.view(s) : null;
  }

  /** Find by raw id (any agent) — used by stop requests that only know the agent's session id. */
  findById(id) {
    return [...this.map.values()].filter((s) => s.id === id || s.key === id).map((s) => this.view(s));
  }

  list() {
    return [...this.map.values()].sort((a, b) => b.lastActive - a.lastActive).map((s) => this.view(s));
  }
}
