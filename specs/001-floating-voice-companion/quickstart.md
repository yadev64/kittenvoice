# Quickstart & Validation: Floating Voice Companion

## Prerequisites
Node.js 18+, git. (`uv` is installed by the installer if missing.)

## Install
```sh
git clone https://github.com/yadev64/kittenvoice && cd kittenvoice
./scripts/install.sh            # macOS / Linux
# powershell -ExecutionPolicy Bypass -File scripts\install.ps1   (Windows)
```
Expected: npm deps installed, `engine/.venv` created, default model downloaded, `kittenvoice` on PATH,
hooks installed for detected agents, app launches and greets you.

## Validation scenarios
1. **Speak** – `kittenvoice say --session demo "Hello. All systems online."` → audible within ~1.5 s,
   mouth moves, label "CLI · demo". (US1)
2. **Markdown cleanup** – `printf '# Done\n\n```js\nx()\n```\nTests **pass**. See [docs](http://x).' | kittenvoice say`
   → hears "Done. Tests pass. See docs." (US1-5)
3. **Per-session replace & queue** – start a long `say --session a`, then `say --session b "second"` → b plays
   after a. Then `say --session a` twice quickly → only the latest a plays. (US1-4)
4. **Stop** – during speech run `kittenvoice stop --session a` → silent within 300 ms. (US1-3)
5. **Claude Code** – in a Claude Code session ask anything → reply is spoken, label "Claude Code · <project>";
   typing the next prompt silences it. (US1)
6. **OpenCode** – same in OpenCode; label uses the session title. (US1)
7. **Modes** – `kittenvoice mode mini`, `mode micro`, `mode normal`; in micro move the mouse near the character,
   click it, then `say` something → it stops walking and talks. (US4, US5)
8. **Settings** – `kittenvoice settings` → change avatar/style/voice/speed, press Test. Restart app: settings kept. (US3)
9. **App down** – `kittenvoice quit`, then trigger a Claude reply → hook returns instantly; app starts and speaks. (US1-1, SC-002)
10. **Uninstall** – `kittenvoice uninstall-hooks` → Claude settings & OpenCode plugin restored. (US2-3)

## Automated tests
```sh
npm test        # unit + contract tests (no engine or display needed)
npm run engine:smoke   # synthesizes one sentence with the real engine
```
