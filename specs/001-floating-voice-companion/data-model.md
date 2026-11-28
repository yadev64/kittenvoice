# Data Model: Floating Voice Companion

## Session
| Field | Type | Rules |
|---|---|---|
| `id` | string | Required, ≤128 chars. Agent-native id (Claude `session_id`, OpenCode `sessionID`, or `cli`). |
| `agent` | enum | `claude-code` \| `opencode` \| `cli` \| `other` (unknown values become `other`). |
| `label` | string | ≤60 chars. Defaults to basename of `cwd`, else agent name. |
| `cwd` | string? | Optional working directory. |
| `color` | string | Derived: stable hue from hash(agent+id) → `hsl(h 85% 62%)`. |
| `displayName` | string | Derived: `"<Agent> · <label>"`; when two live sessions share a label, append ` #<4 chars of id>`. |
| `lastActive` | number | ms epoch; sessions idle >6 h are dropped. |

## Utterance
| Field | Type | Rules |
|---|---|---|
| `id` | string | Generated (`u_<counter>_<rand>`). |
| `sessionId` | string | FK → Session. |
| `text` | string | Cleaned spoken text, 1..`maxChars`. Empty after cleanup → rejected with `204`-style `{skipped:true}`. |
| `raw` | bool | If true, text was not markdown-cleaned. |
| `voice`, `speed`, `language` | optional overrides | Validated against engine voices / 0.5–2.0. |
| `status` | enum | `queued → synthesizing → playing → done`; any → `cancelled`; synthesizing → `error`. |
| `createdAt` | number | ms epoch. |

**Queue rules**: FIFO across sessions. A new utterance from session S cancels S's queued and active utterance
(latest reply wins). `stop(S)` cancels S's items; `stop()` cancels all. History keeps the last 30 finished
utterances (text, session, time) for the HUD.

## Settings (`~/.kittenvoice/settings.json`)
| Key | Default | Rules |
|---|---|---|
| `model` | `KittenML/kitten-tts-2-nano` | Any HF repo id or local path. |
| `voice` | `Otis` | Must exist in engine voices for `language` (falls back to first voice). |
| `language` | `en` | Engine language key. |
| `speed` | `1.0` | 0.5–2.0. |
| `maxChars` | `500` | 80–4000. |
| `avatar` | `owl` | `kitten` \| `owl` \| `robot` \| `orb` \| `dog` \| `buddy`. |
| `style` | `3d` | `2d` \| `3d`. |
| `mode` | `normal` | `normal` \| `mini` \| `micro`. |
| `accent` | `#38e1ff` | CSS hex colour. |
| `muted` | `false` | |
| `greeting` | `true` | Speak a greeting on launch. |
| `microChase` | `true` | Chase the pointer in Micro mode. |
| `microSpeed` | `1.0` | 0.3–2.5 walking speed multiplier. |
| `launchAtLogin` | `false` | |
| `stopShortcut` | `CommandOrControl+Shift+.` | Electron accelerator. |
| `agents` | `{ "claude-code": true, "opencode": true, "cli": true }` | Disabled agent → `say` returns `{skipped:true}`. |
| `windows` | `{ normal:{x,y}, mini:{x,y}, microDisplayId }` | Clamped to visible displays on load. |

Unknown keys are preserved; invalid values revert to defaults individually.

## Avatar (registry entry)
`{ id, name, tagline, styles: ['2d','3d'], palette: {primary, secondary, eye, accent}, sounds: {poke, purr} }`

## Voice Model (engine state)
`{ id, state: 'idle'|'loading'|'ready'|'error', error?, voices: {lang: [names]}, sampleRate }`

## State transitions — Engine
`stopped → starting → loading(model) → ready`; `ready → loading` on model change; `loading → error` keeps the
previous model loaded if one was (the worker only swaps after the new one loads). Crash → restart with
backoff (1 s, 2 s, 5 s, max 30 s).
