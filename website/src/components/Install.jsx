import CopyButton from './CopyButton.jsx';
import { CLONE_UNIX, CLONE_WINDOWS, INSTALL_PROMPT } from '../config.js';

function Code({ text, label, id, hidden, labelledBy }) {
  return (
    <div className="code" id={id} role={id ? 'tabpanel' : undefined} aria-labelledby={labelledBy} hidden={hidden}>
      <pre><code>{text}</code></pre>
      <CopyButton variant="icon" text={text} label={label} />
    </div>
  );
}

export default function Install() {
  return (
    <section
      className="section ground-surface"
      id="install"
      aria-labelledby="install-h"
      data-moment="line-carries-colour"
      data-moment-opts='{"from": "base"}'
    >
      <div className="wrap">
        <div className="section-head">
          <h2 id="install-h">Install KittenVoice by asking your agent</h2>
        </div>
        <div className="grid fill install-grid">
          <article className="card span-6 install-card">
            <h3>Paste one line into Claude Code or OpenCode</h3>
            <p>The agent clones the repo, runs the installer and connects the hooks. KittenVoice says hello when it is done.</p>
            <Code text={INSTALL_PROMPT} label="Copy the install prompt" />
            <p className="install-card__foot">Start a new agent session afterwards, and that agent has a voice.</p>
            <div className="panel panel--flush settings-shot">
              <img loading="lazy" className="frame__img" srcSet="/shots/settings-voice-sm.webp 640w, /shots/settings-voice.webp 1280w" sizes="(max-width: 1023px) 100vw, 628px" src="/shots/settings-voice.webp" width="1280" height="914" alt="The Voice settings under Hoshi the Owl: KittenTTS 2 nano as the model, English, and Edith picked among the voices" style={{ objectPosition: '100% 0%' }} />
            </div>
          </article>
          <article className="card span-6 install-card">
            <h3>Clone it and run the installer</h3>
            <p>Needs Node.js 18 or later and git. The installer fetches uv, and uv brings its own Python 3.12.</p>
            <div className="tabs" role="tablist" aria-label="Your system">
              <button type="button" className="tab" role="tab" id="tab-unix" aria-controls="code-unix" aria-selected="true">macOS and Linux</button>
              <button type="button" className="tab" role="tab" id="tab-win" aria-controls="code-win" aria-selected="false" tabIndex={-1}>Windows</button>
            </div>
            <Code id="code-unix" labelledBy="tab-unix" text={CLONE_UNIX} label="Copy the macOS and Linux commands" />
            <Code id="code-win" labelledBy="tab-win" hidden text={CLONE_WINDOWS} label="Copy the Windows commands" />
            <div className="panel panel--flush settings-shot">
              <img loading="lazy" className="frame__img" srcSet="/shots/settings-character-sm.webp 640w, /shots/settings-character.webp 1280w" sizes="(max-width: 1023px) 100vw, 628px" src="/shots/settings-character.webp" width="1280" height="914" alt="The Character settings: six cards for Saffi, Hoshi, Pumi, Tavi, Chromwell and Aurel, with 3D and 2D" style={{ objectPosition: '100% 30%' }} />
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
