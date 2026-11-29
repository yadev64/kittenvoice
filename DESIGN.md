---
name: KittenVoice
description: A voice and a face for your coding agent. The marketing site is a KittenVoice desktop, with the app's own characters on a warm cream page.
colors:
  cream-ground: "#fff8f3"
  peach-surface: "#fdece4"
  plum-ink: "#2b1d24"
  dusk-muted: "#7a5b66"
  kitten-pink: "#e0466c"
  action-ink: "#111111"
  plum-night: "#2b1d24"
  plum-night-surface: "#382a30"
  night-ink: "#fff8f3"
  night-muted: "#a89d9d"
  kitten-peach: "#ffe3c4"
  kitten-blush: "#ffb3c2"
  kitten-widget-ink: "#4a2532"
  kitten-accent: "#ff6f8e"
  owl-indigo: "#2c2a5a"
  owl-plum: "#7b5fae"
  dog-sky: "#bfe7ff"
  dog-cream: "#fff1c7"
  dog-ink: "#203547"
  buddy-periwinkle: "#cdd8ff"
  buddy-orchid: "#f7d3f1"
  robot-steel: "#2a3442"
  robot-slate: "#5b6b80"
  orb-deep: "#0d1828"
  orb-void: "#060b14"
  hud-cyan: "#38e1ff"
  hud-ink: "#dff6ff"
  owl-stage-top: "#fdece4"
  owl-stage-bottom: "#fff4ec"
  coffee-stage-top: "#fff1c7"
  coffee-stage-bottom: "#ffd9cc"
  session-live: "#2fbf6c"
  coffee-yellow: "#ffdd00"
  coffee-ink: "#0d0c22"
typography:
  display:
    fontFamily: "Urbanist, system-ui, sans-serif"
    fontSize: "clamp(38px, 3.24vw + 25.4px, 72px)"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Urbanist, system-ui, sans-serif"
    fontSize: "clamp(30px, 1.72vw + 23.3px, 48px)"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Urbanist, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.3
  lead:
    fontFamily: "Urbanist, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Urbanist, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Urbanist, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.4
  mono:
    fontFamily: "DM Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  sm: "8px"
  md: "12px"
  speech: "12px"
  session: "14px"
  terminal: "18px"
  lg: "20px"
  widget: "28px"
  pill: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
  s-7: "48px"
  s-8: "64px"
  s-9: "96px"
  s-10: "128px"
components:
  button-primary:
    backgroundColor: "{colors.kitten-pink}"
    textColor: "{colors.action-ink}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "44px"
  button-secondary:
    backgroundColor: "#eee6e2"
    textColor: "{colors.plum-ink}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "44px"
  button-coffee:
    backgroundColor: "{colors.coffee-yellow}"
    textColor: "{colors.coffee-ink}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "44px"
  play-pill:
    backgroundColor: "rgba(255, 255, 255, 0.82)"
    textColor: "{colors.plum-ink}"
    rounded: "{rounded.pill}"
    padding: "8px 20px 8px 8px"
    height: "56px"
  play-pill-active:
    backgroundColor: "#ffffff"
    textColor: "{colors.plum-ink}"
  widget-panel:
    backgroundColor: "{colors.kitten-peach}"
    textColor: "{colors.kitten-widget-ink}"
    rounded: "{rounded.widget}"
    width: "352px"
    height: "512px"
  session-row:
    backgroundColor: "rgba(255, 255, 255, 0.5)"
    textColor: "{colors.kitten-widget-ink}"
    rounded: "{rounded.session}"
    padding: "7px 12px"
  cast-card:
    backgroundColor: "{colors.dog-sky}"
    textColor: "{colors.dog-ink}"
    rounded: "{rounded.lg}"
  code-block:
    backgroundColor: "{colors.plum-ink}"
    textColor: "{colors.night-ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.md}"
    padding: "24px 64px 24px 24px"
  terminal:
    backgroundColor: "#ffffff"
    textColor: "{colors.dog-ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.terminal}"
  nav:
    backgroundColor: "{colors.cream-ground}"
    textColor: "{colors.plum-ink}"
    height: "72px"
---

# Design System: KittenVoice

## Overview

**Creative North Star: "The Companion's Desktop"**

The page is a KittenVoice desktop, not a page about one. A warm cream field (the app's peach world, lightened) holds framed stages, and each stage is lit with one character's own two-stop gradient, exactly as that character's widget is lit in the app. Inside the stages sit the app's real parts at true scale: the glossy Normal panel with its 28px corners, the round Mini bubble, the Micro pet, coloured session dots. The page chrome (nav, headings, buttons, cards) is quiet and rounded so the characters carry the colour.

Density is one idea per screen: from 640px up every section is a screen tall, a heading on the left line and one picture beside or below its words. On a phone (below 640) the page is mobile first: sections take their content's height with a steady 64px/48px rhythm, and stages get fixed heights instead of filling a leftover screen. Personality comes from the cast, not from decoration: the rounded Urbanist face, pill-shaped actions, and springy short motion echo the widget, while the page never adds effects the app does not have. The one tonal break is the Magic Orb: its Jarvis HUD (cyan rings, mono type) appears inside the Orb's own stage and nowhere else.

The marketing site's category default (a dark gradient dev-tool hero with a static screenshot) is the confirmed anti-reference. The page stays light and lets a live character speak first.

**Key Characteristics:**
- Warm cream page; character gradients confined to framed stages, never the page field.
- The app's widget parts rebuilt at true scale (352 x 512 Normal panel) and live.
- Rounded everywhere: pill actions, 20px cards, 28px widget panels.
- One accent on the page chrome (kitten pink); every other colour belongs to a character.
- Springy, short motion (180 to 400ms) that stops under reduced motion.

## Colors

A warm, low-contrast cream-and-plum page with one kitten-pink accent, and a cast of six character gradients that appear only inside frames.

### Primary
- **Kitten Pink** (`kitten-pink`): the page's one action and accent colour. Primary buttons, focus rings, the active tour row's border, the playing state of the play disc, text selection (at 28%). Its ink is near-black (`action-ink`), not white.

### Secondary (the cast)
Each character owns a top-to-bottom gradient at 165deg, plus its own ink, sub-text, accent, panel tint and hairline (from the app's avatar registry). These colours belong to their character and appear only in that character's stage, card, widget, bubble or speech balloon.
- **Kitten Peach to Blush** (`kitten-peach` to `kitten-blush`): the hero stage and the hero's live widget. Ink `kitten-widget-ink`, accent `kitten-accent`.
- **Owl Indigo to Plum** (`owl-indigo` to `owl-plum`): the Owl's widget and card, a dark gradient used only as character art.
- **Dog Sky to Cream** (`dog-sky` to `dog-cream`): the Mini and Micro chapter frames and the Dog's widget. Ink `dog-ink`.
- **Buddy Periwinkle to Orchid** (`buddy-periwinkle` to `buddy-orchid`).
- **Robot Steel to Slate** (`robot-steel` to `robot-slate`).
- **Orb Deep to Void** (`orb-deep` to `orb-void`): the Magic Orb, the HUD's ground.

### Tertiary
- **HUD Cyan** (`hud-cyan`) with **HUD Ink** (`hud-ink`): the Jarvis HUD's rings, name and play disc. Exists only inside the Magic Orb's stage and card.
- **Session Live Green** (`session-live`): the widget's "listening" pulse dot. Session dots elsewhere take each session's own colour (HSL, e.g. `hsl(205 85% 58%)`).
- **Coffee Yellow** (`coffee-yellow`) on **Coffee Ink** (`coffee-ink`): Buy Me a Coffee's own brand colours, used only on the coffee button.

### Neutral
- **Cream Ground** (`cream-ground`): the page field, the nav, and the browser theme colour.
- **Peach Surface** (`peach-surface`): the second ground (Install and Privacy sections, cards, the active tour row), and the top of the Owl chapter's warm stage (`owl-stage-top` to `owl-stage-bottom`).
- **Plum Ink** (`plum-ink`): all page text, the code block's ground, the play disc at rest.
- **Dusk Muted** (`dusk-muted`): secondary text on the page, sparingly; body copy that carries meaning stays in Plum Ink.
- **Plum Night** (`plum-night`, `plum-night-surface`, `night-ink`, `night-muted`): the inverse ground of the closing footer.
- Hairlines are the ink mixed to 11% (`--line`) and 20% (`--line-strong`) into transparent, never a separate grey.

### Named Rules
**The Framed Gradient Rule.** A character gradient lights a frame, a card, a widget or a bubble; it never becomes the page background. The page field is Cream Ground or Peach Surface, always.

**The One Accent Rule.** Kitten Pink is the only accent the page chrome uses. A character's accent appears only inside that character's own parts.

**The HUD Stays Home Rule.** Cyan, mono-uppercase names and spinning rings belong to the Magic Orb's stage. Nowhere else on the page.

## Typography

**Display Font:** Urbanist (with system-ui, sans-serif)
**Body Font:** Urbanist (with system-ui, sans-serif)
**Label/Mono Font:** DM Mono (with ui-monospace, SFMono-Regular, Menlo, Consolas, monospace)

**Character:** One rounded geometric sans for everything, the app's own friendly face, set tight at display sizes (medium weight, -0.03em) so it reads competent rather than cute. DM Mono speaks for the machine: install commands, the terminal mock, measured memory figures, and the HUD.

### Hierarchy
- **Display** (500, 38px at 390 to 72px at 1440, line-height 1.04, -0.03em): the hero h1 only.
- **Headline** (500, 30px to 48px, 1.1): section headings (h2); the closing "Get KittenVoice" heading takes the display size.
- **Title** (600, 20px desktop / 18px below 1024, 1.3): tour rows, fact headings, card titles. The cast stage name runs larger (28px display, 1.1).
- **Lead** (400, 20px desktop / 18px below 1024, 1.5): the line under a section heading, max 60ch.
- **Body** (400, 16px, 1.55): running text; widget captions at 14px / 21px inside the panel.
- **Label** (600, 13px): widget status, session state, history times, badges and the Mini badge.
- **Mono** (400, 14px, 1.7): code blocks; 13px / 1.6 in the terminal mock.

### Named Rules
**The One Face Rule.** Urbanist sets every heading, body line, button and widget label. A second sans or a serif never enters; DM Mono is the only other face and only for code, figures and the HUD.

**The Numbers Are Mono Rule.** Measured figures (the memory line) are set in DM Mono with tabular numerals at 0.92em, so a number reads as measured, not as marketing.

## Layout

One section per screen on a 12-column grid inside a single 1280px container. The gutter is 80px at 1024 and up, 48px from 640, 24px on a phone; columns are 24px apart (12px on a phone). The fixed nav is 72px tall (56px on a phone); sections pad 120px above and 72px below (96 / 48 on a phone), and the heading-to-content gap is 48px (32px on a phone).

Chapters are splits: words on the left five or six columns, the stage on the right six (start at column 7), the stage filling the row down to the section's foot. From 640 the heading sits on row 1 across the grid and the words and picture share row 2. Below 1024 a split stacks, the stage taking what the screen leaves with a 420px floor (380px on a phone). Between 640 and 1279 a section may grow past one screen; the picture row keeps the screen's height less the heading as its minimum.

The widget is never redrawn smaller by hand: it scales as a whole (`--fit`, never below 0.5) only when its frame cannot hold it at 352 x 512. On a phone the hero widget drops its header, caption, history and footer and keeps the character and session row; the Normal chapter keeps the full panel.

Spacing runs on a 4/8 scale (4, 8, 12, 16, 24, 32, 48, 64, 96, 128). Breakpoints: 640, 1024, 1280.

## Elevation & Depth

A hybrid: the page chrome is flat (the nav has one hairline and no shadow, frames and cards sit flat on their ground), while the app's own objects carry soft, warm-tinted lift because they are windows floating above a desktop. Shadows are tinted with the ink of their world (plum for kitten parts, slate-blue for dog parts), never neutral black, and they are diffuse and low.

### Shadow Vocabulary
- **Widget float** (`0 16px 36px rgba(60, 20, 40, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.45)`): the Normal panel. The inset top highlight is the gloss.
- **Bubble float** (`0 10px 24px rgba(32, 53, 71, 0.28)`): the Mini bubble on the dog's gradient.
- **Terminal float** (`0 12px 30px rgba(32, 53, 71, 0.14)`): the terminal mock in the Mini chapter.
- **Pill rest / hover** (`0 6px 18px rgba(60, 20, 40, 0.12)` to `0 10px 24px rgba(60, 20, 40, 0.16)`): the play pill.
- **Card hover** (`0 10px 22px rgba(43, 29, 36, 0.14)`): a cast card lifting 2px on hover.
- **Speech balloon** (`0 8px 20px rgba(43, 29, 36, 0.2)`): the pet's speech.
- **Speaking ring** (`0 0 0 2px` session colour at 55%, or `0 0 0 6px` at 45% on the bubble): state, not depth; the session row or bubble lights in its session's colour while it speaks.
- **Selected ring** (`0 0 0 3px` cream, `0 0 0 5px` plum ink): the picked cast card.

### Named Rules
**The Only Windows Float Rule.** Shadows belong to the app's objects (widget, bubble, terminal, pill, pet balloon). Page sections, frames and the nav stay flat; a card earns a shadow only on hover.

**The Warm Shadow Rule.** Every shadow is tinted with its world's ink (rgba of plum or slate), never pure black.

## Shapes

Rounded and friendly throughout, on a scale that grows with the object's size and its closeness to the app. Page controls are pills (999px): every button, the play pill, the 2D/3D segmented control, the widget's footer pills and the Mini badge. Cards and frames take 20px; panels and code blocks 12px; small controls 8px. The app's own objects keep their app radii: the Normal panel and the cast stage 28px, the terminal 18px, the session row 14px, the pet's speech balloon 12px. Avatars, session dots, the Mini bubble and the logo are true circles. Borders are 1px hairlines in the object's own line colour; the Mini bubble alone takes a 3px white rim.

## Components

### Buttons
Tonal and rounded: one filled action, one tinted companion, both pills.
- **Shape:** full pill (999px), 44px tall, 24px side padding, Urbanist 500 at 16px (15px in the nav).
- **Primary:** Kitten Pink fill with near-black ink. The page's main action is always "Copy the install prompt" (a copy button that confirms in place).
- **Hover / Focus:** hover mixes the fill 14% toward the ink; press nudges down 1px and scales to 0.985; focus is a 2px Kitten Pink outline offset 2px.
- **Secondary:** the ground tinted 8% with ink, no outline (14% on hover). Used for "View on GitHub".
- **Large (closing):** 64 to 72px tall, display face at 20 to 26px.
- **Coffee:** Buy Me a Coffee yellow with its dark ink and the cup icon; in the nav it collapses to a 44px icon-only button below 1280.

### Play Pill (signature)
The control that makes a character speak: a glossy white pill (82% white, 1px ink hairline at 12%), 56px tall, with a 40px plum disc holding the play icon, a 16px / 600 main line and a 13px muted sub-line giving the clip length. Hover lifts 2px, whitens to solid and grows the disc to 1.06; press settles to 0.97. While playing, the disc turns Kitten Pink. Until a visitor has played any voice, the disc pulses a pink ring twice to point at it. Inside the Orb's HUD stage it inverts to a dark glass pill with a cyan disc.

### Widget Panel (signature, borrowed from the app)
The app's Normal mode rebuilt part for part: 352 x 512, 28px corners, the character's gradient at 165deg, a 1px line, the widget float shadow with its gloss highlight. Top to bottom: brand row with a green live pulse and stroke icons; a 246px stage with a white radial spotlight behind the live avatar; the session row (14px radius, panel tint, coloured dot, bold session name, state at right) which rings in its session colour while speaking; a three-line caption that types as the voice speaks with an accent caret; a history list of dot, bold label, line and time; footer pills.

### Cards / Containers
- **Cast card:** the character's gradient, 20px corners, a 1px hairline in its ink at 14%, the character's still standing at the bottom, a meta strip (name 16px / 600, voice 14px) on a lightened band (darkened for dark characters). Hover lifts 2px and scales the still to 1.03; selected shows the cream-and-plum double ring.
- **Cast stage:** the selected character large, 28px corners, its gradient, name in display at 28px, a 2D/3D segmented pill control, the play pill at the foot.
- **Frames:** 20px corners, peach surface or a character gradient, transparent border when gradient-lit.
- **Install cards:** surface cards (20px) holding a tab pair and a plum code block (12px, DM Mono 14px / 1.7, a 44px copy button at top right), with a real settings screenshot below.

### Inputs / Fields
No text inputs exist. The interactive controls are the copy buttons, the OS tab pair, the 2D/3D segmented control (a 3px-padded pill track; the checked segment fills with the widget ink) and the tour rows.

### Navigation
Fixed, opaque cream, 72px, one hairline under it, never blurred or hidden. Logo (the app icon in a 28px circle plus "KittenVoice" at 22px / 500) on the left line; plain 15px links with an underline that grows from the left on hover; "Modes" opens a menu of the three mode screenshots as picture cards; the right side holds GitHub, the coffee button and the primary copy button. On a phone the links and buttons fold into a menu toggle.

### Tour Rows
The Normal chapter's part list: each row a full-width button (20px title at 600, 16px body). Hover tints toward the surface; the pressed row takes the peach surface with a pink hairline and lights the matching part of the live widget with a 2px pink outline.

### Micro Pet (signature, borrowed from the app)
The real pet brain running on the browser window's bottom edge: a 64px character that wanders, chases the cursor, can be grabbed and thrown, lands with a squash and a four-puff dust burst (0.55s), and speaks in a small gradient balloon that springs in from 0.6 scale. A round hide button appears on hover. It arrives once the visitor reaches the Micro chapter and fades out (0.3s) above it.

## Do's and Don'ts

### Do:
- **Do** keep the page field Cream Ground (`#fff8f3`) or Peach Surface (`#fdece4`) and put character gradients only inside frames, cards, widgets and bubbles, at 165deg.
- **Do** show the app's real parts at true scale (the 352 x 512 panel, 28px corners) and scale the whole object down only when its frame cannot hold it.
- **Do** make every action a pill (999px) with Kitten Pink as the single filled colour and near-black ink on it.
- **Do** tint every shadow with its world's ink and keep it diffuse (16 to 36px blur, 0.12 to 0.28 alpha).
- **Do** use springy, short motion: `cubic-bezier(.22, 1, .36, 1)` at 180 to 250ms for lifts and pops, the kit ease `cubic-bezier(.2, .8, .2, 1)` at 180ms for colour changes, and still everything under `prefers-reduced-motion`.
- **Do** set code, terminal text and measured figures in DM Mono; everything else in Urbanist.
- **Do** colour a session by its own dot and ring; the colour identifies the session, never decorates.

### Don't:
- **Don't** paint a character gradient, or any dark gradient, across the page background or the hero field.
- **Don't** use the HUD's cyan, mono-uppercase names or rings outside the Magic Orb's stage.
- **Don't** add a second accent to the page chrome; character accents stay inside their own parts.
- **Don't** put shadows on sections, frames or the nav; only the app's floating objects and hovered cards lift.
- **Don't** invent social proof: no star counts, user numbers, testimonials or logos; the only figures are measured ones (about 210 MB idle, about 400 MB loaded).
- **Don't** use coffee yellow anywhere but the Buy Me a Coffee button.
