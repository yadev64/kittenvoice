// Turn an agent's markdown reply into something worth hearing: prose only, trimmed to whole sentences.
// Shared by the app (server) and the CLI, so it must stay dependency-free.

const SYMBOLS = [
  [/→|->|=>/g, ' to '],
  [/←|<-/g, ' from '],
  [/≈|~(?=\s?\d)/g, 'about '],
  [/≥|>=/g, ' at least '],
  [/≤|<=/g, ' at most '],
  [/\s[—–]\s/g, ', '],
  [/[—]/g, ', '],
  [/(\d)\s?–\s?(\d)/g, '$1 to $2'],
  [/&/g, ' and '],
  [/✅|✔️?|☑️?/g, ''],
  [/❌|✗|✘/g, ''],
  [/⚠️?/g, 'Warning:'],
  [/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]️?/gu, ''],
];

export function speakable(md, limit = 500) {
  if (typeof md !== 'string') return '';
  let t = md.replace(/\r\n?/g, '\n');
  t = t.replace(/<(system-reminder|thinking|antml[^>]*)>[\s\S]*?<\/\1>/g, ' '); // hidden blocks
  t = t.replace(/```[\s\S]*?(```|$)/g, '\n');                // fenced code (even unterminated)
  t = t.replace(/~~~[\s\S]*?(~~~|$)/g, '\n');
  t = t.replace(/^\s*\|.*\|\s*$/gm, '');                      // table rows
  t = t.replace(/^\s*[-=]{3,}\s*$/gm, '');                    // rules
  t = t.replace(/^\s{4,}\S.*$/gm, '');                        // indented code
  t = t.replace(/<\/?[a-z][^>]*>/gi, ' ');                    // html tags
  t = t.replace(/!\[[^\]]*\]\([^)]*\)/g, '');                 // images
  t = t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');              // links → text
  t = t.replace(/`([^`\n]*)`/g, (_, c) => (c.length < 30 && !/[\/\\{}();=<>]/.test(c) ? c : '')); // short inline code only
  t = t.replace(/https?:\/\/\S+/g, '');
  t = t.replace(/(^|[\s(])(?:~|\.{1,2})?[\/\\][\w.@\/\\-]+/g, '$1');   // unix-ish paths
  t = t.replace(/\b[A-Za-z]:\\[\w.\\ -]+/g, '');              // windows paths
  t = t.replace(/\b[\w-]+\.(?:js|mjs|cjs|ts|tsx|jsx|py|json|md|css|html|sh|ps1|toml|yml|yaml|rs|go|java|swift|kt|c|h|cpp|lock)(?::\d+(?::\d+)?)?\b/g, '');
  t = t.replace(/^#{1,6}\s*/gm, '');
  t = t.replace(/^\s*>\s?/gm, '');
  t = t.replace(/^\s*(?:[-*+•]|\d+[.)])\s+(?:\[[ xX]\]\s*)?/gm, '');
  t = t.replace(/(\*\*|__)(.+?)\1/g, '$2');
  t = t.replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, '$1$2');
  t = t.replace(/~~(.+?)~~/g, '$1');
  for (const [re, rep] of SYMBOLS) t = t.replace(re, rep);
  t = t.replace(/[*_#`|]/g, ' ');

  // End each non-empty line with punctuation so list items become sentences.
  const lines = t.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => /[\p{L}\p{N}]/u.test(l));
  t = lines.map((l) => (/[.!?:;,]$/.test(l) ? l : l + '.')).join(' ');
  t = t.replace(/\s+([.,!?;:])/g, '$1').replace(/([.,!?;:])\1+/g, '$1').replace(/:\./g, '.').replace(/,\./g, '.');
  t = t.replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim().replace(/[:;,]$/, '.');
  return trimToSentences(t, limit);
}

export function trimToSentences(t, limit) {
  if (!limit || t.length <= limit) return t;
  const sentences = t.match(/[^.!?]+[.!?]+(?:["')\]]+)?\s*|[^.!?]+$/g) || [t];
  let out = '';
  for (const s of sentences) {
    if ((out + s).trim().length > limit) break;
    out += s;
  }
  out = out.trim();
  if (out) return out;
  // A single sentence longer than the limit: cut at a word boundary.
  const cut = t.slice(0, limit);
  const sp = cut.lastIndexOf(' ');
  return (sp > limit * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:\s]+$/, '') + '.';
}
