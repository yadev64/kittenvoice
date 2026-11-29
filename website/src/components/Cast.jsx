import { useEffect, useRef, useState } from 'react';
import { AVATARS, byId, reducedMotion, snapshot, useLiveAvatar, useNear } from '../lib/avatar.js';
import { play, stop, VOICES } from '../lib/voice.js';
import { set, useStore } from '../lib/store.js';
import { themeStyle, useCaption } from './Widget.jsx';
import { IconPlay } from './icons.jsx';

/** A still of one character, drawn once by its own code when the card comes near the screen. */
export function Still({ id, style, variant = 'face', w, h, className = '' }) {
  const ref = useRef(null);
  const [src, setSrc] = useState('');
  const near = useNear(ref);
  useEffect(() => {
    if (!near) return;
    let dead = false;
    // one character at a time, each context released at once
    snapshot(id, style, variant, w, h).then((u) => !dead && setSrc(u));
    return () => {
      dead = true;
    };
  }, [near, id, style, variant, w, h]);
  return (
    <span className={`still ${className}`} ref={ref} aria-hidden="true">
      {src ? <img loading="lazy" src={src} alt="" width={w} height={h} decoding="async" /> : null}
    </span>
  );
}

function Rings() {
  return (
    <svg className="hud-rings" viewBox="0 0 300 300" aria-hidden="true">
      <circle cx="150" cy="150" r="140" className="arc thin" strokeDasharray="4 6" />
      <g className="hud-r2"><circle cx="150" cy="150" r="130" className="arc" strokeDasharray="180 40 60 40 120 377" /></g>
      <circle cx="150" cy="150" r="121" className="arc thin" strokeDasharray="2 14" />
      <g className="hud-r4"><circle cx="150" cy="150" r="114" className="arc bold" strokeDasharray="40 320 20 336" /></g>
    </svg>
  );
}

function Stage({ id, style }) {
  const box = useRef(null);
  const avatar = useLiveAvatar(box, { id, style, variant: 'face' });
  const { text, speaking, loading } = useCaption(id);
  const tried = useStore((s) => s.tried);
  const a = byId(id);
  const hud = !!a.theme.hud;
  return (
    <div className={`cast-stage ui-app${hud ? ' is-hud' : ''}${speaking ? ' is-speaking' : ''}`} style={themeStyle(id)}>
      <div className="cast-stage__head">
        <div>
          <p className="cast-stage__name">{a.name}</p>
          <p className="cast-stage__voice">{a.kind} · Voice {VOICES[id].voice} · {a.tagline}</p>
        </div>
        <div className="seg" role="radiogroup" aria-label="Drawing style">
          {['2d', '3d'].map((s) => (
            <button key={s} type="button" role="radio" aria-checked={style === s} onClick={() => set({ style: s })}>
              {s.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        data-voice={id}
        className="cast-stage__art"
        aria-label={speaking ? `Stop ${a.name}` : `Play ${a.name}’s voice`}
        onClick={() => {
          avatar.current?.poke('happy');
          play(id);
        }}
      >
        {hud ? <Rings /> : null}
        <span className="cast-stage__avatar" ref={box} aria-hidden="true" />
      </button>
      <div className="cast-stage__foot">
        <button type="button" data-voice={id} className={`play-pill${speaking ? ' is-on' : ''}${tried ? '' : ' is-hint'}`} onClick={() => play(id)} aria-pressed={speaking}>
          <span className="play-pill__disc"><IconPlay playing={speaking} /></span>
          <span className="play-pill__words">
            <span className="play-pill__main">{speaking ? `Stop ${a.name}` : loading ? 'Loading the voice' : `Play ${a.name}’s voice`}</span>
            <span className="play-pill__sub">{VOICES[id].seconds.toFixed(1)} s, made by KittenTTS</span>
          </span>
        </button>
        <p className="cast-stage__caption" aria-live="polite">
          {speaking ? text : <span className="kvw__dim">{VOICES[id].text}</span>}
        </p>
      </div>
    </div>
  );
}

export default function Cast() {
  const { cast, style } = useStore();
  const sec = useRef(null);
  const stageBox = useRef(null);
  // below 1024 the cards sit under the stage: bring the stage into view so the lip-sync is seen
  const showStage = () => {
    if (innerWidth >= 1024) return;
    requestAnimationFrame(() => stageBox.current?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' }));
  };
  // the play button's hint runs twice the first time the cast is on screen, then rests
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (sec.current.classList.add('is-seen'), io.disconnect()), { threshold: 0.5 });
    io.observe(sec.current);
    return () => io.disconnect();
  }, []);
  return (
    <section className="section g2m kv-two" id="cast" ref={sec} aria-labelledby="cast-h">
      <div className="wrap grid">
        <div className="group">
          <div className="section-head">
            <h2 id="cast-h">Six characters, each with its own voice. <span className="muted">Try them here.</span></h2>
            <p className="cast-try">Pick a character, then press play: a clip recorded with KittenTTS, lip-synced live in your browser.</p>
          </div>
          <div className="span-6 kv-r2 frame cast-left" ref={stageBox}>
            <Stage key={`${cast}/${style}`} id={cast} style={style} />
          </div>
        </div>
        <div className="group">
          <div className="span-6 start-7 kv-r2 frame cast-pick">
          <ul className="cast-cards" aria-label="Characters">
            {AVATARS.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  data-voice={a.id}
                  className={`cast-card${a.theme.hud ? ' is-hud' : ''}`}
                  aria-pressed={cast === a.id}
                  style={{ '--c1': a.theme.bg[0], '--c2': a.theme.bg[1], '--c-ink': a.theme.ink, '--c-sub': a.theme.sub, '--c-accent': a.theme.accent }}
                  onClick={() => {
                    showStage();
                    if (cast === a.id) {
                      play(a.id);
                      return;
                    }
                    stop();
                    set({ cast: a.id });
                    play(a.id);
                  }}
                >
                  <Still id={a.id} style={style} w={200} h={168} className="cast-card__still" />
                  <span className="cast-card__meta">
                    <span className="cast-card__name">{a.name}</span>
                    <span className="cast-card__voice">{a.kind}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
