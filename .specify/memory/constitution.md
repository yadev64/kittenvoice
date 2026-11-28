<!--
Sync Impact Report
- Version change: template → 1.0.0
- Principles added: I. Local-First & Private; II. One Service, Many Callers; III. Same Feel on Every OS;
  IV. Agent-Installable; V. Never Block the Agent; VI. Delight With Restraint
- Sections added: Technical Constraints, Development Workflow, Governance
- Deferred TODOs: none
-->
# KittenVoice Constitution

## Core Principles

### I. Local-First & Private
All speech synthesis MUST run on the user's machine with KittenTTS. No text, audio, or telemetry
leaves the machine; the only network access is the one-time model download from Hugging Face.
Every server socket MUST bind to `127.0.0.1` and MUST reject browser-originated requests (requests
carrying an `Origin` header that is not the app's own) so no web page can drive the voice.
Rationale: agents read private code and conversations aloud; the voice must never become a leak.

### II. One Service, Many Callers
KittenVoice is a single long-running desktop service with one documented HTTP API and one CLI
(`kittenvoice`). Every agent integration (Claude Code, OpenCode, scripts) MUST go through that
public API; no integration may reach into internals. The API contract is versioned and lives in
`specs/*/contracts/`. Every utterance MUST carry a session identity so the user can tell who is talking.
Rationale: new agents can be supported by writing a thin adapter, not by changing the core.

### III. Same Feel on Every OS
macOS, Windows and Linux (X11 and Wayland where the compositor allows) are first-class. Features MUST
NOT depend on OS-only APIs without a working fallback, and platform differences MUST be isolated in a
single platform module. Audio playback happens inside the app (Web Audio), not through OS players.
Rationale: an open-source tool is judged on the platform its newest user happens to run.

### IV. Agent-Installable
A user MUST be able to install KittenVoice by handing the GitHub URL to an AI coding agent. The repo
MUST ship an `AGENTS.md`/`INSTALL.md` with exact, idempotent, non-interactive steps and one install
script per OS family. Installs MUST NOT require admin rights, a Rust toolchain, or editing files by hand,
and MUST be reversible with an uninstall command that restores agent settings it changed.
Rationale: the install path is the product's first impression.

### V. Never Block the Agent
Calls from agent hooks MUST return in under 200 ms and MUST NOT fail the agent's turn: errors are
swallowed and logged, speech is fire-and-forget, and the service auto-starts on demand. A new user
prompt MUST be able to silence speech immediately.
Rationale: a voice that slows down or breaks the coding loop gets uninstalled.

### VI. Delight With Restraint
The avatar is the face of the product: lip-sync, idle life, and playful behaviour are core features,
not polish. But the widget MUST stay out of the way: it never steals keyboard focus, is click-through
where it shows nothing, idles at under 3% CPU, and every animated mode can be switched off.
Rationale: "Jarvis" feels magical because it is present without being in the way.

## Technical Constraints

- Desktop shell: Electron (cross-platform transparent, always-on-top windows; no native toolchain).
- Rendering: web tech only (Canvas/SVG for 2D, three.js for 3D), bundled locally, no CDN at runtime.
- Speech engine: Python KittenTTS worker managed by `uv`, spawned and supervised by the app.
- Configuration: one JSON settings file in `~/.kittenvoice/` on every OS (easy for agents and humans to
  find); the UI and CLI both edit it.
- Dependencies are pinned; anything added MUST be justified by a feature in the spec.

## Development Workflow

- Spec-driven: every feature goes spec → plan → tasks → implement under `specs/`.
- Pure logic (text cleanup, queueing, viseme mapping, chase physics, settings) MUST have unit tests;
  the HTTP API MUST have contract tests. Visual behaviour is verified by running the app.
- Each task ends in a working, runnable state; commits are small and describe the user-visible change.

## Governance

This constitution supersedes other practices in this repo. Amendments require a PR that updates this
file, bumps the version (MAJOR: principle removed/redefined; MINOR: principle added or expanded;
PATCH: wording), and notes the impact on open specs. Reviews MUST check new work against the six
principles; any violation needs a written justification in the plan's Complexity Tracking table.

**Version**: 1.0.0 | **Ratified**: 2026-11-29 | **Last Amended**: 2026-11-29
