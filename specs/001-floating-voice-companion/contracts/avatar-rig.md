# Contract: Avatar rig

Every avatar module exports a factory per style. The widget owns timing and state; avatars only draw.

```js
// app/renderer/avatars/<style>/<id>.js
export default {
  id: 'owl', name: 'Owl', tagline: 'Wise night-shift co-pilot',
  palette: { primary: '#…', secondary: '#…', eye: '#…' },
  create(container, opts) {      // opts: { accent, size, variant: 'face'|'full' }
    return {
      update(rig, dt) {},        // called every frame
      resize(w, h) {},
      setAccent(hex) {},
      dispose() {},
    };
  },
};
```

`rig` (all numbers, updated by the widget each frame):
| Field | Range | Meaning |
|---|---|---|
| `mouthOpen` | 0..1 | Jaw/mouth opening from live audio. |
| `mouthWide` | 0..1 | 0 = round "oo", 1 = wide "ee". |
| `blink` | 0..1 | 1 = eyes fully closed. |
| `lookX`, `lookY` | -1..1 | Gaze direction (toward pointer). |
| `bob` | -1..1 | Idle breathing / hover offset. |
| `level` | 0..1 | Smoothed voice energy (for glows). |
| `speaking` | bool | Currently talking. |
| `walkPhase` | radians | Walk cycle phase (micro mode). |
| `walking` | 0..1 | Blend between standing and walking pose. |
| `facing` | -1 \| 1 | Left / right (micro mode). |
| `reaction` | `null` \| `'jump'` \| `'spin'` \| `'pounce'` \| `'happy'` \| `'surprised'` | One-shot expression. |
| `reactionT` | 0..1 | Progress through the reaction. |
| `time` | seconds | Monotonic clock. |

`variant: 'full'` draws a body with legs/feet suitable for walking (micro mode);
`'face'` frames the head for the HUD and mini bubble.

## Themes (added in spec 002)
Each entry in `app/renderer/avatars/registry.js` carries a `theme`:
`{ bg: [top, bottom], ink, sub, accent, panel, line, hud? }`. The widget and settings use it for backgrounds and UI
colours; `hud: true` (Magic Orb only) switches to the Jarvis HUD. Anime characters export `C`, `faceSpec` and
`paintFace(ctx, rig, cx, cy, k)` from their 2D module so the 3D module paints the same face onto a `faceDecal`.
