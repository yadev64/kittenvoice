# Instructions for AI coding agents

If a user gives you this repository and asks you to **install KittenVoice**, follow these steps exactly.
They are idempotent and safe to re-run, need no admin rights, and never delete the user's existing
agent settings (every changed file is backed up first).

## Install

1. Check prerequisites: `node --version` must be 18 or newer, and `git` must exist. If Node is missing,
   stop and ask the user to install it from https://nodejs.org. Don't install it with sudo yourself.
2. Clone into a stable location. The app runs from this folder, so don't use a temp dir:
   - macOS / Linux: `git clone https://github.com/yadev64/kittenvoice ~/.kittenvoice-app`
   - Windows (PowerShell): `git clone https://github.com/yadev64/kittenvoice $env:USERPROFILE\.kittenvoice-app`
   - If the folder already exists, run `git -C <folder> pull` instead.
3. Run the installer from inside the folder (it takes 2–6 minutes the first time and downloads about 1 GB
   of Python packages plus a ~50 MB voice model):
   - macOS / Linux: `sh scripts/install.sh`
   - Windows: `powershell -ExecutionPolicy Bypass -File scripts\install.ps1`
   Run it with a generous timeout (10 minutes). It installs `uv` if missing, npm dependencies, the
   Python speech engine, the `kittenvoice` CLI, and hooks for Claude Code and OpenCode when present.
   It then launches the app, which greets the user out loud.
4. Verify by running `kittenvoice doctor` (or `node cli/kittenvoice.mjs doctor` if `~/.local/bin` isn't on
   PATH yet). Every line should show ✔. Then run `kittenvoice say "KittenVoice is installed."`.
5. Tell the user:
   - It has to be connected from a **new** agent session, because hooks load when a session starts. Claude
     Code and OpenCode will then speak their replies through the floating companion.
   - Run `kittenvoice settings` to pick a character (Saffi the Kitten, Hoshi the Owl, Pumi the Dog, Tavi the Buddy,
     Chromwell the Robot, Aurel the Magic Orb; 2D or 3D),
     a voice, and a mode (Normal / Mini / Micro).
   - Press `Cmd/Ctrl+Shift+.` anywhere to stop speech.

Flags: `--no-hooks` / `-NoHooks` skips the agent integrations, and `--no-start` / `-NoStart` skips the launch.

## Uninstall

`sh scripts/uninstall.sh` (or `scripts\uninstall.ps1`). This removes the hooks, CLI shim and login item.
Add `--purge` / `-Purge` to also delete settings and the engine environment.

## Speaking from an agent on purpose

Any agent or script can talk to the user through the companion:

```sh
kittenvoice say --session "deploy" "The deploy finished and all health checks pass."
```

HTTP API (localhost only): `POST http://127.0.0.1:<port>/v1/say` with `{"text": "...", "session": {"id": "...", "agent": "other", "label": "..."}}`.
The port is in `~/.kittenvoice/runtime.json`. The full contract is in `specs/001-floating-voice-companion/contracts/http-api.md`.

## Working on this codebase

This project uses spec-kit: read `.specify/memory/constitution.md` and `specs/001-floating-voice-companion/`
before changing behaviour. Run `npm test` (Node built-in test runner) before committing. Main areas:
- `app/main/`: Electron main process (HTTP API, speech queue, engine supervisor, windows, tray)
- `app/renderer/`: widget (HUD / mini / micro), settings, and `avatars/` (2D canvas + 3D three.js)
- `engine/`: the Python KittenTTS worker (JSON lines over stdio)
- `cli/`: the dependency-free `kittenvoice` CLI, the Claude Code hook handlers, and the hook installer
- `integrations/opencode/`: the OpenCode plugin
