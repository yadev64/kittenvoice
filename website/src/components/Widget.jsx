// The app's Normal-mode panel, rebuilt from app/renderer/widget (same parts, sizes and theme), with the
// real character live inside it. Plays the character's real clip and lip-syncs to it.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { byId, useLiveAvatar } from '../lib/avatar.js';
import { getVoice, play, spokenText, subscribe, VOICES } from '../lib/voice.js';
import { IconMute, IconPlay, IconStop } from './icons.jsx';

export function useVoice() {
  return useSyncExternalStore(subscribe, getVoice);
}

/** The words heard so far, re-read every frame while this clip plays. */
export function useCaption(id) {
  const v = useVoice();
  const [text, setText] = useState('');
  useEffect(() => {
    if (v.id !== id) {
      setText('');
      return undefined;
    }
    let raf = 0;
    const tick = () => {
      setText(spokenText(id));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [v.id, id]);
  return { text, speaking: v.id === id, loading: v.loading === id, muted: v.muted };
}

export const themeStyle = (id) => {
  const t = byId(id).theme;
  return { '--bg1': t.bg[0], '--bg2': t.bg[1], '--w-ink': t.ink, '--w-sub': t.sub, '--w-accent': t.accent, '--w-panel': t.panel, '--w-line': t.line };
};

const HISTORY = [
  { label: 'web-app', color: 'hsl(205 85% 58%)', text: 'The pull request is open.', when: '10m' },
  { label: 'docs', color: 'hsl(28 90% 58%)', text: 'The README lists every command.', when: '1h' },
];

/**
 * Scale the 352x512 widget (plus what sits beside or under it, `extraW` / `extraH`) down only when its
 * frame cannot hold it at true size.
 */
export function useFit(ref, { extraW = 0, extraH = 72, room = 40 } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      const box = el.parentElement.getBoundingClientRect();
      const phone = innerWidth < 640;
      const r = phone ? 16 : room;
      const side = innerWidth >= 1024 ? extraW : 0;
      const below = innerWidth >= 1024 && extraW ? 0 : extraH;
      const s = phone
        ? Math.min(1, (box.width - 2 * r) / 352)
        : Math.min(1, (box.width - 2 * r - side) / 352, (box.height - 2 * r - below) / 512);
      el.style.setProperty('--fit', Math.max(0.5, s).toFixed(3));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [ref, extraW, extraH, room]);
}

/** The play control beside a character: its real clip, its voice name. */
export function PlayCard({ id, sub }) {
  const { speaking, loading } = useCaption(id);
  const name = byId(id).name;
  return (
    <button type="button" data-voice={id} className={`play-pill${speaking ? ' is-on' : ''}`} onClick={() => play(id)} aria-pressed={speaking}>
      <span className="play-pill__disc"><IconPlay playing={speaking} /></span>
      <span className="play-pill__words">
        <span className="play-pill__main">{speaking ? `Stop ${name}` : loading ? 'Loading the voice' : `Play ${name}’s voice`}</span>
        <span className="play-pill__sub">{sub || `Voice ${VOICES[id].voice}, ${VOICES[id].seconds.toFixed(1)} s, made by KittenTTS`}</span>
      </span>
    </button>
  );
}

export default function Widget({ id = 'kitten', session = 'Claude Code · api-server', sessionColor = 'hsl(152 70% 45%)', style = '2d', history = HISTORY, lit = null }) {
  const stage = useRef(null);
  const avatar = useLiveAvatar(stage, { id, style, variant: 'face' });
  const { text, speaking, loading, muted } = useCaption(id);
  const name = byId(id).name;

  return (
    <div className={`kvw${speaking ? ' is-speaking' : ''}`} style={{ ...themeStyle(id), '--session': sessionColor }}>
      <div className="kvw__head">
        <span className="kvw__brand"><span className="kvw__pulse" aria-hidden="true" />KittenVoice</span>
        <span className="kvw__status">Online</span>
        <span className="kvw__tools" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" /></svg>
          <svg viewBox="0 0 24 24"><path d="M4 18h16M8 18v-4a4 4 0 0 1 8 0v4" /></svg>
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>
          <svg viewBox="0 0 24 24"><path d="M12 3v8" /><path d="M6.3 7.3a8 8 0 1 0 11.4 0" /></svg>
        </span>
      </div>
      <button
        type="button"
        data-voice={id}
        className="kvw__stage"
        aria-label={speaking ? `Stop ${name}` : `Play ${name}'s voice`}
        onClick={() => {
          avatar.current?.poke(speaking ? 'surprised' : 'happy');
          play(id);
        }}
      >
        <span className="kvw__avatar" ref={stage} aria-hidden="true" />
      </button>
      <div className={`kvw__session${lit === 'labels' ? ' is-lit' : ''}`}>
        <span className="kvw__dot" aria-hidden="true" />
        <span className="kvw__name">{session}</span>
        <span className="kvw__state">{loading ? 'loading' : speaking ? 'speaking' : 'ready'}</span>
      </div>
      <p className={`kvw__caption${lit === 'captions' ? ' is-lit' : ''}`} aria-live="polite">
        {speaking ? (
          <>
            {text}
            <span className="kvw__caret" aria-hidden="true" />
          </>
        ) : (
          <span className="kvw__dim">{VOICES[id]?.text}</span>
        )}
      </p>
      <ol className={`kvw__history${lit === 'history' ? ' is-lit' : ''}`}>
        {history.map((h) => (
          <li key={h.label} style={{ '--c': h.color }}>
            <span className="kvw__d" aria-hidden="true" />
            <span className="kvw__t"><b>{h.label}</b> {h.text}</span>
            <span className="kvw__w">{h.when}</span>
          </li>
        ))}
      </ol>
      <div className={`kvw__foot${lit === 'stop' ? ' is-lit' : ''}`} aria-hidden="true">
        <span className="kvw__pill"><IconStop />Stop</span>
        <span className="kvw__pill"><IconMute muted={muted} />Mute</span>
        <span className="kvw__ver">v0.1.0</span>
      </div>
    </div>
  );
}
