---
title: Styles and design tokens
description: Reusable named shape styles, W3C DTCG design tokens, CSS-compatible token formulas, and multi-theme switching.
section: Composition
order: 22
---

# Styles and design tokens

## Styles

A **style** is a named, reusable appearance for a rectangle consisting of `radius` and `effects` (same schema as a
[shape](/spec/layers#shape) layer). Styles are provided by a bundle's `styles` map or by the host. Any layer
referencing a `style` renders as a `rect`, taking the layer's `radius` if specified (otherwise the style's) and
painting the style's `effects` followed by the layer's own `effects`.

If a layer references a style name that does not exist, the layer is skipped.

## Design tokens

Documents MAY define design tokens following the W3C Design Tokens Community Group format
[[DTCG](/spec/references#dtcg)], organizing tokens into nested groups where each leaf token object defines `$value` and
`$type`.

Anywhere a document accepts a Color, number, or string, it MAY provide a **token reference** of the form
`"{group.subgroup.token}"`—or, for Colors and numbers, a [formula](#formulas). Runtimes MUST resolve references against
the bundle's `tokens` first, then against host tokens, following chained aliases. Unresolved references (missing tokens
or alias cycles) resolve to nothing, causing the containing property to be treated as omitted. Inside expressions
(`…Expr` members and `when`), token references are not textually substituted before parsing; instead, expressions read
them directly as described in [Token references in expressions](/spec/expressions#token-references-in-expressions).

Token references may also appear inside rendered text or SVG markup returned by code modules: resolvable references are
substituted in place, while unresolved references remain verbatim. The resolution rules below are normative and tested
by the `tokens` and `value` cases in the [conformance suite](/spec/conformance).

### Resolving tokens

**Flattening.** Given an ordered list of token sets, build a flat map from dotted token names to values. Traverse each
set in order: skip keys starting with `$`; if an object contains `$value`, record it under the dot-joined path of its
ancestor keys with its `$value` and stop descending into it; otherwise recursively traverse nested group objects and
ignore non-objects. Later sets overwrite tokens with the same name from earlier sets. Each token's `$type` is its own
`$type` or, if omitted, the `$type` inherited from its nearest enclosing group.

**Whole references.** A *whole reference* is a string consisting solely of `{`, one or more characters other than `{`,
`}`, or whitespace, and `}`. The substring inside the braces is the token name.

**Evaluating a value *v* against the token map:**

<ol class="algo">
<li>If <var>v</var> is a <a href="#formulas">formula</a>, resolve every token name it references. If any referenced token is missing or unresolved, <var>v</var> is unresolved. Otherwise, evaluate the formula with those resolved values; if evaluation fails, return <var>v</var> unchanged.</li>
<li>If <var>v</var> is a whole reference, return unresolved if the token name is absent from the map; otherwise recursively resolve that token's value.</li>
<li>Otherwise, interpret <var>v</var> according to its <a href="#token-types">token type</a>.</li>
</ol>

Alias chains of any depth are followed; any cycle resolves to unresolved.

Plain token strings are never evaluated as arithmetic or interpolated unless they are a whole reference or a formula:
`"2 + 2"` and `"x {color.accent}"` remain literal strings.

**Resolving document members.** Resolve arrays element-by-element and objects key-by-key. Any object property or array
element that evaluates to unresolved is omitted so its default value applies. Expression members are left untouched.

### Token types

The following DTCG `$type` values [[DTCG](/spec/references#dtcg)] convert into native Ooidget values (whole references
inside composite values, such as a shadow's color, resolve first). Malformed values and all other token types pass
through unchanged.

| `$type` | `$value` | Resolved value |
|---|---|---|
| `dimension` | `{ "value": n, "unit": "px" \| "rem" }` or string `<number>px` / `<number>rem` | Design units: *n* for `px`, `16 × n` for `rem` (matching CSS default font size). |
| `duration` | `{ "value": n, "unit": "ms" \| "s" }` or string `<number>ms` / `<number>s` | Milliseconds: *n* for `ms`, `1000 × n` for `s`. |
| `gradient` | array of `{ "color", "position" }` | Gradient stops array `[[position, color], ...]`. |
| `shadow` | `{ "color", "offsetX", "offsetY", "blur", "spread", "inset"? }` or array thereof | One [effect](/spec/effects) per shadow: `innerShadow` if `inset` is true, else `dropShadow`, with dimension lengths mapped to `x`, `y`, `blur`, `spread`, `#rrggbb` `color`, and `opacity` rounded to 3 decimal places (default `1`). |

**Inline markup substitution.** Inside SVG or text markup, a reference matches `{<letter>[A-Za-z0-9_-]*(.[A-Za-z0-9_-]+)+}`.
Any reference whose token exists and resolves to a non-null value is replaced with its string representation (numbers
formatted via ECMAScript `Number::toString` [[ECMA-262](/spec/references#ecma-262)]). All other text, including
unresolved braces, is preserved verbatim.

### Formulas

A **formula** is a CSS functional expression [[CSS-VALUES](/spec/references#css-values)]
[[CSS-COLOR-5](/spec/references#css-color-5)] combining literals and token references—for example,
`"calc({size.arc} * 1.5)"`, `"color-mix(in oklab, {color.accent} 70%, white)"`, or
`"oklch(from {color.accent} calc(l + 0.1) c h)"`. Formulas are valid in token `$value` fields and wherever a document
accepts a Color or number. After trimming leading/trailing whitespace, a string qualifies as a formula if it starts
with one of `calc(`, `min(`, `max(`, `clamp(`, `color-mix(`, `oklch(`, `oklab(`, `rgb(`, `rgba(`, `hsl(`, or `hsla(`
and ends with `)`. Invalid formulas produce no value.

**Lexing.** Tokenize the string while skipping spaces, tabs, and line feeds:

- **Reference:** `{` through the next `}`.
- **Hex color:** `#` followed by 3–8 hex digits (longest match).
- **Number:** digits with optional decimal point (or leading `.` + digits), optionally followed by `%` or lowercase
  unit letters. Units are stripped (`4px` → `4`, `50%` → `50`).
- **Identifier:** ASCII letter followed by letters, digits, `_`, or `-`, matched case-insensitively.
- **Punctuation / operators:** `(`, `)`, `,`, `/`, `+`, `-`, `*`.

Unrecognized characters or unclosed `{` braces fail evaluation.

**Grammar and primaries.** A *primary* is one of:

- a numeric literal;
- a 3-, 4-, 6-, or 8-digit CSS hex color [[CSS-COLOR-4](/spec/references#css-color-4)];
- a token reference whose resolved value is a number, a formula result (colors quantized to 8-bit bytes as below), a
  hex or named CSS color string, or a numeric string (missing tokens or other types fail);
- a parenthesized sum `( sum )`;
- unary negation `-` applied to a numeric primary;
- a function call `name( … )`;
- a channel identifier bound inside a relative color function;
- a CSS Color 4 named color [[CSS-COLOR-4](/spec/references#css-color-4)] (such as `white`, `rebeccapurple`, or
  `transparent`).

A *product* combines numeric primaries with `*` and `/` left-to-right; a *sum* combines products with `+` and `-`
left-to-right. A formula MUST parse as a single top-level function consuming all tokens.

**Supported functions:**

| Function | Result |
|---|---|
| `calc(sum)` | Evaluated numeric sum. |
| `min(a, …)`, `max(a, …)` | Minimum or maximum of one or more numeric sums. |
| `clamp(lo, v, hi)` | *max*(*lo*, *min*(*v*, *hi*)) over exactly three numbers (*lo* takes precedence if *lo* > *hi*, matching CSS). |
| `color-mix(in space, c1 [p1], c2 [p2])` | Mixed color (see below). |
| `oklch(…)`, `oklab(…)`, `rgb(…)`, `rgba(…)`, `hsl(…)`, `hsla(…)` | Constructed or relative color (see below). |

Any other function name fails evaluation.

**Color math.** Colors are stored as unpremultiplied sRGB channels in `0..1` plus alpha. Conversions between sRGB and
OKLab follow CSS Color 4 [[CSS-COLOR-4](/spec/references#css-color-4)]: linearize sRGB, compute cube roots
*l* = ∛(0.4122214708 *r* + 0.5363325363 *g* + 0.0514459929 *b*),
*m* = ∛(0.2119034982 *r* + 0.6806995451 *g* + 0.1073969566 *b*),
*s* = ∛(0.0883024619 *r* + 0.2817188376 *g* + 0.6299787005 *b*), and map to
*L* = 0.2104542553 *l* + 0.793617785 *m* − 0.0040720468 *s*,
*a* = 1.9779984951 *l* − 2.428592205 *m* + 0.4505937099 *s*,
*b* = 0.0259040371 *l* + 0.7827717662 *m* − 0.808675766 *s*.
For the inverse transform, cube
(*L* + 0.3963377774 *a* + 0.2158037573 *b*, *L* − 0.1055613458 *a* − 0.0638541728 *b*,
*L* − 0.0894841775 *a* − 1.291485548 *b*), compute
*r* = 4.0767416621 *l* − 3.3077115913 *m* + 0.2309699292 *s*,
*g* = −1.2684380046 *l* + 2.6097574011 *m* − 0.3413193965 *s*,
*b* = −0.0041960863 *l* − 0.7034186147 *m* + 1.707614701 *s*, clamp to `0..1`, apply the sRGB transfer function, and
clamp again. OKLCH uses polar coordinates *C* = √(*a*² + *b*²) and *H* = atan2(*b*, *a*) in degrees `0..360`.

**`color-mix(in space, c1 [p1], c2 [p2])`:** `space` MUST be `srgb`, `oklab`, or `oklch`. Each color primary may be
followed by an optional percentage weight, following CSS Color 5 [[CSS-COLOR-5](/spec/references#css-color-5)]:

<ol class="algo">
<li>Reject any weight above 100. If both weights are omitted, both default to 50; if one is omitted, it equals 100 minus the other. Reject if <var>p1</var> + <var>p2</var> = 0.</li>
<li>Let <var>s</var> = <var>p1</var> + <var>p2</var> and <var>t</var> = <var>p2</var> ⁄ <var>s</var>. Compute interpolated alpha <var>α</var> = <var>a1</var> + (<var>a2</var> − <var>a1</var>) × <var>t</var>. If <var>α</var> = 0, return <code>#00000000</code>.</li>
<li>Interpolate premultiplied channels and divide by <var>α</var>: (<var>x1</var> × <var>a1</var> + (<var>x2</var> × <var>a2</var> − <var>x1</var> × <var>a1</var>) × <var>t</var>) ⁄ <var>α</var>. Use encoded sRGB in <code>srgb</code>, (<var>L</var>, <var>a</var>, <var>b</var>) in <code>oklab</code>, and (<var>L</var>, <var>C</var>) in <code>oklch</code>. In <code>oklch</code>, interpolate hue <var>H</var> without premultiplication along the shorter arc (wrapping difference into −180..180 and final result modulo 360).</li>
<li>Set final alpha to <var>α</var> × <em>min</em>(1, <var>s</var> ⁄ 100), scaling transparency down when weights sum below 100.</li>
</ol>

**Color constructors (`oklch`, `oklab`, `rgb`, `rgba`, `hsl`, `hsla`):**

<ol class="algo">
<li>If the first token is <code>from</code>, parse a base color primary and bind its channels for the remainder of the call: <code>l, c, h</code> for <code>oklch</code>; <code>l, a, b</code> for <code>oklab</code>; <code>r, g, b</code> (0–255) for <code>rgb</code>/<code>rgba</code>; <code>h, s, l</code> (degrees and percentages) for <code>hsl</code>/<code>hsla</code>; plus <code>alpha</code>.</li>
<li>For non-relative <code>rgb</code>, <code>rgba</code>, <code>hsl</code>, and <code>hsla</code>, if a top-level comma appears inside the argument list, parse comma-separated sums (3 channels plus optional 4th alpha).</li>
<li>Otherwise, parse 3 whitespace-separated primaries (literals, identifiers, references, parenthesized sums, or functions like <code>calc()</code>) with an optional <code>/</code> followed by an alpha primary.</li>
<li>Fail if there are not exactly 3 numeric channels or if a provided alpha is not numeric.</li>
<li>Default alpha to the base color's alpha (for relative colors) or 1; divide alpha &gt; 1 by 100. In <code>oklch</code> and <code>oklab</code>, divide lightness &gt; 1 by 100. Convert <code>oklch</code>/<code>oklab</code> as above, <code>hsl</code> per CSS Color 4, and <code>rgb</code> by dividing channels by 255.</li>
</ol>

**Formatting results.** Numeric formulas return the number directly. Color formulas serialize to lowercase `#rrggbb`
(each channel clamped to `0..1`, multiplied by 255, and rounded half up), appending two hex alpha digits whenever alpha
is below `0.999`.

A formula's *references* list consists of all unique valid token names `{<letter>[A-Za-z0-9_-]*(.[A-Za-z0-9_-]+)+}`
appearing in it, in order of first appearance.

## Themes

A **theme** selects a named combination of token sets, letting a single component adapt to different visual systems
(such as platform-native light and dark modes) without altering component markup.

Theme-capable token files group tokens into top-level **token sets** and declare themes in `$themes`, following W3C
DTCG tooling conventions [[DTCG](/spec/references#dtcg)]:

| Member | Type | Description |
|---|---|---|
| `$themes` | array of Theme | Theme definitions in this file. |
| `$metadata.tokenSetOrder` | array of string | Precedence order for applying token sets (later sets override earlier ones). Defaults to key order if omitted. |
| `$metadata.activeThemes` | array of string | Default active themes when the host does not specify any. |

Each **Theme** object has:

| Member | Type | Description |
|---|---|---|
| `name` | string | Theme name. |
| `group` | string | Optional theme group (e.g., `"Style"` or `"Mode"`). At most one theme per group may be active at once. |
| `selectedTokenSets` | object | Maps token set names to `"enabled"`, `"source"`, or `"disabled"`. Sets marked `"enabled"` or `"source"` are included. |

Themes are addressed as `group/name` (or `name` alone, which also matches a grouped theme). Token sets missing from
`$metadata.tokenSetOrder` or absent from the file are ignored. When a host selects active themes *A* (such as
`["Style/fluent", "Mode/dark"]`), compute the active tokens as follows:

<ol class="algo">
<li>Collect all token set names marked <code>"enabled"</code> or <code>"source"</code> by any theme in <var>A</var>.</li>
<li>Order those sets according to <code>$metadata.tokenSetOrder</code> (or file order if omitted).</li>
<li>Flatten the sets in order, with later sets overriding earlier tokens of the same name.</li>
<li>Resolve references and formulas against the flattened map as described in <a href="#design-tokens">Design tokens</a>.</li>
</ol>

A token file without `$themes` acts as a single token set. Hosts MAY switch active themes at runtime; the runtime MUST
re-resolve all tokens and redraw, releasing any active pointer press or held key while preserving ongoing text edits,
focus, and text selections.

### Reading themes in expressions

Components that need structural changes—not just restyled values—can inspect the active theme through the
[environment](/spec/expressions#the-environment): `env.themes` lists active theme names, and `env.tokens` maps dotted
token names to their resolved values. Prefer branching on semantic token values (e.g.,
`env.tokens["tabs.indicator"] === "underline"`) rather than hardcoded theme names so future themes work automatically.

Note: Platform-emulation themes express native metrics—sizes, corner radii, border widths, state colors, fonts, and
shadows—purely as tokens while sharing the same underlying component definitions.

Light and dark color schemes are switched by the host via `Mode` themes or host token overrides. Components should
rely on tokens, `env.dark`, and `env.themes` rather than separate scheme branches.
