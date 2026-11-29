<p align="center"><img src="assets/icon.png" width="96" alt=""></p>

<h1 align="center">KittenVoice</h1>

<p align="center"><b>A floating, lip-syncing companion that speaks for your AI coding agents.</b><br>
Claude Code and OpenCode talk back to you through a little Jarvis on your desktop: fully local, powered by <a href="https://github.com/KittenML/KittenTTS">KittenTTS</a>.</p>

<p align="center"><a href="https://kittenvoice.yadev.cc">Website</a> · <a href="https://buymeacoffee.com/yadev64">Buy me a coffee</a></p>

---

When your agent finishes a turn, KittenVoice reads the spoken part of its reply aloud: prose only, without code
blocks, tables, links or file paths. A character on your screen talks it out with its mouth in sync with the
audio and shows **which session is talking**. Type your next prompt and it stops at once.

- 🐱 **Six characters, 2D or 3D**: Saffi the Kitten, Hoshi the Owl, Pumi the Dog and Tavi the Buddy in a clean anime style (the 3D models are cel-shaded with painted anime faces), plus Chromwell, a chrome Robot, and Aurel, a Jarvis-style Magic Orb.
- 🎨 **Backgrounds that match the character**: each one has its own soft gradient. The Magic Orb gets the full Jarvis HUD.
- 🗣 **Real lip-sync**: the mouth follows the live audio (loudness opens it, the vowel brightness sets its width).
- 🧭 **Session-aware**: every voice carries a colour-coded label like `Claude Code · my-api` or `OpenCode · Fix login bug`. Several sessions queue politely instead of talking over each other.
- 🪟 **Three modes**:
  - **Normal**: a floating panel with live captions, history and controls (stop, mute, modes, settings, quit).
  - **Mini**: a small bubble with a session badge.
  - **Micro**: a tiny character lives on your taskbar. It walks back and forth, notices your mouse, chases it and pounces, reacts when you click it, and stops to talk when an agent speaks. Pick it up and carry it anywhere; let go (or flick it) and it falls, bounces and dusts itself off.
- 🎙 **Each character has its own voice**: Saffi → Serena, Hoshi → Edith, Pumi → Danny, Tavi → Grace, Chromwell → Max, Aurel → Otis (picked by measured pitch and expressiveness). Choose any other voice in Settings.
- 🪶 **Light on memory**: about 210 MB while quiet, about 400 MB while the voice engine is loaded (macOS physical footprint). The engine releases itself after 15 quiet minutes and wakes on the next reply.
- 🔒 **Local and private**: speech runs on your CPU. The API listens on `127.0.0.1` only and refuses browser requests.
- 🖥 **macOS, Windows and Linux**: one Electron app with the same behaviour everywhere.
- 🎛 **Settings**: pick the model, language, voice and speed, then hit **Test**. Also: accent colour, stop shortcut, launch at login, and per-agent switches.

## Install: just ask your agent

Paste this into Claude Code or OpenCode:

> Install KittenVoice from https://github.com/yadev64/kittenvoice — follow its AGENTS.md.

The agent clones the repo, runs the installer and wires up the hooks. When it's done, KittenVoice says hello.
Start a **new** agent session and your agent has a voice.

<details>
<summary>Manual install</summary>

Requirements: Node.js 18+ and git. The installer fetches [`uv`](https://docs.astral.sh/uv/) if needed, and `uv` brings its own Python.

```sh
git clone https://github.com/yadev64/kittenvoice ~/.kittenvoice-app
cd ~/.kittenvoice-app
sh scripts/install.sh                                         # macOS / Linux
# powershell -ExecutionPolicy Bypass -File scripts\install.ps1   # Windows
```

See [INSTALL.md](INSTALL.md) for details and troubleshooting.
</details>

## Use

| | |
|---|---|
| `kittenvoice say "Build finished"` | Speak anything (add `--session NAME` to label it) |
| `kittenvoice stop` | Silence it (or press <kbd>Cmd/Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>.</kbd> anywhere) |
| `kittenvoice mode normal\|mini\|micro` | Switch the widget mode |
| `kittenvoice settings` | Open settings |
| `kittenvoice set avatar robot` · `set style 2d` · `set voice Serena` | Change settings from the terminal |
| `kittenvoice mute` / `unmute` | Captions and lip-sync keep working while muted |
| `kittenvoice status` · `doctor` | What's running, and what's missing |
| `kittenvoice install-hooks` / `uninstall-hooks` | Connect or disconnect Claude Code and OpenCode |

In the widget: drag it anywhere, click the character to poke it, double-click the Mini bubble or the Micro pet to bring back the full widget, and right-click for a menu (modes, mute, settings, quit).
The tray / menu-bar icon has every option.

## How it works

```
Claude Code ──Stop hook──┐                       ┌─────────────── KittenVoice (Electron) ───────────────┐
OpenCode ────plugin──────┼─► POST /v1/say ──────►│ HTTP API ─► speech queue ─► Python KittenTTS worker   │
kittenvoice CLI ─────────┘   (127.0.0.1)         │                 │            (uv venv, JSON lines)     │
                                                 │                 ▼                                      │
                                                 │  widget: Web Audio playback ─► analyser ─► avatar rig  │
                                                 └────────────────────────────────────────────────────────┘
```

- **Claude Code**: a `Stop` hook reads only the tail of the transcript, takes the final assistant message and
  sends it in under 200 ms. A `UserPromptSubmit` hook stops that session's speech. If the app isn't running,
  a detached helper starts it, so your agent never waits.
- **OpenCode**: a plugin in `~/.config/opencode/plugins/` listens for `session.idle` and skips sub-agent
  sessions. `chat.message` silences it.
- **Engine**: a Python worker streams 24 kHz PCM chunks while it synthesises, so playback starts after the
  first sentence.
- **Avatars**: a shared rig (`mouthOpen`, `mouthWide`, `blink`, gaze, walk cycle, reactions) drives
  procedural Canvas 2D and three.js characters. There are no external art assets.

The HTTP API, CLI, engine protocol and avatar rig are all specified in
[`specs/001-floating-voice-companion/contracts/`](specs/001-floating-voice-companion/contracts/).

## Configuration

Settings live in `~/.kittenvoice/settings.json` (`runtime.json` holds the port, and `logs/` holds the logs).
Models: `kitten-tts-2-nano` (default, fast on any CPU), `kitten-tts-2-mini`, `kitten-tts-2`, or any Hugging
Face id. KittenTTS 2 ships voices in English, German, Spanish, Italian, Portuguese, Russian, Hindi and French.

**Linux note**: KittenVoice runs through XWayland on Wayland sessions, because native Wayland doesn't let
apps position windows or read the pointer. Set `KITTENVOICE_WAYLAND=1` to force native Wayland; Micro mode's
mouse chase won't work there.

## Develop

```sh
npm install && uv sync --project engine
npm start            # run the app from source
npm test             # unit + API contract tests
npm run engine:smoke # synthesise one sentence with the real engine
```

You can preview the avatars and the widget in any browser:
`python3 -m http.server 8765`, then open `/app/renderer/avatars/preview.html` or
`/app/renderer/widget/index.html?speak&mode=micro`.

This project is built spec-first with [spec-kit](https://github.com/github/spec-kit): the principles are in
`.specify/memory/constitution.md`, and the design is in `specs/`. New characters are welcome. Each one is a
single file per style that follows [`contracts/avatar-rig.md`](specs/001-floating-voice-companion/contracts/avatar-rig.md).

## Support

KittenVoice is free and always will be. If it keeps you company while your agents work, you can
[buy me a coffee](https://buymeacoffee.com/yadev64). Thank you!

## License and credits

KittenVoice is MIT-licensed. **Powered by KittenML**: speech comes from [KittenTTS](https://github.com/KittenML/KittenTTS)
(Apache-2.0). The default `kitten-tts-2-nano` model is Apache-2.0. The optional large `kitten-tts-2` model is under the
[Stellon Labs Community License](https://huggingface.co/KittenML/kitten-tts-2/blob/main/LICENSE.md), which allows
research, non-commercial and limited commercial use; read it before you select that model. KittenVoice is an
independent project, not affiliated with KittenML or Stellon Labs, and downloads models from Hugging Face rather
than redistributing them. See [NOTICE](NOTICE).
