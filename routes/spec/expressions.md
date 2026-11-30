---
title: Expressions
description: The ECMAScript expressions documents use for conditions, text and computed values, and the scope they see.
section: Foundations
order: 3
---

# Expressions

## Syntax

An **expression** is a string of ECMAScript [[ECMA-262](/spec/references#ecma-262)] in one of two forms:

- a single *Expression*, such as `s.on && !ui.down` or `` `${s.tempo} bpm` ``;
- a **block**, which is a sequence of statements (declarations, loops, conditionals) whose value is the value of its
  **last expression statement**, in the same way as the completion value of a script. A block needs no wrapping
  function and no `return`.

Example:

```js
let o = ''
for (let i = 0; i < Math.ceil(ui.w / 88); ++i) o += `<rect x="${i * 88}" width="84" height="38"/>`
o
```

To evaluate a block, a runtime evaluates it as the body of a function of the [scope](#the-scope) whose last
expression statement is returned. A block whose last statement is not an expression statement evaluates to
`undefined`. An immediately invoked arrow function, `(() => { …; return o })()`, remains a valid single expression.

A runtime MUST evaluate expressions with the semantics of ECMAScript 2023 or later. It MAY do so by any means,
including compiling a recognised subset ahead of time, provided the results are identical.

## The scope

An expression is evaluated with exactly these bindings in scope, in addition to the
[standard globals](#globals):

| Name | Value |
|---|---|
| `s` | The instance's [view](/spec/terminology): its state as this instance sees it. |
| `ui` | The [pointer state](#the-pointer-state). |
| `m` | The current values of the instance's [motions](/spec/motion), by name. |
| `env` | The [environment](#the-environment). |

The expressions of an [input](/spec/layers#text-input) have scopes of their own, without `ui` and `m`: its `value` has
`s`; its `commit` has `s` and `v`, the edited text; its [`decorate`](/spec/layers#decorated-input) has `text`, `caret`
and `state`, and no `s`. `env` is in all of them.

### The pointer state

| Member | Type | Description |
|---|---|---|
| `hover` | boolean | True while the pointer is over the instance. It is never `true` on a device without hover. |
| `down` | boolean | True while a press that began on the instance has not been released. |
| `focused` | boolean | True while the instance has keyboard focus. |
| `focusVisible` | boolean | True while the instance has focus and the keyboard moved it there, as with CSS `:focus-visible`. Note: a focus ring drawn from this value, rather than from `focused`, does not appear after a pointer press. |
| `region` | string | The [region](/spec/input#regions) under the pointer, or under the press while `down` is true. It is `""` when there is none. |
| `w`, `h` | number | The instance's current width and height in design units. |
| `presentation`, `detail` | string, object | In an item of an arranged container, the `id` and the `detail` of the [presentation](/spec/layout#presentations) it shows. |
| `contentW`, `contentH` | number | How far the instance's children reach, in design units from its own top left corner, as with CSS `scrollWidth` and `scrollHeight`. They are never less than `w` and `h`, and give the content size of a scrolling instance for a scrollbar. |
| `x`, `y` | number | The pointer's position inside the instance, in design units, while the pointer is over the instance or pressing it. Otherwise they are absent. A drag reads the position where its press began as `x - dx`, `y - dy`. |
| `pointerType` | string | One of `"mouse"`, `"pen"`, `"touch"`, `"rotary"`, `"spatial"` or `""`. |
| `shift` | boolean | True while the Shift modifier is held. |
| `alt` | boolean | True while the Alt (Option) modifier is held. By convention, a drag that snaps moves freely while it is held. |

### The environment

| Member | Type | Description |
|---|---|---|
| `width`, `height` | number | The size of the area the root instance is shown in, in design units. |
| `sizeClass` | string | One of `"watch"`, `"compact"`, `"regular"`, `"wide"` or `"spatial"`. See [Layout](/spec/layout#size-classes). |
| `orientation` | string | `"landscape"`, `"portrait"` or `"square"`, from the area's proportions. See [Layout](/spec/layout#orientation). |
| `frameAspect` | number | The area's width ⁄ height, before scaling. |
| `resizing` | boolean | True while the host is resizing the area. |
| `shape` | string | The shape of the display, either `"rect"` or `"round"`. |
| `hover` | boolean | True when the primary pointer can hover. |
| `rotary` | boolean | True when the device has a rotary input (crown, bezel, encoder). |
| `density` | number | The number of device pixels per design unit. |
| `dark` | boolean | True when the host's colour scheme is dark. |
| `reducedMotion` | boolean | True when the user prefers reduced motion. |
| `themes` | array of string | The active [themes](/spec/styles-tokens#themes), each as `group/name`. Empty when the document defines no themes. |
| `tokens` | object | Each design token's resolved value, keyed by its dotted name, under the active themes. Read-only. |
| `platform` | string | The system the host runs on: `"macos"`, `"windows"`, `"linux"`, `"ios"`, `"android"`, `"web"`, or `""` when the host does not say. A component follows its conventions with it (where a window's buttons sit and how they look, which modifier its shortcuts use); it is never a reason to draw content differently. |
| `desktop` | string | On `"linux"`, the desktop the host runs in, from `XDG_CURRENT_DESKTOP`'s first entry in lower case (`"gnome"`, `"kde"`, …); `""` elsewhere or when unknown. |
| `windowFrame` | string | Who draws the window's frame ([Windows](/spec/app-host#windows)): `"system"`, the platform, so the component draws no window buttons of its own; `"app"`, the component draws them; or `"overlay"`, the platform draws its own over the component, which draws none and keeps them room. Absent when the host does not say, as outside a window. |
| `windowActive` | boolean | False while the window is not the active one, so a component's own title bar and buttons can show it. Absent when the host does not say. |
| `windowMaximised` | boolean | True while the window is maximised. Absent when the host does not say. |
| `windowButtons` | object | Where the system puts a window's own buttons: `{ "side": "left" \| "right", "order": [...] }`, the order a list of `"close"`, `"minimise"` and `"maximise"` from the window's edge inwards, only those the system shows. A host gives what the system is set to (GNOME's button layout, macOS's left close-minimise-zoom, Windows' right close-maximise-minimise); absent when it cannot tell. |

## Globals

Expressions and interactions run in a sandbox. The global object MUST provide the ECMAScript standard built-in objects
except those that reach outside the sandbox or depend on time. A runtime MUST NOT expose `eval`, `Function`
(as a constructor), `Date.now`, `Math.random`, timers, network or file access, or any host object not defined here.

Evaluation is deterministic. The same expression with the same scope MUST give the same result. A runtime that needs
randomness or time for a component provides it through state.

In addition, the global object MUST provide these functions:

| Function | Result |
|---|---|
| `token(name)` | The resolved value of the [design token](/spec/styles-tokens) `name` (its dotted path) under the active themes, as `env.tokens[name]` gives it: converted by its `$type`, so a `dimension` or `number` is a number in design units, a `duration` a number of milliseconds, a `color` a colour string, a `shadow` a `dropShadow` effect object (or an array of them), a `gradient` a stops array, a `cubicBezier` an array of four numbers, and any other type its value as written. `undefined` when there is no such token, or when its references resolve to nothing ([Design tokens](/spec/styles-tokens#design-tokens)). |
| `token(name, fallback)` | As `token(name)`, or `fallback` when there is no such token. |
| `mix(a, b, t, space)` | The colour `t` (0..1) of the way from colour `a` to colour `b`, as CSS Color 5 `color-mix(in <space>, a, b t)`: `space` is `"oklab"` (the default), `"srgb"` or `"srgb-linear"`, and alpha is interpolated premultiplied. The result is a `#rrggbb` or `#rrggbbaa` string. |
| `alpha(c, a)` | The colour `c` with its alpha replaced by `a` (0..1), as a `#rrggbbaa` string. |
| `lighten(c, d)`, `darken(c, d)` | The colour `c` with its OKLCH lightness (CSS Color 4) raised or lowered by `d` (0..1, clamped to 0..1), hue and chroma kept, mapped into sRGB by clipping each channel. |
| `luminance(c)` | The relative luminance of the colour `c` as WCAG 2 defines it, 0..1, ignoring alpha. |
| `measure(text, size, family, weight)` | The width of `text` in design units, set at `size` design units in `family` at `weight`: the sum of its characters' advances (its UTF-16 code units', each on its own), as a [text](/spec/layers#text) or runs layer of that `font` and `weight` lays it out, without kerning or letter-spacing. `family` is a CSS `font-family` list; when it is absent or empty, the runtime's default family. `weight` is a CSS `font-weight`, its fraction dropped, held to 0..1000; absent or 0, it is 400. |
| `capHeight(size, family)` | The cap height of `family`'s first available face at `size` design units, weight 400, in design units: the height of a flat capital above the baseline. `family` as for `measure`. |

The two text functions MUST give the same numbers as the runtime's own text layout gives the same text, so a drawing
sized by them fits its text. A runtime that has a [document font](/spec/document)'s file MUST measure from that file,
so that every runtime holding it gives the same result. Both results scale with `size`: twice the size gives twice
the width and twice the cap height.

A colour argument is any colour string the document accepts (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`). An argument that
is no colour is treated as transparent black.

### Token references in expressions

Inside an expression's source, a [token reference](/spec/styles-tokens) `{group.token}` stands for
`token("group.token")`:

```js
{effects.glow.radius} * 2            // token("effects.glow.radius") * 2
mix({color.accent}, '#000000', 0.3)
```

A runtime MUST replace each reference before it compiles the expression. A reference is a `{` that is not preceded by
`$`, followed by a letter, then letters, digits, `_`, `-` and `.` (with at least one `.`, never two in a row, and none
last), then `}`. A reference inside a string literal, a template literal's text or a comment is not replaced (inside a
template substitution `${…}` it is). Anything else in braces (an object literal, a block) is left as written. Where
this would be ambiguous, an author writes `token()`. A reference to a token there is none of resolves to nothing, as
everywhere else: it reads as `undefined`.

A whole expression that is only a reference, such as `"opacityExpr": "{state.dim}"`, is the expression
`token("state.dim")`; the reference is not replaced by the token's value as text, as it would be in a value that is
not an expression.

A runtime records which tokens an expression reads. When the active themes change, it MUST give every expression that
read a changed token its new result, and MAY skip any other. An expression whose result depends only on tokens and
literals is constant for a set of themes and SHOULD be evaluated once per set.

## Results and errors

The result of an expression is converted according to its use:

- where a **condition** is expected (`when`), by ECMAScript *ToBoolean*;
- where a **number** is expected, by *ToNumber*, with `NaN` treated as `0`;
- where a **string** is expected, by *ToString*, with `undefined` and `null` giving `""`;
- where a **box** is expected, the result MUST be an array of four numbers, or the value is treated as absent;
- where it stands for a property (a layer's `nameExpr`, [computed properties](/spec/layers#computed-properties)), as
  that property's value written in the document would be.

An expression that throws, that does not parse, or that exceeds the runtime's evaluation budget evaluates to
`undefined`. A runtime MUST continue rendering, and SHOULD report the expression and the error to the host. The
evaluation budget MUST allow at least 100,000 loop iterations per expression per frame.
