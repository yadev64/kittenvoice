# Implementation Plan: Anime Characters, Character Themes, Lean Memory

**Branch**: `002-anime-characters-themes` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

## Summary
Add an anime art kit shared by 2D and 3D, redraw four characters with it, give each avatar a theme that drives the
widget/settings background (HUD only for the Orb), add quit controls, and cut memory: unload the engine when idle,
snapshot the settings gallery, and trim Chromium processes.

## Technical approach

**Anime kit** (`app/renderer/avatars/anime/`):
- `face.js`: Canvas-2D drawing of anime facial features: eyes (tall iris with a dark-to-light gradient, thick upper
  lash line, two highlights, eyelid that closes as an upward curve, ^ ^ happy eyes), brows, mouth (small closed curve;
  open "D"/"o"/"ee" shapes with tongue and teeth hint), blush with hatch lines. It is pure 2D and draws into any context.
- `toon.js` (3D): a `MeshToonMaterial` with a 3-step gradient map, inverted-hull outlines (`BackSide`, coloured, about
  2–3% shell) and a **face decal**: a sphere-segment mesh just above the head surface whose `CanvasTexture` is
  repainted with `face.js` only when the expression changes (~30 Hz while speaking, otherwise rarely). That is how anime
  3D models do faces, and it keeps 2D and 3D faces identical.
- 2D characters use flat fills, one hard cel-shadow layer, and outlines in a darker shade of the fill (not black).

**Themes**: each avatar module exports `theme: { bg: [top, bottom], ink, sub, accent, panel, hud? }`. The widget sets
CSS variables from the theme and toggles `body.hud` for the Orb. The settings window and the Mini bubble use the same
variables. Robot keeps its accent-coloured glows but gets a steel gradient.

**HUD fix**: rotate the ring `<g>` elements with `transform="rotate(a 150 150)"` and drop the CSS `transform-origin`,
which made the rotation double-offset. The stage clips overflow.

**Quit**: a power button in the Normal header and the Mini tools; a right-click anywhere on the widget opens a native
context menu (`Menu.popup`) with modes, mute, stop, settings and quit.

**Memory**:
- `engineIdleMinutes` setting (default 15). The engine supervisor stops the worker after idle and the next `speak`
  restarts it, which Engine.speak already handles by waiting for readiness.
- Chromium switches: `--disable-features=SpareRendererForSitePerProcess` and
  `--js-flags=--max-old-space-size=128 --optimize-for-size`.
- Settings gallery: render each card once into an `<img>` with one temporary instance, then dispose it. Animate only
  the hero and the hovered card.

## Constitution Check
I–V unchanged. VI (Delight With Restraint) is strengthened: lower CPU/memory, and the HUD is limited to the Orb.
No violations.

## Files
`app/renderer/avatars/anime/{face.js,toon.js,face2d.js}`; rewrites of `2d|3d/{kitten,owl,dog,buddy}.js`; `theme` added to
all six avatars; `app/renderer/widget/*` (themes, quit, context menu); `app/main/{engine,service,main,windows,settings}.js`;
`app/renderer/settings/*` (snapshots, idle setting).
