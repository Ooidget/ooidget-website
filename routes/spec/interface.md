---
title: Interface and tests
description: Component public contracts (JSON Schema props, events, and methods), host state validation, embedded unit tests, and accessibility audits.
section: Interaction
order: 33
---

# Interface and tests

A component file MAY declare an `interface` specifying which properties a host can set, which events it emits, and
which methods it exposes. Combined with `about` and per-member `description` strings, `interface` serves as
machine-readable component documentation for generating reference docs and property inspectors. Components MAY also
embed self-contained `tests` runnable by any conforming runtime.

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
      "reset": { "description": "Reset to the default level.", "source": "s => ({ volume: 0.5, muted: false })" },
      "nudge": { "params": { "type": "object", "properties": { "by": { "type": "number" } }, "required": ["by"] },
                 "fn": "knob#nudge" },
      "mute": { "description": "Delegates to the interaction's mute handler." }
    }
  },
  "tests": [
    { "name": "wheel raises volume", "steps": [{ "wheel": [24, 24, 1], "expect": { "volume": 0.52 } }] },
    { "name": "reset", "state": { "volume": 0.9 }, "steps": [{ "call": ["reset"], "expect": { "volume": 0.5 } }] }
  ]
}
```

## Props

`interface.props` maps root state keys to JSON Schema 2020-12 definitions
[[JSON-SCHEMA](https://json-schema.org/draft/2020-12/json-schema-core)]. Each prop's default comes from the widget's
initial `state` and is exposed as the schema's `default`.

When a host **sets** state, the runtime MUST validate the entire patch atomically against `interface.props`, rejecting
undeclared keys and applying nothing if any validation error occurs. Runtimes MUST validate at least `type`, `enum`,
`const`, `minimum`, `maximum`, `exclusiveMinimum`, `exclusiveMaximum`, `multipleOf`, `minLength`, `maxLength`, `items`,
`minItems`, `maxItems`, `properties`, `required`, and `additionalProperties`, and MAY treat other keywords as
documentation. Components without `interface.props` accept any patch. Internal state updates returned by widget
interactions are not schema-checked.

Host-initiated state sets MUST NOT emit change notifications back to the host (for example, no DOM `change` event on
the web), preventing feedback loops in reactive frameworks that bind props downward and listen for changes.

## Events

`interface.events` documents the [commands](/spec/interaction#commands) emitted by the component, keyed by `$cmd` name
with a `description` and a JSON Schema for `params` (`$args`).

## Methods

`interface.methods` declares callable operations exposed to the host. If `params` is present, arguments MUST satisfy
its schema or the call fails with no effect. A method invokes the first available implementation in order:

1. `fn` — a [code module function reference](/spec/document#code-modules);
2. `source` — an inline ECMAScript function;
3. a matching handler function on the root interaction.

The function receives `(view, args)` and its return value is processed identically to an interaction handler (applying
any state patch and forwarding any command).

## Tests

`tests` is an array of test objects `{ name, state?, size?, steps }`. Each test runs in a fresh widget instance
initialized with `state` overlaid onto its default state and laid out at `size` (defaulting to `widget.size`) before
each step. Each step executes its input actions in order, then verifies its assertions:

| Member | Behavior |
|---|---|
| `set` | Applies a validated host state patch; fails the test if rejected. |
| `apply` | Merges state directly without prop validation. |
| `call` | Invokes `[methodName, args?]`. |
| `down`, `move`, `up`, `click` | Sends pointer events at `[x, y]` in design units (`click` performs move, down, up). |
| `wheel` | Sends scroll event `[x, y, notches]`. |
| `key` | Dispatches `{ key, code, shift, ctrl, alt, meta }` to the focused instance. |
| `expect` | Asserts state contains matching values (numbers compared within 1e-9). |
| `commands` | Asserts commands emitted during the step match in exact order. |

Because these mirror [conformance suite](/spec/conformance) scene steps, embedded component tests run in any conforming
runtime. Tooling SHOULD run them automatically (such as on save in an editor or before publishing to a registry).

## In a host

| Operation | C API | Web runtime |
|---|---|---|
| Describe interface | — | `describe(bundle, name)`, `el.describe()` |
| Set state | `oo_widget_patch` | `w.set(patch)`, `el.state = patch` |
| Call method | `oo_widget_method` | `w.call(name, args)`, `el.call(name, args)` |
| Read state | `oo_widget_get` (`OO_GET_STATE`) | `w.state` |
| Run embedded tests | — | `runTests(bundle, name)`, `el.test()` |

(`include/ooidget.h` in `ooidget-core` does not currently expose reflection or test-runner entry points.)

On the web, `<oo-widget>` is a standard custom element usable from plain HTML or any UI framework through standard
properties and DOM events.

## Accessibility audit

Runtimes SHOULD provide an automated audit checking rendered frames against machine-verifiable WCAG 2.2 criteria
[[WCAG22](https://www.w3.org/TR/WCAG22/)]:

- **1.4.3 Contrast (Minimum):** text contrast against its underlying solid fill.
- **2.1.1 Keyboard:** interactive instances are keyboard-focusable.
- **2.4.7 Focus Visible:** focused instances show a distinct visual state.
- **2.5.8 Target Size (Minimum):** interactive targets are at least 24 × 24 design units.
- **4.1.2 Name, Role, Value:** accessible roles, names, and state values are exposed.

Each diagnostic reports the criterion, conformance level, and instance path. Passing an automated audit does not
guarantee full WCAG compliance—meaningful labels, logical focus order, zoom, and reflow still require human review.
