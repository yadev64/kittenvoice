# Tasks: Floating Voice Companion

**Input**: Design documents from `/specs/001-floating-voice-companion/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Unit and contract tests are required by the constitution for pure logic and the HTTP API.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: can run in parallel (different files, no dependency on unfinished tasks)

## Phase 1: Setup

- [ ] T001 Create repo layout per plan.md, `package.json` (ESM, scripts: start, test, engine:sync, engine:smoke), `.gitignore`, MIT `LICENSE`
- [ ] T002 [P] Create `engine/pyproject.toml` (python 3.12, kittenml==0.9.8, torch CPU index on Linux) and `engine/.python-version`; run `uv lock`
- [ ] T003 [P] Install pinned npm deps: electron 45.5.0, three 0.187.0

## Phase 2: Foundational (blocks all stories)

- [ ] T004 [P] `app/shared/speakable.js` — markdown → speakable text + sentence-boundary trimming; tests in `tests/unit/speakable.test.js`
- [ ] T005 [P] `app/main/paths.js` + `app/main/settings.js` — `~/.kittenvoice` paths, settings defaults/validation/merge/persist; tests in `tests/unit/settings.test.js`
- [ ] T006 [P] `app/main/sessions.js` — session registry, labels, colours, duplicate-label suffix; tests in `tests/unit/sessions.test.js`
- [ ] T007 `app/main/speech-queue.js` — queue with per-session replace, stop, history, events; tests in `tests/unit/speech-queue.test.js`
- [ ] T008 [P] `engine/kittenvoice_engine/worker.py` — JSON-lines worker per contracts/engine-protocol.md (load/speak/cancel, signature-aware kwargs, stdout isolation)
- [ ] T009 `app/main/engine.js` — spawn/supervise worker (uv or venv python), restart with backoff, model switching
- [ ] T010 `app/main/server.js` — HTTP API per contracts/http-api.md with Origin/Host guards, port fallback, runtime.json; contract tests in `tests/contract/http-api.test.js` with a fake engine

**Checkpoint**: service can accept `say` and produce PCM chunks headlessly.

## Phase 3: US1 — Agent talks back through a face (P1) 🎯 MVP

- [ ] T011 [US1] `app/main/main.js` — single-instance lock, wires settings, engine, queue, server, windows; greeting on launch
- [ ] T012 [US1] `app/main/windows.js` + `app/main/platform.js` — widget window (transparent, non-focusable, on top), cursor polling, click-through hit-testing, custom drag
- [ ] T013 [US1] `app/preload/widget.cjs` — contextBridge API for audio chunks, state, hit rects, drag, reactions
- [ ] T014 [US1] `app/renderer/widget/audio.js` — gap-free Web Audio chunk player with analyser → mouthOpen/mouthWide/level, ended/started events, mute
- [ ] T015 [US1] `app/renderer/avatars/rig.js` + `registry.js` — rig state, blink/bob/gaze/reaction animator, avatar loader
- [ ] T016 [US1] First avatar (Owl 2D + 3D) to prove the rig end to end
- [ ] T017 [US1] `cli/client.mjs`, `cli/kittenvoice.mjs` — runtime discovery, autostart, say/stop/status/start/quit
- [ ] T018 [US1] `cli/claude.mjs` — Claude Code Stop/UserPromptSubmit handlers with tail-only transcript reading; tests in `tests/unit/claude.test.js`
- [ ] T019 [US1] `integrations/opencode/kittenvoice.js` — OpenCode plugin (session.idle → say, chat.message → stop, skip child sessions)

**Checkpoint**: an agent reply is spoken by a lip-syncing avatar with the session label (MVP).

## Phase 4: US2 — Install by giving the repo to an AI agent (P1)

- [ ] T020 [US2] `cli/install-hooks.mjs` — idempotent Claude settings merge (backup, preserve others, remove legacy `kitten hook-*`), OpenCode plugin install, uninstall; tests in `tests/unit/install-hooks.test.js`
- [ ] T021 [P] [US2] `scripts/install.sh` + `scripts/uninstall.sh` — check node, fetch uv if missing, npm ci, uv sync, pre-download model, link CLI into `~/.local/bin`, install hooks, launch
- [ ] T022 [P] [US2] `scripts/install.ps1` + `scripts/uninstall.ps1` — Windows equivalents (CLI shim `kittenvoice.cmd` in `%USERPROFILE%\.kittenvoice\bin`, user PATH)
- [ ] T023 [US2] `AGENTS.md` + `INSTALL.md` — exact agent-followable steps, verification, uninstall
- [ ] T024 [US2] `kittenvoice doctor` command

## Phase 5: US3 — Characters, voices, settings (P2)

- [ ] T025 [P] [US3] Avatars 2D: kitten, robot, orb, dog, buddy in `app/renderer/avatars/2d/`
- [ ] T026 [P] [US3] Avatars 3D: kitten, robot, orb, dog, buddy in `app/renderer/avatars/3d/`
- [ ] T027 [US3] Settings window `app/renderer/settings/` + `app/preload/settings.cjs` — character gallery with live previews, model/language/voice/speed, Test, behaviour, integrations status
- [ ] T028 [US3] Model switching UX: loading state, fallback on error

## Phase 6: US4 — Normal & Mini widget (P2)

- [ ] T029 [US4] Normal HUD: arc-reactor rings, session chip, live caption, level ring, history, stop/mute/mode controls
- [ ] T030 [US4] Mini bubble: avatar + session badge + hover name; position persistence and on-screen clamping for both

## Phase 7: US5 — Micro mode pet (P3)

- [ ] T031 [US5] `app/renderer/widget/micro.js` — wander/idle/sit state machine, pointer chase + pounce, click reactions, talk pause with speech bubble; pure behaviour in `app/shared/pet-brain.js` with tests in `tests/unit/pet-brain.test.js`
- [ ] T032 [US5] Strip window along bottom of work area of chosen display; hit-rect click-through

## Phase 8: US6 — Jarvis feel & control from anywhere (P3)

- [ ] T033 [US6] `app/main/tray.js` — tray menu (mode, mute, stop, settings, quit), global stop shortcut, launch-at-login
- [ ] T034 [US6] Boot sequence, time-of-day greeting, synthesized UI chimes
- [ ] T035 [US6] CLI: mode, mute/unmute, settings, set

## Phase 9: Polish

- [ ] T036 README with screenshots/GIF placeholders, architecture, API, contributing
- [ ] T037 Run quickstart.md scenarios on macOS; record results; fix issues
- [ ] T038 Idle CPU check; frame-rate throttling when idle/hidden

## Dependencies
Setup → Foundational → US1 (MVP) → {US2, US3, US4} → US5 → US6 → Polish. US3/US4 renderer work can proceed in
parallel once T015 (rig) exists. Avatar files (T025/T026) are fully parallel with each other.

## Parallel examples
- T004, T005, T006, T008 together (separate files).
- T025 and T026 per-character files in parallel once the rig contract and the Owl reference exist.
- T021 and T022 in parallel.

## Implementation strategy
MVP = Phases 1–3: one avatar speaking for Claude Code/OpenCode. Then installability (US2) so others can use it,
then personalisation and modes. Commit at each checkpoint.
