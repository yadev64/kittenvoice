# Product

<!-- impeccable:product-schema 1 -->

## Platform

web (marketing site) for a desktop app (macOS, Windows, Linux)

## Stack

Marketing site: React (Vite) in `website/`, deployed by the owner to Vercel from that folder. The desktop app itself is
Electron + a Python KittenTTS engine (see README.md).

## Users

Developers who already work with AI coding agents (Claude Code, OpenCode) in a terminal. They run several agent
sessions, look away while agents work, and want to *hear* when an agent finishes and what it said, without reading
every reply. They are comfortable cloning a repo or asking their agent to install something.

## Product Purpose

KittenVoice gives coding agents a voice and a face. When an agent finishes a turn, a small floating character on the
desktop speaks the reply aloud with lip-sync, labels which session is talking, and goes quiet the moment the user
types again. Success: developers install it by handing the GitHub URL to their agent and keep it running all day.

## Positioning

- Fully local and private: speech is synthesised on the user's machine with KittenTTS; nothing leaves it.
- Session-aware: every utterance is labelled with its agent and project; several sessions queue instead of overlapping.
- A character, not a notification: anime-style Saffi (Kitten), Hoshi (Owl), Pumi (Dog), Tavi (Buddy), plus
  Chromwell (a chrome Robot) and Aurel (a Jarvis-style Magic Orb), each with its own voice, in 2D or 3D.
- Installs by asking your agent ("Install KittenVoice from github.com/yadev64/kittenvoice").
- Free and open source (MIT).

## Operating Context

The widget floats above the editor/terminal. Three modes: Normal (panel with captions + history), Mini (bubble with
session badge), Micro (a tiny pet walking on the taskbar that chases the mouse, can be picked up and thrown, and stops
to talk). Controlled from the widget, tray, settings window, a `kittenvoice` CLI and a localhost HTTP API.

## Capabilities and Constraints

- Agents: Claude Code (hooks), OpenCode (plugin), any script via `kittenvoice say`.
- Voices: KittenTTS 2 nano (default) and other KittenTTS models; English voices Eleanor, Martha, Serena, Iris, Grace,
  Edith, Otis, Vincent, Max, Danny, plus de/es/it/pt/ru/hi/fr voices.
- Character → voice: Saffi (Kitten) Serena, Hoshi (Owl) Edith, Pumi (Dog) Danny, Tavi (Buddy) Grace,
  Chromwell (Robot) Max, Aurel (Orb) Otis. Names were checked against existing characters, mascots and apps.
- Memory (macOS physical footprint): ~210 MB idle with the engine released, ~400 MB with it loaded.
- Repo: https://github.com/yadev64/kittenvoice · License MIT.
- Undecided: Buy Me a Coffee link (placeholder until the owner provides it); custom domain.

## Brand Commitments

Name: KittenVoice. Playful but competent; "Jarvis for your terminal" is the feeling the owner asked for.

## Evidence on Hand

Real product screenshots can be rendered from the app (widget demo mode, settings window, avatar preview). Real voice
samples can be generated with the bundled engine. There are no testimonials, user counts, stars, press or benchmarks
beyond the measured memory figures; do not invent any.

## Product Principles

1. Delight that stays out of the way.
2. Local-first and private by default.
3. One command (or one sentence to your agent) to install.
4. Honest claims only.
