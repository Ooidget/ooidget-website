---
title: Interface and tests
description: What a component declares to its host (props as JSON Schema, events and methods), how a host sets state and calls methods, and the tests a component carries.
section: Interaction
order: 33
---

# Interface and tests

A component file MAY declare its **interface**, which states what a host may set, what it will receive, and what it
may call. Together with `about` and the `description` of each member, the interface is the component's
documentation. Tools generate reference pages and property editors from it. A component MAY also carry **tests**
that any runtime can run.

```json
{
  "about": "A volume knob.",
  "widget": { "state": { "volume": 0.5, "muted": false } },
  "interface": {
    "props": {
      "volume": { "type": "number", "minimum": 0, "maximum": 1, "description": "Output level, linear." },
      "muted": { "type": "boolean" }
    },
    "events": { "changed": { "description": "The volume moved.", "params": { "type": "number" } } },
    "methods": {
      "reset": { "description": "Back to the default level.", "source": "s => ({ volume: 0.5, muted: false })" },
      "nudge": { "params": { "type": "object", "properties": { "by": { "type": "number" } }, "required": ["by"] },
                 "fn": "knob#nudge" },
      "mute": { "description": "The interaction's own mute handler." }
    }
  },
  "tests": [
    { "name": "the wheel raises it", "steps": [{ "wheel": [24, 24, 1], "expect": { "volume": 0.52 } }] },
    { "name": "reset", "state": { "volume": 0.9 }, "steps": [{ "call": ["reset"], "expect": { "volume": 0.5 } }] }
  ]
}
```

## Props

`interface.props` maps each root state member to a schema, in JSON Schema 2020-12
[[JSON-SCHEMA](https://json-schema.org/draft/2020-12/json-schema-core)]. A prop's default is the component's initial
state. A runtime reports it as the schema's `default`.

When a host **sets** state, a runtime MUST check the patch against the props, refuse a member the props do not
declare, and apply nothing of a patch that has an error. It MUST check at least `type`, `enum`, `const`, `minimum`,
`maximum`, `exclusiveMinimum`, `exclusiveMaximum`, `multipleOf`, `minLength`, `maxLength`, `items`, `minItems`,
`maxItems`, `properties`, `required` and `additionalProperties`. It MAY treat other keywords as documentation. A
component without props accepts any patch. State written by the widget's own interactions is not checked.

A host's set is not a change made inside the widget, and runtimes MUST NOT report it back as one. On the web, this
means that no `change` event is dispatched. As a result, a framework that passes state down and listens for changes
cannot loop.

## Events

`interface.events` documents the [commands](/spec/interaction#commands) the component sends. Each command is listed
by its `$cmd` name, with a `description` and the schema of its `params` (`$args`).

## Methods

`interface.methods` names what a host may call. A method's `params` is the schema its arguments MUST fit. A call
whose arguments do not fit fails without effect. A method runs the first of the following that exists:

1. its `fn`, a [function reference](/spec/document#code-modules);
2. its `source`, the source of an ECMAScript function;
3. the root interaction's handler with the method's name.

It is called with the root's view and the arguments. Its return value is treated as a handler's return value, which
is a state patch and, optionally, a command.

## Tests

`tests` is an array of tests, each of the form `{ name, state?, size?, steps }`. A runtime runs each test in a widget
of its own. The widget starts from the component's state with `state` applied, is laid out at `size` (or the
component's size if `size` is absent), and is laid out again before each step. A step first does, in order, what it
names, and then checks what it expects:

| Member | Does |
|---|---|
| `set` | Sets state as a host does. A refused patch fails the test. |
| `apply` | Merges into state without checking. |
| `call` | Takes `[name, args?]` and calls a method. |
| `down`, `move`, `up`, `click` | Takes `[x, y]` and sends pointer input in design units. `click` is a move, a down and an up. |
| `wheel` | Takes `[x, y, notches]`. |
| `key` | Sends `{ key, code, shift, ctrl, alt, meta }` to the focused instance. |
| `expect` | The state MUST hold these members, with numbers equal within 1e-9. |
| `commands` | The commands the step produced MUST match these, in order. |

These are the steps of the [conformance suite's](/spec/conformance) scenes, so a component's tests run anywhere the
suite does. Hosts and tools SHOULD offer to run them. For example, an editor runs them on every save, and a store
runs them before it lists a component.

## In a host

| | C ABI | Web |
|---|---|---|
| describe | | `describe(bundle, name)`, `el.describe()` |
| set | `oo_widget_patch` | `w.set(patch)`, `el.state = patch` |
| call | `oo_widget_method` | `w.call(name, args)`, `el.call(name, args)` |
| read state | `oo_widget_get` (`OO_GET_STATE`) | `w.state` |
| tests | | `runTests(bundle, name)`, `el.test()` |

The C API (`include/ooidget.h` in ooidget-core) has no entry for describing a component or running its tests.

On the web, `<oo-widget>` is a standard custom element. A page, or any framework, uses it through its properties and
DOM events.

## Accessibility audit

A runtime SHOULD offer an audit of a widget against WCAG 2.2 [[WCAG22](https://www.w3.org/TR/WCAG22/)] for the
success criteria that a frame decides:

- 1.4.3 Contrast (Minimum): text against the solid fill under it;
- 2.1.1 Keyboard: operable instances are focusable;
- 2.4.7 Focus Visible: a focused instance draws differently;
- 2.5.8 Target Size (Minimum): operable instances are at least 24 × 24 design units;
- 4.1.2 Name, Role, Value.

Each finding names its criterion, level and instance. Passing the audit is not conformance. Whether names are
meaningful, whether the order is sensible, and zoom and reflow remain for a person and the host to judge.
