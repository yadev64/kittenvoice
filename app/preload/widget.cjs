const { contextBridge, ipcRenderer } = require('electron');

const IN = ['init', 'settings', 'engine', 'state', 'play', 'chunk', 'eos', 'halt', 'pointer', 'mode', 'lift'];

contextBridge.exposeInMainWorld('kv', {
  on(channel, fn) {
    if (!IN.includes(channel)) throw new Error('unknown channel ' + channel);
    const h = (_e, p) => fn(p);
    ipcRenderer.on(channel, h);
    return () => ipcRenderer.off(channel, h);
  },
  ready: () => ipcRenderer.send('widget:ready'),
  ended: (id) => ipcRenderer.send('widget:ended', id),
  cmd: (name, arg) => ipcRenderer.send('widget:cmd', { name, arg }),
  hitRects: (rects) => ipcRenderer.send('widget:hit-rects', rects),
  dragStart: () => ipcRenderer.send('widget:drag-start'),
  dragEnd: () => ipcRenderer.send('widget:drag-end'),
  lift: (on) => ipcRenderer.send('widget:lift', !!on),
});
