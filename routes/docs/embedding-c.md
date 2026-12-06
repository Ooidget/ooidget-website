---
title: Embedding from C and C++
description: Loading Ooidget components and rendering draw lists via the reference core's C API.
section: Embedding
order: 10
---

# Embedding from C and C++

*Unreleased preview.* This page documents the C API of the reference core (`ooidget-core`), which may still change
before an official release.

The reference core builds as a shared or static library (`ooidget_c`: `ooidget_c.dll`, `libooidget_c.so`, or
`libooidget_c.dylib`) with its public API declared in `include/ooidget.h`. It loads component bundles, manages widget
state, evaluates expressions, computes layout, and outputs a **draw list** that your application renders using its own
CPU or GPU graphics stack. This is the same core that powers the web runtime.

## Building the library

Build `ooidget_c` from the `ooidget-core` repository using CMake:

```bash
cmake -S <core> -B build
cmake --build build --config Release --target ooidget_c
```

## Loading and drawing a widget

```cpp
#include "ooidget.h"

// Load a project bundle (components, code modules, tokens, and fonts) once.
OoDocument* doc = oo_document_new(bundleJson);
if (!doc) fail(oo_last_error());

// Instantiate a component with its own state.
OoWidget* w = oo_widget_new(doc, "toggle");
oo_widget_patch(w, R"({"label": "Loop"})");

// Render a frame (width, height, zoom, device pixel ratio, timestamp in ms).
// Returns a draw list JSON string:
//   {"ops": [{"op": "shape", "rect": [0, 0, 96, 32], "radius": 6, ...}], "skipped": []}
draw(oo_widget_frame(w, 96, 32, 1, 1, nowMs));
if (oo_widget_animating(w)) requestAnotherFrame();

// Forward pointer input in widget coordinates; returns non-zero if a redraw is needed.
oo_widget_pointer(w, OO_POINTER_DOWN, 48, 16, nowMs);
oo_widget_pointer(w, OO_POINTER_UP, 48, 16, nowMs);

// Free widgets before freeing their shared document.
oo_widget_free(w);
oo_document_free(doc);
```

Returned strings are owned by the library and remain valid until the next API call on the same thread—copy any string
you need to keep. Input strings must be NUL-terminated UTF-8 and are only borrowed for the duration of the call. Failed
calls return `NULL` or `0` and record an error message retrievable via `oo_last_error()`.

## Loading fonts

The core measures and shapes text using font files supplied by the host. Register each font once with
`oo_font_add(family, bytes, length)`. Call `oo_document_faces(doc)` to query the font families and asset paths
referenced by a loaded document.

## Keyboard focus

An embedded widget acts as a single tab stop in your host window while managing its own internal focus order. When Tab
navigation reaches the widget, call `oo_widget_focus_in(w, backward)`. If it returns `0`, the widget has no focusable
descendants and focus should move to your next control. Forward key events to `oo_widget_key`, typed characters to
`oo_widget_char`, and call `oo_widget_focus_out(w)` when another host control takes focus.

## Accessibility

Calling `oo_widget_get(w, OO_GET_ACCESSIBILITY)` returns a JSON tree of all instances from the last frame that declare
a `role`, ready to bridge to UI Automation, NSAccessibility, AT-SPI, or Android Accessibility. Map each node to a
platform accessibility element and refresh the tree after each frame:

```json
{ "path": "", "role": "group", "name": "Mixer", "rect": [0, 0, 200, 100], "children": [
  { "path": "0", "role": "switch", "name": "Loop", "rect": [0, 0, 60, 24], "focusable": true, "focused": false,
    "checked": false, "children": [] }
] }
```

Each `rect` is in widget design units; scale it to screen coordinates using the same transform as your rendered frame.

## Additional widget APIs

`oo_widget_get(w, what)` returns JSON snapshots for the widget's state, pending host commands (cleared on read),
accessibility tree, layout boxes, last error, focus request, tooltip, cursor, resolved tokens, and slots. You can also
switch themes with `oo_widget_tokens`, update host environment values with `oo_widget_env`, force hover/pressed/focus
states for inspection with `oo_widget_force`, and invoke component interface methods with `oo_widget_method`.

## Draw list operations

Every draw list entry includes an `op` type and a `rect` (`[x, y, width, height]` in widget design units):

| `op` | How to render |
|---|---|
| `shape` | Draw `shape` (`rect`, `ellipse`, or `path`) with `radius`, applying `effects` (fills, strokes, shadows) in order. |
| `text` | Draw `text` inside `rect` using `size`, `color`, `align`, `font`, and `weight`. |
| `image` | Draw the named asset `name`; for filmstrips, select `frame` out of `frames`. |
| `svg` | Render the inline SVG fragment `svg` inside `rect`. |
| `group` | Recursively render nested `ops`, translated to `rect` and scaled by `scale`. |
| `host` | Hand off drawing to your application for a named `slot`, `primitive`, `paint`, or `use` entry. |

Any layer the core could not render is listed in `skipped` along with a reason, so nothing is dropped silently.
