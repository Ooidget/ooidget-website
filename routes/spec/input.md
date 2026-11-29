---
title: Input, focus and accessibility
description: Hit-testing, regions, the abstract input model across mouse, touch, rotary and spatial devices, focus and accessibility.
section: Interaction
order: 31
---

# Input, focus and accessibility

## Hit-testing

To find the instance under a point, a runtime walks the instance tree from the root. An instance is hit if it is
shown and the point is inside its box. Among its children, the last hit child in drawing order wins. If no child is
hit, the instance itself is the target. Layers are not hit-tested, but regions are.

## Regions

The `regions` property of a widget names parts of it. Each member is a box `[x, y, w, h]` or a [frame](/spec/layers#frames). The
first region in member order that contains the pointer is `ui.region`. A layer with `region` names its own box too.

## Input model

Devices produce the abstract events of [Interactions](/spec/interaction#events). A runtime MUST map its platform's
input as follows, and MUST document any other mapping it makes:

| Device input | Events |
|---|---|
| Mouse, pen, trackpad press and move | `press`, `drag`, `release`, `click`, `dblclick`; `ui.hover` while over |
| Mouse wheel, trackpad scroll | `wheel`, one notch per 120 units of `WheelEvent.deltaY` in `DOM_DELTA_PIXEL` |
| Touch | as a pointer, without hover; long press: `context` |
| Rotary (Digital Crown, rotating bezel, encoder) | `rotate`, to the focused instance |
| Spatial (hand ray, gaze and pinch) | as a pointer on the panel's plane; `pointerType: "spatial"` |
| Keyboard | `key` to the focused instance; Enter and Space on a focusable instance without a `key` handler: `click`. While a field is edited, the keys it uses edit it, as [Text input](/spec/layers#text-input) defines, and the others held with Ctrl or Cmd are `key` events |

On touch devices, the hit area of a focusable or clickable instance SHOULD be at least 44 × 44 design units, extended
symmetrically around its box where the layout leaves room.

## Focus

An instance with `focusable: true` takes keyboard and rotary focus. Tab and Shift+Tab move focus through focusable
instances in tree order. A press on a focusable instance focuses it.

A widget embedded among a host's own controls takes part in the host's focus order. When Tab moves past its last
focusable instance, or Shift+Tab moves before its first, focus leaves the widget. The runtime clears its focus and
reports this to the host, which focuses its next control. Focus that enters the widget lands on its first focusable
instance, or on its last when it comes back with Shift+Tab.

## Selected options

A list that holds focus itself and marks one of its parts as selected, as an ARIA listbox does with
`aria-activedescendant`, gives that part two keys. When nothing is edited and no instance or text selection takes the
key, and neither Ctrl, Cmd nor Alt is held, with an instance focused:

- the menu key (`ContextMenu`) or Shift+F10 acts as a secondary press at the centre of the first selected option with a
  `context` handler;
- F2, without Shift, begins the edit of the first selected option with an input, as
  [`$edit`](/spec/interaction#beginning-an-edit) does.

A selected option is a descendant of the focused instance, shown, whose [`aria`](/spec/document#the-widget-object)
member `selected` is true; the first in tree order, parents before their children, is taken among those that qualify.

## Accessibility

Every instance with a `role` is exposed to the platform's accessibility interface with that WAI-ARIA role
[[WAI-ARIA-1.2](/spec/references#wai-aria-1.2)], its `label` as accessible name, and, for range roles (`slider`,
`spinbutton`, `progressbar`, `meter`, `scrollbar`), the view's `value`, `min` and `max` as its value. Two-state roles
(`switch`, `checkbox`, `radio`, `menuitemcheckbox`, `menuitemradio`) are checked when the view's `checked`, or else its
`on`, is truthy. Instances without a role are not exposed; their children take their place in the tree. An instance's
`aria` members are exposed as the states and properties of those names. An
assistive technology's invoke action does what a click does, and its value change on a range writes the instance's
`value` as a state patch would. A runtime MUST expose these through the platform's accessibility API or, on the
web, through ARIA attributes.
