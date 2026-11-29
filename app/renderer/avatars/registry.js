// Avatar catalogue. `name` is the character's own name (Saffi); `kind` is what it is (Kitten).
// Names were checked against existing characters, mascots and apps to avoid trademark clashes.
// Modules load lazily so only the chosen avatar (and three.js for 3D) is fetched.
// `theme` drives the widget and settings backgrounds: a soft gradient per character, or the Jarvis HUD (orb only).
//   bg: [top, bottom] gradient · ink: main text · sub: secondary text · accent: buttons/level ring · panel: card tint
export const AVATARS = [
  {
    id: 'kitten',
    name: 'Saffi',
    kind: 'Kitten',
    tagline: 'Curious, a little chaotic',
    theme: { bg: ['#ffe3c4', '#ffb3c2'], ink: '#4a2532', sub: '#8a5563', accent: '#ff6f8e', panel: 'rgba(255,255,255,0.5)', line: 'rgba(122,56,74,0.16)' },
  },
  {
    id: 'owl',
    name: 'Hoshi',
    kind: 'Owl',
    tagline: 'Wise night-shift co-pilot',
    theme: { bg: ['#2c2a5a', '#7b5fae'], ink: '#f6f0ff', sub: '#cfc2ec', accent: '#ffc857', panel: 'rgba(255,255,255,0.1)', line: 'rgba(255,255,255,0.16)' },
  },
  {
    id: 'dog',
    name: 'Pumi',
    kind: 'Dog',
    tagline: 'Loyal pair-programmer',
    theme: { bg: ['#bfe7ff', '#fff1c7'], ink: '#203547', sub: '#55707f', accent: '#ff8a3d', panel: 'rgba(255,255,255,0.55)', line: 'rgba(32,53,71,0.14)' },
  },
  {
    id: 'buddy',
    name: 'Tavi',
    kind: 'Buddy',
    tagline: 'Friendly anime sidekick',
    theme: { bg: ['#cdd8ff', '#f7d3f1'], ink: '#2b2c4d', sub: '#61638a', accent: '#7b6cff', panel: 'rgba(255,255,255,0.5)', line: 'rgba(43,44,77,0.14)' },
  },
  {
    id: 'robot',
    name: 'Chromwell',
    kind: 'Robot',
    tagline: 'Polished chrome butler',
    theme: { bg: ['#2a3442', '#5b6b80'], ink: '#eef5fb', sub: '#b9c7d6', accent: '#38e1ff', panel: 'rgba(255,255,255,0.08)', line: 'rgba(255,255,255,0.14)' },
  },
  {
    id: 'orb',
    name: 'Aurel',
    kind: 'Magic Orb',
    tagline: 'Pure Jarvis energy',
    theme: { hud: true, bg: ['#0d1828', '#060b14'], ink: '#dff6ff', sub: 'rgba(223,246,255,0.55)', accent: '#38e1ff', panel: 'rgba(255,255,255,0.03)', line: 'rgba(56,225,255,0.28)' },
  },
];

export function themeOf(id) {
  return (AVATARS.find((a) => a.id === id) || AVATARS[0]).theme;
}

export async function loadAvatar(id, style) {
  const known = AVATARS.some((a) => a.id === id) ? id : 'kitten';
  const st = style === '2d' ? '2d' : '3d';
  try {
    return (await import(`./${st}/${known}.js`)).default;
  } catch (e) {
    console.error(`avatar ${st}/${known} failed to load`, e);
    if (known !== 'kitten' || st !== '2d') return (await import('./2d/kitten.js')).default;
    throw e;
  }
}
