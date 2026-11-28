// Install / uninstall the Claude Code hooks and the OpenCode plugin. Idempotent, keeps other hooks,
// backs up every file before changing it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const home = () => process.env.KITTENVOICE_TEST_HOME || os.homedir();
export const claudeSettingsFile = () => path.join(process.env.CLAUDE_CONFIG_DIR || path.join(home(), '.claude'), 'settings.json');
export const opencodeDir = () => path.join(process.env.XDG_CONFIG_HOME && !process.env.KITTENVOICE_TEST_HOME ? process.env.XDG_CONFIG_HOME : path.join(home(), '.config'), 'opencode');
export const opencodePluginFile = () => path.join(opencodeDir(), 'plugins', 'kittenvoice.js');

const OURS = /kittenvoice(\.mjs)?["']?\s+hook\s+claude-/;
const q = (s) => `"${s.replace(/\\/g, '/').replace(/"/g, '\\"')}"`;

export function hookCommand(event, cliPath = path.join(ROOT, 'cli', 'kittenvoice.mjs'), node = process.execPath) {
  return `${q(node)} ${q(cliPath)} hook ${event}`;
}

function backup(file) {
  if (!fs.existsSync(file)) return null;
  const b = `${file}.kittenvoice-backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  fs.copyFileSync(file, b);
  return b;
}

function readJson(file) {
  if (!fs.existsSync(file)) return {};
  const raw = fs.readFileSync(file, 'utf8');
  if (!raw.trim()) return {};
  return JSON.parse(raw); // throws on invalid JSON: never overwrite a file we can't parse
}

function writeJson(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n');
}

/** Remove our hook entries from a Claude settings object (in place). Returns number removed. */
export function stripOurHooks(settings) {
  let n = 0;
  const hooks = settings.hooks;
  if (!hooks || typeof hooks !== 'object') return 0;
  for (const event of Object.keys(hooks)) {
    if (!Array.isArray(hooks[event])) continue;
    hooks[event] = hooks[event]
      .map((group) => {
        if (!Array.isArray(group?.hooks)) return group;
        const kept = group.hooks.filter((h) => !(typeof h?.command === 'string' && OURS.test(h.command)));
        n += group.hooks.length - kept.length;
        return kept.length === group.hooks.length ? group : { ...group, hooks: kept };
      })
      .filter((group) => !Array.isArray(group?.hooks) || group.hooks.length > 0);
    if (!hooks[event].length) delete hooks[event];
  }
  if (!Object.keys(hooks).length) delete settings.hooks;
  return n;
}

export function addOurHooks(settings, cliPath, node) {
  stripOurHooks(settings);
  settings.hooks ||= {};
  const add = (event, cmd, timeout) => {
    settings.hooks[event] ||= [];
    settings.hooks[event].push({ hooks: [{ type: 'command', command: cmd, timeout }] });
  };
  add('Stop', hookCommand('claude-stop', cliPath, node), 10);
  add('UserPromptSubmit', hookCommand('claude-prompt', cliPath, node), 5);
  return settings;
}

export function claudeInstalled() {
  return fs.existsSync(path.dirname(claudeSettingsFile()));
}
export function opencodeInstalled() {
  return fs.existsSync(opencodeDir()) || fs.existsSync(path.join(home(), '.opencode'));
}

export function installClaude({ cliPath, node } = {}) {
  const file = claudeSettingsFile();
  const s = readJson(file);
  const before = JSON.stringify(s);
  addOurHooks(s, cliPath, node);
  if (JSON.stringify(s) === before) return { file, changed: false };
  const b = backup(file);
  writeJson(file, s);
  return { file, changed: true, backup: b };
}

export function uninstallClaude() {
  const file = claudeSettingsFile();
  if (!fs.existsSync(file)) return { file, removed: 0 };
  const s = readJson(file);
  const removed = stripOurHooks(s);
  if (removed) {
    backup(file);
    writeJson(file, s);
  }
  return { file, removed };
}

export function installOpencode({ cliPath = path.join(ROOT, 'cli', 'kittenvoice.mjs'), node = process.execPath } = {}) {
  const src = fs.readFileSync(path.join(ROOT, 'integrations', 'opencode', 'kittenvoice.js'), 'utf8');
  const out = src.replace('__KITTENVOICE_CLI__', cliPath.replace(/\\/g, '/')).replace('__KITTENVOICE_NODE__', node.replace(/\\/g, '/'));
  const file = opencodePluginFile();
  if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === out) return { file, changed: false };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out);
  return { file, changed: true };
}

export function uninstallOpencode() {
  const file = opencodePluginFile();
  const existed = fs.existsSync(file);
  fs.rmSync(file, { force: true });
  return { file, removed: existed };
}

export function installHooks({ claude, opencode, cliPath, node } = {}) {
  const all = claude === undefined && opencode === undefined;
  const res = {};
  if (claude || (all && claudeInstalled())) res.claude = installClaude({ cliPath, node });
  if (opencode || (all && opencodeInstalled())) res.opencode = installOpencode({ cliPath, node });
  return res;
}

export function uninstallHooks() {
  return { claude: uninstallClaude(), opencode: uninstallOpencode() };
}

export function integrationStatus() {
  let claudeHooked = false;
  try {
    claudeHooked = JSON.stringify(readJson(claudeSettingsFile())).match(/hook claude-(stop|prompt)/g)?.length >= 2;
  } catch {}
  return {
    claude: { detected: claudeInstalled(), installed: claudeHooked, file: claudeSettingsFile() },
    opencode: { detected: opencodeInstalled(), installed: fs.existsSync(opencodePluginFile()), file: opencodePluginFile() },
  };
}
