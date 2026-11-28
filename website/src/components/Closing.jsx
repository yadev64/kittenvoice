import CopyButton from './CopyButton.jsx';
import { Logo } from './Nav.jsx';
import { BUY_ME_A_COFFEE_URL, GITHUB_URL, INSTALL_PROMPT, KITTENTTS2_LICENSE_URL, KITTENTTS_URL } from '../config.js';

export default function Closing() {
  return (
    <footer className="footer closing footer--dark ground-inverse" id="contact" aria-labelledby="close-h">
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">Get KittenVoice from GitHub</h2>
            <p>
              <a className="repo-link" href={GITHUB_URL}>
                <img loading="lazy" className="ic ic-28 ic-ink" src="/assets/icons/github.svg" alt="" width="28" height="28" />
                github.com/yadev64/kittenvoice
              </a>
            </p>
          </div>
          <div className="btn-row close-row">
            <CopyButton text={INSTALL_PROMPT} label="Copy the install prompt" />
            <a className="btn btn--coffee" href={BUY_ME_A_COFFEE_URL}>
              <img loading="lazy" className="ic ic-20" src="/assets/icons/buymeacoffee.svg" alt="" width="24" height="24" />
              Buy me a coffee
            </a>
          </div>
        </div>
        <div className="closing__links">
          <div className="grid">
            <div className="span-4 stack-4">
              <Logo lazy />
              <p className="footer__lede">A local voice and a lip-syncing character for Claude Code and OpenCode.</p>
            </div>
            <div className="span-2 footer__col">
              <h3>Modes</h3>
              <ul>
                <li><a href="#normal">Normal</a></li>
                <li><a href="#mini">Mini</a></li>
                <li><a href="#micro">Micro</a></li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Product</h3>
              <ul>
                <li><a href="#cast">Cast</a></li>
                <li><a href="#install">Install</a></li>
                <li><a href="#private">Privacy</a></li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Project</h3>
              <ul>
                <li><a href={GITHUB_URL}>Source code</a></li>
                <li><a href={`${GITHUB_URL}#license`}>MIT licence</a></li>
                <li><a href={KITTENTTS_URL}>KittenTTS</a></li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Support</h3>
              <ul>
                <li><a href={BUY_ME_A_COFFEE_URL}>Buy me a coffee</a></li>
                <li><a href={`${GITHUB_URL}/issues`}>Report an issue</a></li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>© 2026 KittenVoice. Powered by KittenML.</span>
            <span className="footer__credits">
              Voices by <a href={KITTENTTS_URL}>KittenTTS (Apache-2.0)</a> · The optional KittenTTS 2 model is under the{' '}
              <a href={KITTENTTS2_LICENSE_URL}>Stellon Labs Community License</a>
            </span>
            <span>The voice clips on this page were generated with kitten-tts-2-nano (Apache-2.0) and play as recordings; the characters and lip-sync run live in your browser. Claude Code, OpenCode and GitHub are trademarks of their owners.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
