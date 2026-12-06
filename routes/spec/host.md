---
title: Host interface
description: Services an embedding host application provides to a runtime: component resolution, assets, slots, primitives, painters, commands, clipboard, and diagnostics.
section: Runtimes
order: 40
---

# Host interface

Every runtime runs embedded inside a **host** application. This chapter specifies the behavior a runtime expects from
its host, independent of any specific language API. The web runtime (wrapping the reference core in WebAssembly) is one
binding of this contract; the specification itself is the authority. In each frame's [draw list](/spec/draw-list),
host-rendered regions appear as [`host` ops](/spec/draw-list#host) carrying their box, layer object, and view.

For the reverse direction—windows, event loops, file dialogs, timers, and other services a platform runtime exposes to
an application—see [Application host interface](/spec/app-host).

## Component resolver

Given a component name not found in the active bundle, the host returns the corresponding component file or nothing.

## Assets

Given an asset name from an `image` layer, the host returns the asset's raw bytes and media type, or nothing. Asset
names are opaque to the runtime and are typically resolved relative to the project folder.

## Boxes

A host MAY supply named SVG drawings for a component's decorated inputs by passing `#boxes` in a state patch (see
[Boxes](/spec/layers#boxes)).

## Use

When a `use` layer references a name that does not resolve to a component, the runtime forwards the name, layer, and
device-space box to the host so the host MAY draw custom content there.

## Slots

For every visible `slot` layer, the runtime reports its name and device-space box to the host on each frame. The host
owns both rendering and pointer/keyboard input inside that box.

A slot named `"$key"` resolves its name dynamically from `key` in the instance's view, letting one slot swap hosted
views as state changes. If that property is absent or not a non-empty string, nothing is passed to the host or drawn.

A slot MAY include a `fallback` layer ([Fallbacks](/spec/extensions#fallbacks)), which renders inside the slot's box if
the host does not recognize the slot name. Preview tools and editors that do not host live slots draw each slot's
fallback—typically an `image` mockup or a `use` demo component with example `props` (`"$key"` reading from the view).
Hosts that render the slot never display its fallback.

## Primitives

For each `primitive` layer, the runtime passes the layer object, box, and instance view to the host for custom
rendering (such as a specialized LCD dot matrix). Because primitives tie a component to a specific host, components
using them SHOULD include a `fallback` layer ([Fallbacks](/spec/extensions#fallbacks)).

## Painters

A `paint` layer references a named **painter** program in the widget's `painters` object that draws into the layer box
using an immediate-mode Canvas 2D subset [[HTML](/spec/references#html) §4.12.5] (drawing operations only; no pixel
readback or DOM access). Runtimes MAY compile painters ahead of time provided they produce identical pixels.

## Commands

The host receives every [command](/spec/interaction#commands) returned by an interaction.

Hosts that draw native menus receive part menus as [`$menu`](/spec/interaction#part-menus) commands and return the
selected item ID to the runtime.

Text inputs also emit a host menu command: whenever a secondary click does not open the runtime's
[text context menu](/spec/layers#context-menu), the runtime emits `input.menu` (instead of a `context` event) if:

- a text input is currently being edited and the secondary press lands on that instance; or
- no edit is active and the secondary press lands on a focusable instance whose input uses `"activate": "click"` (in
  which case editing begins first with the caret placed at the click point).

The `input.menu` command originates from that instance with params `{ x, y, cut, copy, paste, selectAll, undo }`, giving
the pointer coordinates in host units and boolean availability for each editing action. The host displays a native
editing menu and forwards the user's choice back as an editing command. All other secondary presses not handled by the
text menu dispatch normal `context` events.

## Selection

Runtimes MUST allow hosts to read the root's current [text selection](/spec/layers#text-selection) (anchor and focus,
or none) and its formatted copy text, as well as to set or clear the selection.

*Informative.* The reference core's C++, C, and WebAssembly APIs implement this. The committed core build inside
`ooidget-web` as of 29 November 2026 predates text selection.

## Clipboard

The runtime accesses the system clipboard as plain text through the host. When a user copies text—from an active
[text input](/spec/layers#text-input) or [text selection](/spec/layers#text-selection) via keyboard shortcut, context
menu, or host command—the runtime passes the text to the host's **copy** hook. When pasting into an edited field, the
runtime reads plain text from the host clipboard.

*Informative.* The reference core's C API buffers copied text for the host to retrieve via `oo_widget_get` with
`OO_GET_COPIED`; the web runtime invokes the browser clipboard adapter.

## Cursor

The runtime reports the desired CSS `cursor` keyword to the host: the hovered or pressed instance's
[`cursor`](/spec/document#the-widget-object) if set, otherwise `"text"` (I-beam) over or dragging selectable text,
otherwise `"default"` over an open runtime context menu, otherwise none (host default). Hosts with pointer devices
SHOULD apply this cursor.

## Diagnostics

Runtimes SHOULD report non-fatal diagnostics to the host without aborting rendering:

- unresolved component, style, token, or asset names;
- expression parse, runtime, or budget errors;
- skipped layers or unrecognized properties;
- unsupported extensions.
