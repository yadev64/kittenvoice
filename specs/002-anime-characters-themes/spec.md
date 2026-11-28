# Feature Specification: Anime Characters, Character Themes, Lean Memory

**Feature Branch**: `002-anime-characters-themes`

**Created**: 2026-11-29

**Status**: Draft

**Input**: User feedback on v0.1: "The background seems to be broken. Avoid that futuristic background; use it only for the
orb avatar. Let every other avatar use a gradient background. Owl, kitten and dog really need rework, they look terrible.
Orb and robot are good. Human is bad too. Make them feel simple and good, more like an anime character. Make the
backgrounds adapt according to the character. Make sure memory usage remains low as this will be running for users.
Add a quit button too."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Characters that look good (Priority: P1)

The Kitten, Owl, Dog and Buddy (human) characters are redrawn in a simple, clean anime style. That means clear shapes, soft
cel shading, thin coloured outlines, big expressive anime eyes with highlights, a small expressive mouth and blush. The
style holds in both 2D and 3D. Robot and Magic Orb stay as they are.

**Why this priority**: The characters are the face of the product; the current four were judged "terrible".

**Independent Test**: Open the avatar preview; each reworked character reads instantly as a cute anime-style
character at 120 px, talks clearly (mouth shapes), blinks, follows the pointer and walks in Micro mode.

**Acceptance Scenarios**:
1. **Given** any reworked character in either style, **When** it speaks, **Then** its mouth visibly forms open/closed
   and wide/round shapes in sync with audio.
2. **Given** any reworked character, **When** rendered at 120 px, **Then** eyes, mouth and silhouette remain legible.
3. **Given** 2D and 3D versions of the same character, **Then** they are recognisably the same design.

### User Story 2 - A background that suits the character (Priority: P1)

Every character except the Magic Orb sits on a soft gradient themed to it, for example dusky violet for the Owl, warm
peach for the Kitten, sunny sky for the Dog, cool steel for the Robot and pastel for Buddy. The Jarvis HUD (rings,
scanlines, mono type) appears only with the Magic Orb. Switching character re-themes the widget instantly.

**Independent Test**: Switch through all characters in Normal and Mini modes; the panel/bubble background and UI
colours change to match, and only the Orb shows HUD rings.

**Acceptance Scenarios**:
1. **Given** a non-Orb character, **Then** no rings/scanlines are drawn and the background is that character's gradient.
2. **Given** the Orb, **Then** the HUD is shown, its rings stay centred, and they never overlap the caption.
3. **Given** a theme, **Then** all text meets WCAG AA contrast against it.

### User Story 3 - Quit from the widget (Priority: P2)

The user can quit KittenVoice from the widget itself: a quit control in Normal mode, in the Mini hover tools, and a
right-click menu in every mode (including Micro) with mode switches, settings, mute and quit.

**Independent Test**: In each mode, quit via the widget; the app exits and the engine process is gone.

### User Story 4 - Stays light while running all day (Priority: P2)

KittenVoice keeps its memory footprint low: the speech engine is released after a configurable idle period and
restarts on demand; the settings window does not keep several live 3D scenes; unneeded browser processes are
avoided.

**Independent Test**: Measure total resident memory of all KittenVoice processes idle in Normal mode before and after.

**Acceptance Scenarios**:
1. **Given** no speech for the idle period (default 15 min), **Then** the engine process exits; **When** an agent
   speaks next, **Then** it restarts automatically and speaks (first reply may take a few extra seconds).
2. **Given** the settings window is open, **Then** at most one live 3D scene exists (hero/hover), with the gallery
   using still snapshots.

### Edge Cases
- Speech arrives while the engine is waking: it is queued and spoken when ready (no error).
- Custom accent colour still applies to Orb/Robot glows; soft themes use the character's own palette.

## Requirements *(mandatory)*

- **FR-001**: Kitten, Owl, Dog and Buddy MUST be redrawn in an anime style in both 2D and 3D.
- **FR-002**: Each avatar MUST declare a theme (gradient stops, ink colour, accent) used by the widget and settings.
- **FR-003**: The HUD background MUST be used only for the Magic Orb; its rings MUST stay centred and clipped to the stage.
- **FR-004**: The widget MUST offer Quit in Normal mode, Mini hover tools, and a right-click menu in all modes.
- **FR-005**: The engine MUST unload after `engineIdleMinutes` (default 15; 0 = never) and reload on demand.
- **FR-006**: The settings gallery MUST use still snapshots; only the hero and a hovered card may animate.
- **FR-007**: The app MUST avoid spare renderer processes and cap renderer JS heap size.

## Success Criteria *(mandatory)*

- **SC-001**: Idle footprint (all KittenVoice processes, Normal mode, engine released) ≤ 350 MB RSS on macOS, down from ~525 MB.
- **SC-002**: With the engine loaded, footprint ≤ 460 MB RSS.
- **SC-003**: The user rates the reworked characters as good (subjective review).

## Assumptions
- "Anime style" = clean cel-shaded chibi look with big glossy eyes; original designs, no existing characters.
- 3D anime faces use a painted face texture on a toon-shaded head (the standard approach for anime 3D models).
