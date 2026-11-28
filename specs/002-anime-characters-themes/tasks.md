# Tasks: Anime Characters, Character Themes, Lean Memory

## Phase 1: Foundations
- [ ] T001 Anime face kit `app/renderer/avatars/anime/face.js` (eyes, brows, mouth, blush; 2D canvas)
- [ ] T002 [P] 3D toon kit `app/renderer/avatars/anime/toon.js` (toon material, outline shells, face decal)
- [ ] T003 [P] Avatar `theme` contract in `contracts/avatar-rig.md` (spec 001) + registry `themeOf(id)`

## Phase 2: US2 Themes + HUD fix (P1)
- [ ] T004 Widget themes: CSS variables from the avatar theme; `body.hud` only for orb; soft panel/bubble/speech styles
- [ ] T005 Fix HUD ring rotation (double transform-origin) and clip the stage
- [ ] T006 Themes for robot and orb (keep art)

## Phase 3: US1 Anime characters (P1)
- [ ] T007 Kitten 2D + 3D (reference character)
- [ ] T008 [P] Owl 2D + 3D
- [ ] T009 [P] Dog 2D + 3D
- [ ] T010 [P] Buddy 2D + 3D

## Phase 4: US3 Quit (P2)
- [ ] T011 Power button (Normal header, Mini tools) + right-click context menu in all modes

## Phase 5: US4 Memory (P2)
- [ ] T012 Engine idle unload (`engineIdleMinutes`, default 15) + "sleeping" state in UI
- [ ] T013 Settings gallery snapshots; single live hero; idle setting control
- [ ] T014 Chromium memory switches; measure before/after (SC-001/002)

## Phase 6: Polish
- [ ] T015 Settings window themed by character; README/screenshots text update; tests for idle unload
