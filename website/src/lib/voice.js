// One voice for the whole page: plays a character's real KittenTTS clip through Web Audio with an
// analyser, so every avatar on the page lip-syncs to what is heard. The level math is the app's own
// (app/renderer/widget/audio.js levels()). Audio starts only from a click.
import voices from './voices.json';

export const VOICES = voices;

const listeners = new Set();
let onPlay = null;
/** Called on every press of play (the page marks that a voice has been tried). */
export function onPlayPressed(f) {
  onPlay = f;
}
let ctx = null;
let analyser = null;
let gain = null;
let time = null;
let freq = null;
let source = null;
const buffers = new Map();
const state = { id: null, startedAt: 0, duration: 0, muted: false, loading: null };

function emit() {
  listeners.forEach((f) => f());
}

export function subscribe(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}

/** A stable snapshot for useSyncExternalStore. */
let snap = { id: null, muted: false, loading: null };
export function getVoice() {
  if (snap.id !== state.id || snap.muted !== state.muted || snap.loading !== state.loading) {
    snap = { id: state.id, muted: state.muted, loading: state.loading };
  }
  return snap;
}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC({ latencyHint: 'interactive' });
  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.2;
  gain = ctx.createGain();
  // the analyser sits before the gain, so the mouth still moves when muted (as in the app)
  analyser.connect(gain).connect(ctx.destination);
  time = new Float32Array(analyser.fftSize);
  freq = new Uint8Array(analyser.frequencyBinCount);
  return ctx;
}

const bytes = new Map();
/** Start downloading a clip (no decoding, no audio context): called the moment a finger or pointer lands on a
 *  play control, so the clip is usually in hand by the time the click arrives. */
export function warm(id) {
  if (!id || bytes.has(id) || buffers.has(id)) return;
  const p = fetch(`/voices/${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))));
  p.catch(() => bytes.delete(id));
  bytes.set(id, p);
}
if (typeof document !== 'undefined') {
  const onIntent = (e) => warm(e.target.closest?.('[data-voice]')?.dataset.voice);
  for (const t of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(t, onIntent, { passive: true, capture: true });
}

async function load(id) {
  if (buffers.has(id)) return buffers.get(id);
  warm(id);
  const data = (await bytes.get(id)).slice(0);
  const buf = await new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail));
  buffers.set(id, buf);
  bytes.delete(id);
  return buf;
}

export function stop() {
  if (source) {
    source.onended = null;
    try {
      source.stop();
    } catch {}
    source = null;
  }
  if (state.id || state.loading) {
    state.id = null;
    state.loading = null;
    emit();
  }
}

/** Play a character's clip; a second press on the one that is playing stops it. */
export async function play(id) {
  onPlay?.(id);
  if (state.id === id) return stop();
  const c = ensure();
  if (!c) return;
  stop();
  c.resume().catch(() => {});
  state.loading = id;
  emit();
  let buf;
  try {
    buf = await load(id);
  } catch (e) {
    state.loading = null;
    emit();
    console.error('voice clip failed to load', id, e);
    return;
  }
  if (state.loading !== id) return; // another press came first
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(analyser);
  src.start();
  source = src;
  state.id = id;
  state.loading = null;
  state.startedAt = c.currentTime;
  state.duration = buf.duration;
  src.onended = () => {
    if (source === src) {
      source = null;
      state.id = null;
      emit();
    }
  };
  emit();
}

export function setMuted(m) {
  state.muted = m;
  if (ensure()) gain.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.02);
  emit();
}

/** 0..1 through the clip that is playing. */
export function progress() {
  if (!state.id || !ctx) return 0;
  return Math.min(1, (ctx.currentTime - state.startedAt) / (state.duration || 1));
}

export function speakingId() {
  return state.id;
}

/** {rms, centroid} of what is being heard right now (the app's math). */
export function levels() {
  if (!source || !analyser) return { rms: 0, centroid: 1500 };
  analyser.getFloatTimeDomainData(time);
  let sum = 0;
  for (let i = 0; i < time.length; i++) sum += time[i] * time[i];
  const rms = Math.sqrt(sum / time.length);
  analyser.getByteFrequencyData(freq);
  const hz = ctx.sampleRate / analyser.fftSize;
  let num = 0;
  let den = 0;
  for (let i = 2; i < freq.length; i++) {
    const f = i * hz;
    if (f > 6000) break;
    num += f * freq[i];
    den += freq[i];
  }
  return { rms, centroid: den ? num / den : 1500 };
}

/** The app's small UI sounds, synthesised (no audio files). Only after a click has opened the audio. */
export function chime(kind = 'poke', fromClick = false) {
  if (!ctx && !fromClick) return;
  const c = ensure();
  if (!c) return;
  if (c.state !== 'running') {
    if (!fromClick) return;
    c.resume().catch(() => {});
  }
  const t0 = c.currentTime + 0.02;
  const notes = { blip: [880], poke: [660, 990], catch: [784, 1175, 1568] }[kind] || [880];
  notes.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const t = t0 + i * 0.09;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g).connect(gain);
    o.start(t);
    o.stop(t + 0.4);
  });
}

/** The words of the clip heard so far, for a live caption. */
export function spokenText(id) {
  const text = VOICES[id]?.text || '';
  if (state.id !== id) return text;
  const n = Math.round(text.length * Math.min(1, progress() * 1.04));
  const cut = text.slice(0, n);
  return cut;
}
