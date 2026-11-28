---
title: Embedding from C and C++
description: Loading components and producing draw lists through the reference core's C API.
section: Embedding
order: 10
---

# Embedding from C and C++

*Not released.* This page describes the native library of the reference core; it may change before it is released.

The reference core is a library with a C API, `ooidget_c` (`ooidget_c.dll`, `libooidget_c.so` or
`libooidget_c.dylib`), declared in `include/ooidget.h`. It reads a document, keeps each widget's state, evaluates its
expressions and lays it out into a **draw list**. Your application draws the list with whatever graphics it already
uses, on the CPU or the GPU. The same core runs the components on the web.

## Build

From the core's sources, with CMake:

```bash
cmake -S <core> -B build
cmake --build build --config Release --target ooidget_c
```

## Load and draw

```cpp
#include "ooidget.h"

// A document: the project's bundle (its components, code modules, tokens and fonts), read once.
OoDocument* doc = oo_document_new(bundleJson);
if (!doc) fail(oo_last_error());

// A widget: one of its components, with its own state.
OoWidget* w = oo_widget_new(doc, "toggle");
oo_widget_patch(w, R"({"label": "Loop"})");

// A frame: width, height, zoom, device pixels per unit, and your clock in milliseconds. Its draw list:
//   {"ops": [{"op": "shape", "rect": [0, 0, 96, 32], "radius": 6, ...}], "skipped": []}
draw(oo_widget_frame(w, 96, 32, 1, 1, nowMs));
if (oo_widget_animating(w)) requestAnotherFrame();

// Input in the widget's units; each call says whether to draw again.
oo_widget_pointer(w, OO_POINTER_DOWN, 48, 16, nowMs);
oo_widget_pointer(w, OO_POINTER_UP, 48, 16, nowMs);

// Widgets share their document: free them first.
oo_widget_free(w);
oo_document_free(doc);
```

Strings returned belong to the library and stay valid until the next call on the same thread; copy what you keep.
Strings passed in are UTF-8 and NUL-terminated, borrowed only for the call. A call that fails returns `NULL` or `0`
and leaves its reason in `oo_last_error()`.

## Text

The core measures and draws text by the outlines of the faces you give it: pass each font file once with
`oo_font_add(family, bytes, length)`. `oo_document_faces(doc)` lists the faces a document names, with their files.

## Focus among your controls

The widget is one stop in your window's Tab order, with stops of its own inside. When Tab arrives at it, call
`oo_widget_focus_in(w, backward)`; it returns 0 when the widget has nothing to focus, so move on to your next control.
Keys go to `oo_widget_key`, typed characters to `oo_widget_char`. `oo_widget_focus_out(w)` clears its focus when your
own control takes it.

## Accessibility

`oo_widget_get(w, OO_GET_ACCESSIBILITY)` returns the last frame's tree of instances that have a `role`, for UI
Automation, NSAccessibility, AT-SPI or Android accessibility. Build one platform element per node, and rebuild after
each new frame:

```json
{ "path": "", "role": "group", "name": "Mixer", "rect": [0, 0, 200, 100], "children": [
  { "path": "0", "role": "switch", "name": "Loop", "rect": [0, 0, 60, 24], "focusable": true, "focused": false,
    "checked": false, "children": [] }
] }
```

Each `rect` is in the widget's units: scale it to screen coordinates as you scale the frame.

## What else a widget gives

`oo_widget_get(w, what)` returns, as JSON: its state, the commands it sent to the host since the last call, its
accessibility tree, its boxes, its last error, a focus request, its tooltip, its cursor, its resolved tokens and its
slots. `oo_widget_tokens` switches themes, `oo_widget_env` tells it about its environment, `oo_widget_force` shows an
interaction state (hover, pressed, focus) for inspection, and `oo_widget_method` calls a method of its interface.

## The draw list

Each op has an `op` and a `rect` (`[x, y, width, height]` in the widget's units):

| `op` | Draw |
|---|---|
| `shape` | `shape` (`rect`, `ellipse`, `path`), `radius`, then `effects` in order: fills, strokes, shadows |
| `text` | `text` in `rect`, with `size`, `color`, `align`, `font`, `weight` |
| `image` | the asset `name`; a filmstrip shows `frame` of `frames` |
| `svg` | the SVG fragment `svg` in `rect` |
| `group` | `ops` of a nested component, scaled by `scale` and offset to `rect` |
| `host` | yours to draw: a `slot`, `primitive`, `paint` or `use` by `name` |

`skipped` lists what the core did not render and why, so nothing is silently dropped.
