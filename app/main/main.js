import { app, ipcMain, nativeImage, globalShortcut, Menu } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { HOME, SETTINGS_FILE, RUNTIME_FILE, LOG_DIR, ENGINE_DIR, APP_ROOT, DEFAULT_PORT } from './paths.js';
import { SettingsStore } from './settings.js';
import { SessionRegistry } from './sessions.js';
import { SpeechQueue } from './speech-queue.js';
import { Engine } from './engine.js';
import { SpeechService } from './service.js';
import { createServer, writeRuntime, clearRuntime } from './server.js';
import { Widget, openSettingsWindow, settingsWindow } from './windows.js';
import { createTray, registerStopShortcut, menuTemplate } from './tray.js';
import { earlySwitches, setLaunchAtLogin, isMac } from './platform.js';
import { integrationStatus, installHooks, uninstallHooks } from '../../cli/install-hooks.mjs';
import { CHARACTER_VOICES } from '../shared/characters.js';

async function anotherInstanceRunning() {
  try {
    const rt = JSON.parse(fs.readFileSync(RUNTIME_FILE, 'utf8'));
    if (!rt.pid || rt.pid === process.pid) return false;
    const res = await fetch(`http://127.0.0.1:${rt.port}/v1/health`, { signal: AbortSignal.timeout(800) });
    return (await res.json()).name === 'kittenvoice';
  } catch {
    return false;
  }
}

const VERSION = JSON.parse(fs.readFileSync(path.join(APP_ROOT, 'package.json'), 'utf8')).version;

earlySwitches(app);
app.setName('KittenVoice');
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

fs.mkdirSync(LOG_DIR, { recursive: true });
const logStream = fs.createWriteStream(path.join(LOG_DIR, 'kittenvoice.log'), { flags: 'a' });
const log = (...a) => {
  const line = `[${new Date().toISOString()}] ${a.join(' ')}\n`;
  logStream.write(line);
  if (process.env.KITTENVOICE_DEBUG) process.stderr.write(line);
};

const settings = new SettingsStore(SETTINGS_FILE);
const sessions = new SessionRegistry();
const queue = new SpeechQueue();
const engine = new Engine({ engineDir: ENGINE_DIR, log: (s) => log('[engine]', s) });
const service = new SpeechService({ settings, sessions, queue, engine });
let widget, tray, api;
let greeted = false;

const APP_SESSION = { id: 'kittenvoice', agent: 'app', label: 'KittenVoice' };

function greeting() {
  const h = new Date().getHours();
  const part = h < 5 ? 'You are up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const lines = ['All systems online.', 'Voice systems are online and ready.', 'I am online and listening for your agents.', 'Systems nominal. Standing by.'];
  return `${part}. ${lines[Math.floor(Math.random() * lines.length)]}`;
}

const actions = {
  setMode(mode) {
    if (settings.get().mode !== mode) settings.update({ mode });
    else widget?.applyMode(mode);
  },
  openUi(what) {
    if (what === 'settings') openSettingsWindow();
  },
  greet(force) {
    if (!force && (greeted || !settings.get().greeting)) return;
    greeted = true;
    service.say({ text: greeting(), raw: true, session: APP_SESSION });
  },
  quit() {
    app.quit();
  },
};

/** Messages from the widget renderer. */
function onWidgetEvent(ch, p) {
  if (ch === 'ended' && typeof p === 'string') service.playbackEnded(p);
  if (ch === 'ready') widget.send('init', initPayload());
  if (ch === 'cmd' && p && typeof p === 'object') {
    if (p.name === 'stop') service.stop();
    if (p.name === 'mute') settings.update({ muted: !settings.get().muted });
    if (p.name === 'mode' && ['normal', 'mini', 'micro'].includes(p.arg)) actions.setMode(p.arg);
    if (p.name === 'settings') actions.openUi('settings');
    if (p.name === 'quit') actions.quit();
    if (p.name === 'menu') Menu.buildFromTemplate(menuTemplate({ settings, service, actions })).popup({ window: widget.win });
  }
}

function initPayload() {
  return { settings: settings.get(), engine: engine.state, state: service.state(), platform: process.platform, version: VERSION };
}

function broadcast(ch, payload) {
  widget?.send(ch, payload);
  settingsWindow()?.webContents.send(ch, payload);
}

// ── settings-window IPC ──────────────────────────────────────────────────
function wireSettingsIpc() {
  const fromSettings = (e) => e.sender === settingsWindow()?.webContents;
  ipcMain.handle('settings:init', (e) => (fromSettings(e) ? { ...initPayload(), integrations: integrationStatus() } : null));
  ipcMain.handle('settings:update', (e, patch) => {
    if (!fromSettings(e)) return null;
    try {
      return { ok: true, settings: settings.update(patch) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });
  ipcMain.handle('settings:test', (e, { text, voice, speed, language } = {}) => {
    if (!fromSettings(e)) return null;
    return service.say({ text: String(text || 'Hello. This is how I will sound.').slice(0, 600), raw: true, voice, speed, language, session: { id: 'settings', agent: 'app', label: 'Voice test' } }).body;
  });
  ipcMain.handle('settings:stop', (e) => fromSettings(e) && service.stop());
  ipcMain.handle('settings:integrations', (e, op) => {
    if (!fromSettings(e)) return null;
    try {
      if (op === 'install') installHooks({ cliPath: path.join(APP_ROOT, 'cli', 'kittenvoice.mjs') });
      if (op === 'uninstall') uninstallHooks();
    } catch (err) {
      return { error: err.message, ...integrationStatus() };
    }
    return integrationStatus();
  });
}

// ── wiring ───────────────────────────────────────────────────────────────
service.on('play', (p) => widget?.send('play', p));
service.on('chunk', (p) => widget?.send('chunk', p));
service.on('eos', (p) => widget?.send('eos', p));
service.on('halt', (p) => widget?.send('halt', p));
service.on('state', () => {
  clearTimeout(service._t);
  service._t = setTimeout(() => broadcast('state', service.state()), 30);
});
engine.on('state', (s) => {
  broadcast('engine', s);
  if (s.state === 'ready') actions.greet(false);
});
engine.on('load_error', (model, err) => log('model load failed', model, err));

settings.on('change', (s, keys) => {
  broadcast('settings', s);
  if (keys.includes('mode')) widget?.applyMode(s.mode);
  if (keys.includes('avatar') && CHARACTER_VOICES[s.avatar]) {
    // Introduce the new character in its own voice (replaces any previous intro still playing).
    service.say({ text: CHARACTER_VOICES[s.avatar].intro, raw: true, session: { id: 'character', agent: 'app', label: 'KittenVoice' } });
  }
  if (keys.includes('model')) engine.loadModel(s.model);
  if (keys.includes('stopShortcut')) registerStopShortcut(s.stopShortcut, () => service.stop());
  if (keys.includes('launchAtLogin')) applyLoginItem(s.launchAtLogin);
});

function applyLoginItem(enabled) {
  try {
    setLaunchAtLogin(app, enabled, process.execPath, [APP_ROOT]);
  } catch (e) {
    log('launch-at-login failed', e.message);
  }
}

app.on('second-instance', (_e, argv) => argv.includes('--settings') && openSettingsWindow());
app.on('window-all-closed', (e) => e.preventDefault?.()); // keep running in the tray
app.on('before-quit', async () => {
  engine.stop();
  clearRuntime(RUNTIME_FILE, process.pid);
  globalShortcut.unregisterAll();
});

app.whenReady().then(async () => {
  if (isMac) {
    app.dock?.hide(); // a floating companion, not a dock app
    app.dock?.setIcon?.(nativeImage.createFromPath(path.join(APP_ROOT, 'assets', 'icon.png')));
  }
  fs.mkdirSync(HOME, { recursive: true });
  // Backstop for the single-instance lock: if another KittenVoice already answers, leave it in charge.
  if (await anotherInstanceRunning()) {
    log('another KittenVoice is already running; exiting');
    app.exit(0);
    return;
  }
  api = createServer({ service, actions, version: VERSION });
  const port = await api.listen(Number(process.env.KITTENVOICE_PORT) || DEFAULT_PORT);
  writeRuntime(RUNTIME_FILE, { port, pid: process.pid, version: VERSION, startedAt: new Date().toISOString(), appRoot: APP_ROOT });
  log(`KittenVoice ${VERSION} listening on 127.0.0.1:${port}`);

  wireSettingsIpc();
  widget = new Widget({ settings, onEvent: onWidgetEvent });
  widget.create();
  tray = createTray({ settings, service, actions });
  registerStopShortcut(settings.get().stopShortcut, () => service.stop());
  engine.start(settings.get().model);

  // Release the speech engine's memory after a quiet spell; the next utterance wakes it (constitution VI).
  let lastVoice = Date.now();
  queue.on('start', () => (lastVoice = Date.now()));
  queue.on('change', () => queue.active && (lastVoice = Date.now()));
  setInterval(() => {
    const mins = settings.get().engineIdleMinutes;
    if (mins > 0 && engine.awake && !queue.active && Date.now() - lastVoice > mins * 60000) {
      log(`engine idle for ${mins} min — releasing it`);
      engine.sleep();
    }
  }, 30000).unref();
  if (process.argv.includes('--settings')) openSettingsWindow();
});
