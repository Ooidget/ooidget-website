---
name: ooidget-components
description: Author and design Ooidget components (JSON + ECMAScript, rendered consistently on native and web) — file structure, visual design rules, composable interactions (constrain, snap), zoned scales, values/tokens/formulas, motion, and the runtime performance model (memoization, in-place patching, rotate). Use when writing or reviewing an Ooidget component, control, theme, or performance profile.
---

# Ooidget components

Specification: https://ooidget.org/spec — Examples: https://ooidget.org/examples. Published copy of
https://ooidget.org/docs/authoring.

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
