---
title: Interaction
description: ECMAScript event handlers mapping input to state patches, host commands, part menus, shared interactions, and composable constraints.
section: Interaction
order: 30
---

# Interaction

## Interaction source

When a widget's `interaction` is a string, it is an ECMAScript *Expression* evaluating to a **handler object** whose
function members handle events of the corresponding names:

```js
({
  click(s) { if (s.toggle) return { on: !s.on } },
  drag(s0, dx, dy, ui) { return { value: Math.min(1, Math.max(0, s0.value - dy / 300)) } },
  wheel(s, notches) { return { value: Math.min(1, Math.max(0, s.value + notches / 50)) } }
})
```

The source evaluates once per instance inside the [sandbox](/spec/expressions#globals). Handlers MUST behave as pure
functions of their arguments—runtimes MAY replay them or execute them on worker threads.

For backward compatibility with an earlier draft, runtimes MUST accept `behaviour` as an alias for `interaction` on
widgets, a `behaviour` export as `interaction` in code modules, and `name.behaviour.js` as `name.interaction.js`. A
document MUST NOT specify both `interaction` and `behaviour` on the same object.

## Events

| Handler | Arguments | Triggered when |
|---|---|---|
| `press(s, ui)` | view, pointer state | A pointer or touch press begins on the instance. |
| `release(s, ui)` | view, pointer state | A press that began on the instance ends (regardless of pointer location). |
| `click(s, ui)` | view, pointer state | A press releases over the instance without exceeding the drag threshold. |
| `dblclick(s, ui)` | view, pointer state | A second click occurs within the platform's double-click interval. |
| `drag(s0, dx, dy, ui, s)` | press-time view, `(dx, dy)` delta from press in design units, pointer state, current view | The pointer moves while pressed past the platform drag threshold. Cumulative drags (such as multi-turn knobs) store their running total in state and read it from `s`. |
| `wheel(s, notches, ui)` | view, scroll notches (positive upward / away from user), pointer state | A mouse wheel or trackpad scroll occurs over the instance. |
| `rotate(s, detents, ui)` | view, detents (positive clockwise), pointer state | A rotary control (crown, bezel, encoder) turns while focused. Falls back to `wheel` if `rotate` is omitted. |
| `key(s, k)` | view, key event | A key is pressed while focused. `k` is `{ key, code, shift, ctrl, alt, meta }` matching DOM `KeyboardEvent` [[UIEVENTS](/spec/references#uievents)]. |
| `focus(s)`, `blur(s)` | view | The instance gains or loses keyboard focus. |
| `context(s, ui)` | view, pointer state | A secondary click or long press hits the instance without opening a [text context menu](/spec/layers#context-menu) or firing an input's [`input.menu`](/spec/host#commands). |
| `menu(s, id, ui)` | view, chosen item `id`, pointer state | The user selects an item from the instance's [part menu](#part-menus). |
| `shown(s, ui)` | view, pointer state | An [overlay](#overlays) becomes visible. |
| `resized(s, ui)` | view, pointer state | A visible [overlay](#overlays) changes size (`ui.w` or `ui.h`) from the previous frame. |

Each handler returns a [state patch](/spec/terminology) object, or `undefined` for no change; non-object return values
are ignored. Events dispatch to the topmost hit instance defining that handler, bubbling upward to ancestors if absent.

### Overlays

*Informative.* A child marked `"overlay": true` (such as a menu or sheet) renders above all other widget content. Its
interaction receives `shown` when it becomes visible (for example, to grab focus or self-dismiss) and `resized`
whenever its layout size changes on subsequent visible frames (never on the frame it appears, and not for scale-only
changes). Both handlers run after frame layout so any state patches they return apply immediately in the same frame.

## Commands

A state patch MAY include a host **command** using `$cmd` (string) and optional `$args` (any JSON value). The runtime
strips `$cmd` and `$args`, applies the rest of the patch to state, and forwards
`{ "method": $cmd, "params": $args, "from": path }` to the host. Hosts ignore unknown commands.

## Part menus

A handler MAY request a popup menu by returning `$menu` (an array of menu items) in its state patch—typically from a
`context` handler:

```js
({ context() { return { $menu: [{ id: "rename", label: "Rename" }, { separator: true }, { id: "drop", label: "Remove" }] } },
   menu(s, id) { return id === "rename" ? { $edit: true } : { $cmd: "remove", $args: { id: s.id } } } })
```

Each item is `{ id, label, shortcut?, enabled? }` (`enabled` defaults to `true`; `shortcut` is display-only) or
`{ separator: true }`. The runtime strips `$menu` from the patch and either:

- **renders the menu itself**, matching the styling, placement, and pointer/keyboard behavior of the text
  [context menu](/spec/layers#context-menu) (skipping items missing `id` or `label`, opening at the pointer when inside
  the root or at the instance center for keyboard triggers); or
- **delegates to the host** via `{ "method": "$menu", "params": { "items", "x", "y" }, "from": path }`, with `(x, y)`
  at the pointer in root design units.

Selecting an item invokes `menu(s, id, ui)` on the instance; dismissing the menu invokes nothing.

## Beginning an edit

Returning `$edit: true` in a state patch activates text editing on the instance's first `input` layer (including inputs
with [`"activate": "key"`](/spec/layers#beginning-an-edit), such as inline rename triggered from a menu or shortcut).
The runtime strips `$edit`, applies the remaining patch and any command, commits any active edit elsewhere, and opens
the input with `value` evaluated against the updated view (selecting all text for free-text inputs). `$edit` MAY also
be a relative child instance path (matching `$focus`) to begin editing a descendant's input. `$edit` is a no-op if the
target has no input, if `s.disabled` is truthy, or for any other value.

## Shared interactions

Reusable interactions live in `name.interaction.js` inside the project folder as an ECMAScript module whose default
export takes a **settings** object and returns a handler object:

```js title="detented.interaction.js"
/** Axis drag with snapping detents for knobs, sliders, and faders. */
export default (o) => ({
  drag(s0, dx, dy, ui) { /* … */ },
  release(s) { /* … */ },
  wheel(s, notches) { /* … */ },
});
```

In a [bundle](/spec/document#bundles), shared interactions are stored as component files with a `module` source string
(`{ "about": "…", "module": "export default (o) => ({ … })" }`), or—when import-free—as `"interaction": "(o) => ({ … })"`.

A widget references a shared interaction via an object such as
`"interaction": { "use": "drag", "axis": "y", "steps": 11 }`. The runtime strips `use` and passes the remaining fields
as `settings` to the default export. Passing state key names as strings in settings is a convention of individual
shared interactions, not enforced by the runtime.

## Composing interactions

A widget's `interaction` MAY be an array combining multiple inline strings, references, or `{ "use": … }` objects so
controls can compose orthogonal traits:

```json
"interaction": [
  { "use": "drag", "axis": "both", "value": "volume" },
  { "use": "wheel", "value": "volume", "steps": "ticks" },
  { "use": "snap", "value": "volume", "steps": "ticks", "strength": [2, 1] }
]
```

The composed handler object supports every event handled by any member. When multiple interactions implement the same
event, the runtime MUST invoke them in array order with identical arguments and shallow-merge their returned patches
(later patches override earlier ones), forwarding commands from any of them.

### Constraining

An interaction MAY define `constrain(change, event, ...args)` to post-process patches produced by other handlers. After
all handlers for an event run and produce a non-empty merged patch, the runtime MUST call each interaction's
`constrain` in array order with `(mergedPatch, eventName, ...eventArgs)`, replacing the patch with whatever object it
returns. `constrain` is skipped if no handler produced a patch. This lets reusable constraints (snapping, clamping,
stepping) apply uniformly regardless of how a value changed:

```js
// snap.interaction.js
export default (o) => ({
  constrain(change, event, s) {
    if (!(o.value in change)) return
    const v = change[o.value], n = o.steps - 1
    return { ...change, [o.value]: event === "drag" ? v : Math.round(v * n) / n }
  }
})
```

Shared helper logic across interactions belongs in an imported [code module](/spec/document#code-modules) (for example,
both `drag.interaction.js` and `wheel.interaction.js` importing `detents` from `./detents.js`).
