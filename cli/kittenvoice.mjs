#!/usr/bin/env node
// kittenvoice — talk to the KittenVoice companion. See specs/001-floating-voice-companion/contracts/cli.md
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { request, health, ensureApp, launchApp, detachedCli, runtime, port, HOME, APP_ROOT, electronBinary } from './client.mjs';
import { lastReply, sessionFromHook } from './claude.mjs';
import { installHooks, uninstallHooks, integrationStatus } from './install-hooks.mjs';

const HELP = `kittenvoice — a floating voice companion for your coding agents

Usage:
  kittenvoice say [--session NAME] [--agent A] [--raw] [--voice V] [--speed N] [TEXT...]   (or pipe text)
  kittenvoice stop [--session ID]
  kittenvoice status [--json]
  kittenvoice start | quit | settings
  kittenvoice mode normal|mini|micro
  kittenvoice mute | unmute
  kittenvoice set KEY VALUE          e.g. set voice Serena · set avatar kitten · set style 2d
  kittenvoice install-hooks [--claude] [--opencode]
  kittenvoice uninstall-hooks
  kittenvoice doctor
`;

function parse(argv) {
  const flags = {};
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') {
      rest.push(...argv.slice(i + 1));
      break;
    }
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) flags[k] = v;
      else if (['raw', 'json', 'claude', 'opencode', 'wait', 'quiet'].includes(k)) flags[k] = true;
      else flags[k] = argv[++i];
    } else rest.push(a);
  }
  return { flags, rest };
}

const readStdin = () =>
  new Promise((resolve) => {
    if (process.stdin.isTTY) return resolve('');
    let s = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (s += c));
    process.stdin.on('end', () => resolve(s));
    process.stdin.on('error', () => resolve(s));
  });

const die = (msg, code = 1) => {
  console.error(msg);
  process.exit(code);
};

async function needApp() {
  if (!(await ensureApp())) die('KittenVoice is not running and could not be started. Try `kittenvoice doctor`.', 2);
}

async function post(route, body) {
  const r = await request('POST', route, body, { timeout: 5000 });
  if (r.status >= 400) die(r.body?.error || `request failed (${r.status})`);
  return r.body;
}

// ── hooks: always exit 0, print nothing, return fast ───────────────────────
async function hook(kind) {
  const raw = await readStdin();
  let input = {};
  try {
    input = JSON.parse(raw || '{}');
  } catch {}
  if (kind === 'claude-prompt') {
    try {
      await request('POST', '/v1/stop', { sessionId: String(input.session_id || '') }, { timeout: 300 });
    } catch {}
    return;
  }
  if (kind === 'claude-stop') {
    if (input.stop_hook_active) return;
    const text = input.transcript_path ? await lastReply(input.transcript_path) : '';
    if (!text.trim()) return;
    const session = sessionFromHook(input);
    try {
      const r = await request('POST', '/v1/say', { text, session }, { timeout: 300 });
      if (r.status < 400) return;
    } catch {}
    // App not running (or slow): deliver from a detached process that starts it.
    detachedCli(['say', '--wait', '--agent', 'claude-code', '--session-id', session.id, '--cwd', session.cwd], text);
  }
}

async function main() {
  const [cmd = 'help', ...argv] = process.argv.slice(2);
  const { flags, rest } = parse(argv);

  switch (cmd) {
    case 'hook':
      try {
        await hook(rest[0]);
      } catch {}
      return;

    case 'say': {
      let text = rest.join(' ');
      if (!text) text = await readStdin();
      if (!text.trim()) die('nothing to say');
      await needApp();
      const agent = flags.agent || 'cli';
      const session = { agent, id: flags['session-id'] || flags.session || (agent === 'cli' ? 'cli' : 'default'), label: flags.session, cwd: flags.cwd };
      const body = { text, session, raw: !!flags.raw };
      if (flags.voice) body.voice = flags.voice;
      if (flags.speed) body.speed = Number(flags.speed);
      const r = await post('/v1/say', body);
      if (!flags.quiet && process.stdout.isTTY) console.log(r.skipped ? `(skipped: ${r.reason})` : `🗣  ${r.session}: ${r.text}`);
      return;
    }

    case 'stop':
      if (!(await health())) return;
      await post('/v1/stop', flags.session ? { sessionId: flags.session } : {});
      return;

    case 'status': {
      const h = await health();
      const st = { running: !!h, port: port(), home: HOME, ...(h || {}), integrations: integrationStatus() };
      if (flags.json) return console.log(JSON.stringify(st, null, 2));
      if (!h) {
        console.log('KittenVoice: not running (starts automatically when an agent speaks).');
      } else {
        console.log(`KittenVoice ${h.version} on 127.0.0.1:${st.port} — mode ${h.mode}${h.muted ? ', muted' : ''}`);
        console.log(`Engine: ${h.engine.state}${h.engine.model ? ` (${h.engine.model})` : ''}${h.engine.error ? ` — ${h.engine.error}` : ''}`);
        console.log(h.speaking ? `Speaking: ${h.speaking.session?.displayName}: "${h.speaking.text}"` : 'Idle', h.queued ? `(${h.queued} queued)` : '');
      }
      console.log(`Claude Code hooks: ${st.integrations.claude.installed ? 'installed' : 'not installed'} · OpenCode plugin: ${st.integrations.opencode.installed ? 'installed' : 'not installed'}`);
      return;
    }

    case 'start':
      if (await health()) return console.log('KittenVoice is already running.');
      if (!electronBinary()) die('Electron is missing. Run the installer (scripts/install.sh or scripts/install.ps1).', 2);
      if (!(await ensureApp(90000))) die('Started, but the app did not answer. See ~/.kittenvoice/logs/.', 2);
      return console.log('KittenVoice is running.');

    case 'quit':
      if (await health()) await post('/v1/quit', {});
      return;

    case 'settings':
      await needApp();
      await post('/v1/ui', { open: 'settings' });
      return;

    case 'mode':
      if (!['normal', 'mini', 'micro'].includes(rest[0])) die('usage: kittenvoice mode normal|mini|micro');
      await needApp();
      await post('/v1/mode', { mode: rest[0] });
      return;

    case 'mute':
    case 'unmute':
      await needApp();
      await post('/v1/mute', { muted: cmd === 'mute' });
      return;

    case 'set': {
      const [key, ...vals] = rest;
      if (!key || !vals.length) die('usage: kittenvoice set KEY VALUE');
      const { coerce } = await import('../app/main/settings.js');
      const value = coerce(key, vals.join(' '));
      if (await health()) {
        const r = await post('/v1/settings', { [key]: value });
        return console.log(`${key} = ${JSON.stringify(r.settings[key])}`);
      }
      // App not running: edit the file directly (validated the same way).
      const { SettingsStore } = await import('../app/main/settings.js');
      const store = new SettingsStore(path.join(HOME, 'settings.json'));
      try {
        store.update({ [key]: value });
      } catch (e) {
        die(e.message);
      }
      return console.log(`${key} = ${JSON.stringify(store.get()[key])}`);
    }

    case 'install-hooks': {
      const opts = { cliPath: path.join(APP_ROOT, 'cli', 'kittenvoice.mjs') };
      if (flags.claude || flags.opencode) Object.assign(opts, { claude: !!flags.claude, opencode: !!flags.opencode });
      const r = installHooks(opts);
      if (r.claude) console.log(`Claude Code: ${r.claude.changed ? 'hooks installed' : 'already installed'} (${r.claude.file})${r.claude.backup ? `\n  backup: ${r.claude.backup}` : ''}`);
      if (r.opencode) console.log(`OpenCode: ${r.opencode.changed ? 'plugin installed' : 'already installed'} (${r.opencode.file})`);
      if (!r.claude && !r.opencode) console.log('No Claude Code or OpenCode config found. Use --claude or --opencode to install anyway.');
      return;
    }

    case 'uninstall-hooks': {
      const r = uninstallHooks();
      console.log(`Claude Code: removed ${r.claude.removed} hook(s). OpenCode: ${r.opencode.removed ? 'plugin removed' : 'nothing to remove'}.`);
      return;
    }

    case 'doctor':
      return doctor();

    case 'help':
    case '--help':
    case '-h':
      return console.log(HELP);

    default:
      die(`unknown command: ${cmd}\n\n${HELP}`);
  }
}

async function doctor() {
  const ok = (b) => (b ? '✔' : '✘');
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  console.log(`${ok(nodeMajor >= 18)} Node ${process.versions.node}`);
  const el = electronBinary();
  console.log(`${ok(!!el)} Electron ${el ? 'installed' : 'missing — run npm install in ' + APP_ROOT}`);
  let uv = '';
  for (const c of ['uv', path.join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'uv.exe' : 'uv')]) {
    try {
      uv = execFileSync(c, ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      break;
    } catch {}
  }
  console.log(`${ok(!!uv)} uv ${uv || 'missing'}`);
  const py = process.platform === 'win32' ? path.join(APP_ROOT, 'engine', '.venv', 'Scripts', 'python.exe') : path.join(APP_ROOT, 'engine', '.venv', 'bin', 'python');
  console.log(`${ok(fs.existsSync(py))} Speech engine environment ${fs.existsSync(py) ? '' : '— run: uv sync --project engine'}`);
  const hf = path.join(process.env.HF_HOME || path.join(os.homedir(), '.cache', 'huggingface'), 'hub');
  const models = fs.existsSync(hf) ? fs.readdirSync(hf).filter((d) => d.startsWith('models--KittenML')).map((d) => d.replace('models--', '').replace('--', '/')) : [];
  console.log(`${ok(models.length)} Downloaded models: ${models.join(', ') || 'none yet (downloads on first start)'}`);
  const h = await health();
  console.log(`${ok(!!h)} App ${h ? `running on port ${port()} (engine ${h.engine.state})` : 'not running'}`);
  const st = integrationStatus();
  console.log(`${ok(st.claude.installed || !st.claude.detected)} Claude Code: ${st.claude.detected ? (st.claude.installed ? 'hooks installed' : 'detected, hooks NOT installed — run: kittenvoice install-hooks') : 'not detected'}`);
  console.log(`${ok(st.opencode.installed || !st.opencode.detected)} OpenCode: ${st.opencode.detected ? (st.opencode.installed ? 'plugin installed' : 'detected, plugin NOT installed — run: kittenvoice install-hooks') : 'not detected'}`);
  const rt = runtime();
  if (rt) console.log(`  runtime: pid ${rt.pid}, started ${rt.startedAt}`);
  console.log(`  logs: ${path.join(HOME, 'logs')}`);
}

main().catch((e) => {
  if (process.argv[2] === 'hook') process.exit(0);
  die(e.message || String(e), 2);
});
