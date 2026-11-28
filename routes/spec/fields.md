---
title: Procedural fields
description: Values computed at every point - gradient noise, its sums, cellular noise and their combinations - and fields written by authors in an ECMAScript subset or a shading language, compiled rather than interpreted; and a fill painted from a field.
section: Drawing
order: 12
---

# Procedural fields

A **field** is a function from a point to a value: a number, or a colour. Fields describe textures that are computed
rather than stored - stone, wood, grain, clouds - at any resolution, from a few numbers. A field is written as a JSON
object, its **field description**; descriptions nest, so fields compose. A runtime evaluates a field over a grid of
points, for example the pixels of a layer's box (see [Field fills](#field-fills)).

This section defines the built-in fields exactly, so that every conforming runtime computes the same values, and
how authors add their own (see [Author fields](#author-fields)).

## Field descriptions

A field description is a JSON object with a member `field`, a string naming the field's type, and members giving its
parameters. Every field description MAY also have:

| Member | Type | Default | Meaning |
|---|---|---|---|
| `scale` | number, or array of 2 or 3 numbers | `1` | The point is divided by it, per axis, before the field is evaluated: a larger scale gives larger features |
| `offset` | array of 2 or 3 numbers | `[0, 0, 0]` | Added to the point after scaling |

A point is three numbers `[x, y, z]`; a field evaluated over a surface uses `z = 0` unless its use says otherwise.
Where a parameter takes a field, it MAY instead be a number, meaning a field with that value everywhere.

A description whose `field` names no type known to the runtime is an error; the runtime MUST NOT paint anything
from it and SHOULD report it.

## Value types

A field's value is a **number** or a **colour**. A colour is four numbers, red, green, blue and alpha, in the
`srgb-linear` colour space of [[CSS-COLOR-4](/spec/references#css-color-4)], alpha not premultiplied. Where a colour
is written in a description it is any CSS colour string, converted to `srgb-linear`. Where a number is used as a
colour it is grey: `[v, v, v, 1]`.

Arithmetic is IEEE 754 binary32 [[IEEE-754](/spec/references#ieee-754)]. Results of the built-in fields MUST be
within `1e-4` of the values the algorithms below give in binary64.

## Built-in fields

### Gradient noise

`{"field": "noise"}`: improved gradient noise [[PERLIN-2002](/spec/references#perlin-2002)] at the point, a number in
about `[-1, 1]`.

Let `P` be the permutation of 0..255 published with that paper, extended to 512 entries by `P[i + 256] = P[i]`. For a
point `(x, y, z)`: let `X, Y, Z` be the integer parts of `floor(x), floor(y), floor(z)` modulo 256, and `u, v, w` the
fractional parts `x - floor(x)` and so on. With `fade(t) = t³ (t (6t - 15) + 10)` and `grad(h, a, b, c)` the
paper's gradient function of the low four bits of `h`, the value is the trilinear interpolation, weighted by
`fade(u), fade(v), fade(w)`, of `grad(P[P[P[X + i] + Y + j] + Z + k], u - i, v - j, w - k)` over the cell's corners
`i, j, k ∈ {0, 1}`.

### Fractal sums

`{"field": "fbm", "octaves": 5, "lacunarity": 2, "gain": 0.5}` and `{"field": "turbulence", …}` with the same
parameters:

- `fbm(p) = Σ gainᵒ · noise(p · lacunarityᵒ)` for `o` from 0 to `octaves - 1`;
- `turbulence(p) = Σ gainᵒ · |noise(p · lacunarityᵒ)|`.

`octaves` is an integer from 1 to 16.

### Cellular noise

`{"field": "cellular", "return": "f1"}`: the distance from the point to the nearest of a set of feature points, one
in each unit cell [[WORLEY-1996](/spec/references#worley-1996)]. The feature point of the cell `(X, Y, Z)` (the
integer parts, modulo 256) is the cell's corner plus `(P[h] / 256, P[h + 1] / 256, P[h + 2] / 256)` with
`h = P[P[P[X] + Y] + Z]`. The 27 cells round the point's own are searched. `return` is `"f1"` (the nearest distance),
`"f2"` (the second nearest) or `"f2-f1"`.

### Operations

`{"field": <op>, …}` combines fields. Every operand named below is a field description or a number.

| `field` | Operands | Value |
|---|---|---|
| `add`, `sub`, `mul`, `div`, `min`, `max`, `pow` | `a`, `b` | the operation on `a` and `b` (per channel for colours) |
| `abs`, `sin`, `cos`, `sqrt`, `floor`, `fract` | `a` | the function of `a` |
| `mix` | `a`, `b`, `t` | `a + (b - a) · t` |
| `clamp` | `a`, `lo`, `hi` | `a` limited to `[lo, hi]` |
| `smoothstep` | `a`, `lo`, `hi` | the cubic Hermite step of `a` between `lo` and `hi` |
| `warp` | `of`, `by`, `amount` | `of` evaluated at `p + amount · (by(p), by(p + [5.2, 1.3, 0]), by(p + [1.7, 9.2, 0]))` |
| `ramp` | `of`, `stops` | the colour at `of`'s value along `stops`, an array of `[position, colour]` pairs in increasing position, interpolated linearly in `srgb-linear`; beyond the ends, the end colours |

Operands are evaluated at the operation's own point (after its `scale` and `offset`), except `warp`'s `of`, evaluated
at the displaced point.

### Example

A white marble, its grey veins following the peaks of a sine bent by turbulence:

```json
{ "field": "ramp",
  "of": { "field": "pow", "b": 8,
           "a": { "field": "mul", "a": 0.5,
                  "b": { "field": "add", "a": 1,
                         "b": { "field": "sin",
                                "a": { "field": "add", "a": { "field": "mul", "a": 7, "b": { "field": "code", "lang": "js", "source": "export default (p) => p.x" } },
                                       "b": { "field": "mul", "a": 5.5, "b": { "field": "turbulence", "octaves": 6 } } } } } } },
  "stops": [[0, "#dbdbd9"], [1, "#4d4f53"]],
  "scale": 60 }
```

## Author fields

`{"field": "code", "lang": …, "source": …, "params": {…}}` is a field written by the document's author. Its
`params` are values (numbers, arrays of numbers, colours) passed to it unchanged; a parameter MAY also be a field
description, passed as a function of a point.

Author fields are **compiled**, not interpreted: a runtime translates the source, once, to the code its processor
runs (for example a shader for a graphics processor, or native instructions), and evaluates that. A runtime MUST NOT
require authors to choose a processor. A runtime that cannot compile an author field for any processor it has MUST
report the field as unsupported rather than evaluate it more slowly by other means, unless the document's host
allows it.

### In ECMAScript

`"lang": "js"`: the source is an ECMAScript module [[ECMA-262](/spec/references#ecma-262)] whose default export is
a function of the point and the parameters, returning a number or a colour:

```js
export default (p, u) => {
  const t = turbulence(p.x / 60, p.y / 60, 0, 6)
  return mix(u.base, u.vein, Math.pow(0.5 + 0.5 * Math.sin(u.k * p.x / 60 + u.amp * t), 12))
}
```

The source MUST use only the **field subset** of ECMAScript:

- function declarations and arrow functions, defined at the module's top level; recursion is not allowed;
- `const` and `let` bindings of numbers and vectors; assignment, including compound assignment, to `let` bindings;
- number literals; the arithmetic, comparison, logical and conditional operators;
- `if` / `else`; `for` loops whose count is bounded by a number literal or a `const` of one; `break`, `continue` and
  `return`;
- the members `x`, `y`, `z`, `w` (and `r`, `g`, `b`, `a`) of vectors, and of the point;
- the functions and constants of `Math`, except `random`;
- the library: `vec2`, `vec3`, `vec4` (vector constructors; arithmetic on vectors goes through `add`, `sub`, `mul`,
  `div`, `dot`, `length`, `normalize`); `mix`, `clamp`, `smoothstep`, `fract`; and the built-in fields as functions
  of a point's coordinates: `noise(x, y, z)`, `fbm(x, y, z, octaves, lacunarity, gain)`,
  `turbulence(x, y, z, octaves, lacunarity, gain)`, `cellular(x, y, z)`; omitted arguments take the defaults above.

A value's type - number, or a vector of 2, 3 or 4 - is fixed where it is first bound and MUST NOT change. Source
outside the subset MUST be rejected when the document is processed, the error naming its line and column.

A source within the subset has, by construction, a meaning both as ECMAScript and as compiled code; a runtime MAY
run it as ECMAScript where its ECMAScript engine compiles to native code.

### In a shading language

`"lang": "glsl"`: the source is GLSL ES 3.00 [[GLSL-ES-3](/spec/references#glsl-es-3)] defining
`vec4 field(vec3 p)`; `"lang": "wgsl"`: WGSL [[WGSL](/spec/references#wgsl)] defining `fn field(p: vec3f) -> vec4f`.
The parameters are visible as a uniform block `u` with the members of `params` in their order, numbers as `float`
(`f32`), arrays of 2 to 4 numbers and colours as vectors. The library functions above are declared for it, in its
language's form. A source in one shading language MAY be translated by a runtime to another.

A field returning a vector of 4 is a colour; to return a number, return it as all four channels' red.

## Field fills

A `fill` effect (see [Effects](/spec/effects#effects)) MAY have a member `field`, a field description, instead of a
`color` or gradient. The fill paints each pixel of the shape with the field's value, as a colour, at the pixel's
centre in the shape's box: `x` and `y` in the component's units from the box's top left, `z = 0`. Its `opacity`
multiplies the colour's alpha.

```json
{ "shape": "rect", "frame": { "l": 0, "t": 0, "w": 240, "h": 160 }, "radius": 12,
  "effects": [{ "type": "fill", "field": { "field": "ramp", "of": { "field": "fbm", "scale": 40 },
                                           "stops": [[-0.6, "#18242c"], [0.6, "#8fb4c9"]] } }] }
```

A runtime MAY evaluate a field fill at a lower resolution and interpolate, provided that the result does not differ
from the full evaluation by more than one unit in eight bits per channel.

## Other uses *(non-normative)*

The same descriptions serve renderers that use this format's documents: a three-dimensional material's base colour,
roughness or height may be given as a field over its surface's texture coordinates, or over points in space.
