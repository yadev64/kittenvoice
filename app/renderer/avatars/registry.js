// Avatar catalogue. Modules load lazily so only the chosen avatar (and three.js for 3D) is fetched.
export const AVATARS = [
  { id: 'owl', name: 'Owl', tagline: 'Wise night-shift co-pilot' },
  { id: 'kitten', name: 'Kitten', tagline: 'Curious, a little chaotic' },
  { id: 'robot', name: 'Robot', tagline: 'Polished chrome butler' },
  { id: 'orb', name: 'Magic Orb', tagline: 'Pure Jarvis energy' },
  { id: 'dog', name: 'Dog', tagline: 'Loyal pair-programmer' },
  { id: 'buddy', name: 'Buddy', tagline: 'Friendly cartoon face' },
];

export async function loadAvatar(id, style) {
  const known = AVATARS.some((a) => a.id === id) ? id : 'owl';
  const st = style === '2d' ? '2d' : '3d';
  try {
    return (await import(`./${st}/${known}.js`)).default;
  } catch (e) {
    console.error(`avatar ${st}/${known} failed to load`, e);
    if (known !== 'owl' || st !== '2d') return (await import('./2d/owl.js')).default;
    throw e;
  }
}
