import { BUY_ME_A_COFFEE_URL, GITHUB_URL } from '../config.js';
import Lineup from './Lineup.jsx';

export default function Support() {
  return (
    <section className="section" id="support" aria-labelledby="support-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="support-h">Support KittenVoice with a coffee. <span className="muted">It is free and MIT-licensed.</span></h2>
        </div>
        <div className="grid grid--top fill">
          <div className="span-5 split-col coffee-words">
            <p className="t-lead">
              There is no paid tier and no account. If the cast keeps you company while your agents work, a coffee says thanks and
              keeps the project going.
            </p>
            <div className="btn-row">
              <a className="btn btn--coffee" href={BUY_ME_A_COFFEE_URL}>
                <img loading="lazy" className="ic ic-20" src="/assets/icons/buymeacoffee.svg" alt="" width="20" height="20" />
                Buy me a coffee
              </a>
            </div>
            <p className="coffee-alt">
              Or <a className="inline-link" href={GITHUB_URL}>star the repo on GitHub</a> so other developers find it.
            </p>
            <a className="coffee-qr split-col__end" href={BUY_ME_A_COFFEE_URL} aria-label="Buy me a coffee (QR code for your phone)">
              <span className="coffee-qr__code" aria-hidden="true" />
              <span className="coffee-qr__label">Scan with<br />your phone</span>
            </a>
          </div>
          <div className="frame span-6 start-7 coffee-frame">
            <Lineup className="coffee-frame__cast" />
          </div>
        </div>
      </div>
    </section>
  );
}
