---
title: Your first component
description: A toggle button, from an empty file to a widget that responds to clicks, step by step.
section: Getting started
order: 1
---

# Your first component

This walk-through builds a toggle button: a rounded rectangle that lights up when clicked, with a hover look and a
label. Each step adds one idea of the format.

## 1. The size and a face

Every widget has a design size. Its layers are drawn in order, back to front:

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

A layer without a `frame` covers the whole widget. `effects` paint the shape, as CSS backgrounds and borders do.

Try it: change the colour or the radius, and the widget redraws as you type.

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

## 2. State, and a colour that depends on it

Add an initial state, and compute the fill's colour from it:

```json
"state": { "on": false, "label": "Loop" },
"layers": [
  { "shape": "rect", "radius": 6, "effects": [{ "type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'" }] }
]
```

`colorExpr` is an ECMAScript expression standing for `color`; `s` is the state as this widget sees it. Any property
can be computed this way: add `Expr` to its name ([computed properties](/spec/layers#computed-properties)).

Set `"on"` to `true` in the state to see the other colour.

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

## 3. Hover and press

`ui` describes the pointer. Add a veil, light while hovered and dark while pressed:

```json
{ "shape": "rect", "radius": 6, "effects": [{ "type": "fill", "colorExpr": "ui.down ? '#000000' : '#ffffff'" }],
  "opacityExpr": "ui.down ? 0.18 : ui.hover ? 0.08 : 0" }
```

Move the pointer over the widget, then press it.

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

## 4. A label

A text layer's `text` is an expression too, here reading the state:

```json
{ "text": "s.label", "frame": { "l": 8, "t": 0, "r": 8, "b": 0 }, "size": 13, "color": "#ececec", "align": "center" }
```

The `frame` insets the text 8 units from the left and right edges, as CSS `left` and `right` would.

Change `"label"` in the state.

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

## 5. Interaction

Finally, an interaction maps a click to a new state. It is a JavaScript object of handlers, each returning the state to
change:

```json
"interaction": "({ click(s) { return { on: !s.on } } })"
```

That is the whole component. The same file runs in every Ooidget runtime; with an accessible role it is also a proper
toggle to screen readers:

```json
"role": "switch", "label": "s.label"
```

The finished component. Click it to switch it on and off; its state below follows.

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
