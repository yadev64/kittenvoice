import { Tray, Menu, nativeImage, globalShortcut } from 'electron';
import path from 'node:path';
import { APP_ROOT } from './paths.js';
import { trayIconName, isMac } from './platform.js';

/** The menu shared by the tray icon and the widget's right-click. */
export function menuTemplate({ settings, service, actions }) {
  const s = settings.get();
  const speaking = service.queue.active;
  return [
    { label: speaking ? `Speaking: ${speaking.session?.displayName || ''}` : 'KittenVoice — idle', enabled: false },
    { type: 'separator' },
    { label: 'Stop speaking', accelerator: s.stopShortcut, click: () => service.stop() },
    { label: 'Mute', type: 'checkbox', checked: s.muted, click: (i) => settings.update({ muted: i.checked }) },
    { type: 'separator' },
    ...['normal', 'mini', 'micro'].map((m) => ({
      label: { normal: 'Normal widget', mini: 'Mini bubble', micro: 'Micro pet (taskbar)' }[m],
      type: 'radio',
      checked: s.mode === m,
      click: () => actions.setMode(m),
    })),
    { type: 'separator' },
    { label: 'Say hello', click: () => actions.greet(true) },
    { label: 'Settings…', click: () => actions.openUi('settings') },
    { type: 'separator' },
    { label: 'Quit KittenVoice', click: () => actions.quit() },
  ];
}

export function createTray({ settings, service, actions }) {
  const icon = nativeImage.createFromPath(path.join(APP_ROOT, 'assets', trayIconName));
  if (isMac) icon.setTemplateImage(true);
  const tray = new Tray(icon);
  tray.setToolTip('KittenVoice');

  const build = () => {
    const menu = Menu.buildFromTemplate(menuTemplate({ settings, service, actions }));
    tray.setContextMenu(menu);
  };
  build();
  settings.on('change', build);
  service.on('state', () => {
    clearTimeout(build.t);
    build.t = setTimeout(build, 150);
  });
  if (!isMac) tray.on('click', () => actions.openUi('settings'));
  return tray;
}

let registered = null;
export function registerStopShortcut(accelerator, onStop) {
  if (registered) globalShortcut.unregister(registered);
  registered = null;
  try {
    if (accelerator && globalShortcut.register(accelerator, onStop)) registered = accelerator;
  } catch {}
  return !!registered;
}
