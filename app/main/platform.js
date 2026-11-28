// Everything that differs between macOS, Windows and Linux lives here.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const isMac = process.platform === 'darwin';
export const isWin = process.platform === 'win32';
export const isLinux = process.platform === 'linux';

/** Call before app 'ready'. Native Wayland forbids window positioning and global cursor reads. */
export function earlySwitches(app) {
  if (isLinux && process.env.KITTENVOICE_WAYLAND !== '1') {
    app.commandLine.appendSwitch('ozone-platform', 'x11');
  }
  // Transparent windows on some Linux GPUs need this to avoid black backgrounds.
  if (isLinux) app.commandLine.appendSwitch('enable-transparent-visuals');
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  // Keep the footprint small: no pre-spawned spare renderer, smaller JS heaps, fewer background services.
  app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,MediaRouter,DialMediaRouteProvider,AutofillServerCommunication,OptimizationHints,Translate');
  app.commandLine.appendSwitch('js-flags', '--max-old-space-size=128 --optimize-for-size');
  app.commandLine.appendSwitch('disable-http-cache');
}

/** Keep the widget above everything, including full-screen apps where the OS allows it. */
export function floatAbove(win) {
  if (isMac) {
    win.setAlwaysOnTop(true, 'screen-saver');
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
  } else if (isWin) {
    win.setAlwaysOnTop(true, 'screen-saver');
  } else {
    win.setAlwaysOnTop(true);
    win.setVisibleOnAllWorkspaces?.(true);
  }
}

export function setLaunchAtLogin(app, enabled, execPath, args) {
  if (!isLinux) {
    app.setLoginItemSettings({ openAtLogin: enabled, path: execPath, args });
    return;
  }
  const dir = path.join(os.homedir(), '.config', 'autostart');
  const file = path.join(dir, 'kittenvoice.desktop');
  if (!enabled) return fs.rmSync(file, { force: true });
  fs.mkdirSync(dir, { recursive: true });
  const quote = (s) => (/\s/.test(s) ? `"${s}"` : s);
  fs.writeFileSync(
    file,
    `[Desktop Entry]\nType=Application\nName=KittenVoice\nComment=Voice companion for coding agents\nExec=${[execPath, ...args].map(quote).join(' ')}\nX-GNOME-Autostart-enabled=true\n`,
  );
}

export const trayIconName = isMac ? 'trayTemplate.png' : 'tray.png';
