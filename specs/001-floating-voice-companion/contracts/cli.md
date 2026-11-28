# Contract: `kittenvoice` CLI

Zero-dependency Node script. Exit code 0 on success, 1 on user error, 2 when the app can't be reached
(except `hook *` commands, which always exit 0 and print nothing).

| Command | Behaviour |
|---|---|
| `kittenvoice say [--session NAME] [--agent A] [--raw] [--voice V] [--speed N] [TEXT…]` | Speak TEXT (or stdin). Starts the app if needed and waits ≤60 s for it. |
| `kittenvoice stop [--session ID]` | Stop speech (all or one session). |
| `kittenvoice status [--json]` | App/engine state, port, model, mode. |
| `kittenvoice start` / `quit` | Launch the app detached / quit it. |
| `kittenvoice mode normal\|mini\|micro` | Switch widget mode. |
| `kittenvoice mute` / `unmute` | Mute toggle. |
| `kittenvoice settings` | Open the settings window. |
| `kittenvoice set KEY VALUE` | Patch one setting (e.g. `set voice Serena`). |
| `kittenvoice install-hooks [--claude] [--opencode]` | Add integrations (default: every agent found). Idempotent, backs up first. |
| `kittenvoice uninstall-hooks` | Remove everything install-hooks added. |
| `kittenvoice doctor` | Check Node, uv, engine venv, model cache, port, hooks. |
| `kittenvoice hook claude-stop` | Claude Code `Stop` hook (stdin JSON). |
| `kittenvoice hook claude-prompt` | Claude Code `UserPromptSubmit` hook (stdin JSON). |

Hook commands: never block over 200 ms. If the app is down, they spawn a detached `kittenvoice say …` and exit.
