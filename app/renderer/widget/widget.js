import { loadAvatar, themeOf } from '../avatars/registry.js';
import { createRig, stepRig, react, fakeVoice } from '../avatars/rig.js';
import { createPet, stepPet } from '../../shared/pet-brain.js';
import { VoicePlayer } from './audio.js';

const $ = (s) => document.querySelector(s);
const body = document.body;

// In a plain browser (no Electron preload) run a self-contained demo so the UI can be previewed.
const kv = window.kv || (await import('./demo.js')).demoBridge();

const S = {
  settings: null,
  mode: 'normal',
  engine: { state: 'starting' },
  current: null, // {id, text, session}
  speaking: false,
  pointer: null, // window coords from the main process
  pointerAt: 0,
  avatar: null,
  avatarKey: '',
  rig: createRig(),
  pet: null,
  petClicked: false,
  captionStart: 0,
  demoVoice: !window.kv && new URLSearchParams(location.search).has('speak'),
};

const player = new VoicePlayer({
  onStart: (id) => {
    if (S.current?.id === id) setSpeaking(true);
  },
  onEnd: (id) => {
    if (S.current?.id === id) S.current = null;
    setSpeaking(false);
    kv.ended(id);
  },
});

// ── helpers ───────────────────────────────────────────────────────────
const root = document.documentElement.style;

/** Theme the widget from the character: soft gradient for everyone, the Jarvis HUD for the orb only. */
function applyTheme(s) {
  const t = themeOf(s.avatar);
  body.classList.toggle('hud', !!t.hud);
  root.setProperty('--bg1', t.bg[0]);
  root.setProperty('--bg2', t.bg[1]);
  root.setProperty('--ink', t.ink);
  root.setProperty('--sub', t.sub);
  root.setProperty('--panel', t.panel);
  root.setProperty('--line', t.line);
  root.setProperty('--accent', t.hud ? s.accent : t.accent);
  S.avatar?.inst.setAccent?.(s.accent);
}

function setSession(session) {
  const color = session?.color || 'var(--accent)';
  document.documentElement.style.setProperty('--session', color);
  const name = session?.displayName || 'Standing by';
  $('#session .name').textContent = name;
  $('#session .name').title = name;
  $('#miniBadge .name').textContent = session ? name : 'idle';
  $('#miniBadge').title = name;
  $('#petSpeech .who').textContent = name;
}

function setSpeaking(on) {
  S.speaking = on;
  body.classList.toggle('speaking', on);
  $('#speakState').textContent = on ? 'speaking' : S.current ? (S.engine.state === 'ready' ? 'thinking…' : 'waking up…') : '';
  if (on) S.captionStart = performance.now();
  if (!on && !S.current) setSession(null);
}

function setCaption(text, dim = false) {
  const c = $('#caption');
  c.classList.toggle('dim', dim);
  c.dataset.full = text || '';
  c.querySelector('.typed').textContent = dim ? text : '';
  $('#petSpeech .say').textContent = text || '';
}

function tickCaption(now) {
  const c = $('#caption');
  const full = c.dataset.full || '';
  if (!S.speaking || c.classList.contains('dim')) return;
  const n = Math.min(full.length, Math.floor(((now - S.captionStart) / 1000) * 15) + 1);
  const el = c.querySelector('.typed');
  if (el.textContent.length !== n) {
    // keep the last ~3 lines visible: show a sliding window of the revealed text
    const shown = full.slice(0, n);
    el.textContent = shown.length > 150 ? '…' + shown.slice(shown.length - 150) : shown;
  }
}

function engineStatus(e) {
  const st = $('#status');
  let text = 'Online';
  let cls = '';
  if (e.state === 'sleeping') {
    text = 'Resting';
    cls = 'sleep';
  } else if (e.loadingModel || e.state === 'loading' || e.state === 'starting') {
    text = e.detail === 'downloading' ? 'Loading voice…' : 'Waking up…';
    cls = 'warn';
  } else if (e.state === 'error') {
    text = 'Voice error';
    cls = 'err';
  }
  st.textContent = text;
  st.className = 'status' + (cls === 'warn' || cls === 'err' ? ' ' + cls : '');
  body.classList.remove('status-warn', 'status-err', 'status-sleep');
  if (cls) body.classList.add('status-' + cls);
  if (!S.current && e.error && e.state === 'error') setCaption(e.error, true);
}

function renderHistory(history = []) {
  const ol = $('#history');
  ol.replaceChildren(
    ...history.slice(0, 3).map((h) => {
      const li = document.createElement('li');
      li.style.setProperty('--c', h.session?.color || 'var(--accent)');
      const d = document.createElement('span');
      d.className = 'd';
      const t = document.createElement('span');
      t.className = 't';
      const b = document.createElement('b');
      b.textContent = (h.session?.label || '') + ' ';
      t.append(b, h.text);
      const w = document.createElement('span');
      w.className = 'w';
      const mins = Math.round((Date.now() - h.at) / 60000);
      w.textContent = mins < 1 ? 'now' : mins < 60 ? `${mins}m` : `${Math.round(mins / 60)}h`;
      li.append(d, t, w);
      return li;
    }),
  );
}

// ── avatar mounting ─────────────────────────────────────────────────────
const containers = { normal: '#avatarNormal', mini: '#avatarMini', micro: '#avatarMicro' };

async function mountAvatar() {
  const s = S.settings;
  const variant = S.mode === 'micro' ? 'full' : 'face';
  const key = `${s.avatar}/${s.style}/${variant}/${S.mode}`;
  if (key === S.avatarKey) return;
  S.avatarKey = key;
  const mod = await loadAvatar(s.avatar, s.style);
  if (S.avatarKey !== key) return; // superseded while loading
  S.avatar?.inst.dispose();
  for (const sel of Object.values(containers)) $(sel).replaceChildren();
  const el = $(containers[S.mode]);
  const inst = mod.create(el, { accent: s.accent, variant });
  S.avatar = { inst, el };
}

// ── modes & hit-testing ─────────────────────────────────────────────────
function applyMode(mode) {
  S.mode = mode;
  body.classList.remove('mode-normal', 'mode-mini', 'mode-micro');
  body.classList.add(`mode-${mode}`);
  if (mode === 'micro') {
    S.pet = createPet({ width: innerWidth, size: 140 });
  }
  if (S.settings) mountAvatar();
  requestAnimationFrame(sendHitRects);
}

function rectOf(el, pad = 0) {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.left - pad), y: Math.round(r.top - pad), w: Math.round(r.width + pad * 2), h: Math.round(r.height + pad * 2) };
}

let lastRects = '';
function sendHitRects() {
  const els = [...document.querySelectorAll(`#${S.mode === 'normal' ? 'panel' : S.mode} [data-hit], #${S.mode === 'normal' ? 'panel' : S.mode}[data-hit]`)];
  const rects = els.filter((e) => e.offsetParent !== null || e.id === 'panel').map((e) => rectOf(e, 2));
  const key = JSON.stringify(rects);
  if (key !== lastRects) {
    lastRects = key;
    kv.hitRects(rects);
  }
}
addEventListener('resize', () => {
  sendHitRects();
  S.avatar?.inst.resize?.();
});

// ── input: buttons, drag, pokes ─────────────────────────────────────────
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-cmd]');
  if (!b) return;
  e.stopPropagation();
  kv.cmd(b.dataset.cmd, b.dataset.arg);
});

let down = null;
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || e.target.closest('button')) return;
  const dragEl = e.target.closest('[data-drag]');
  const onAvatar = e.target.closest('.avatar, .pet');
  down = { t: performance.now(), sx: S.pointer?.sx ?? e.screenX, sy: S.pointer?.sy ?? e.screenY, onAvatar: !!onAvatar };
  if (dragEl && S.mode !== 'micro') kv.dragStart();
});
document.addEventListener('pointerup', () => {
  if (!down) return;
  kv.dragEnd();
  const moved = S.pointer ? Math.hypot(S.pointer.sx - down.sx, S.pointer.sy - down.sy) : 0;
  if (moved < 5 && performance.now() - down.t < 400 && down.onAvatar) poke();
  down = null;
});
document.addEventListener('dblclick', (e) => {
  if (S.mode === 'mini' && e.target.closest('.bubble')) kv.cmd('mode', 'normal');
});

function poke() {
  if (S.mode === 'micro') {
    S.petClicked = true;
    return;
  }
  const kinds = ['jump', 'spin', 'happy', 'surprised'];
  react(S.rig, kinds[Math.floor(Math.random() * kinds.length)]);
  player.chime('poke');
}

// ── messages from the main process ───────────────────────────────────────
function applySettings(s) {
  const prev = S.settings;
  S.settings = s;
  applyTheme(s);
  player.setMuted(s.muted);
  body.classList.toggle('muted', s.muted);
  $('#muteBtn span').textContent = s.muted ? 'Muted' : 'Mute';
  if (!prev || prev.avatar !== s.avatar || prev.style !== s.style) mountAvatar();
}

// Right-click anywhere on the widget: native menu with modes, mute, settings and quit.
document.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  kv.cmd('menu');
});

kv.on('init', (p) => {
  $('#ver').textContent = 'v' + p.version;
  applySettings(p.settings);
  applyMode(p.settings.mode);
  engineStatus(p.engine);
  renderHistory(p.state.history);
  setTimeout(() => {
    body.classList.remove('booting');
    player.chime('boot');
  }, 150);
});
kv.on('settings', applySettings);
kv.on('engine', (e) => {
  S.engine = e;
  engineStatus(e);
});
kv.on('state', (st) => renderHistory(st.history));
kv.on('mode', (m) => applyMode(m.mode));
kv.on('pointer', (p) => {
  S.pointer = p;
  S.pointerAt = performance.now();
});
kv.on('play', (p) => {
  S.current = p;
  player.begin(p.id);
  setSession(p.session);
  setCaption(p.text);
  $('#speakState').textContent = 'preparing';
  if (!window.kv) setSpeaking(true); // browser demo: no real audio
});
kv.on('chunk', (c) => player.push(c.id, c.pcm, c.sampleRate));
kv.on('eos', (e) => player.end(e.id));
kv.on('halt', (h) => {
  if (S.current?.id !== h.id) return;
  player.halt(h.id);
  S.current = null;
  setSpeaking(false);
  setCaption('');
});

// ── the frame loop ───────────────────────────────────────────────────────
let last = performance.now();
let lastRectSend = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  // Adaptive frame rate (constitution VI: idle CPU budget): full speed only while something lively
  // happens; otherwise sleep between frames instead of waking on every display refresh.
  const pet = S.mode === 'micro' ? S.pet : null;
  const lively = S.speaking || S.current || S.rig.reaction || (pet && ['chase', 'pounce', 'react', 'talk'].includes(pet.mode));
  const active = pet?.walking || S.rig.walking > 0.05 || now - S.pointerAt < 800;
  const fps = lively ? 60 : active ? 30 : now - S.pointerAt < 4000 ? 12 : 6; // deep idle: just breathing
  if (fps >= 60) requestAnimationFrame(frame);
  else setTimeout(() => requestAnimationFrame(frame), 1000 / fps - 6);

  let { rms, centroid } = player.levels();
  let speaking = S.speaking;
  if (S.demoVoice) ({ rms, centroid } = fakeVoice(now / 1000)), (speaking = true);

  // Gaze toward the pointer, relative to the avatar's centre.
  let gaze = null;
  const el = S.avatar?.el;
  if (S.pointer && el && now - S.pointerAt < 4000) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const near = S.mode === 'micro' ? 260 : 420;
    gaze = { x: (S.pointer.x - cx) / near, y: (S.pointer.y - cy) / near };
  }

  let walking = false;
  let facing;
  if (S.mode === 'micro' && S.pet) {
    const pet = S.pet;
    const prevMode = pet.mode;
    stepPet(pet, dt, {
      width: innerWidth,
      height: innerHeight,
      pointer: S.pointer && now - S.pointerAt < 1000 ? { x: S.pointer.x, y: S.pointer.y } : null,
      speaking,
      chase: S.settings?.microChase !== false,
      speedMul: S.settings?.microSpeed ?? 1,
      clicked: S.petClicked,
    });
    S.petClicked = false;
    if (pet.lastEvent === 'pounce') react(S.rig, 'pounce');
    if (pet.lastEvent === 'caught') {
      react(S.rig, 'happy');
      player.chime('catch');
    }
    if (pet.lastEvent === 'clicked') {
      react(S.rig, ['jump', 'spin', 'happy'][Math.floor(Math.random() * 3)]);
      player.chime('poke');
    }
    if (pet.mode === 'chase' && prevMode !== 'chase') react(S.rig, 'surprised');
    walking = pet.walking;
    facing = pet.facing;
    const petEl = $('#pet');
    petEl.style.transform = `translateX(${Math.round(pet.x - pet.size / 2)}px)`;
    if (pet.mode === 'talk') gaze = { x: 0, y: 0.1 };
    if (pet.mode === 'sit') gaze = gaze || { x: facing * 0.3, y: 0.2 };
    if (now - lastRectSend > 50) {
      lastRectSend = now;
      sendHitRects();
    }
  }

  stepRig(S.rig, dt, { rms, centroid, speaking, gaze, walking, walkSpeed: S.pet?.mode === 'chase' ? 13 : 7, facing });
  S.avatar?.inst.update(S.rig, dt);

  // HUD rings turn slowly, faster while speaking (driven here so they share the throttled frame rate).
  if (S.mode !== 'micro' && body.classList.contains('hud') && (lively || active)) {
    S.spin = (S.spin || 0) + dt * (S.speaking ? 3 : 1);
    if (S.mode === 'normal') {
      ringEls[0].setAttribute('transform', `rotate(${(S.spin * 9) % 360} 150 150)`);
      ringEls[1].setAttribute('transform', `rotate(${(-S.spin * 20) % 360} 150 150)`);
      ringEls[2].setAttribute('transform', `rotate(${(S.spin * 6) % 360} 150 150)`);
      ringEls[3].setAttribute('transform', `rotate(${(S.spin * 40) % 360} 150 150)`);
    } else miniRing.setAttribute('transform', `rotate(${(S.spin * 12) % 360} 80 80)`);
  }

  // Voice-level rings.
  const lvl = Math.round(S.rig.level * 200) / 200;
  if (lvl !== S.lastLvl) {
    S.lastLvl = lvl;
    root.setProperty('--lvl', lvl.toFixed(3));
    const circ = 2 * Math.PI * 106;
    levelRing.setAttribute('stroke-dasharray', `${(lvl * circ).toFixed(1)} ${circ}`);
    const mc = 2 * Math.PI * 70;
    miniLevel.setAttribute('stroke-dasharray', `${(lvl * mc).toFixed(1)} ${mc}`);
  }
  tickCaption(now);
}

// Tick marks around the HUD ring.
{
  const g = $('.rings .ticks');
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r1 = i % 6 === 0 ? 92 : 96;
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', 150 + Math.cos(a) * r1);
    l.setAttribute('y1', 150 + Math.sin(a) * r1);
    l.setAttribute('x2', 150 + Math.cos(a) * 99);
    l.setAttribute('y2', 150 + Math.sin(a) * 99);
    g.appendChild(l);
  }
}

const ringEls = ['.r1', '.r2', '.r3', '.r4'].map((c) => $('.rings ' + c));
const miniRing = $('.mini-ring .thin');
const levelRing = $('#levelRing');
const miniLevel = $('#miniLevel');
requestAnimationFrame(frame);
kv.ready();
