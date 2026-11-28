# Feature Specification: Character Voices, Smaller Micro Pet, Drag & Drop

**Feature Branch**: `003-character-voices-pet-drag` · **Created**: 2026-11-29 · **Status**: Draft

**Input**: "When I switch characters, select an appropriate voice too: a sweet female voice for the kitten, Otis for the
orb, another male voice for the robot, etc. The micro mode should be even smaller, and the user should be able to drag
and drop it too, where it shows a falling animation."

## User Scenarios & Testing

### User Story 1 - Each character has its own voice (P1)
Picking a character also picks a voice that suits it, and the character introduces itself in that voice. The user
can still choose any other voice afterwards in Settings.

**Acceptance**: 1) Selecting Kitten sets Serena, Orb sets Otis, Robot sets Max, Owl sets Edith, Dog sets Danny and
Buddy sets Grace (all English). 2) A short self-introduction is spoken. 3) Choosing a voice manually keeps it until
the character changes again.

### User Story 2 - A smaller Micro pet (P1)
The Micro pet is about 40% smaller (about 84 px), and its strip, speech bubble and chase distances scale down with it.

### User Story 3 - Pick it up and drop it (P1)
In Micro mode the user can grab the pet and carry it anywhere on the current screen. While held it dangles and kicks.
When released it falls with gravity, bounces once or twice, lands with a squash, dusts itself off, and goes back to
wandering. A quick flick throws it sideways; it bounces off the screen edges.

**Acceptance**: 1) Pressing on the pet and moving lifts it, and it follows the pointer anywhere on the display.
2) On release it falls to the taskbar edge and lands with a bounce. 3) Clicks outside the pet still reach the apps
underneath while it is held or falling. 4) A click without movement still triggers the poke reaction.

## Requirements
- **FR-001**: A character→voice mapping is applied when the avatar changes, unless the same change also sets a voice.
- **FR-002**: The app speaks a one-line introduction after a character change made in Settings, the CLI or the tray.
- **FR-003**: The Micro pet size is 84 px and its window strip is 130 px tall.
- **FR-004**: The pet supports held → falling (gravity, throw velocity, wall and floor bounces) → landed states in
  pet-brain, with unit tests.
- **FR-005**: While the pet is held or falling, the Micro window temporarily covers the display's work area and stays
  click-through except on the pet. It then returns to the strip.

## Success Criteria
- **SC-001**: Voice and character match after every switch, with no extra steps.
- **SC-002**: Drag, drop and fall feel smooth (60 fps while airborne) on macOS.
