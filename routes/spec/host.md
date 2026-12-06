---
title: Host interface
description: What a runtime asks of the application that embeds it, covering components, assets, slots, primitives, painters and commands.
section: Runtimes
order: 40
---

# Host interface

A runtime is embedded in a **host** application. This section defines what the runtime asks of the host. It defines
behaviour, not an API. The web runtime, which runs the reference core compiled to WebAssembly, is one binding of it; the specification, not that runtime, defines it. In each frame's
[draw list](/spec/draw-list), what the host draws is a [`host` op](/spec/draw-list#host) with its box, its layer and
the view.

What a platform runtime gives an application that uses it - windows, a loop, files, timers - is the
[application host interface](/spec/app-host).

## Component resolver

Given a component name, the host returns the component file, or nothing. A runtime calls the resolver for names that
are not found in the current bundle.

## Assets

Given an asset name from an `image` layer, the host returns the asset's bytes and media type, or nothing. Names
are opaque to the runtime. Hosts typically resolve them against the project's folder.

## Boxes

A host MAY give an instance drawings by name, which its decorated inputs draw in place of stretches of their text, as
[Boxes](/spec/layers#boxes) defines: the `#boxes` member of a state patch it applies.

## Use

For a `use` layer whose name is not a component, the runtime gives the host the name, the layer and its box in
device coordinates, and the host MAY draw into that box.

## Slots

For each `slot` layer, the host receives its name and device box every frame it is shown, draws its contents, and
receives the pointer and keyboard input that falls in it instead of the instance.

A slot named `"$key"` takes its name from the view's member `key`, so one layer can host different contents as the
state changes. The host receives the resolved name. When the member is missing or is not a non-empty string, the
layer is not passed to the host and nothing is drawn.

A slot MAY carry a `fallback` layer ([Extensions](/spec/extensions#fallbacks)), drawn in the slot's box when the host
does not know the slot's name. A host that draws no slots at all, such as an editor or a preview of the component,
draws every slot's fallback; a fallback `image` is the usual way to show a mock of the slot's contents there, and a
fallback `use` layer shows a demo component, its `props` giving it example values (`"$key"` the view's member `key`).
A fallback is authoring data: a host that draws the slot never shows it.

## Primitives

For each `primitive` layer, the host receives the layer, its box and the instance's view, and draws. Primitives let
an application add drawings that the format cannot express, such as an LCD's dot matrix. A component that relies on
a primitive is not portable to hosts without it, and SHOULD provide a `fallback` layer ([Extensions](/spec/extensions#fallbacks)).

## Painters

A `paint` layer names a **painter**, a program in a widget's `painters` object that draws into the layer's box
through an immediate-mode canvas API. The canvas API is that of the HTML Canvas 2D context
[[HTML](/spec/references#html) §4.12.5], restricted to drawing (no image data readback, no DOM). A runtime MAY run a
painter compiled ahead of time if it produces the same pixels as the source.

## Commands

The host receives each [command](/spec/interaction#commands) an interaction returns.

A host that shows menus itself receives a part's menu as the command
[`$menu`](/spec/interaction#part-menus) and answers with the item chosen.

A field has a menu of the host's too. A secondary press that does not open the runtime's
[text menu](/spec/layers#context-menu) gives the command `input.menu`, and no `context` event, in two cases:

- while a field is edited, a press on the edited instance;
- while nothing is edited, a press on a focusable instance whose input a click begins
  (`"activate": "click"`). Its edit begins first, its caret at the point.

The command is from that instance, with `{ x, y, cut, copy, paste, selectAll, undo }`: the point in the host's units,
and whether each of those commands can act now. The host shows its own menu and gives the choice back to the runtime
as an editing command. Any other secondary press the text menu does not take is the instances' `context` event.

## Selection

A runtime MUST let its host read the root's [text selection](/spec/layers#text-selection) - its anchor and focus, or
none - and the text a copy of it would give, and set or clear it.

*Informative.* The reference core's C++ and C interfaces and its WebAssembly module give and set it. The web runtime
does not meet this: its committed build of the core, on 29 November 2026, predates text selection.

## Clipboard

The runtime reads and writes the platform's clipboard through the host, as text. When the user copies - an edited
field's selection ([Text input](/spec/layers#text-input)), or selected text
([Text selection](/spec/layers#text-selection)) by a key, the context menu or the host's own Copy command - the
host's **copy** hook receives the copied text, and the host puts it on the clipboard. When the user pastes into an
edited field, the runtime asks the host for the clipboard's text.

*Informative.* The reference core's C API keeps the copied text for the host to take (`oo_widget_get` with
`OO_GET_COPIED`), as it keeps commands; its web runtime calls the page's clipboard port.

## Cursor

The runtime tells the host the pointer's cursor, a CSS `cursor` keyword: an instance's own
([`cursor`](/spec/document#the-widget-object)); else `"text"`, an I-beam, over selectable text and while a selection is
dragged; else `"default"` over the runtime's context menu; else none, the host's own. A host with a pointer SHOULD show
it.

## Diagnostics

A runtime SHOULD report the following to the host, without stopping:

- names that did not resolve;
- expressions that failed;
- layers and members that it skipped;
- extensions that it does not support.
