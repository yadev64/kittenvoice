// The six characters side by side as one picture: each drawn once by its own 2D code, then set on one canvas.
import { useEffect, useRef, useState } from 'react';
import { AVATARS, snapshot, useNear } from '../lib/avatar.js';

const W = 180;
const H = 200;

async function compose(cols) {
  const urls = await Promise.all(AVATARS.map((a) => snapshot(a.id, '2d', 'full', W, H)));
  const imgs = await Promise.all(
    urls.map(
      (u) =>
        new Promise((ok) => {
          const i = new Image();
          i.onload = () => ok(i);
          i.onerror = () => ok(null);
          i.src = u;
        }),
    ),
  );
  const rows = Math.ceil(imgs.length / cols);
  const c = document.createElement('canvas');
  const s = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  c.width = cols * W * s;
  c.height = rows * H * s;
  const ctx = c.getContext('2d');
  imgs.forEach((img, n) => img && ctx.drawImage(img, (n % cols) * W * s, Math.floor(n / cols) * H * s, W * s, H * s));
  return c.toDataURL('image/png');
}

export default function Lineup({ cols = 3, className = '' }) {
  const [src, setSrc] = useState('');
  const ref = useRef(null);
  const near = useNear(ref);
  useEffect(() => {
    if (!near) return;
    let dead = false;
    compose(cols).then((u) => !dead && setSrc(u));
    return () => {
      dead = true;
    };
  }, [near, cols]);
  return src ? (
    <img ref={ref} loading="lazy" className={className} decoding="async" src={src} width={cols * W} height={Math.ceil(AVATARS.length / cols) * H} alt="The six characters side by side: Saffi the Kitten, Hoshi the Owl, Pumi the Dog, Tavi the Buddy, Chromwell the Robot and Aurel the Magic Orb" />
  ) : (
    <span ref={ref} className={className} aria-hidden="true" />
  );
}
