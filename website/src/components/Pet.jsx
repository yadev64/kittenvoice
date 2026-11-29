// Micro mode on the page itself: the pet lives on the bottom edge of the window, driven by the app's
// own pet brain (src/kv/pet-brain.js): it wanders, chases a nearby pointer and pounces, can be picked up
// and thrown, falls with gravity and bounces, and stops to talk when its character speaks.
import { useEffect, useRef, useState } from 'react';
import { createPet, stepPet } from '../kv/pet-brain.js';
import { byId, pointer, react, reducedMotion, useLiveAvatar } from '../lib/avatar.js';
import { chime, speakingId } from '../lib/voice.js';
import { dropPet, get, set, useStore } from '../lib/store.js';
import { themeStyle, useCaption } from './Widget.jsx';

const SIZE = 64;

/** The page's side gutter (outside the content's .wrap): the pet rests there, so it never sits on content. */
function gutter() {
  const w = document.querySelector('main > section .wrap');
  const L = w ? w.getBoundingClientRect().left : 48;
  return { L, left: Math.max(SIZE / 2, L / 2), right: Math.min(innerWidth - SIZE / 2, innerWidth - L / 2) };
}

function useWide() {
  const q = '(min-width: 640px) and (pointer: fine)';
  const [wide, setWide] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches);
  useEffect(() => {
    const m = matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

function PetBody({ id, style, drops }) {
  const el = useRef(null);
  const box = useRef(null);
  const dust = useRef(null);
  const sim = useRef(null);
  const grab = useRef(null);
  const clicked = useRef(false);
  const fx = useRef({ swing: 0, squash: 1 });
  const { text, speaking } = useCaption(id);
  const reduce = reducedMotion();

  // a new pet each drop: it falls from the middle of the window onto the bottom edge
  if (!sim.current || sim.current.drops !== drops) {
    const p = createPet({ width: innerWidth, size: SIZE });
    if (reduce) {
      p.x = gutter().right;
      p.mode = 'sit';
      p.timer = 1e9;
    } else {
      p.mode = 'fall';
      p.y = Math.round(innerHeight * 0.5);
      p.vx = (Math.random() < 0.5 ? -1 : 1) * 90;
      p.vy = 0;
    }
    sim.current = { pet: p, drops };
  }

  const place = (now) => {
    const pet = sim.current.pet;
    const f = fx.current;
    const held = pet.mode === 'held';
    const target = held ? Math.max(-35, Math.min(35, -pet.vx * 0.035)) + Math.sin(now / 70) * 4 : 0;
    f.swing += (target - f.swing) * 0.2;
    const stretch = pet.mode === 'fall' ? Math.min(0.14, Math.abs(pet.vy) / 5000) : 0;
    f.squash += (1 - f.squash) * 0.15;
    const sy = (1 + stretch) * f.squash;
    const sx = 1 / Math.sqrt(sy);
    if (el.current) {
      el.current.style.transformOrigin = held ? '50% 12%' : '50% 100%';
      el.current.style.transform = `translate(${Math.round(pet.x - SIZE / 2)}px, ${-Math.round(pet.y)}px) rotate(${f.swing.toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    }
  };

  const puff = (x) => {
    const d = dust.current;
    if (!d) return;
    d.style.left = `${Math.round(x)}px`;
    d.classList.remove('go');
    void d.offsetWidth;
    d.classList.add('go');
  };

  useLiveAvatar(box, {
    id,
    style,
    variant: 'full',
    near: 260,
    step(dt, input, rig, now) {
      const pet = sim.current.pet;
      if (reduce && !grab.current?.active) {
        place(now);
        return;
      }
      const prev = pet.mode;
      const g = grab.current;
      stepPet(pet, dt, {
        width: innerWidth,
        height: innerHeight,
        pointer: now - pointer.at < 1000 ? { x: pointer.x, y: pointer.y } : null,
        speaking: speakingId() === id,
        chase: true,
        speedMul: 1,
        clicked: clicked.current,
        held: g?.active ? { x: pointer.x, y: innerHeight - pointer.y - SIZE * 0.8 } : null,
      });
      clicked.current = false;
      const e = pet.lastEvent;
      if (e === 'bounce') {
        fx.current.squash = 0.75;
        chime('blip');
      }
      if (e === 'wall') chime('blip');
      if (e === 'land') {
        fx.current.squash = 0.7;
        puff(pet.x);
        setTimeout(() => react(rig, 'happy'), 250);
      }
      if (e === 'pounce') react(rig, 'pounce');
      if (e === 'caught') {
        react(rig, 'happy');
        chime('catch');
      }
      if (e === 'clicked') {
        react(rig, ['jump', 'spin', 'happy'][Math.floor(Math.random() * 3)]);
        chime('poke', true);
      }
      if (pet.mode === 'chase' && prev !== 'chase') react(rig, 'surprised');
      // resting spots are the side gutters: a pet that stops over the content walks on to the nearer one
      if (pet.mode === 'idle' || pet.mode === 'sit') {
        const g = gutter();
        const onContent = pet.x > g.L - SIZE / 2 && pet.x < innerWidth - g.L + SIZE / 2;
        if (onContent) {
          pet.target = pet.x - g.left < g.right - pet.x ? g.left : g.right;
          pet.mode = 'walk';
        }
      }
      input.walking = pet.walking || pet.mode === 'held';
      input.facing = pet.facing;
      input.walkSpeed = pet.mode === 'held' ? 20 : pet.mode === 'chase' ? 13 : 7;
      if (pet.mode === 'held') input.gaze = { x: 0, y: 0.8 };
      else if (pet.mode === 'fall') input.gaze = { x: 0, y: -0.7 };
      else if (pet.mode === 'talk') input.gaze = { x: 0, y: 0.1 };
      place(now);
    },
  });

  useEffect(() => {
    const move = (e) => {
      const g = grab.current;
      if (!g) return;
      if (!g.active && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 6) {
        g.active = true;
        chime('blip', true);
      }
    };
    const up = () => {
      const g = grab.current;
      if (!g) return;
      grab.current = null;
      document.documentElement.classList.remove('is-carrying');
      if (!g.active) clicked.current = true;
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, []);

  const name = byId(id).name;
  return (
    <>
      <div className="pet-dust" ref={dust} aria-hidden="true"><i /><i /><i /><i /></div>
      <div className={`pet${speaking ? ' is-speaking' : ''}`} ref={el} style={themeStyle(id)}>
        <div className="pet__speech" aria-hidden={!speaking}>
          <b>{name}</b>
          <span>{text}</span>
        </div>
        <button
          type="button"
          className="pet__body"
          aria-label={`${name}, the Micro pet. Click to poke it, or drag to pick it up and throw it.`}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            grab.current = { sx: e.clientX, sy: e.clientY, active: false };
            document.documentElement.classList.add('is-carrying');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              clicked.current = true;
            }
          }}
        >
          <span className="pet__avatar" ref={box} />
        </button>
        <button type="button" className="pet__hide" aria-label="Hide the pet" onClick={() => set({ pet: 'hidden' })}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>
    </>
  );
}

/** True once the Micro chapter has reached the screen (the pet lives from there down). */
function useFromMicro() {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const check = () => {
      const m = document.getElementById('micro');
      const now = !!m && m.getBoundingClientRect().top < innerHeight * 0.6;
      // the pet drops onto the window's bottom edge the first time the Micro chapter comes up
      if (now && get().pet === 'waiting') dropPet();
      setPast(now);
    };
    check();
    addEventListener('scroll', check, { passive: true });
    addEventListener('resize', check);
    return () => {
      removeEventListener('scroll', check);
      removeEventListener('resize', check);
    };
  }, []);
  return past;
}

export default function Pet() {
  const { pet, cast, style, petDrops } = useStore();
  const wide = useWide();
  const past = useFromMicro();
  if (pet !== 'on' || !wide) return null;
  return (
    <div className={`pet-layer${past ? '' : ' is-away'}`} data-pet>
      <PetBody key={`${cast}/${style}`} id={cast} style={style} drops={petDrops} />
    </div>
  );
}
