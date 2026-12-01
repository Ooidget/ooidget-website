---
title: Interaction
description: Event handlers in ECMAScript that turn input into changes of state, shared interactions, and commands to the host.
section: Interaction
order: 30
---

# Interaction

## Interaction source

When a widget's `interaction` is a string, it is the ECMAScript source of an *Expression* that evaluates to an
object, the **handler object**. Each member of this object that is a function is the handler for the event of that
name:

```js
({
  click(s) { if (s.toggle) return { on: !s.on } },
  drag(s0, dx, dy, ui) { return { value: Math.min(1, Math.max(0, s0.value - dy / 300)) } },
  wheel(s, notches) { return { value: Math.min(1, Math.max(0, s.value + notches / 50)) } }
})
```

The source is evaluated once per instance, in the [sandbox](/spec/expressions#globals). Handlers MUST be treated as
pure functions of their arguments. A runtime MAY call them again with the same arguments, and MAY run them on another
thread.

An earlier draft called this member `behaviour`. A runtime MUST read a `behaviour` member as `interaction`, a
module's `behaviour` export as its `interaction` export, and a file `name.behaviour.js` as `name.interaction.js`. A
document MUST NOT use both names in one object.

## Events

| Handler | Arguments | Called when |
|---|---|---|
| `press(s, ui)` | view, pointer state | A pointer or touch goes down on the instance. |
| `release(s, ui)` | view, pointer state | The press that began on the instance ends, wherever it ends. |
| `click(s, ui)` | view, pointer state | A press is released over the instance without having been a drag. |
| `dblclick(s, ui)` | view, pointer state | A second click follows within the platform's double-click interval. |
| `drag(s0, dx, dy, ui, s)` | view as it was at the press, offsets since the press in design units, pointer state, the view now | The pointer moves while pressed, after the platform's drag threshold. A drag that accumulates as it goes, such as a knob turned past half a circle, keeps its running total in state and reads it from `s`. |
| `wheel(s, notches, ui)` | view, notches (positive away from the user, or up), pointer state | A wheel or trackpad scroll occurs over the instance. |
| `rotate(s, detents, ui)` | view, detents (positive clockwise), pointer state | A rotary input, such as a crown, bezel or encoder, turns while the instance has focus. If this handler is absent, `wheel` is called with the same value. |
| `key(s, k)` | view, key event | A key is pressed while the instance has focus. `k` is `{ key, code, shift, ctrl, alt, meta }` with the values of the DOM `KeyboardEvent` [[UIEVENTS](/spec/references#uievents)]. |
| `focus(s)`, `blur(s)` | view | The instance gains or loses focus. |
| `context(s, ui)` | view, pointer state | A secondary press or a long press occurs on the instance, and opens neither the [text menu](/spec/layers#context-menu) nor a field's [`input.menu`](/spec/host#commands). |
| `menu(s, id, ui)` | view, the item's `id`, pointer state | An item of the instance's [part menu](#part-menus) is chosen. |
| `shown(s, ui)` | view, pointer state | An [overlay](#overlays) comes to be shown. |
| `resized(s, ui)` | view, pointer state | An [overlay](#overlays) that is shown has another size than in the frame before, `ui.w` or `ui.h` differing. |

A handler returns a [state patch](/spec/terminology), or `undefined` for no change. A returned value that is not an
object is ignored. An event is delivered to the topmost instance under the pointer whose interaction has a handler
for it. An instance without such a handler lets the event pass to its parent.

### Overlays

*Informative.* A child whose entry has `"overlay": true`, such as a menu or a sheet, is drawn over its widget's other
parts, and its interaction is told of itself: `shown` as it comes to be shown, so that it can take the focus or close
itself again, and `resized` each time its size changes while it stays shown, as when the host's window is resized -
never in the frame it comes to be shown, and not for a change of the scale it is drawn at alone. Both are called after
the frame is laid out, and what their patches change is shown in that frame.

## Commands

A state patch MAY carry a **command** for the host in two members: `$cmd`, a string, and `$args`, any JSON value.
The runtime removes them from the patch, applies the rest, and passes the host `{ "method": $cmd, "params": $args,
"from": path }`. A host that does not know the command ignores it.

## Part menus

A returned patch MAY carry `$menu`, an array of items, which asks for a menu for the instance, usually from its
`context` handler:

```js
({ context() { return { $menu: [{ id: "rename", label: "Rename" }, { separator: true }, { id: "drop", label: "Remove" }] } },
   menu(s, id) { return id === "rename" ? { $edit: true } : { $cmd: "remove", $args: { id: s.id } } } })
```

An item is `{ id, label, shortcut?, enabled? }`, `id` and `label` strings, `enabled` true by default and `shortcut` a
label only; or `{ separator: true }`. The runtime removes `$menu` from the patch and either

- **draws it**, as it draws its [context menu](/spec/layers#context-menu) - the same look, place, pointer and keys -,
  leaving out an item with no `id` or no `label`. It opens at the pointer while the pointer is in the root's area, and
  otherwise (a menu asked for by a key) at the centre of the instance. Or
- **gives it to the host** as the [command](#commands) `{ "method": "$menu", "params": { "items", "x", "y" }, "from":
  path }`, `items` as returned and `x`, `y` the pointer's position in the root's design units.

Choosing an item, in either, calls the instance's `menu(s, id, ui)` with its `id`; closing the menu calls nothing.

## Beginning an edit

A returned patch MAY carry `$edit: true`, which begins the edit of the instance's input - its first layer with an
`input`, one with [`"activate": "key"`](/spec/layers#beginning-an-edit) included - as when a menu or a key renames
something. The runtime removes `$edit`, applies the rest of the patch and its command, then begins the edit, with the
input's `value` read from the view as the patch left it, free text all selected. An edit under way is committed
first. `$edit` may instead be the path of a part under the instance, as `$focus` takes one, whose input is then edited.
Nothing happens for an instance with no input, or whose view's `disabled` is truthy, or for any other value of
`$edit`.

## Shared interactions

An interaction used by several components is written once, in a file of its own in the project folder named
`name.interaction.js`. The file is an ECMAScript module whose default export is a function from **settings** to a
handler object.

```js title="detented.interaction.js"
/** A value dragged along an axis, with marks it can rest on: a knob's, a slider's, a fader's. */
export default (o) => ({
  drag(s0, dx, dy, ui) { /* … */ },
  release(s) { /* … */ },
  wheel(s, notches) { /* … */ },
});
```

In a [bundle](/spec/document#bundles), the same interaction is carried as a component file whose `module` member is
the module's source: `{ "about": "…", "module": "export default (o) => ({ … })" }`. An interaction with no imports MAY
instead be carried as `"interaction": "(o) => ({ … })"`, which is the source of its default export.

A widget uses a shared interaction through an object, for example `"interaction": { "use": "drag", "axis": "y", "steps": 11 }`.
The runtime calls the module's default export with *settings*, which is that object without its `use` member, and
uses the result as the widget's handler object. A setting that is a string MAY name a view member that holds its
value. This is a convention of the shared interaction, not of the runtime.

## Composing interactions

A widget's `interaction` MAY be an array of several interactions, each a source, a reference or `{ "use": … }`, that
are applied together. Each one is a trait the widget takes on. A knob that is dragged, turned by the wheel and snaps
to its marks takes one of each:

```json
"interaction": [
  { "use": "drag", "axis": "both", "value": "volume" },
  { "use": "wheel", "value": "volume", "steps": "ticks" },
  { "use": "snap", "value": "volume", "steps": "ticks", "strength": [2, 1] }
]
```

The composed handler object has every handler that any of them has. When several of them have the same handler, a
runtime MUST call them in array order with the same arguments, and merge the state patches they return, with a later
patch's members replacing an earlier one's. A [command](#commands) from any of them is passed on.

### Constraining

An interaction MAY have a `constrain(change, event, ...args)` handler, instead of or beside handlers of its own. This
handler moves nothing. It adjusts what the other handlers make of an event. After the handlers for an event have run
and their patches are merged, a runtime MUST call each interaction's `constrain`, in array order, with that merged
patch, the event's name (`"drag"`, `"release"`, `"wheel"`, `"key"`, …) and the event's own arguments. A patch it
returns replaces the merged patch for the next call. `constrain` is not called for an event that made no patch. In
this way, one interaction, such as a snap to marks, a value held in a range or a step, applies to every control that
sets that value, however the value is moved:

```js
// snap.interaction.js
export default (o) => ({
  constrain (change, event, s) {
    if (!(o.value in change)) return
    const v = change[o.value], n = o.steps - 1
    return { ...change, [o.value]: event === "drag" ? v : Math.round(v * n) / n }   // (let go: on a mark)
  }
})
```

Interactions that work alike share their code as a [code module](/spec/document#code-modules) that they import, not
as an interaction. For example, `drag.interaction.js` and `wheel.interaction.js` both
`import { detents } from "./detents.js"`.
