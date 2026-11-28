import { useEffect, useState } from 'react';
import { IconCopy } from './icons.jsx';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    t.remove();
    return ok;
  }
}

/**
 * A button that copies `text`. `label` is its words; after a copy it says so for two seconds.
 * variant: 'primary' | 'secondary' | 'icon' (a small square inside a code block).
 */
export default function CopyButton({ text, label, doneLabel = 'Copied. Paste it into your agent', variant = 'primary', className = '', xl = false }) {
  const [state, setState] = useState('idle');
  useEffect(() => {
    if (state === 'idle') return undefined;
    const t = setTimeout(() => setState('idle'), 2200);
    return () => clearTimeout(t);
  }, [state]);
  const onClick = async () => setState((await copyText(text)) ? 'done' : 'fail');
  const said = state === 'done' ? doneLabel : state === 'fail' ? 'Select the text to copy it' : label;
  if (variant === 'icon') {
    return (
      <button type="button" className={`copy-icon ${className}`} onClick={onClick} aria-label={state === 'done' ? 'Copied' : label}>
        <IconCopy done={state === 'done'} />
        <span className="copy-icon__said" aria-live="polite">{state === 'done' ? 'Copied' : ''}</span>
      </button>
    );
  }
  return (
    <button type="button" className={`btn btn--${variant}${xl ? ' btn--xl' : ''} ${className}`} onClick={onClick} data-copied={state === 'done' || undefined}>
      <span aria-live="polite">{said}</span>
    </button>
  );
}
