// A stand-in for the Electron bridge so the widget can be previewed in a normal browser:
//   http://127.0.0.1:8765/app/renderer/widget/index.html?mode=normal&avatar=owl&style=3d&speak
export function demoBridge() {
  const q = new URLSearchParams(location.search);
  const handlers = {};
  const emit = (ch, p) => (handlers[ch] || []).forEach((f) => f(p));
  const settings = {
    avatar: q.get('avatar') || 'kitten',
    style: q.get('style') || '3d',
    mode: q.get('mode') || 'normal',
    accent: '#' + (q.get('accent') || '38e1ff'),
    muted: false,
    microChase: true,
    microSpeed: 1,
  };
  const session = { displayName: 'Claude Code · kittenvoice', label: 'kittenvoice', color: 'hsl(152 85% 62%)' };
  const history = [
    { text: 'All 31 tests pass and the installer is idempotent.', session: { label: 'api-server', color: 'hsl(28 85% 62%)' }, at: Date.now() - 120000 },
    { text: 'I opened the pull request and CI is green.', session: { label: 'web-app', color: 'hsl(280 85% 70%)' }, at: Date.now() - 600000 },
    { text: 'Good evening. All systems online.', session: { label: 'KittenVoice', color: 'hsl(190 85% 62%)' }, at: Date.now() - 3600000 },
  ];
  return {
    on(ch, f) {
      (handlers[ch] ||= []).push(f);
      return () => {};
    },
    ready() {
      setTimeout(() => {
        emit('init', { settings, engine: { state: 'ready', model: 'KittenML/kitten-tts-2-nano' }, state: { history }, version: '0.1.0' });
        if (settings.mode === 'micro') emit('mode', { mode: 'micro' });
        if (q.has('speak')) emit('play', { id: 'demo', text: "Done. I refactored the session queue so the latest reply wins, and every test passes. Want me to open a pull request?", session });
      }, 50);
    },
    ended() {},
    cmd(name, arg) {
      if (name === 'mode') {
        settings.mode = arg;
        emit('mode', { mode: arg });
      }
      if (name === 'mute') emit('settings', { ...settings, muted: (settings.muted = !settings.muted) });
    },
    hitRects() {},
    dragStart() {},
    dragEnd() {},
    lift() {},
  };
}
