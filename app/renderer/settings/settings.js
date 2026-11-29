import { AVATARS, loadAvatar, themeOf } from '../avatars/registry.js';
import { createRig, stepRig, fakeVoice } from '../avatars/rig.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// Browser preview without Electron: an in-memory mock.
const kv =
  window.kv ||
  (() => {
    let settings = { model: 'KittenML/kitten-tts-2-nano', voice: 'Edith', language: 'en', speed: 1, maxChars: 500, avatar: 'owl', style: '3d', mode: 'normal', accent: '#38e1ff', muted: false, greeting: true, microChase: true, microSpeed: 1, launchAtLogin: false, stopShortcut: 'CommandOrControl+Shift+.', agents: { 'claude-code': true, opencode: true, cli: true } };
    const voices = { en: ['Eleanor', 'Martha', 'Serena', 'Iris', 'Grace', 'Edith', 'Otis', 'Vincent', 'Max', 'Danny'], de: ['Anna', 'Mia', 'Lukas', 'Paul'], fr: ['Juliette', 'Gabriel', 'Nicolas'], hi: ['Priya', 'Ananya', 'Arjun', 'Vikram'] };
    const integrations = { claude: { detected: true, installed: true }, opencode: { detected: true, installed: false } };
    return {
      on: () => () => {},
      init: async () => ({ settings, engine: { state: 'ready', model: settings.model, voices }, state: {}, version: '0.1.0', integrations }),
      update: async (p) => ({ ok: true, settings: (settings = { ...settings, ...p }) }),
      test: async () => ({ ok: true }),
      stop: async () => true,
      integrations: async () => integrations,
    };
  })();

let S = null; // settings
let engine = { state: 'starting', voices: {} };
const LANGS = { en: 'English', de: 'Deutsch', es: 'Español', it: 'Italiano', pt: 'Português', ru: 'Русский', hi: 'हिन्दी', fr: 'Français', ja: '日本語' };
const ACCENTS = ['#38e1ff', '#4ef0a0', '#a78bfa', '#ff6ad5', '#ffb324', '#ff6b6b', '#e8edf5'];

async function save(patch) {
  const r = await kv.update(patch);
  if (r?.ok) applySettings(r.settings);
  else if (r?.error) console.warn(r.error);
}

// ── live avatar previews ─────────────────────────────────────────────────
const previews = []; // {inst, rig, el, id, hero}
let testing = false;

async function mount(el, id, style, opts = {}) {
  const mod = await loadAvatar(id, style);
  el.replaceChildren();
  return { inst: mod.create(el, { accent: S.accent, variant: 'face' }), rig: createRig(), el, id, ...opts };
}

/** Render one frame of an avatar into an <img> and free it (keeps memory low: no live 3D scenes per card). */
async function snapshot(id, style, w, h) {
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`;
  document.body.appendChild(box);
  const mod = await loadAvatar(id, style);
  const inst = mod.create(box, { accent: S.accent, variant: 'face' });
  const rig = createRig();
  stepRig(rig, 0.016, {});
  inst.update(rig, 0.016);
  const url = box.querySelector('canvas')?.toDataURL('image/png');
  inst.dispose();
  box.remove();
  return url;
}

async function buildGallery() {
  previews.splice(0).forEach((p) => p.inst.dispose());
  const g = $('#gallery');
  g.replaceChildren();
  for (const a of AVATARS) {
    const card = document.createElement('button');
    card.className = 'card' + (a.id === S.avatar ? ' on' : '');
    card.dataset.id = a.id;
    card.style.setProperty('--c1', a.theme.bg[0]);
    card.style.setProperty('--c2', a.theme.bg[1]);
    card.innerHTML = `<div class="stage"><img alt=""></div><div class="meta"><b></b><span></span></div>`;
    card.querySelector('b').textContent = a.name;
    card.querySelector('span').textContent = `${a.kind} · ${a.tagline}`;
    card.onclick = () => save({ avatar: a.id });
    const stage = card.querySelector('.stage');
    // Hovering brings the card to life; leaving frees it again.
    card.onmouseenter = async () => {
      card.hover = true;
      if (card.live) return;
      card.live = await mount(stage, a.id, S.style, { card });
      card.live.inst.update(card.live.rig, 0.016);
      if (!card.hover) return release(card);
      previews.push(card.live);
    };
    card.onmouseleave = () => {
      card.hover = false;
      release(card);
    };
    g.appendChild(card);
    card.dataset.snap = (await snapshot(a.id, S.style, 230, 200)) || '';
    stage.querySelector('img').src = card.dataset.snap;
  }
  await buildHero();
}

function release(card) {
  if (!card.live) return;
  const i = previews.indexOf(card.live);
  if (i >= 0) previews.splice(i, 1);
  card.live.inst.dispose();
  card.live = null;
  const img = document.createElement('img');
  img.src = card.dataset.snap || '';
  card.querySelector('.stage').replaceChildren(img);
}

async function buildHero() {
  const i = previews.findIndex((p) => p.hero);
  if (i >= 0) previews.splice(i, 1)[0].inst.dispose();
  previews.push(await mount($('#hero'), S.avatar, S.style, { hero: true }));
  const cur = AVATARS.find((a) => a.id === S.avatar);
  $('#heroName').textContent = cur ? `${cur.name} the ${cur.kind} · ${S.style.toUpperCase()}` : '';
}

let last = performance.now();
let mouse = null;
addEventListener('mousemove', (e) => (mouse = { x: e.clientX, y: e.clientY, t: performance.now() }));
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const p of previews) {
    if (!p.el.isConnected || (p.card && p.card.getBoundingClientRect().bottom < 0)) continue;
    const talking = p.hero ? testing : !!p.card?.hover;
    const v = fakeVoice(p.rig.time);
    let gaze = null;
    if (mouse && now - mouse.t < 3000) {
      const r = p.el.getBoundingClientRect();
      gaze = { x: (mouse.x - r.left - r.width / 2) / 400, y: (mouse.y - r.top - r.height / 2) / 400 };
    }
    stepRig(p.rig, dt, { rms: talking ? v.rms : 0, centroid: v.centroid, speaking: talking, gaze });
    p.inst.update(p.rig, dt);
  }
}

// ── settings → UI ────────────────────────────────────────────────────────
function applySettings(s) {
  const prev = S;
  S = s;
  // The page follows the character: its gradient behind the hero, its accent on controls (orb/robot use the custom accent).
  const t = themeOf(s.avatar);
  const acc = t.hud || s.avatar === 'robot' ? s.accent : t.accent;
  document.documentElement.style.setProperty('--accent', acc);
  document.documentElement.style.setProperty('--hero1', t.bg[0]);
  document.documentElement.style.setProperty('--hero2', t.bg[1]);
  document.documentElement.style.setProperty('--hero-ink', t.ink);
  const n = parseInt(acc.slice(1), 16);
  document.documentElement.style.setProperty('--accent-rgb', `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`);
  previews.forEach((p) => p.inst.setAccent?.(s.accent));
  $$('#style button').forEach((b) => b.classList.toggle('on', b.dataset.v === s.style));
  $$('#modes button').forEach((b) => b.classList.toggle('on', b.dataset.v === s.mode));
  $$('.card').forEach((c) => c.classList.toggle('on', c.dataset.id === s.avatar));
  $$('.swatch').forEach((w) => w.classList.toggle('on', w.dataset.v === s.accent));
  if (prev && prev.style !== s.style) buildGallery();
  else if (prev && prev.avatar !== s.avatar) buildHero();

  const known = [...$('#model').options].some((o) => o.value === s.model);
  $('#model').value = known ? s.model : '__custom';
  $('#modelCustom').hidden = known;
  if (!known) $('#modelCustom').value = s.model;
  $('#modelLicense').innerHTML =
    s.model === 'KittenML/kitten-tts-2'
      ? 'This model is under the <a href="https://huggingface.co/KittenML/kitten-tts-2/blob/main/LICENSE.md">Stellon Labs Community License</a>: free for research, non-commercial and limited commercial use (registration required; not above USD 1M revenue).'
      : 'Models download from Hugging Face; each carries its own license (kitten-tts-2-nano: Apache-2.0).';
  $('#speed').value = s.speed;
  $('#speedOut').textContent = `${Number(s.speed).toFixed(2)}×`;
  $('#maxChars').value = s.maxChars;
  $('#maxOut').textContent = `${s.maxChars} chars`;
  for (const k of ['greeting', 'muted', 'microChase', 'launchAtLogin']) $('#' + k).checked = !!s[k];
  $('#engineIdleMinutes').value = String(s.engineIdleMinutes ?? 15);
  $('#microSpeed').value = s.microSpeed;
  $('#microSpeedOut').textContent = `${Number(s.microSpeed).toFixed(1)}×`;
  if (document.activeElement !== $('#stopShortcut')) $('#stopShortcut').value = s.stopShortcut;
  $$('[data-agent]').forEach((c) => (c.checked = s.agents?.[c.dataset.agent] !== false));
  renderVoices();
}

function renderVoices() {
  const voices = engine.voices || {};
  const langs = Object.keys(voices);
  const sel = $('#language');
  const want = langs.includes(S.language) ? S.language : langs[0] || S.language;
  if (sel.dataset.k !== langs.join()) {
    sel.dataset.k = langs.join();
    sel.replaceChildren(...(langs.length ? langs : [S.language]).map((l) => new Option(LANGS[l] || l, l)));
  }
  sel.value = want;
  const list = voices[want] || [S.voice];
  $('#voices').replaceChildren(
    ...list.map((v) => {
      const b = document.createElement('button');
      b.className = 'chip' + (v === S.voice ? ' on' : '');
      b.textContent = v;
      b.onclick = async () => {
        await save({ voice: v, language: want });
        test(`Hi, I'm ${v}. This is how I'll sound for your agents.`);
      };
      return b;
    }),
  );
}

function renderEngine(e) {
  engine = e;
  const box = $('#engine');
  box.className = 'engine';
  let txt;
  if (e.loadingModel) {
    box.classList.add('loading');
    txt = `${e.detail === 'downloading' ? 'Downloading / loading' : 'Warming up'} ${short(e.loadingModel)}…`;
  } else if (e.state === 'ready') {
    box.classList.add('ready');
    txt = `Ready · ${short(e.model)}`;
  } else if (e.state === 'error') {
    box.classList.add('error');
    txt = 'Engine error';
  } else {
    box.classList.add('loading');
    txt = 'Starting engine…';
  }
  box.querySelector('.txt').textContent = txt;
  $('#modelState').textContent = e.error ? e.error : e.loadingModel ? txt + ' The current voice keeps working until it is ready.' : '';
  if (S) renderVoices();
}
const short = (m) => (m || '').split('/').pop();

async function test(text) {
  testing = true;
  clearTimeout(test.t);
  await kv.test({ text: text ?? $('#testText').value, voice: S.voice, speed: S.speed, language: S.language });
}

function renderIntegrations(st) {
  const set = (id, x, name) => {
    const el = $(id + ' .st');
    el.className = 'st ' + (x.installed ? 'ok' : x.detected ? 'warn' : '');
    el.textContent = x.installed ? 'Connected' : x.detected ? `Detected — not connected yet` : `${name} not found on this machine`;
  };
  set('#agentClaude', st.claude, 'Claude Code');
  set('#agentOpencode', st.opencode, 'OpenCode');
  $('#hookMsg').textContent = st.error || '';
}

// ── wiring ───────────────────────────────────────────────────────────────
function wire() {
  $$('nav a').forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        $$('nav a').forEach((x) => x.classList.toggle('on', x === a));
        $$('.page').forEach((p) => p.classList.toggle('on', '#' + p.id === a.getAttribute('href')));
      }),
  );
  $$('#style button').forEach((b) => (b.onclick = () => save({ style: b.dataset.v })));
  $$('#modes button').forEach((b) => (b.onclick = () => save({ mode: b.dataset.v })));
  const sw = $('#accents');
  for (const c of ACCENTS) {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.dataset.v = c;
    b.style.background = c;
    b.title = c;
    b.onclick = () => save({ accent: c });
    sw.appendChild(b);
  }
  const picker = document.createElement('input');
  picker.type = 'color';
  picker.title = 'Custom colour';
  picker.oninput = () => save({ accent: picker.value });
  sw.appendChild(picker);

  $('#model').onchange = () => {
    if ($('#model').value === '__custom') {
      $('#modelCustom').hidden = false;
      $('#modelCustom').focus();
    } else save({ model: $('#model').value });
  };
  $('#modelCustom').onchange = () => $('#modelCustom').value.trim() && save({ model: $('#modelCustom').value.trim() });
  $('#language').onchange = () => {
    const l = $('#language').value;
    save({ language: l, voice: (engine.voices?.[l] || [S.voice])[0] });
  };
  const num = (id, key, fmt) => {
    $(id).oninput = () => ($(id + 'Out').textContent = fmt($(id).value));
    $(id).onchange = () => save({ [key]: Number($(id).value) });
  };
  num('#speed', 'speed', (v) => `${Number(v).toFixed(2)}×`);
  $('#maxChars').oninput = () => ($('#maxOut').textContent = `${$('#maxChars').value} chars`);
  $('#maxChars').onchange = () => save({ maxChars: Number($('#maxChars').value) });
  num('#microSpeed', 'microSpeed', (v) => `${Number(v).toFixed(1)}×`);
  for (const k of ['greeting', 'muted', 'microChase', 'launchAtLogin']) $('#' + k).onchange = () => save({ [k]: $('#' + k).checked });
  $('#stopShortcut').onchange = () => save({ stopShortcut: $('#stopShortcut').value.trim() });
  $('#engineIdleMinutes').onchange = () => save({ engineIdleMinutes: Number($('#engineIdleMinutes').value) });
  $$('[data-agent]').forEach((c) => (c.onchange = () => save({ agents: { ...S.agents, [c.dataset.agent]: c.checked } })));
  $('#testBtn').onclick = () => test();
  $('#stopBtn').onclick = () => {
    testing = false;
    kv.stop();
  };
  $('#installHooks').onclick = async () => renderIntegrations(await kv.integrations('install'));
  $('#uninstallHooks').onclick = async () => renderIntegrations(await kv.integrations('uninstall'));

  kv.on('settings', applySettings);
  kv.on('engine', renderEngine);
  kv.on('state', (st) => {
    testing = st.active?.session?.id === 'settings';
  });
}

const init = await kv.init();
$('#ver').textContent = 'v' + init.version;
wire();
renderEngine(init.engine);
applySettings(init.settings);
renderIntegrations(init.integrations);
await buildGallery();
requestAnimationFrame(frame);
