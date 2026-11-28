---
title: Terminology
description: Terms defined by the Ooidget Component Format.
section: Foundations
order: 1
---

# Terminology

**Component**
: A named, reusable unit of user interface, defined by a [component file](/spec/document#the-component-file).

**Widget**
: The `widget` member of a component file. It holds the component's drawing, state, children and interaction. A
  component without a `widget` is a [shared interaction](/spec/interaction#shared-interactions).

**Instance**
: A component in use, which is its definition together with its current state. A runtime creates one instance for
  each component it is asked to show and one for each child of that component.

**State**
: A JSON object that holds an instance's values. The `state` member of a widget gives the initial state.
  Interactions change the state by returning a *state patch*.

**State patch**
: A JSON object whose members replace the members of the same names in a state, as by a shallow merge.

**View**
: The state that an instance's expressions see. For the root instance, the view is its state. For a child, the view
  is computed from the parent's view as set out in [Children](/spec/children#the-view-of-a-child).

**Layer**
: One drawing instruction of a widget. A layer is a shape, text, an image, an SVG fragment, a nested component or a
  host-drawn box.

**Draw list**
: What a runtime gives a renderer for a frame: the ops that draw the root instance, in order. See
  [Draw list](/spec/draw-list).

**Box**
: A rectangle `[x, y, width, height]` in an instance's design units. Its origin is at the instance's top-left corner,
  and y increases downward.

**Design unit**
: The unit of every length in a document. One design unit is one CSS pixel at a scale of 1 (see
  [CSS Values](/spec/references#css-values)). A runtime maps design units to device pixels by its scale factor.

**Expression**
: An ECMAScript expression in a string, evaluated against a view. See [Expressions](/spec/expressions).

**Interaction**
: ECMAScript source that evaluates to an object of event handlers. See [Interactions](/spec/interaction).

**Host**
: The application that embeds a runtime. The host supplies what a document names but does not contain, which is
  assets, the contents of slots, primitives, painters and the handling of commands. See [Host interface](/spec/host).

**Runtime**
: Software that loads documents and renders instances, conforming to a [profile](/spec/conformance#profiles).

**Pointer state**
: The object `ui` that an expression sees. It records whether the pointer is over the instance, whether it is
  pressed, the region under it, and the instance's size. See [Expressions](/spec/expressions#the-scope).
