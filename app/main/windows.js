import { BrowserWindow, screen, ipcMain, shell } from 'electron';
import path from 'node:path';
import { APP_ROOT } from './paths.js';
import { floatAbove, isMac } from './platform.js';

export const SIZES = { normal: { width: 380, height: 540 }, mini: { width: 190, height: 210 }, microHeight: 130 };
const PRELOAD = (name) => path.join(APP_ROOT, 'app', 'preload', `${name}.cjs`);
const PAGE = (name) => path.join(APP_ROOT, 'app', 'renderer', name, 'index.html');

/** Keep a rectangle fully on some display's work area. */
export function clampToDisplays(b, displays) {
  const centre = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const d =
    displays.find((d) => centre.x >= d.workArea.x && centre.x < d.workArea.x + d.workArea.width && centre.y >= d.workArea.y && centre.y < d.workArea.y + d.workArea.height) ||
    displays[0];
  const wa = d.workArea;
  return {
    ...b,
    x: Math.round(Math.min(Math.max(b.x, wa.x), wa.x + wa.width - b.width)),
    y: Math.round(Math.min(Math.max(b.y, wa.y), wa.y + wa.height - b.height)),
  };
}

/**
 * The floating widget: one transparent window that changes shape per mode. The main process polls the
 * cursor (works on every OS, unlike forwarded mouse events) to drive gaze/chase and click-through.
 */
export class Widget {
  constructor({ settings, onEvent }) {
    this.settings = settings;
    this.onEvent = onEvent; // (channel, payload) from renderer
    this.hitRects = [];
    this.ignoring = null;
    this.drag = null;
    this.win = null;
  }

  create() {
    const mode = this.settings.get().mode;
    const b = this.boundsFor(mode);
    const win = new BrowserWindow({
      ...b,
      show: false,
      transparent: true,
      frame: false,
      resizable: false,
      movable: true,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      focusable: false,
      skipTaskbar: true,
      hasShadow: false,
      alwaysOnTop: true,
      backgroundColor: '#00000000',
      title: 'KittenVoice',
      roundedCorners: false,
      webPreferences: {
        preload: PRELOAD('widget'),
        contextIsolation: true,
        sandbox: true,
        nodeIntegration: false,
        backgroundThrottling: false,
        spellcheck: false,
      },
    });
    if (isMac) win.setWindowButtonVisibility?.(false);
    floatAbove(win);
    win.loadFile(PAGE('widget'));
    win.once('ready-to-show', () => win.showInactive());
    win.webContents.on('render-process-gone', () => setTimeout(() => win.isDestroyed() || win.reload(), 500));
    this.win = win;
    this.mode = mode;
    this.#wireIpc();
    this.#startPointerLoop();
    screen.on('display-metrics-changed', () => this.applyMode(this.mode));
    screen.on('display-removed', () => this.applyMode(this.mode));
    return win;
  }

  send(channel, payload) {
    if (this.win && !this.win.isDestroyed()) this.win.webContents.send(channel, payload);
  }

  boundsFor(mode) {
    const s = this.settings.get();
    const displays = screen.getAllDisplays();
    if (mode === 'micro') {
      const id = s.windows?.microDisplayId;
      let d = displays.find((d) => d.id === id);
      if (!d && this.win && !this.win.isDestroyed()) d = screen.getDisplayMatching(this.win.getBounds());
      d ||= screen.getPrimaryDisplay();
      const wa = d.workArea;
      // While the pet is held or falling the window covers the whole work area so it can be carried anywhere.
      if (this.lifted) return { x: wa.x, y: wa.y, width: wa.width, height: wa.height, displayId: d.id };
      return { x: wa.x, y: wa.y + wa.height - SIZES.microHeight, width: wa.width, height: SIZES.microHeight, displayId: d.id };
    }
    const size = SIZES[mode];
    const saved = s.windows?.[mode];
    const wa = screen.getPrimaryDisplay().workArea;
    const b = saved ? { x: saved.x, y: saved.y, ...size } : { x: wa.x + wa.width - size.width - 24, y: wa.y + wa.height - size.height - 24, ...size };
    return clampToDisplays(b, displays);
  }

  applyMode(mode) {
    if (!this.win || this.win.isDestroyed()) return;
    if (mode === 'micro' && this.mode !== 'micro') {
      // Remember which display the widget was on: the pet walks there.
      const d = screen.getDisplayMatching(this.win.getBounds());
      this.#saveWindows({ microDisplayId: d.id });
    }
    this.mode = mode;
    this.lifted = false;
    const { displayId, ...b } = this.boundsFor(mode);
    this.win.setBounds(b);
    this.hitRects = [];
    this.send('mode', { mode, width: b.width, height: b.height });
    this.#restartPointerLoop();
  }

  #saveWindows(patch) {
    const w = { ...(this.settings.get().windows || {}), ...patch };
    this.settings.update({ windows: w });
  }

  #wireIpc() {
    ipcMain.on('widget:hit-rects', (e, rects) => {
      if (e.sender !== this.win?.webContents || !Array.isArray(rects)) return;
      this.hitRects = rects.slice(0, 16).filter((r) => r && [r.x, r.y, r.w, r.h].every(Number.isFinite));
    });
    ipcMain.on('widget:drag-start', (e, p) => {
      if (e.sender !== this.win?.webContents || this.mode === 'micro') return;
      const c = screen.getCursorScreenPoint();
      const b = this.win.getBounds();
      this.drag = { dx: c.x - b.x, dy: c.y - b.y, moved: false };
    });
    ipcMain.on('widget:drag-end', (e) => {
      if (e.sender !== this.win?.webContents || !this.drag) return;
      const moved = this.drag.moved;
      this.drag = null;
      if (moved) {
        const b = clampToDisplays(this.win.getBounds(), screen.getAllDisplays());
        this.win.setBounds(b);
        this.#saveWindows({ [this.mode]: { x: b.x, y: b.y } });
      }
    });
    ipcMain.on('widget:lift', (e, on) => {
      if (e.sender !== this.win?.webContents || this.mode !== 'micro' || this.lifted === !!on) return;
      this.lifted = !!on;
      const { displayId, ...b } = this.boundsFor('micro');
      this.win.setBounds(b);
      this.send('lift', { lifted: this.lifted, width: b.width, height: b.height });
    });
    for (const ch of ['ended', 'cmd', 'ready']) {
      ipcMain.on(`widget:${ch}`, (e, payload) => {
        if (e.sender === this.win?.webContents) this.onEvent(ch, payload);
      });
    }
  }

  #restartPointerLoop() {
    clearInterval(this.timer);
    this.#startPointerLoop();
  }

  #startPointerLoop() {
    const hz = this.mode === 'micro' ? 30 : 15;
    let last = '';
    this.timer = setInterval(() => {
      const win = this.win;
      if (!win || win.isDestroyed() || !win.isVisible()) return;
      const c = screen.getCursorScreenPoint();
      const b = win.getBounds();
      if (this.drag) {
        const nx = c.x - this.drag.dx;
        const ny = c.y - this.drag.dy;
        if (nx !== b.x || ny !== b.y) {
          this.drag.moved = true;
          win.setPosition(Math.round(nx), Math.round(ny));
        }
        this.#setIgnore(false);
        return;
      }
      const x = c.x - b.x;
      const y = c.y - b.y;
      const inside = x >= 0 && y >= 0 && x < b.width && y < b.height;
      const hit = inside && this.hitRects.some((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
      this.#setIgnore(!hit);
      const key = `${x},${y}`;
      if (key !== last) {
        last = key;
        const d = screen.getDisplayNearestPoint(c);
        this.send('pointer', { x, y, inside, hit, sx: c.x, sy: c.y, dw: d.bounds.width, dh: d.bounds.height });
      }
    }, 1000 / hz);
  }

  #setIgnore(ignore) {
    if (this.ignoring === ignore) return;
    this.ignoring = ignore;
    // `forward` lets macOS/Windows keep delivering hover events; Linux ignores it, which is fine
    // because gaze and chase use the polled cursor above.
    this.win.setIgnoreMouseEvents(ignore, { forward: true });
  }

  destroy() {
    clearInterval(this.timer);
    if (this.win && !this.win.isDestroyed()) this.win.destroy();
  }
}

let settingsWin = null;
export function openSettingsWindow() {
  if (settingsWin && !settingsWin.isDestroyed()) {
    settingsWin.show();
    settingsWin.focus();
    return settingsWin;
  }
  settingsWin = new BrowserWindow({
    width: 980,
    height: 700,
    minWidth: 820,
    minHeight: 560,
    title: 'KittenVoice Settings',
    backgroundColor: '#070b12',
    show: false,
    autoHideMenuBar: true,
    titleBarStyle: isMac ? 'hiddenInset' : 'default',
    webPreferences: { preload: PRELOAD('settings'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  // External links (GitHub, licences) open in the user's browser, never inside the app window.
  const external = (url) => /^https:\/\//.test(url) && shell.openExternal(url);
  settingsWin.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) {
      e.preventDefault();
      external(url);
    }
  });
  settingsWin.webContents.setWindowOpenHandler(({ url }) => {
    external(url);
    return { action: 'deny' };
  });
  settingsWin.loadFile(PAGE('settings'));
  settingsWin.once('ready-to-show', () => settingsWin.show());
  settingsWin.on('closed', () => (settingsWin = null));
  return settingsWin;
}

export function settingsWindow() {
  return settingsWin && !settingsWin.isDestroyed() ? settingsWin : null;
}
