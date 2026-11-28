# Research: Floating Voice Companion

## R1. Desktop shell
- **Decision**: Electron 45.
- **Rationale**: Transparent, frameless, always-on-top, non-focusable windows on all three OSes; no native
  toolchain needed to install from source (Node is already present for agent users); WebGL for 3D.
- **Alternatives**: Tauri (smaller, but needs Rust to build from source and WebKitGTK transparency on Linux
  is unreliable); Python + Qt (heavy, weak 3D story); native per-OS apps (3× the work).

## R2. Speech engine & packaging
- **Decision**: `kittenml==0.9.8` in an isolated `engine/.venv` created by `uv sync` (Python 3.12 pinned).
  Default model `KittenML/kitten-tts-2-nano` (ONNX Runtime, int8, CPU). Offer `kitten-tts-2-mini`,
  `kitten-tts-2` (large), and legacy `kitten-tts-nano-0.8`/`kitten-tts-mini-0.8`, plus any custom id.
- **Findings**: nano loads in ~1 s; returns `KittenTTS2Tiny` with `generate_stream(text, voice, language,
  speed)` yielding float32 chunks at 24 kHz; voices are grouped by language (en: Eleanor, Martha, Serena,
  Iris, Grace, Edith, Otis, Vincent, Max, Danny; also de, es, it, pt, ru, hi, fr). The large KittenTTS 2
  model has no `speed` argument, so the worker passes only arguments the model's signature accepts.
- **Linux**: `kittenml` requires torch; pin torch to the PyTorch CPU index on Linux via `[tool.uv.sources]`
  to avoid multi-GB CUDA wheels.
- **Alternatives**: running KittenTTS in Node via onnxruntime-node (would need re-implementing the
  phonemizer/text frontend — rejected); reusing the user's existing `~/.kitten-voice` venv (not portable).

## R3. Main ↔ engine transport
- **Decision**: JSON lines over the worker's stdin/stdout; audio as base64 little-endian int16 PCM per chunk.
  The worker re-points `sys.stdout` to stderr at start so library prints cannot corrupt the protocol.
- **Rationale**: no extra port, trivially supervised, cancel is a message. 24 kHz int16 ≈ 64 KB/s base64 —
  negligible.

## R4. Playback & lip-sync
- **Decision**: play in the widget renderer with Web Audio: chunks scheduled gap-free on one timeline through
  a GainNode (mute) and an AnalyserNode. Mouth "open" = smoothed RMS (fast attack ~15 ms, release ~70 ms,
  noise gate); mouth "wide" = spectral centroid (high → "ee", low → "oo"). Renderer reports `ended`.
- **Rationale**: identical on every OS, no OS player processes, analyser is exactly synchronised with what is
  heard. Phoneme-timed visemes were considered (the model exposes durations) but amplitude+centroid reads as
  convincing lip-sync for cartoon faces at far lower complexity.

## R5. Windows and modes
- **Decision**: one widget `BrowserWindow` (transparent, frameless, `focusable:false`, `skipTaskbar`,
  `alwaysOnTop` at `screen-saver` level on macOS, `visibleOnAllWorkspaces`). Mode changes resize it:
  Normal 380×520, Mini 170×190, Micro = full work-area width × 190 px anchored to the bottom of the
  work area. Click-through is controlled by the main process: it polls the cursor at 30 Hz (60 Hz in micro)
  and calls `setIgnoreMouseEvents(!overHitRect)` using hit rectangles reported by the renderer.
- **Rationale**: `forward: true` mouse events don't exist on Linux; polling the cursor works on macOS,
  Windows and X11 and is also what Micro mode needs for chase.
- **Dragging**: custom (renderer mousedown → main follows cursor until mouseup) instead of
  `-webkit-app-region: drag`, which swallows clicks needed for avatar reactions.
- **Linux**: force `--ozone-platform=x11` (XWayland) unless `KITTENVOICE_WAYLAND=1`, because native Wayland
  forbids window positioning and global cursor reads. Documented.

## R6. Agent integrations
- **Claude Code**: `Stop` hook → `kittenvoice hook claude-stop` reads stdin `{session_id, transcript_path,
  cwd, stop_hook_active}`, reads only the tail (≤1 MB) of the JSONL transcript for the last assistant text,
  POSTs `/v1/say`. `UserPromptSubmit` hook → `kittenvoice hook claude-prompt` POSTs `/v1/stop` for that
  session. Hooks are tagged by command string `kittenvoice hook` so install/uninstall are idempotent.
- **OpenCode**: plugin file in `~/.config/opencode/plugins/kittenvoice.js` (the documented global plugin
  directory). `event` hook on `session.idle` → `client.session.get` (skip child sessions with `parentID`,
  use the session `title` as label) and `client.session.messages` → last assistant text parts → POST say.
  `chat.message` hook → POST stop for that session.
- **Existing `~/.kitten-voice` hooks**: install detects and removes hooks whose command contains
  `.local/bin/kitten hook-` (the older prototype) so the user doesn't hear two voices; backed up first.

## R7. Avatars
- **Decision**: one shared rig state (`mouthOpen`, `mouthWide`, `blink`, `lookX/Y`, `bob`, `walkPhase`,
  `facing`, `reaction`, `speaking`, `accent`) consumed by per-character renderers: 2D on Canvas 2D drawn
  procedurally with vector shapes; 3D built procedurally from three.js primitives with `MeshStandardMaterial`/
  `MeshPhysicalMaterial`, rim lighting and a soft glow. No external art assets → small repo, MIT-clean.
- **Characters**: Kitten, Owl, Robot, Magic Orb, Dog, Buddy (original cartoon human face; Memoji-*like* in
  spirit, no Apple assets).

## R8. "Jarvis" feel
- HUD styling: glass panel, cyan/accent arc-reactor rings that rotate and pulse with voice level, thin scan
  lines, monospace caption with a typing reveal, boot sequence on launch, time-of-day greeting
  ("Good evening. All systems online."), synthesized UI chimes (Web Audio oscillators — no assets).

## R9. Port & discovery
- Default port 47290 on 127.0.0.1; if busy, next free in +1..+20. Written to `~/.kittenvoice/runtime.json`
  `{port, pid, version, startedAt}`. CLI reads it; `KITTENVOICE_PORT` overrides.
