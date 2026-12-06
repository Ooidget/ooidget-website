---
title: Your first component
description: Step-by-step guide to building a toggle button, from an empty file to an interactive widget.
section: Getting started
order: 1
---

# Your first component

In this walkthrough, you will build a toggle button: a rounded rectangle with hover and press states, a text label, and
click handling. Each step introduces one concept of the Ooidget format.

## 1. Size and background shape

Every widget declares a design size. Its layers are drawn in array order from back to front:

```json title="toggle.json"
{
  "spec": "0.1",
  "about": "A toggle button.",
  "widget": {
    "size": [96, 32],
    "layers": [
      { "shape": "rect", "radius": 6, "effects": [{ "type": "fill", "color": "#2a2b31" }] }
    ]
  }
}
```

A layer without a `frame` fills the entire widget. The `effects` array paints the shape using fills, strokes, and shadows
similar to CSS backgrounds and borders.

Try editing the color or corner radius below—the preview updates as you type.

<div class="live"></div>

```json
{
  "spec": "0.1",
  "about": "A toggle button.",
  "widget": {
    "size": [96, 32],
    "layers": [
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "color": "#2a2b31"}]}
    ]
  }
}
```

## 2. State and computed properties

Add an initial `state` object and bind the fill color to it:

```json
"state": { "on": false, "label": "Loop" },
"layers": [
  { "shape": "rect", "radius": 6, "effects": [{ "type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'" }] }
]
```

`colorExpr` is an ECMAScript expression that computes `color`, where `s` is the widget's current state. Any layer or
effect property can be computed dynamically by appending `Expr` to its name (see
[Computed properties](/spec/layers#computed-properties)).

Change `"on"` to `true` below to see the active fill color.

<div class="live"></div>

```json
{
  "spec": "0.1",
  "about": "A toggle button.",
  "widget": {
    "size": [96, 32],
    "state": {"on": false, "label": "Loop"},
    "layers": [
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'"}]}
    ]
  }
}
```

## 3. Hover and press feedback

The `ui` object exposes pointer state (`ui.hover`, `ui.down`, and more). Add a second layer on top that lightens the
button on hover and darkens it while pressed:

```json
{ "shape": "rect", "radius": 6, "effects": [{ "type": "fill", "colorExpr": "ui.down ? '#000000' : '#ffffff'" }],
  "opacityExpr": "ui.down ? 0.18 : ui.hover ? 0.08 : 0" }
```

Hover over the preview and press it to test the highlight layer.

<div class="live"></div>

```json
{
  "spec": "0.1",
  "about": "A toggle button.",
  "widget": {
    "size": [96, 32],
    "state": {"on": false, "label": "Loop"},
    "layers": [
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'"}]},
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "colorExpr": "ui.down ? '#000000' : '#ffffff'"}], "opacityExpr": "ui.down ? 0.18 : ui.hover ? 0.08 : 0"}
    ]
  }
}
```

## 4. Text label

A text layer's `text` property is already an expression, so it can read directly from `s`:

```json
{ "text": "s.label", "frame": { "l": 8, "t": 0, "r": 8, "b": 0 }, "size": 13, "color": "#ececec", "align": "center" }
```

The `frame` insets the text 8 design units from the left and right edges, matching CSS `left` and `right` positioning.

Try changing `"label"` in the state below.

<div class="live"></div>

```json
{
  "spec": "0.1",
  "about": "A toggle button.",
  "widget": {
    "size": [96, 32],
    "state": {"on": false, "label": "Loop"},
    "layers": [
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'"}]},
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "colorExpr": "ui.down ? '#000000' : '#ffffff'"}], "opacityExpr": "ui.down ? 0.18 : ui.hover ? 0.08 : 0"},
      {"text": "s.label", "frame": {"l": 8, "t": 0, "r": 8, "b": 0}, "size": 13, "color": "#ececec", "align": "center"}
    ]
  }
}
```

## 5. Interaction and accessibility

Add an `interaction` to handle clicks. An interaction evaluates to a JavaScript object of event handlers, where each
handler returns a state patch:

```json
"interaction": "({ click(s) { return { on: !s.on } } })"
```

Adding a WAI-ARIA `role` and `label` exposes the widget as a native switch to screen readers on every platform:

```json
"role": "switch", "label": "s.label"
```

Here is the complete component. Click it to toggle its state and watch the live state readout update underneath.

<div class="live"></div>

```json
{
  "spec": "0.1",
  "about": "A toggle button.",
  "widget": {
    "size": [96, 32],
    "role": "switch",
    "label": "s.label",
    "interaction": "({ click(s) { return { on: !s.on } } })",
    "state": {"on": false, "label": "Loop"},
    "layers": [
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'"}]},
      {"shape": "rect", "radius": 6, "effects": [{"type": "fill", "colorExpr": "ui.down ? '#000000' : '#ffffff'"}], "opacityExpr": "ui.down ? 0.18 : ui.hover ? 0.08 : 0"},
      {"text": "s.label", "frame": {"l": 8, "t": 0, "r": 8, "b": 0}, "size": 13, "color": "#ececec", "align": "center"}
    ]
  }
}
```
