---
title: Terminology
description: Core terms defined by the Ooidget Component Format.
section: Foundations
order: 1
---

# Terminology

**Component**
: A named, reusable unit of user interface defined by a [component file](/spec/document#the-component-file).

**Widget**
: The `widget` member of a component file, containing its layers, state, children, layout, and interaction. A component
  file without a `widget` member defines a [shared interaction](/spec/interaction#shared-interactions).

**Instance**
: A live component paired with its current state. A runtime creates one instance for each root component it displays
  and one for each active child inside it.

**State**
: A JSON object storing an instance's current values. A widget's `state` member defines its initial state, and
  interactions update it by returning a *state patch*.

**State patch**
: A JSON object whose members overwrite the corresponding keys in an instance's state via a shallow merge.

**View**
: The state object visible to an instance's expressions. For a root instance, the view is its state; for a child, the
  view is derived from its parent's view as defined in [The view of a child](/spec/children#the-view-of-a-child).

**Layer**
: A single drawing instruction inside a widget—such as a shape, text, image, SVG fragment, nested component, or
  host-rendered box.

**Draw list**
: The ordered list of drawing operations a runtime emits to a renderer for a single frame. See
  [Draw list](/spec/draw-list).

**Box**
: A rectangle `[x, y, width, height]` in an instance's design units, with its origin at the top-left corner and `y`
  increasing downward.

**Design unit**
: The coordinate unit for all lengths in an Ooidget document. One design unit equals one CSS pixel at a scale factor of
  1 (see [CSS Values](/spec/references#css-values)). Runtimes map design units to device pixels using their display
  scale factor.

**Expression**
: An ECMAScript expression stored as a string and evaluated against an instance's view. See
  [Expressions](/spec/expressions).

**Interaction**
: ECMAScript source code that evaluates to an object of event handlers. See [Interaction](/spec/interaction).

**Host**
: The application embedding an Ooidget runtime. The host provides external resources referenced by name—assets, slot
  contents, custom primitives, painters, and command handling. See [Host interface](/spec/host).

**Runtime**
: Software that loads Ooidget documents and renders component instances in accordance with a
  [conformance profile](/spec/conformance#profiles).

**Pointer state**
: The `ui` object exposed to expressions, describing whether the pointer hovers over or presses the instance, the active
  hit-test region, and the instance's dimensions. See [The scope](/spec/expressions#the-scope).
