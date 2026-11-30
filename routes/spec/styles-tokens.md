---
title: Styles and design tokens
description: Shared looks that a layer names, and design tokens in the W3C Design Tokens Community Group format.
section: Composition
order: 22
---

# Styles and design tokens

## Styles

A **style** is a named, shared look for a rectangle. It is an object with `radius` and `effects`, as for a
[shape](/spec/layers#shape). Styles are supplied by a bundle's `styles` or by the host. A layer that names a `style`
is drawn as a `rect`. Its radius is the layer's `radius` if present, else the style's. Its effects are the style's
followed by the layer's.

A layer that names a style that does not exist is skipped.

## Design tokens

A document MAY carry design tokens in the format of the W3C Design Tokens Community Group
[[DTCG](/spec/references#dtcg)]. Tokens are arranged in groups, and each token is an object with `$value` and `$type`.

Wherever a document accepts a Color, number or string, it MAY instead give a **token reference**, which is a string of
the form `"{group.subgroup.token}"` as defined by that format, or, for a Color or number, a [formula](#formulas). A
runtime MUST resolve references against the bundle's `tokens`, then against the host's, following aliases. A reference
that does not resolve - to a token there is none of, or through aliases that loop - resolves to nothing: the member
that holds it is treated as absent, as if it were not written. In an expression (a member named `…Expr`, or `when`) a
reference is not replaced by the token's value; it is read by the expression, as
[Token references in expressions](/spec/expressions#token-references-in-expressions) describes.

A reference may also appear inside text that a layer draws, such as the SVG markup a code module returns. Each
reference that resolves is replaced by its value, and each one that does not is left as written. The steps below are
normative, and the token and value cases of the [conformance suite](/spec/conformance) test them.

### Resolving tokens

**Flattening.** The tokens of a list of token sets are a map from dotted names to values. For each set in order, walk
its members. A member whose name starts with `$` is skipped. An object with a `$value` member is a token: its name is
the member names on the way to it, from the set's top, joined by `.`, and its value is its `$value`; the members inside
a token are not walked. Any other object is a group, and is walked in turn. Anything else is ignored. A token replaces
one of the same name from an earlier set. A token's type is its `$type`, or else that of the nearest group around it
that has one, as the format defines.

**A whole reference** is a string that is `{`, then one or more characters none of which is `{`, `}` or white space,
then `}`, with nothing before or after. The characters between the braces are the token's name.

**The value of** *v*, against the map:

<ol class="algo">
<li>If <var>v</var> is a <a href="#formulas">formula</a>, take the value of each token name it reads. If any is not in the map, or is unresolved, <var>v</var> is unresolved. Otherwise, evaluate the formula with those values. If it has no value, the value is <var>v</var> as written.</li>
<li>If <var>v</var> is a whole reference whose name is not in the map, it is unresolved. If it is one whose name is, the value is the value of that token's value.</li>
<li>Otherwise, the value is <var>v</var>, read for the token's <a href="#token-types">type</a>.</li>
</ol>

Aliases are followed however many there are. A reference that leads back to itself is unresolved.

A token's text is never arithmetic, and a reference inside it is not replaced: `"2 + 2"` and `"x {color.accent}"` are
values as written. Only a whole reference and a formula are read.

**Resolving a member.** A list is resolved element by element, and an object member by member. A member whose value
is unresolved is left out of its object, and an element whose value is unresolved is left out of its list: it is
absent, and its default applies. Any other value is replaced by its value. Expression members, as above, are not
resolved.

### Token types

These types of the format [[DTCG](/spec/references#dtcg)] become the values a document takes. A whole reference
inside a composite value, such as a shadow's colour, is resolved first. A value that does not have its type's form is
kept as written. Every other type's value is kept as it is.

| `$type` | `$value` | Value |
|---|---|---|
| `dimension` | `{ "value": n, "unit": "px" \| "rem" }`, or a string of a decimal number directly followed by `px` or `rem` | A number of design units: *n* for `px`, 16 × *n* for `rem` (CSS's initial font size). |
| `duration` | `{ "value": n, "unit": "ms" \| "s" }`, or a string of a decimal number directly followed by `ms` or `s` | A number of milliseconds: *n* for `ms`, 1000 × *n* for `s`. |
| `gradient` | a list of `{ "color", "position" }` | A fill's stops: a list of [*position*, *color*]. |
| `shadow` | `{ "color", "offsetX", "offsetY", "blur", "spread", "inset"? }`, or a list of them | An [effect](/spec/effects) for each: `innerShadow` when `inset` is true, else `dropShadow`, with `x`, `y`, `blur` and `spread` the lengths read as dimensions, `color` the colour's `#rrggbb`, and `opacity` its alpha (1 for a colour without one) rounded to three decimals. |

**Inside text**, a reference is `{`, a letter, then letters, digits, `_` and `-`, then one or more parts that are each
a `.` and one or more letters, digits, `_` and `-`, then `}`. Each one whose name is in the map, and whose value is
neither unresolved nor null, is replaced by that value as text: a string as it is, a number as ECMAScript's
`Number::toString` writes it [[ECMA-262](/spec/references#ecma-262)]. Any other text, braces included, is left as
written.

### Formulas

A **formula** is a CSS function [[CSS-VALUES](/spec/references#css-values)] [[CSS-COLOR-5](/spec/references#css-color-5)]
over values and token references, such as `"calc({size.arc} * 1.5)"`, `"color-mix(in oklab, {color.accent} 70%, white)"`
or `"oklch(from {color.accent} calc(l + 0.1) c h)"`. A token's `$value`, and a value that a document accepts as a Color
or a number, MAY be a formula. Its value is a number or a colour. A string is a formula when, with white space at
either end removed, it starts with `calc`, `min`, `max`, `clamp`, `color-mix`, `oklch`, `oklab`, `rgb`, `rgba`, `hsl` or
`hsla` directly followed by `(`, and ends with `)`. A formula that does not evaluate has no value.

**Reading.** The text is read as a sequence of tokens, skipping spaces, tabs and line feeds between them:

- a reference: `{` up to the next `}`, naming the token between them;
- a hex colour: `#` and the longest run of up to eight hexadecimal digits, at least three;
- a number: digits with an optional `.` and digits, or `.` and digits, then an optional `%` or run of lowercase
  letters (a unit). The unit is dropped: `4px` is 4, and a percentage is its number, so `50%` is 50;
- a name: a letter, then letters, digits, `_` and `-`, compared in lowercase;
- one of `(`, `)`, `,`, `/`, `+`, `-` and `*`.

Anything else, or a `{` with no `}` after it, gives no value.

**Values.** A *primary* is one of:

- a number;
- a hex colour, of 3, 4, 6 or 8 digits as CSS reads them [[CSS-COLOR-4](/spec/references#css-color-4)];
- a reference, whose token's value is read: a number as it is; a formula's value, a colour rounded to bytes as below;
  a string that is a hex colour or a named colour as that colour; a string that is a decimal number as that number.
  Anything else, or a name that is not a token, gives no value;
- `(` a sum `)`;
- `-` and a primary that is a number, negated;
- a name directly followed by `(`: a function, below;
- a channel name bound by a relative colour (below);
- a named colour of CSS Color 4 [[CSS-COLOR-4](/spec/references#css-color-4)], such as `white`, `rebeccapurple` or
  `transparent` (#00000000).

A *product* is primaries joined by `*` and `/`, and a *sum* is products joined by `+` and `-`, left to right, each
operand a number. The formula is a function, and every token of the text MUST be read by it.

**Functions.**

| Function | Value |
|---|---|
| `calc(sum)` | The sum. |
| `min(a, …)`, `max(a, …)` | The least or greatest of one or more sums, each a number. |
| `clamp(lo, v, hi)` | *max*(*lo*, *min*(*v*, *hi*)), of exactly three numbers: *lo* wins when it passes *hi*, as in CSS. |
| `color-mix(in space, c1 [p1], c2 [p2])` | The mix below. |
| `oklch(…)`, `oklab(…)`, `rgb(…)`, `rgba(…)`, `hsl(…)`, `hsla(…)` | A colour from its channels, below. |

Any other function gives no value.

**Colours** are held as sRGB channels from 0 to 1 and an alpha, not premultiplied. They are converted to and from
OKLab as CSS Color 4 does [[CSS-COLOR-4](/spec/references#css-color-4)]: each channel is linearised by the sRGB transfer
function; *l*, *m*, *s* are the cube roots of (0.4122214708 *r* + 0.5363325363 *g* + 0.0514459929 *b*),
(0.2119034982 *r* + 0.6806995451 *g* + 0.1073969566 *b*) and (0.0883024619 *r* + 0.2817188376 *g* + 0.6299787005 *b*);
and *L* = 0.2104542553 *l* + 0.793617785 *m* − 0.0040720468 *s*, *a* = 1.9779984951 *l* − 2.428592205 *m* +
0.4505937099 *s*, *b* = 0.0259040371 *l* + 0.7827717662 *m* − 0.808675766 *s*. The way back cubes
*L* + 0.3963377774 *a* + 0.2158037573 *b*, *L* − 0.1055613458 *a* − 0.0638541728 *b* and
*L* − 0.0894841775 *a* − 1.291485548 *b*, takes *r* = 4.0767416621 *l* − 3.3077115913 *m* + 0.2309699292 *s*,
*g* = −1.2684380046 *l* + 2.6097574011 *m* − 0.3413193965 *s*, *b* = −0.0041960863 *l* − 0.7034186147 *m* +
1.707614701 *s*, clips each to 0..1, applies the sRGB transfer function and clips again. OKLCH is OKLab with
*C* = √(*a*² + *b*²) and *H* the angle of (*a*, *b*) in degrees, from 0 to 360.

**`color-mix(in space, c1 [p1], c2 [p2])`**: *space* is `srgb`, `oklab` or `oklch`; any other gives no value. Each
colour is a primary that is a colour, optionally followed by a number, its share in percent, as CSS Color 5 mixes
[[CSS-COLOR-5](/spec/references#css-color-5)]:

<ol class="algo">
<li>A share above 100 gives no value. With both shares absent each is 50; with one absent it is 100 less the other. If the shares add up to 0, there is no value.</li>
<li>Let <var>s</var> be <var>p1</var> + <var>p2</var> and <var>t</var> be <var>p2</var> ⁄ <var>s</var>. The mixed alpha <var>α</var> is <var>a1</var> + (<var>a2</var> − <var>a1</var>) × <var>t</var>. If <var>α</var> is 0, the colour is <code>#00000000</code>.</li>
<li>Each channel <var>x</var> is premultiplied by its colour's alpha and interpolated, then divided by <var>α</var>: (<var>x1</var> × <var>a1</var> + (<var>x2</var> × <var>a2</var> − <var>x1</var> × <var>a1</var>) × <var>t</var>) ⁄ <var>α</var>. The channels are the encoded sRGB channels in <code>srgb</code>, <var>L</var>, <var>a</var> and <var>b</var> in <code>oklab</code>, and <var>L</var> and <var>C</var> in <code>oklch</code>, whose hue is not premultiplied: it goes the shorter way round, the difference brought within −180 to 180 degrees and the result taken modulo 360.</li>
<li>The colour's alpha is <var>α</var> × <em>min</em>(1, <var>s</var> ⁄ 100): shares that add up to less than 100 make the mix more transparent.</li>
</ol>

**`oklch()`, `oklab()`, `rgb()`, `rgba()`, `hsl()` and `hsla()`**:

<ol class="algo">
<li>If the first token is the name <code>from</code>, the colour is relative: read a primary that is a colour (else no value), and bind the names of its channels, <code>l</code>, <code>c</code>, <code>h</code> for <code>oklch</code>, <code>l</code>, <code>a</code>, <code>b</code> for <code>oklab</code>, <code>r</code>, <code>g</code>, <code>b</code> (0 to 255) for <code>rgb</code> and <code>rgba</code>, and <code>h</code>, <code>s</code>, <code>l</code> (degrees, then percentages) for <code>hsl</code> and <code>hsla</code>, and <code>alpha</code>, to that colour's values for the rest of the function.</li>
<li>For <code>rgb</code>, <code>rgba</code>, <code>hsl</code> and <code>hsla</code> that are not relative, if a <code>,</code> separates the function's own arguments (one before its closing parenthesis, outside any parentheses within it), the arguments are sums separated by commas: the first three are the channels and a fourth, if any, the alpha.</li>
<li>Otherwise, the channels are three primaries separated by white space, each a single value (a number, a name, a reference, a parenthesised sum or a function such as <code>calc()</code>), and the alpha, if any, is a primary after a <code>/</code>.</li>
<li>If there are not three channels, or any channel or the alpha is not a number, there is no value.</li>
<li>The alpha is the one given, or else the base colour's when relative, or else 1; an alpha above 1 is divided by 100. In <code>oklch</code> and <code>oklab</code>, a lightness above 1 is divided by 100. The colour is <code>oklch</code>(<var>L</var>, <var>C</var>, <var>H</var>) or <code>oklab</code>(<var>L</var>, <var>a</var>, <var>b</var>) converted as above; <code>hsl</code>(<var>H</var>, <var>S</var>, <var>L</var>) is converted as CSS Color 4 converts HSL, with the hue in degrees and <var>S</var> and <var>L</var> percentages; otherwise it is sRGB with each channel ⁄ 255.</li>
</ol>

**The result** is the number, or the colour written as `#rrggbb`, each channel clipped to 0..1, multiplied by 255,
rounded half up and written as two lowercase hexadecimal digits, followed by the alpha in the same way when the alpha
is below 0.999.

A formula's *references* are the token names it reads, in the order they are written, each once: each `{…}` whose
name is a letter, then letters, digits, `_` and `-`, with one or more parts that are a `.` and one or more of those.

## Themes

A **theme** is a named choice of token sets. Themes let one component take on several looks, such as the look of a
platform's native controls in light and dark appearance, without changing the component.

A token file that defines themes arranges its tokens in named **token sets**, each a top-level group, and lists its
themes in a `$themes` member, in the form used by the W3C Design Tokens Community Group format's tooling
[[DTCG](/spec/references#dtcg)]:

| Member | Type | Description |
|---|---|---|
| `$themes` | array of Theme | The themes the file defines. |
| `$metadata.tokenSetOrder` | array of string | The order in which token sets apply. A later set overrides an earlier one. If absent, the sets apply in the order they are written. |
| `$metadata.activeThemes` | array of string | The themes that are active when the host names none. |

Each **Theme** is an object with these members:

| Member | Type | Description |
|---|---|---|
| `name` | string | The theme's name. |
| `group` | string | The group the theme belongs to, such as `"Style"` or `"Mode"`. At most one theme of a group is active at a time. Optional. |
| `selectedTokenSets` | object | Maps a token set's name to `"enabled"`, `"source"` or `"disabled"`. The theme applies the sets marked `"enabled"` or `"source"`. |

A theme is identified as `group/name`, or as `name` when it has no group; a theme with a group also answers to its
`name` alone. Token sets that `$metadata.tokenSetOrder` does not list, or that the file does not have, are not applied.
The host selects the active themes, for
example `["Style/fluent", "Mode/dark"]`. To compute the tokens of a document with active themes *A*, run these steps:

<ol class="algo">
<li>Let <var>sets</var> be the set names that any theme in <var>A</var> marks <code>"enabled"</code> or <code>"source"</code>.</li>
<li>Order <var>sets</var> by <code>$metadata.tokenSetOrder</code>, or by the order in which the sets are written if that member is absent.</li>
<li>Flatten the sets in that order. A token in a later set replaces the token with the same name in an earlier set.</li>
<li>Resolve references against the result, as described in <a href="#design-tokens">Design tokens</a>.</li>
</ol>

A token file without `$themes` is a single token set. A host MAY change the active themes at any time. A runtime MUST then
resolve every token again and redraw. It releases a press or key held; an edit under way, the focus and the selection
go on.

### Reading themes in expressions

A component that changes its structure with the theme, and not only its values, reads the theme through the
[environment](/spec/expressions#the-environment). `env.themes` lists the active themes, and `env.tokens` maps each
token's dotted name to its resolved value. A component SHOULD branch on token values, such as
`env.tokens["tabs.indicator"] === "underline"`, rather than on theme names, so that a new theme can use it unchanged.

Note: a theme that imitates a platform's controls carries that platform's measurements as tokens: sizes, radii, border
widths, colours for each state, fonts and shadows. The components stay the same for every theme.

The host also selects the token sets for light and dark colour schemes, either through a `Mode` group of themes or
through its own tokens. Documents do not branch on the scheme except through `env.dark` and `env.themes`.
