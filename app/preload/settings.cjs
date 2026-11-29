const { contextBridge, ipcRenderer } = require('electron');

const IN = ['settings', 'engine', 'state'];

contextBridge.exposeInMainWorld('kv', {
  on(channel, fn) {
    if (!IN.includes(channel)) throw new Error('unknown channel ' + channel);
    const h = (_e, p) => fn(p);
    ipcRenderer.on(channel, h);
    return () => ipcRenderer.off(channel, h);
  },
  init: () => ipcRenderer.invoke('settings:init'),
  update: (patch) => ipcRenderer.invoke('settings:update', patch),
  test: (opts) => ipcRenderer.invoke('settings:test', opts),
  stop: () => ipcRenderer.invoke('settings:stop'),
  integrations: (op) => ipcRenderer.invoke('settings:integrations', op),
});
