---
title: Authoring and design
description: How to write Ooidget components that look right and stay fast - structure, design rules, interactions, scales, values and tokens, motion, and the runtime's performance model. Also an agent skill.
section: Getting started
order: 2
---

# Authoring and design

What we learned building the examples (the knob, the transport, the properties panel), written for people and for
coding agents alike. The same text is published as an agent skill:
[`/assets/skills/ooidget-components/SKILL.md`](/assets/skills/ooidget-components/SKILL.md).

## Structure

- **One file per reusable thing.** `name.json` (data), `name.js` (its code module: drawing functions, its
  interaction), shared interactions as `name.interaction.js`, tokens in `tokens.json`, fonts in `fonts.json` with the
  files under `assets/`. Never copy a component into another; `use` it.
- **Data first, code where it reads better.** Expressions inline when they are a line; anything longer in the code
  module, referred to as `{ "fn": "name" }`.
- **State holds the value, not its display.** A control's value is a position from 0 to 1; what it stands for - a
  temperature, a frequency - comes from its scale (below). Settings an author tunes go in `params`, each with a
  `label`, a range or `choices`, and a `group` (a section of the properties panel).

## Design rules

- **Never conventional, never generic.** No stock accents, no default card grids, no rounded-everything, no emoji.
  Take each choice from the product's own character and references.
- **Black, white and grays for tool chrome**; colour only where it means something (a value, a state, a colour being
  picked). No amber accents.
- **Flat unless a material is the point.** A metal cap may be brushed; a "flat" profile must look flat - no specular
  spot, no shading toward the foot. Domed and dished shading belong to those profiles only.
- **Centre values in their wells**; labels right-aligned beside them; a swatch stays at the left.
- **Nothing ever overlaps.** A part placed past its parent's box is clipped to it; a scrolling container lays its items
  out at full size and scrolls instead of squeezing them. A widget may draw past its own box (a scale's labels) - give
  its host room for that.
- **Tooltips wait** (about 0.7 s), sit under exactly what they describe, and fade by themselves. Don't add one where
  the label already says it.
- **Menus fit their items**, use the panel's type size, and appear at once.
- **Cursors say what a drag does**: `"grab"` / `"grabbing"` on a grip.

## Interactions

- **Compose small interactions** rather than writing one big one: a list in `interaction`, each a trait the widget
  takes on - `controls/drag` moves a value, `controls/wheel` steps it, `controls/snap` holds it to marks.
- **Constrain instead of duplicating.** An interaction with `constrain(change, event, ...args)` adjusts what the others
  make of an event (a snap, a range, a step). Snapping is one such interaction, added to any control that sets a value.
- **Feel like the physical thing.** A knob taken by its rim turns with the pointer (angle); taken by its cap, drags
  straight (vertical a little slower than horizontal). It snaps on release to the mark it is nearest, and lights that
  mark while it is still being dragged.
- **Snap strength above 1 holds**: the value stays on a mark for a share of the way to the next (never all of it), the
  rest of the travel spread over what is left - continuous, never backwards. A major's hold is measured between majors.
- **Settle like a detent**: a stiff, well-damped spring (about 10% overshoot), not a long ease.

Try it: a slider in the style of macOS. Drag the knob, or press anywhere on the track to jump there, and use the
arrow keys once it has focus. The `x` motion follows the value with a short spring, so a key press glides; while the pointer is
down the layers read the value itself, so the knob stays under the pointer and never trails it.

<div class="live"></div>

```json
{
  "spec": "0.1",
  "about": "A slider in the style of macOS: thin track, accent fill, round knob.",
  "widget": {
    "size": [212, 28],
    "role": "slider",
    "label": "'Volume ' + Math.round(s.value * 100) + '%'",
    "state": { "value": 0.35 },
    "motions": { "x": { "follow": "s.value", "spring": { "stiffness": 900, "damping": 60 } } },
    "interaction": "({ press(s, ui) { return { value: Math.min(1, Math.max(0, (ui.x - 16) / 180)) } }, drag(s0, dx, dy, ui) { return { value: Math.min(1, Math.max(0, (ui.x - 16) / 180)) } }, key(s, k) { const d = k.key === 'ArrowRight' || k.key === 'ArrowUp' ? 0.05 : k.key === 'ArrowLeft' || k.key === 'ArrowDown' ? -0.05 : 0; if (d) return { value: Math.min(1, Math.max(0, s.value + d)) } } })",
    "layers": [
      { "shape": "rect", "radius": 2, "box": [16, 12, 180, 4], "effects": [{ "type": "fill", "color": "#d9d9de" }, { "type": "innerShadow", "blur": 1, "y": 0.5, "color": "#000000", "opacity": 0.12 }] },
      { "shape": "rect", "radius": 2, "boxExpr": "[16, 12, Math.max(4, 180 * (ui.down ? s.value : m.x)), 4]", "effects": [{ "type": "fill", "color": "#0a84ff" }] },
      { "shape": "circle", "boxExpr": "[7 + 180 * (ui.down ? s.value : m.x), 5, 18, 18]", "effects": [{ "type": "dropShadow", "blur": 3, "y": 1, "color": "#000000", "opacity": 0.28 }, { "type": "fill", "color": "#ffffff" }, { "type": "stroke", "width": 0.5, "color": "#00000026" }] },
      { "shape": "circle", "boxExpr": "[7 + 180 * (ui.down ? s.value : m.x), 5, 18, 18]", "effects": [{ "type": "fill", "color": "#000000" }], "opacity": 0.06, "when": "ui.down" },
      { "shape": "circle", "boxExpr": "[4 + 180 * (ui.down ? s.value : m.x), 2, 24, 24]", "effects": [{ "type": "stroke", "width": 3, "color": "#0a84ff80" }], "when": "ui.focusVisible" }
    ]
  }
}
```

## Scales and marks

- **Zones** (`controls/zones`): a scale split into stretches, each with its own range, share of the travel and curve
  (linear or logarithmic). A thermostat: 5-21 and 21-30, each half the sweep, 21 at the top.
- **Marks by halving**: a zone's major half way (the half rounded: 5 + round((21 - 5) / 2) = 13), then each gap halved
  again as many times as `subdivisions` says - down to every whole unit where that matters.
- **Snapping follows the marks**, measured mark to mark, so it feels the same however unevenly they are spaced.
- **Labels sit a fixed gap beyond the long marks**, and move out as the marks grow.

## Values and tokens

- A property is a **value**, a **reference** to a design token (`"{color.accent}"`), or a **formula**: a CSS function
  over values and references - `calc()`, `min()`, `max()`, `clamp()`, `color-mix()`, relative `oklch(from ...)`.
  Tokens may be formulas over other tokens. Evaluated as CSS evaluates them, in every runtime.
- Give a value **in the units it is read in** in the panel: `factor` (0-1 as 0-100), `range` (0-1 as two state
  values) or `zones` (through the scale).

## Motion

- **Every change eases**: a fold glides, a twistie turns, a section moved by its grip shows where it will land as it
  is dragged (Escape puts it back).
- **Stagger what appears in sequence** (marks on hover: low to high, back high to low on leaving), each eased in its
  own slice of one motion.
- **Hover and settle motions are short** (a few hundred ms) and run at the display's refresh.
- Easing: CSS keywords, `cubic-bezier()` or `linear()` through points; springs for anything that should feel physical.

Try it: hover the button. Its glow follows `ui.hover` over 220 ms with a CSS `cubic-bezier()` easing, in and out.
Change the duration or the easing to compare.

<div class="live"></div>

```json
{
  "spec": "0.1",
  "about": "A button whose glow eases in on hover.",
  "widget": {
    "size": [152, 72],
    "motions": { "glow": { "follow": "ui.hover ? 1 : 0", "duration": 220, "easing": "cubic-bezier(0.2, 0, 0, 1)" } },
    "layers": [
      { "shape": "rect", "radius": 8, "box": [16, 16, 120, 40], "effects": [{ "type": "outerGlow", "blur": 10, "color": "#5b8def" }], "opacityExpr": "m.glow" },
      { "shape": "rect", "radius": 8, "box": [16, 16, 120, 40], "effects": [{ "type": "fill", "color": "#26282e" }] },
      { "text": "'Hover me'", "box": [16, 16, 120, 40], "size": 13, "color": "#ececec", "align": "center" }
    ]
  }
}
```

## Performance

The runtime redraws as little as it can; write components so it can do that.

What the runtime does by itself:

- **Memoised layers.** A layer is redrawn only when something it read - state, motion, light, its box - changed.
- **In place.** A changed layer's elements are patched (attributes set, nodes kept), not rebuilt.
- **Shared outlines.** Layers of one node with the same outline compute it once a frame.
- **Shadows moved, not remade.** A shadow's outline is made once per spread and moved by the light.
- **Cheap edge formulas.** What an `edge` reads is tracked at its first point only.

What you can do:

- **Turn, don't redraw.** A part that only rotates with the value (a knob's knurled edge, its pointer) gets `rotate`
  and is drawn once at the scale's start; turning it then sets attributes and nothing else. Its light stays where it
  is. (The platform should come to detect this by itself; until it does, say it.)
- **Keep a layer's element count steady** while it animates: draw every item, the hidden ones at nothing, so it is
  patched in place rather than rebuilt.
- **Read only what a layer needs.** A layer that reads the value redraws whenever the value moves; one that doesn't,
  never does. Split a layer whose parts depend on different things.
- **Paint once what never changes** (a colour wheel's gradient): a canvas painted once, used as an SVG pattern from a
  layer of its own.
- **Avoid HTML inside SVG** where you can (a conic gradient in a `foreignObject` is parsed whenever its layer changes).
- **Sample sensibly**: 2-3 degrees a step is enough for a knob's outline; finer costs without showing.
- **Measure.** `widget.stats()` (renders and their time, reset on reading) and `widget.profile(true)` /
  `widget.profile(false)` (time per layer) - a value change should touch only the layers that show the value.

Measured on the knob example: a render went from 4.8 ms to 0.38 ms; a value change updates attributes only, and new
elements appear only when a part appears.
