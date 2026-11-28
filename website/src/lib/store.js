// Page state shared by the cast and the pet: which character is picked, 2D or 3D, and the pet's life.
import { useSyncExternalStore } from 'react';

const listeners = new Set();
let state = {
  cast: 'kitten', // the character picked in Meet the cast; the pet takes it too
  style: '2d', // canvas 2D by default (no WebGL); the cast's toggle switches the page to 3D
  pet: 'waiting', // 'waiting' (not dropped yet) | 'on' | 'hidden'
  petDrops: 0, // bumps each time the pet is dropped again
  tried: false, // a voice has been played on the page
};

export function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((f) => f());
}

export function get() {
  return state;
}

export function useStore(pick = (s) => s) {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => pick(state),
  );
}

export function dropPet() {
  set({ pet: 'on', petDrops: state.petDrops + 1 });
}
