---
title: Authoring and design
description: Practical guidelines for writing clean, fast Ooidget components—file structure, visual design, composable interactions, scales, tokens, motion, and rendering performance. Also published as an agent skill.
section: Getting started
order: 2
---

# Authoring and design

Practical lessons from building the Ooidget examples (knob, transport bar, and properties panel), written for both
human developers and coding agents. This guide is also available as an agent skill at
[`/assets/skills/ooidget-components/SKILL.md`](/assets/skills/ooidget-components/SKILL.md).

## Structure

- **One file per reusable unit.** Keep component data in `name.json`, helper drawing functions and component-specific
  interactions in `name.js`, reusable interactions in `name.interaction.js`, design tokens in `tokens.json`, and font
  declarations in `fonts.json` (with binary assets under `assets/`). Reference components with `use` instead of copying
  them.
- **Prefer data, use code modules for non-trivial logic.** Keep one-line expressions inline; move longer logic into the
  component's code module and reference it via `{ "fn": "name" }`.
- **Store normalized state, not formatted display values.** Keep a control's state as a normalized 0–1 position and map
  it to domain units (temperature, frequency, decibels) through a scale. Expose author-tunable settings in `params`
  with a `label`, range or `choices`, and a `group` for the properties panel.

## Visual design

- **Avoid generic defaults.** Skip stock accent colors, cookie-cutter card grids, overly rounded corners everywhere, and
  emoji. Base visual choices on the product's actual aesthetic and references.
- **Keep tool chrome neutral.** Use black, white, and grays for inspector/tool chrome; reserve color for meaningful
  indicators (active values, states, or color swatches). Avoid gratuitous amber accents.
- **Only add material shading when it belongs.** A brushed metal cap warrants highlights, whereas a `"flat"` profile
  should look genuinely flat—no specular spot or base gradient. Reserve domed and dished shading strictly for those
  profiles.
- **Align form fields consistently.** Center values inside their wells, right-align labels beside them, and place color
  swatches on the left.
- **Prevent overlapping content.** Parts extending past their parent's bounds are clipped; scrolling containers should
  lay out items at full size and scroll rather than compressing them. If a widget intentionally draws outside its own
  box (such as scale labels around a knob), give its host enough padding.
- **Keep tooltips unobtrusive.** Delay tooltips by ~0.7 s, anchor them directly under the target element, and fade them
  out automatically. Omit tooltips when the visible label already explains the control.
- **Size menus to their content.** Match the panel's font size and open menus immediately without sluggish animations.
- **Use accurate drag cursors.** Show `"grab"` and `"grabbing"` over draggable grips.

## Interactions

- **Compose small interactions.** Pass an array in `interaction` so each behavior stays focused—for example,
  `controls/drag` handles dragging, `controls/wheel` handles scroll steps, and `controls/snap` handles detents.
- **Modify updates with `constrain` instead of duplicating logic.** An interaction defining
  `constrain(change, event, ...args)` can adjust state patches produced by other handlers (applying snapping, clamping,
  or step sizes). This lets a single snapping interaction work with any value-changing control.
- **Match physical intuition.** Grabbing a knob by its rim rotates it directly by pointer angle; grabbing its cap drags
  linearly (with vertical travel slightly finer than horizontal). Snap to the nearest mark on release and highlight
  that mark while dragging.
- **Hold on marks when snap strength exceeds 1.** Keep the value pinned to a mark across part of the travel toward the
  next mark (never the entire distance), distributing the remaining motion smoothly across the rest of the span so the
  value never jumps backward. Measure major-mark holds relative to neighboring major marks.
- **Use springs for detents.** Settle snapped values with a stiff, well-damped spring (~10% overshoot) rather than a
  slow ease curve.

Try the macOS-style slider below. Drag the thumb, click anywhere on the track to jump, or focus it and use the arrow
keys. The `x` motion follows `s.value` with a fast spring so keyboard steps glide smoothly; while the pointer is held
down, layers read `s.value` directly so the thumb tracks the cursor without lag.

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

- **Split nonlinear scales into zones** (`controls/zones`). Each zone defines its own numeric range, share of travel,
  and response curve (linear or logarithmic). For example, a thermostat can map 5–21 and 21–30 across two equal halves
  of the sweep, putting 21 at the top.
- **Generate tick marks by recursive halving.** Place a major mark at each zone's rounded midpoint
  (`5 + round((21 - 5) / 2) = 13`), then recursively bisect each interval according to `subdivisions` down to integer
  steps where needed.
- **Measure snapping mark-to-mark.** Measuring snap distance between adjacent marks keeps the tactile feel consistent
  even across unevenly spaced scales.
- **Offset labels from the longest ticks.** Keep a fixed gap beyond the major marks so labels move outward cleanly as
  tick length grows.

## Values and tokens

- Every styled property accepts a literal **value**, a design token **reference** (`"{color.accent}"`), or a CSS
  **formula** combining values and references—`calc()`, `min()`, `max()`, `clamp()`, `color-mix()`, and relative
  `oklch(from ...)`. Tokens themselves can reference other tokens in formulas, evaluated with standard CSS semantics in
  every runtime.
- **Display parameters in human-readable units** inside the properties panel: `factor` (mapping 0–1 to 0–100), `range`
  (mapping 0–1 between two state bounds), or `zones` (formatted through the active scale).

## Motion

- **Animate state transitions smoothly.** Ease collapsible sections and disclosure triangles, and preview the drop
  position while dragging reorderable sections (with Escape canceling the drag).
- **Stagger sequential reveals.** When animating a series of marks on hover (low-to-high entering, high-to-low
  leaving), drive them from slices of a single motion value rather than separate timers.
- **Keep hover and settle transitions brief.** Aim for a few hundred milliseconds at native display refresh rate.
- **Pick the right curve.** Use CSS easing keywords, `cubic-bezier()`, or `linear()` for timed transitions, and springs
  for physical settling.

Hover the button below. Its outer glow follows `ui.hover` over 220 ms using a CSS `cubic-bezier()` curve. Edit the
duration or easing curve to compare the feel.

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

The runtime minimizes redraws automatically; structure your components to take full advantage of its optimizations.

What the runtime optimizes automatically:

- **Layer memoization:** a layer redraws only when a value it read (state, motion, lighting, or box geometry) changes.
- **In-place patching:** changed layers update existing DOM/SVG attributes in place instead of rebuilding nodes.
- **Shared outlines:** multiple layers on the same node sharing an outline compute that geometry once per frame.
- **Cached shadow geometry:** shadow outlines are generated once per spread value and translated with the light angle.
- **Lightweight edge tracking:** dependencies of an `edge` formula are tracked on its first sample point only.

What you should do as an author:

- **Rotate instead of redrawing geometry.** For parts that only spin with a value (like a knurled rim or pointer), use
  `rotate` on a static shape drawn at angle 0. Turning it then updates only transform attributes while keeping lighting
  direction fixed.
- **Keep element counts constant during animation.** Render hidden items with zero opacity or empty bounds rather than
  adding and removing elements mid-animation so the runtime can patch nodes in place.
- **Minimize dependencies per layer.** Any layer that reads `s.value` redraws every time the value changes; split
  static artwork and dynamic indicators into separate layers.
- **Cache static complex textures.** Pre-render unchanging artwork (such as a color-wheel gradient) onto a canvas once
  and reference it as an SVG pattern in its own layer.
- **Avoid HTML inside SVG when possible.** A conic gradient inside `<foreignObject>` forces reparsing whenever its
  layer updates.
- **Choose reasonable curve sampling.** Stepping every 2–3 degrees is smooth enough for knob outlines; denser sampling
  burns CPU without visible benefit.
- **Profile before guessing.** Use `widget.stats()` (render counts and timings, reset on read) and
  `widget.profile(true)` / `widget.profile(false)` (per-layer timings). Adjusting a control's value should only dirty
  layers that actually display that value.

Applying these guidelines to the knob example cut render time from 4.8 ms to 0.38 ms: value changes touch attributes
only, and new elements are created only when new parts appear.
