# Feature Specification: Floating Voice Companion

**Feature Branch**: `001-floating-voice-companion`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User description: "A floating widget that works the same on Mac, Windows and Linux. A standalone
service with KittenTTS behind the scenes. Whenever Claude Code or OpenCode wants to talk back to the user,
the session calls this service to talk. It has a face: an avatar, 3D and 2D (kitten, owl, robot, floating
magical orb, dog, an Apple-Memoji-like avatar) that talks using its mouth on the floating widget. It shows
which session the sound is coming from. Normal mode (a proper widget), mini mode, and micro mode where the
character walks left and right on the taskbar, reacts playfully to the user, follows the mouse when it is
nearby and tries to catch it, and pauses to talk when the agent speaks. Settings to select model and voice
and test them. Open source, installable by giving the GitHub repo to an AI agent session. The end result
should feel like Jarvis from Iron Man."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - My coding agent talks back through a face (Priority: P1)

A developer works in Claude Code. When the agent finishes a reply, a floating companion on their desktop
speaks a short spoken version of it aloud, its mouth moving with the words, and a label shows which
session is speaking (for example "Claude Code · kittenvoice"). When the developer types a new prompt in
that session, the companion stops talking at once.

**Why this priority**: This is the product. Without the agent speaking through the companion nothing else matters.

**Independent Test**: Install, start a Claude Code session, ask a question; the companion speaks the reply
with moving mouth and the right session label. Send another prompt mid-speech; speech stops.

**Acceptance Scenarios**:

1. **Given** the companion is not running, **When** an agent session asks it to speak, **Then** the companion
   starts by itself and speaks the text within 5 seconds (model already downloaded).
2. **Given** the companion is running with the model warm, **When** a session sends text, **Then** audio starts
   within 1.5 seconds and the mouth moves in time with the audio.
3. **Given** speech is playing for session A, **When** the user submits a new prompt in session A, **Then**
   session A's speech stops within 300 ms.
4. **Given** speech is playing for session A, **When** session B asks to speak, **Then** B's utterance is queued
   and plays after A's finishes, and the label switches to B when B starts.
5. **Given** the reply contains code blocks, tables, links and file paths, **When** it is spoken, **Then** only
   the prose is read, trimmed to the configured maximum length at a sentence boundary.
6. **Given** the companion is broken or uninstalled, **When** the agent hook fires, **Then** the agent's turn
   finishes normally with no error shown to the user.

---

### User Story 2 - Install it by giving the repo URL to my AI agent (Priority: P1)

A developer pastes the GitHub URL into Claude Code or OpenCode and says "install this". The agent reads the
repo's instructions, runs one install script, wires the hooks for the agents present, and the companion
appears and greets the user.

**Why this priority**: Open-source adoption depends on this path; it is how every user arrives.

**Independent Test**: On a clean machine with git, Node and the agent, an agent following `AGENTS.md`
completes install with no human edits, and the companion says hello.

**Acceptance Scenarios**:

1. **Given** a machine with Node.js and git, **When** the agent runs the documented install command, **Then**
   dependencies, the speech engine and the default model are set up without admin rights or prompts.
2. **Given** Claude Code and/or OpenCode are installed, **When** install runs, **Then** their speak/stop hooks are
   added without removing any existing user hooks, and a backup of each changed settings file is kept.
3. **Given** KittenVoice is installed, **When** the uninstall command runs, **Then** all hooks it added are
   removed and other settings are left untouched.
4. **Given** the install is run twice, **Then** the result is identical to running it once.

---

### User Story 3 - Pick a character, a voice, and a size (Priority: P2)

The user opens settings and picks a character from a gallery: Kitten, Owl, Robot, Magic Orb, Dog, and a
friendly cartoon "Buddy" face, each available in a 2D and a 3D style. They choose a speech model and a
voice, adjust speed, type a sentence and press Test to hear it. They switch the widget between Normal,
Mini and Micro modes.

**Why this priority**: Personalisation is what makes it feel like *their* Jarvis; settings are needed to test voices.

**Independent Test**: Change character, style, voice, speed and mode in settings; each change applies
immediately and persists after restart.

**Acceptance Scenarios**:

1. **Given** settings are open, **When** the user selects a character and style, **Then** the widget shows it
   within 1 second, without restarting.
2. **Given** a voice and speed are chosen, **When** the user presses Test, **Then** the sample text is spoken
   with that voice and speed through the avatar.
3. **Given** a different model is selected that is not downloaded, **When** it is chosen, **Then** download
   progress is shown and the model becomes active when ready; failure leaves the previous model working.
4. **Given** the app restarts, **Then** all chosen settings are restored.

---

### User Story 4 - Normal and Mini floating widget (Priority: P2)

In Normal mode the companion is a floating glass panel (HUD-style, Jarvis-like) with the avatar, the
speaking session's name, a live caption of what is being said, a voice-level ring, a short history of
recent utterances per session, and stop/mute controls. In Mini mode it is just the avatar in a small
bubble with a session badge. Both can be dragged anywhere, stay above other windows, and remember position.

**Why this priority**: The widget is the main surface the user sees every day.

**Independent Test**: Switch between Normal and Mini; drag, restart, confirm position kept; trigger speech
and see caption and session label.

**Acceptance Scenarios**:

1. **Given** Normal mode, **When** speech plays, **Then** the session name, caption and level ring update live.
2. **Given** any mode, **When** the user drags the widget, **Then** it moves smoothly and the position persists.
3. **Given** the widget is visible, **When** the user types in another app, **Then** keyboard focus is never taken.
4. **Given** Mini mode, **When** a session speaks, **Then** a coloured badge identifies the session and hovering shows its full name.

---

### User Story 5 - Micro mode: a pet that lives on the taskbar (Priority: P3)

In Micro mode the character walks left and right along the edge of the screen just above the taskbar/dock.
It wanders, idles, sits, looks around. If the mouse comes near it turns to look, follows, and tries to
"catch" the pointer with a playful pounce; if clicked it reacts (jumps, purrs/hoots, spins). When an agent
speaks, it stops, faces the user, and talks with a small speech bubble naming the session. It never blocks
clicks on what is beneath it, except on the character itself.

**Why this priority**: The memorable, delightful mode; valuable but not needed for core use.

**Independent Test**: Switch to Micro; watch it walk; move the mouse near; click it; trigger speech; confirm
it pauses, talks, and resumes walking.

**Acceptance Scenarios**:

1. **Given** Micro mode, **When** idle, **Then** the character walks along the bottom work-area edge and turns at the ends.
2. **Given** Micro mode, **When** the pointer comes within ~200 px, **Then** the character faces and moves toward
   it, pouncing when within reach; when the pointer moves away it gives up and resumes wandering.
3. **Given** Micro mode, **When** speech starts, **Then** the character stops, faces forward and lip-syncs, showing
   a bubble with the session name; it resumes walking afterwards.
4. **Given** Micro mode, **When** the user clicks anywhere other than the character, **Then** the click reaches the app beneath.
5. **Given** multiple monitors, **Then** the character stays on the monitor where it was placed.

---

### User Story 6 - Jarvis feel and control from anywhere (Priority: P3)

The companion greets the user on start ("Good evening. Systems online."), has a tray/menu-bar icon with
quick actions (mode, mute, stop, settings, quit), a global shortcut to silence it, and a CLI so any script
or agent can make it speak: `kittenvoice say --session "build" "Tests passed"`.

**Why this priority**: Rounds out the experience and opens it beyond the two named agents.

**Independent Test**: Use the tray menu and the CLI; press the shortcut during speech.

**Acceptance Scenarios**:

1. **Given** the app is running, **When** the global stop shortcut is pressed, **Then** speech stops and the queue clears.
2. **Given** mute is on, **When** a session speaks, **Then** nothing is heard but the caption still shows.
3. **Given** any terminal, **When** the CLI `say` command runs, **Then** the companion speaks under the given session name.

### Edge Cases

- The speech model is not yet downloaded or the download fails (offline): the widget shows the state; the
  agent is never blocked; captions still appear.
- Two sessions from the same project: each gets a distinct label using session id suffix and colour.
- Very long replies: trimmed to the configured limit at a sentence boundary.
- Text that is empty after cleanup (only code): nothing is spoken.
- The app is closed while agents call it: the CLI starts it in the background.
- Port already in use by another program: the app picks the next free port and records it where the CLI finds it.
- Taskbar on the left/right/top, or auto-hidden: Micro mode walks along the bottom of the work area of the current display.
- Linux Wayland without always-on-top or global cursor position: Micro mode falls back to walking without mouse-chase; documented.
- Screen resolution or display changes: widget is moved back on-screen.

## Requirements *(mandatory)*

### Functional Requirements

**Speech service**

- **FR-001**: The system MUST run as a single background desktop service that synthesises speech locally with KittenTTS.
- **FR-002**: The system MUST accept speech requests carrying text plus a session identity (agent name, session id, project/working-directory label).
- **FR-003**: The system MUST queue utterances in order across sessions; a new utterance from the same session MUST replace that session's pending/playing utterance.
- **FR-004**: The system MUST support stop (all, or one session), mute, and queue clearing.
- **FR-005**: The system MUST turn markdown replies into speakable prose (drop code, tables, links, paths; expand common symbols) and trim to a configurable maximum length at sentence boundaries.
- **FR-006**: The system MUST start on demand when called and MUST NOT make the caller wait for audio to finish.
- **FR-007**: The system MUST only accept requests from the local machine and refuse browser-originated requests.
- **FR-008**: The system MUST expose current state (speaking session, queue, model, voices) for the CLI and the UI.

**Agent integration**

- **FR-009**: The system MUST provide a Claude Code integration that speaks the assistant's final reply at the end of each turn and stops that session's speech when the user submits a new prompt.
- **FR-010**: The system MUST provide an OpenCode integration with the same behaviour.
- **FR-011**: The system MUST provide a CLI with at least: `say`, `stop`, `status`, `mode`, `mute`, `open-settings`, `install-hooks`, `uninstall-hooks`.
- **FR-012**: Hook installation MUST be idempotent, MUST preserve existing user hooks, MUST back up changed files, and MUST be fully reversible.
- **FR-013**: The repo MUST include agent-readable install instructions and install scripts for macOS/Linux and Windows.

**Avatar & widget**

- **FR-014**: The widget MUST show an animated avatar whose mouth moves in sync with the audio being played.
- **FR-015**: Avatars MUST include Kitten, Owl, Robot, Magic Orb, Dog and Buddy (a friendly cartoon human face), each in a 2D and a 3D style.
- **FR-016**: Avatars MUST have idle life (blinking, breathing/bobbing, glancing toward the pointer).
- **FR-017**: The widget MUST display which session is speaking (name and a stable per-session colour).
- **FR-018**: The widget MUST offer Normal, Mini and Micro modes, switchable from the widget, tray, settings and CLI.
- **FR-019**: Normal mode MUST show a live caption, a voice-level visual, session label, recent history and stop/mute controls.
- **FR-020**: Micro mode MUST walk the character along the bottom of the current display's work area, chase a nearby pointer, react to clicks, and pause to talk when speech plays.
- **FR-021**: The widget MUST stay on top, never take keyboard focus, and pass clicks through transparent areas.
- **FR-022**: Widget position and mode MUST persist across restarts and be clamped on-screen.

**Settings**

- **FR-023**: Settings MUST let the user choose model, voice, speed, max spoken length, avatar, style, mode, theme accent, greeting on/off, and per-agent enable/disable.
- **FR-024**: Settings MUST include a Test button that speaks sample text with the selected options.
- **FR-025**: Changing the model MUST download it with visible progress and fall back to the previous model on failure.
- **FR-026**: The app MUST provide a tray/menu-bar menu and a global shortcut to stop speech.
- **FR-027**: The app MUST optionally launch at login (off by default).

### Key Entities

- **Session**: an agent conversation that can speak; agent kind (claude-code, opencode, cli, other), id, display label, colour, last active time.
- **Utterance**: text to be spoken; session, cleaned text, created time, status (queued, synthesising, playing, done, cancelled).
- **Settings**: user preferences listed in FR-023 plus window position and port.
- **Avatar**: a character definition; id, name, available styles, colours, sounds for reactions.
- **Voice Model**: a KittenTTS model id, size, download state, voices it provides.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With a warm model, speech is audible within 1.5 s of an agent finishing its reply.
- **SC-002**: Agent hooks return in under 200 ms in 99% of calls, including when the companion is not running.
- **SC-003**: A new prompt silences the previous speech of that session within 300 ms.
- **SC-004**: An AI agent following the repo instructions completes installation without human edits on macOS, Windows and Linux.
- **SC-005**: Idle CPU use of the companion stays under 3% in Normal/Mini mode and under 6% in Micro mode on a typical laptop.
- **SC-006**: Mouth movement visibly matches speech (onsets and pauses within ~100 ms).
- **SC-007**: Users can identify the speaking session from the widget alone in every mode.
- **SC-008**: Uninstall leaves agent settings byte-identical to before install, apart from formatting.

## Assumptions

- Users have Node.js 18+ and git (coding-agent users nearly always do); the installer fetches `uv` if missing, which then provides Python and KittenTTS. No admin rights are needed.
- Speech is English, using the voices KittenTTS provides (currently Eleanor, Martha, Serena, Iris, Grace, Edith, Diana, Otis, Vincent, Max, Danny); models offered: kitten-tts-2-nano (default) and kitten-tts-2-mini, plus any id typed by the user.
- "Apple Memoji-like" means an original friendly cartoon human face ("Buddy"), not Apple's artwork.
- "3D" avatars are real-time 3D models built from primitives in the app (no external asset downloads); "2D" are vector-drawn.
- Microphone input / talking *to* Jarvis is out of scope for v1.
- Concurrent sessions are queued, not mixed; one voice at a time.
- On Linux Wayland some window features (global pointer, always-on-top) depend on the compositor; degraded behaviour is acceptable and documented.
- The app is run from the cloned repo (dev-style install) in v1; packaged installers are a later feature.
