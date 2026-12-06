---
title: Expressions
description: ECMAScript expressions for conditions, text, and computed properties, along with their scope, sandboxed globals, and error handling.
section: Foundations
order: 3
---

# Expressions

## Syntax

An **expression** is an ECMAScript string [[ECMA-262](/spec/references#ecma-262)] written in either of two forms:

- A single *Expression*, such as `s.on && !ui.down` or `` `${s.tempo} bpm` ``.
- A **block**: a sequence of statements (declarations, loops, conditionals) whose result is the value of its **final
  expression statement**, matching ECMAScript script completion values without needing a wrapper function or `return`:

```js
let o = ''
for (let i = 0; i < Math.ceil(ui.w / 88); ++i) o += `<rect x="${i * 88}" width="84" height="38"/>`
o
```

Runtimes evaluate a block as a function body over the [scope](#the-scope) returning its final expression statement (if
the final statement is not an expression statement, the result is `undefined`). Immediately invoked arrow functions
such as `(() => { …; return o })()` also remain valid single expressions.

Runtimes MUST evaluate expressions using ECMAScript 2023 semantics or later. They MAY compile recognized subsets ahead
of time as long as observable results are identical.

## The scope

Every standard expression evaluates with exactly these variables in scope (in addition to [Globals](#globals)):

| Name | Value |
|---|---|
| `s` | The instance's [view](/spec/terminology) (current state as seen by this instance). |
| `ui` | [Pointer state](#the-pointer-state) and instance geometry. |
| `m` | Current values of the instance's named [motions](/spec/motion). |
| `env` | Host [environment](#the-environment). |

Text [input](/spec/layers#text-input) expressions use specialized scopes (omitting `ui` and `m`, while keeping `env`):
`value` receives `s`; `commit` receives `s` and `v` (the edited string); [`decorate`](/spec/layers#decorated-input)
receives `text`, `caret`, `state`, `within`, and `data` (with no `s`).

### The pointer state

| Member | Type | Description |
|---|---|---|
| `hover` | boolean | `true` while the pointer hovers over the instance (always `false` on devices without hover). |
| `down` | boolean | `true` while a press that started on this instance is still held down. |
| `focused` | boolean | `true` while this instance holds keyboard focus. |
| `focusVisible` | boolean | `true` while focused via keyboard navigation (equivalent to CSS `:focus-visible`). Drawing focus rings from `focusVisible` avoids showing rings after pointer clicks. |
| `region` | string | Active hit-test [region](/spec/input#regions) under the pointer (or locked to the press region while `down` is `true`); `""` if none. |
| `w`, `h` | number | Current instance width and height in design units. |
| `presentation`, `detail` | string, object | Active [presentation](/spec/layout#presentations) `id` and `detail` map inside an arranged container. |
| `contentW`, `contentH` | number | Extent of child content in design units from the instance's top-left corner (analogous to CSS `scrollWidth` and `scrollHeight`, never less than `w` and `h`). |
| `x`, `y` | number | Pointer coordinates inside the instance in design units while hovered or pressed; absent otherwise. During a drag, press origin is `(x - dx, y - dy)`. |
| `pointerType` | string | `"mouse"`, `"pen"`, `"touch"`, `"rotary"`, `"spatial"`, or `""`. |
| `shift` | boolean | `true` while Shift is held. |
| `alt` | boolean | `true` while Alt (Option) is held. By convention, snapping drags bypass snapping while held. |

### The environment

| Member | Type | Description |
|---|---|---|
| `width`, `height` | number | Root viewport dimensions in design units. |
| `sizeClass` | string | `"watch"`, `"compact"`, `"regular"`, `"wide"`, or `"spatial"`. See [Size classes](/spec/layout#size-classes). |
| `orientation` | string | `"landscape"`, `"portrait"`, or `"square"`. See [Orientation](/spec/layout#orientation). |
| `frameAspect` | number | Unscaled root viewport ratio `width / height`. |
| `resizing` | boolean | `true` while the host is actively resizing the viewport. |
| `shape` | string | Display shape: `"rect"` or `"round"`. |
| `hover` | boolean | `true` if the primary input device supports hover. |
| `rotary` | boolean | `true` if the device provides rotary input (crown, bezel, encoder). |
| `density` | number | Device pixels per design unit. |
| `dark` | boolean | `true` when the host uses a dark color scheme. |
| `reducedMotion` | boolean | `true` when the user prefers reduced motion. |
| `themes` | array of string | Active [themes](/spec/styles-tokens#themes) formatted as `group/name` (empty if no themes are defined). |
| `tokens` | object | Read-only map of dotted design token names to their resolved values under the active themes. |
| `platform` | string | Host OS or platform: `"macos"`, `"windows"`, `"linux"`, `"ios"`, `"android"`, `"web"`, or `""` if unspecified. Use this to adapt platform conventions (window button placement, shortcut labels), not to diverge core content. |
| `desktop` | string | On `"linux"`, the lowercased first entry of `XDG_CURRENT_DESKTOP` (e.g., `"gnome"`, `"kde"`); `""` elsewhere or if unknown. |
| `windowFrame` | string | Window decoration mode ([Windows](/spec/app-host#windows)): `"system"` (OS draws frame and buttons), `"app"` (component draws its own), or `"overlay"` (OS draws buttons over the component, which reserves space). Omitted outside windows. |
| `windowActive` | boolean | `false` when the host window is inactive so custom title bars can dim accordingly. Omitted if unavailable. |
| `windowMaximised` | boolean | `true` when the host window is maximized. Omitted if unavailable. |
| `windowButtons` | object | OS window-button layout `{ "side": "left" \| "right", "order": [...] }`, where `order` lists visible buttons from the window edge inward (`"close"`, `"minimise"`, `"maximise"`). Omitted if unavailable. |

## Globals

Expressions and interactions run in a deterministic sandbox. The global object MUST expose standard ECMAScript
built-ins except anything that accesses external state, time, or randomness. Runtimes MUST NOT expose `eval`, the
`Function` constructor, `Date.now`, `Math.random`, timers, network/file APIs, or undocumented host objects.

Evaluation MUST be deterministic: identical expressions and scopes always yield identical results. Components needing
timestamps or randomness must receive them through state.

The global object MUST also provide these helper functions:

| Function | Result |
|---|---|
| `token(name)` | Resolved value of [design token](/spec/styles-tokens) `name` under the active themes (matching `env.tokens[name]`): `dimension`/`number` as design units, `duration` as milliseconds, `color` as a CSS color string, `shadow` as a shadow effect object (or array), `gradient` as a stops array, `cubicBezier` as a 4-number array, and other types verbatim. Returns `undefined` if missing or unresolved. |
| `token(name, fallback)` | Same as `token(name)`, returning `fallback` when undefined. |
| `mix(a, b, t, space)` | Interpolates from color `a` to `b` by factor `t` (`0..1`), matching CSS Color 5 `color-mix(in <space>, a, b t)` with premultiplied alpha. `space` defaults to `"oklab"` (`"srgb"` and `"srgb-linear"` also supported). Returns `#rrggbb` or `#rrggbbaa`. |
| `alpha(c, a)` | Returns color `c` with its alpha replaced by `a` (`0..1`) as `#rrggbbaa`. |
| `lighten(c, d)`, `darken(c, d)` | Shifts OKLCH lightness (CSS Color 4) of color `c` up or down by `d` (clamped to `0..1`), preserving hue and chroma and clipping out-of-gamut sRGB channels. |
| `luminance(c)` | WCAG 2 relative luminance of `c` in `0..1`, ignoring alpha. |
| `measure(text, size, family, weight)` | Width of `text` in design units at `size` in CSS `font-family` list `family` (empty/omitted = default family) and integer `weight` clamped to `0..1000` (0/omitted = `400`). Sums individual UTF-16 character advances without kerning or letter-spacing. |
| `capHeight(size, family)` | Cap height in design units of the first available face in `family` at `size` and weight 400 (height of a flat capital letter above the baseline). |

`measure()` and `capHeight()` MUST match the runtime's own text layout metrics, measuring directly from bundled
[document fonts](/spec/document#fonts) when present, and scaling linearly with `size`.

Color arguments accept any valid hex color string (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`); invalid color strings are
treated as transparent black.

### Token references in expressions

Inside expression source, a bare [token reference](/spec/styles-tokens) `{group.token}` desugars to
`token("group.token")`:

```js
{effects.glow.radius} * 2            // token("effects.glow.radius") * 2
mix({color.accent}, '#000000', 0.3)
```

Runtimes MUST perform this rewrite before compiling expressions. A valid reference starts with `{` not preceded by `$`,
followed by an ASCII letter and a dot-separated token path of letters, digits, `_`, and `-` (containing at least one
`.`, no consecutive `..`, and no trailing `.`), closed by `}`. References inside string literals, static template text,
or comments are ignored (those inside `${…}` template interpolations are rewritten). Ordinary braces (blocks and object
literals) remain untouched; use `token()` explicitly if syntax would be ambiguous. Missing tokens evaluate to
`undefined`.

When an entire expression consists of a single reference (such as `"opacityExpr": "{state.dim}"`), it compiles to
`token("state.dim")` rather than performing textual substitution.

Runtimes track token dependencies per expression: on theme changes, every expression reading a changed token MUST
re-evaluate, while unaffected expressions MAY be cached. Pure token/literal expressions SHOULD evaluate once per active
theme set.

## Results and errors

Expression results coerce according to context:

- **Condition (`when`):** ECMAScript *ToBoolean*.
- **Number:** ECMAScript *ToNumber*, converting `NaN` to `0`.
- **String:** ECMAScript *ToString*, converting `undefined` and `null` to `""`.
- **Box:** Must be a 4-number array; otherwise treated as omitted.
- **Computed property (`nameExpr`):** Interpreted identically to authoring `name` directly ([Computed properties](/spec/layers#computed-properties)).

Any expression that fails to parse, throws an exception, or exceeds the evaluation budget evaluates to `undefined`. The
runtime MUST continue rendering and SHOULD report the diagnostic to the host. The evaluation budget MUST permit at
least 100,000 loop iterations per expression per frame.
