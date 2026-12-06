---
title: Input, focus, and accessibility
description: Hit-testing, named regions, cross-device input mapping (mouse, touch, rotary, spatial, keyboard), focus order, and WAI-ARIA accessibility.
section: Interaction
order: 31
---

# Input, focus, and accessibility

## Hit-testing

To determine which instance lies under a point, the runtime traverses the instance tree from the root. An instance is a
hit candidate if it is visible and the point falls inside its box. Among hit children, the topmost child in drawing
order wins; if no child is hit, the instance itself is the target. Individual layers are not hit-tested, though named
regions are.

## Regions

A widget's `regions` map defines named sub-areas, each specified as a `[x, y, w, h]` box or a
[frame](/spec/layers#frames). The first region in property order containing the pointer populates `ui.region`. Layers
with a `region` property also expose their box under that name.

## Input model

Hardware devices map onto the abstract events in [Interaction](/spec/interaction#events). Runtimes MUST map platform
inputs as follows and MUST document any additional platform mappings:

| Device input | Mapped events |
|---|---|
| Mouse, pen, trackpad pointer | `press`, `drag`, `release`, `click`, `dblclick`, and `ui.hover` while hovering |
| Mouse wheel, trackpad scroll | `wheel`, scaled to 1 notch per 120 units of `WheelEvent.deltaY` (`DOM_DELTA_PIXEL`) |
| Touch | Pointer events without `ui.hover`; long press maps to `context` |
| Rotary (Digital Crown, bezel, encoder) | `rotate` dispatched to the focused instance |
| Spatial (hand ray, gaze + pinch) | Pointer events projected onto the panel plane with `pointerType: "spatial"` |
| Keyboard | `key` dispatched to the focused instance; Enter and Space trigger `click` on focusable instances lacking a `key` handler. During active [text input](/spec/layers#text-input), editing keys apply to the field while unhandled Ctrl/Cmd shortcuts bubble as `key` events |

On touch devices, focusable or clickable instances SHOULD expand their hit area symmetrically to at least 44 × 44
design units where surrounding layout permits.

## Focus

Instances with `focusable: true` can hold keyboard and rotary focus. Tab and Shift+Tab cycle focusable instances in
tree order, and clicking a focusable instance focuses it.

An embedded widget participates seamlessly in its host's tab order: pressing Tab past the last focusable instance (or
Shift+Tab before the first) clears internal focus and signals the host to advance focus to its next native control.
Focus entering from the host lands on the first focusable instance when moving forward, or the last when moving
backward with Shift+Tab.

## Selected options

Composite list widgets that hold focus on the container while marking one descendant as active (analogous to ARIA
`aria-activedescendant`) receive two built-in keyboard actions. When no text edit is active, no instance or selection
consumes the key, and no Ctrl/Cmd/Alt modifier is held while an instance is focused:

- The `ContextMenu` key or Shift+F10 triggers a secondary press at the center of the first selected option that handles
  `context`.
- Unmodified F2 begins editing on the first selected option containing an input, equivalent to
  [`$edit`](/spec/interaction#beginning-an-edit).

A *selected option* is a visible descendant of the focused instance whose [`aria`](/spec/document#the-widget-object)
object sets `selected: true`, chosen first in pre-order tree traversal.

## Accessibility

Every instance declaring a `role` MUST be exposed to the platform's accessibility API (or as ARIA attributes on the
web) with that WAI-ARIA 1.2 role [[WAI-ARIA-1.2](/spec/references#wai-aria-1.2)] and `label` as its accessible name:

- Range roles (`slider`, `spinbutton`, `progressbar`, `meter`, `scrollbar`) expose `value`, `min`, and `max` from the
  view.
- Toggle/selection roles (`switch`, `checkbox`, `radio`, `menuitemcheckbox`, `menuitemradio`) report checked when
  `s.checked` (falling back to `s.on`) is truthy.
- Entries in `aria` expose their corresponding WAI-ARIA states and properties.
- Instances without a `role` are omitted from the accessibility tree while their children promote upward.

Assistive-technology invoke actions dispatch `click`, and range value adjustments apply a state patch updating `value`.
