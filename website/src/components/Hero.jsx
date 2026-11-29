import { useRef } from 'react';
import Widget, { PlayCard, useFit } from './Widget.jsx';
import CopyButton from './CopyButton.jsx';
import { GITHUB_URL, INSTALL_PROMPT, KITTENTTS_URL } from '../config.js';

export default function Hero() {
  const fitRef = useRef(null);
  useFit(fitRef);
  return (
    <section className="hero hero--collage" data-enter aria-labelledby="hero-h">
      <div className="wrap">
        <div className="hero-text grid hero__grid">
          <div className="hero__text span-5">
            <h1 id="hero-h">A voice and a face for your coding agent</h1>
            <p className="hero__lead">
              When Claude Code or OpenCode finishes a turn, KittenVoice reads the reply aloud while a character on your desktop
              lip-syncs it. Start typing and it goes quiet.
            </p>
            <div className="btn-row">
              <CopyButton text={INSTALL_PROMPT} label="Copy the install prompt" />
              <a className="btn btn--secondary" href={GITHUB_URL}>View on GitHub</a>
            </div>
            <p className="hero__proof">Runs 100% on your machine with <a className="inline-link" href={KITTENTTS_URL}>KittenTTS</a> behind the scenes · about 210 MB idle · free, MIT licence</p>
          </div>
          <div className="hero__art span-6 start-7 kv-art" style={{ '--g1': '#ffe3c4', '--g2': '#ffb3c2' }}>
            <div className="kv-art__fit ui-app" ref={fitRef}>
              <Widget id="kitten" />
              <PlayCard id="kitten" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
