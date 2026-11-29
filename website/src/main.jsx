import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import App from './App.jsx';
import './site.css';
import { onPlayPressed } from './lib/voice.js';
import { get, set } from './lib/store.js';

onPlayPressed(() => !get().tried && set({ tried: true }));

const root = createRoot(document.getElementById('root'));
flushSync(() => root.render(<App />));

// The design kit's scripts (nav sheet, tabs, hover and press layer, the hero's entrance, the dealt
// moments, the diagram) read the page once it is in the DOM, so they load after the first render.
const load = (src) => {
  const s = document.createElement('script');
  s.type = 'module';
  s.src = src;
  document.body.appendChild(s);
};
['/assets/system.js', '/assets/motion/motion.js', '/assets/layout/layout.js'].forEach(load);

// The diagram library (~90 KB) is only needed in the Privacy section: fetch it when that comes near.
const dg = document.querySelector('[data-diagram]');
if (dg && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    load('/assets/diagrams/mount.js');
  }, { rootMargin: '900px' });
  io.observe(dg);
} else load('/assets/diagrams/mount.js');
