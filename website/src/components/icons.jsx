// Line glyphs from the app's own widget (one stroke, one weight), plus play and copy.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const IconStop = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><rect x="7" y="7" width="10" height="10" rx="2" /></svg>
);

export const IconMute = ({ muted }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...P}>
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    {muted ? <path d="M16 9l5 6M21 9l-5 6" /> : <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />}
  </svg>
);

export const IconPlay = ({ playing }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...P}>
    {playing ? <rect x="7" y="7" width="10" height="10" rx="2" /> : <path d="M8 5.5v13l11-6.5z" />}
  </svg>
);

export const IconCopy = ({ done }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...P}>
    {done ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : (<><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>)}
  </svg>
);

export const IconExpand = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...P}><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></svg>
);
