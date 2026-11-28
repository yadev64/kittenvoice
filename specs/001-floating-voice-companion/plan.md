# Implementation Plan: Floating Voice Companion

**Branch**: `001-floating-voice-companion` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-floating-voice-companion/spec.md`

## Summary

KittenVoice is an Electron desktop app that floats an animated, lip-syncing avatar above every window
and speaks for AI coding agents. Inside it, the Electron main process owns a localhost HTTP API, a
speech queue and a supervised Python KittenTTS worker (managed by `uv`). Audio is streamed as PCM
chunks to the widget renderer. The renderer plays it with Web Audio and drives the avatar's mouth
from a live analyser. A dependency-free Node CLI (`kittenvoice`) gives agents and scripts a stable
entry point and installs the Claude Code hooks and the OpenCode plugin. One widget window changes
shape between Normal (HUD panel), Mini (bubble) and Micro (a bottom-of-screen strip where the
character walks, chases the pointer and stops to talk).

## Technical Context

**Language/Version**: JavaScript (ES2023, ESM) on Node 18+ / Electron 45; Python 3.12 for the engine

**Primary Dependencies**: electron 45.5.0, three 0.187.0 (3D avatars); engine: kittenml 0.9.8 (KittenTTS),
numpy. No bundler, no frontend framework.

**Storage**: JSON files in `~/.kittenvoice/` (`settings.json`, `runtime.json`, `logs/`)

**Testing**: `node --test` (unit + HTTP contract tests with a fake engine); engine smoke script

**Target Platform**: macOS 12+, Windows 10+, Linux (X11; Wayland via XWayland)

**Project Type**: desktop-app + CLI + agent integrations

**Performance Goals**: first audio ≤1.5 s with a warm model; 60 fps avatar while speaking,
≤30 fps idle; hook commands return in <200 ms

**Constraints**: offline after model download; idle CPU <3% (Normal/Mini) and <6% (Micro); no admin
rights to install; never takes keyboard focus

**Scale/Scope**: 1 user, ~1–10 concurrent agent sessions, 6 characters × 2 styles, 3 modes

## Constitution Check

| Principle | How the design complies | Status |
|---|---|---|
| I. Local-First & Private | KittenTTS runs locally. The server binds `127.0.0.1` and rejects any `Origin` header and any `Host` other than `127.0.0.1`/`localhost` (blocks browser and DNS-rebinding attacks). No telemetry. | ✅ |
| II. One Service, Many Callers | Single HTTP API `/v1/*` ([contracts/http-api.md](./contracts/http-api.md)). The CLI, Claude hooks and OpenCode plugin all use it. Every `say` carries a `session`. | ✅ |
| III. Same Feel on Every OS | Electron windows plus Web Audio playback. All OS differences live in `app/main/platform.js`. Pointer tracking uses `screen.getCursorScreenPoint()` polling, which works the same everywhere, instead of forwarded mouse events (not available on Linux). | ✅ |
| IV. Agent-Installable | `AGENTS.md` and `INSTALL.md`, plus `scripts/install.sh` and `scripts/install.ps1` (idempotent, no admin). `uv` is fetched into the user's home if missing. `kittenvoice uninstall-hooks` restores settings. | ✅ |
| V. Never Block the Agent | Hooks run a short CLI with a 300 ms HTTP timeout. When the app is down, a detached child starts it and delivers the message. Every hook exits 0. A `stop` on the user's prompt cancels that session immediately. | ✅ |
| VI. Delight With Restraint | `focusable:false` windows, click-through except on the character/panel, frame rate drops to idle, and chase/walk/greeting can each be switched off. | ✅ |

Post-design re-check: no violations, and Complexity Tracking is empty.

## Project Structure

### Documentation (this feature)

```text
specs/001-floating-voice-companion/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/ (http-api.md, cli.md, engine-protocol.md, avatar-rig.md)
└── tasks.md
```

### Source Code (repository root)

```text
app/
├── main/                 # Electron main process
│   ├── main.js           # app lifecycle, single-instance lock, wiring
│   ├── server.js         # HTTP API (/v1/*)
│   ├── speech-queue.js   # utterance queue, per-session replace/cancel
│   ├── engine.js         # supervises the Python worker (JSON-lines over stdio)
│   ├── sessions.js       # session registry, labels, colours
│   ├── settings.js       # load/validate/save ~/.kittenvoice/settings.json
│   ├── windows.js        # widget + settings windows, modes, drag, pointer polling
│   ├── tray.js           # tray / menu-bar menu, global shortcut
│   └── platform.js       # OS-specific bits (window levels, Linux switches, paths)
├── preload/              # contextBridge APIs (CommonJS)
├── renderer/
│   ├── widget/           # HUD, mini bubble, micro stage, audio player, lip-sync
│   ├── settings/         # settings UI
│   └── avatars/          # rig.js, registry.js, 2d/*.js, 3d/*.js
└── shared/               # speakable.js (markdown → speech), constants
cli/
├── kittenvoice.mjs       # CLI entry (zero dependencies)
├── client.mjs            # runtime discovery + HTTP client + autostart
├── claude.mjs            # Claude Code hook handlers + transcript reader
└── install-hooks.mjs     # Claude settings.json + OpenCode plugin install/uninstall
integrations/opencode/kittenvoice.js
engine/                   # pyproject.toml, uv.lock, kittenvoice_engine/worker.py
scripts/                  # install.sh, install.ps1, uninstall.sh, uninstall.ps1
tests/unit/  tests/contract/
AGENTS.md  INSTALL.md  README.md  LICENSE
```

**Structure Decision**: Single repository with one Electron app, one CLI and one Python engine. The CLI
is plain Node so hooks start quickly (~40 ms) without loading Electron.

## Complexity Tracking

No constitution violations to justify.
