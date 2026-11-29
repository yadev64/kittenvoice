import CopyButton from './CopyButton.jsx';
import { BUY_ME_A_COFFEE_URL, GITHUB_URL, INSTALL_PROMPT } from '../config.js';

const chev = (
  <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MODES = [
  { href: '#normal', img: '/shots/widget-normal-owl-sm.webp', w: 380, h: 540, alt: 'The Normal panel with Hoshi the Owl, a session label, captions and history', title: 'Normal', line: 'Captions, labels and history' },
  { href: '#mini', img: '/shots/widget-mini-dog.webp', w: 380, h: 420, alt: 'The Mini bubble with Pumi the Dog and its session badge', title: 'Mini', line: 'A bubble with a session badge' },
  { href: '#micro', img: '/shots/widget-micro-dog-sm.webp', w: 520, h: 130, alt: 'The Micro pet on the taskbar edge with a speech bubble', title: 'Micro', line: 'A pet on your taskbar' },
];

export function Logo({ lazy = false }) {
  return (
    <a className="nav__logo" href="#top">
      <img loading={lazy ? 'lazy' : undefined} className="kv-logo" src="/favicon.png" alt="" width="28" height="28" />
      KittenVoice
    </a>
  );
}

export default function Nav() {
  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">Skip to content</a>
        <Logo />
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <a className="nav__link" href="#normal">Modes {chev}</a>
            <div className="nav__menu">
              <div className="wrap grid">
                {MODES.map((m) => (
                  <a key={m.href} className="menu-card span-4" href={m.href}>
                    <div className="panel menu-shot"><img loading="lazy" className="frame__img" src={m.img} alt={m.alt} width={m.w} height={m.h} decoding="async" /></div>
                    <span className="t-card">{m.title}</span>
                    <span className="t-small muted">{m.line}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
          <div className="nav__item"><a className="nav__link" href="#cast">Cast</a></div>
          <div className="nav__item"><a className="nav__link" href="#install">Install</a></div>
          <div className="nav__item"><a className="nav__link" href="#private">Privacy</a></div>
        </nav>
        <div className="nav__actions">
          <a className="nav__link" href={GITHUB_URL}>GitHub</a>
          <a className="btn btn--coffee nav-coffee" href={BUY_ME_A_COFFEE_URL} aria-label="Buy me a coffee">
            <img className="ic ic-20" src="/assets/icons/buymeacoffee.svg" alt="" width="20" height="20" />
            Buy me a coffee
          </a>
          <CopyButton text={INSTALL_PROMPT} label="Copy the install prompt" doneLabel="Copied" />
        </div>
        <a className="nav-coffee-mini" href={BUY_ME_A_COFFEE_URL} aria-label="Buy me a coffee" title="Buy me a coffee">
          <img src="/assets/icons/buymeacoffee.svg" alt="" width="22" height="22" />
        </a>
        <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
      </div>
    </header>
  );
}
