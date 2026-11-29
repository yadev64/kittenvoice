# Installing KittenVoice

> Using an AI agent? Point it at [AGENTS.md](AGENTS.md); it holds the exact, agent-safe steps.

## Requirements
- **Node.js 18+** and **git**.
- About 1.5 GB of free disk space: Python packages for the engine plus a ~50 MB voice model.
- macOS 12+, Windows 10+, or a Linux desktop (X11, or Wayland via XWayland).

You don't need Python, Rust or admin rights. The installer fetches [uv](https://docs.astral.sh/uv/) into
`~/.local/bin` if needed, and uv provides Python 3.12.

## Steps
```sh
git clone https://github.com/yadev64/kittenvoice ~/.kittenvoice-app
cd ~/.kittenvoice-app
sh scripts/install.sh                                            # macOS / Linux
powershell -ExecutionPolicy Bypass -File scripts\install.ps1     # Windows
```

The installer:
1. installs npm dependencies (Electron, three.js);
2. creates `engine/.venv` with KittenTTS (`uv sync --project engine`);
3. downloads and warms `KittenML/kitten-tts-2-nano`;
4. installs the `kittenvoice` CLI (`~/.local/bin/kittenvoice`, or `%USERPROFILE%\.kittenvoice\bin` on Windows);
5. connects Claude Code (it adds hooks to `~/.claude/settings.json` and keeps a backup next to the file) and
   OpenCode (it adds `~/.config/opencode/plugins/kittenvoice.js`);
6. launches the app.

Re-running the installer is safe. Agent sessions that were already open need a restart to pick up the hooks.

## Troubleshooting
- Run `kittenvoice doctor` first. It checks every piece and tells you the fix.
- **No sound, but the mouth moves**: check that mute is off (`kittenvoice unmute`) and that your system
  output device is correct.
- **"Engine error"**: see `~/.kittenvoice/logs/kittenvoice.log`. Re-run `uv sync --project engine`.
- **Linux, black window background**: your desktop has no compositor. Enable one (most desktops have it on by default).
- **Linux, synthesis fails**: install `libsndfile1` (`sudo apt install libsndfile1`).
- **Port clash**: KittenVoice picks the next free port after 47290 and records it in `~/.kittenvoice/runtime.json`.

## Uninstall
```sh
sh scripts/uninstall.sh            # add --purge to also delete settings and the engine env
powershell -ExecutionPolicy Bypass -File scripts\uninstall.ps1   # Windows (-Purge)
```
