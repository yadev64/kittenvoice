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
for (const src of ['/assets/system.js', '/assets/motion/motion.js', '/assets/layout/layout.js', '/assets/diagrams/mount.js']) {
  const s = document.createElement('script');
  s.type = 'module';
  s.src = src;
  document.body.appendChild(s);
}
