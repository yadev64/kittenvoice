# Tasks: Anime Characters, Character Themes, Lean Memory

## Phase 1: Foundations
- [X] T001 Anime face kit `app/renderer/avatars/anime/face.js` (eyes, brows, mouth, blush; 2D canvas)
- [X] T002 [P] 3D toon kit `app/renderer/avatars/anime/toon.js` (toon material, outline shells, face decal)
- [X] T003 [P] Avatar `theme` contract in `contracts/avatar-rig.md` (spec 001) + registry `themeOf(id)`

## Phase 2: US2 Themes + HUD fix (P1)
- [X] T004 Widget themes: CSS variables from the avatar theme; `body.hud` only for orb; soft panel/bubble/speech styles
- [X] T005 Fix HUD ring rotation (double transform-origin) and clip the stage
- [X] T006 Themes for robot and orb (keep art)

## Phase 3: US1 Anime characters (P1)
- [X] T007 Kitten 2D + 3D (reference character)
- [X] T008 [P] Owl 2D + 3D
- [X] T009 [P] Dog 2D + 3D
- [X] T010 [P] Buddy 2D + 3D

## Phase 4: US3 Quit (P2)
- [X] T011 Power button (Normal header, Mini tools) + right-click context menu in all modes

## Phase 5: US4 Memory (P2)
- [X] T012 Engine idle unload (`engineIdleMinutes`, default 15) + "sleeping" state in UI
- [X] T013 Settings gallery snapshots; single live hero; idle setting control
- [X] T014 Chromium memory switches; measure before/after (SC-001/002)

## Phase 6: Polish
- [X] T015 Settings window themed by character; README/screenshots text update; tests for idle unload
