import { useRef } from 'react';
import { useLiveAvatar } from '../lib/avatar.js';
import { play, VOICES } from '../lib/voice.js';
import { themeStyle, useCaption } from './Widget.jsx';
import { IconPlay } from './icons.jsx';

/** The Mini bubble: Pumi the Dog live (2D, no WebGL), its level ring, and the session badge. */
function Bubble() {
  const box = useRef(null);
  const avatar = useLiveAvatar(box, { id: 'dog', style: '2d', variant: 'face', near: 300 });
  const { speaking } = useCaption('dog');
  return (
    <div className={`kvm ui-app${speaking ? ' is-speaking' : ''}`} style={{ ...themeStyle('dog'), '--session': 'hsl(152 70% 45%)' }}>
      <button
        type="button"
        data-voice="dog"
        className="kvm__bubble"
        aria-label={speaking ? 'Stop Pumi' : 'Play Pumi’s voice'}
        onClick={() => {
          avatar.current?.poke('jump');
          play('dog');
        }}
      >
        <span className="kvm__avatar" ref={box} aria-hidden="true" />
      </button>
      <span className="kvm__badge"><span className="kvw__dot" aria-hidden="true" />Claude Code · api-server</span>
    </div>
  );
}

function Terminal() {
  const { text, speaking } = useCaption('dog');
  return (
    <div className="term ui-app" aria-hidden="true">
      <div className="term__bar"><span className="term__dots"><i /><i /><i /></span><span>api-server: claude</span></div>
      <div className="term__body">
        <p className="term__you">&gt; Deploy the release branch and run the health checks</p>
        <p><span className="term__dot">⏺</span> Bash(npm run deploy)</p>
        <p className="term__out">⎿ Deployed api-server to production</p>
        <p><span className="term__dot">⏺</span> Bash(npm run health)</p>
        <p className="term__out">⎿ 6 of 6 checks passing</p>
        <p><span className="term__dot term__dot--ok">⏺</span> The deploy is live, and every health check is green.</p>
        <p className="term__hint">{speaking ? `Dog: ${text}` : ' '}</p>
      </div>
    </div>
  );
}

export default function Mini() {
  const { speaking, loading } = useCaption('dog');
  return (
    <section className="section" id="mini" aria-labelledby="mini-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="mini-h">Mini mode folds the character into a bubble. <span className="muted">The badge still names the session.</span></h2>
        </div>
        <div className="grid grid--top fill mode-split">
          <div className="span-5 split-col">
            <p className="t-lead">
              The bubble floats over your editor and glows while it talks. Hover it for expand, stop and quit; double-click it to open
              the full panel again.
            </p>
            <div>
              <button type="button" data-voice="dog" className={`play-pill${speaking ? ' is-on' : ''}`} onClick={() => play('dog')} aria-pressed={speaking} style={themeStyle('dog')}>
                <span className="play-pill__disc"><IconPlay playing={speaking} /></span>
                <span className="play-pill__words">
                  <span className="play-pill__main">{speaking ? 'Stop Pumi' : loading ? 'Loading the voice' : 'Play Pumi’s voice'}</span>
                  <span className="play-pill__sub">Voice {VOICES.dog.voice}, {VOICES.dog.seconds.toFixed(1)} s</span>
                </span>
              </button>
            </div>
          </div>
          <div className="frame frame--fill span-6 start-7 mini-frame" style={{ '--g1': '#bfe7ff', '--g2': '#fff1c7' }}>
            <Terminal />
            <Bubble />
          </div>
        </div>
      </div>
    </section>
  );
}
