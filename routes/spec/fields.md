---
title: Procedural fields
description: Resolution-independent procedural textures—gradient noise, fractal sums, cellular noise, combinators, and compiled JS/GLSL/WGSL fields—used in fills and shaders.
section: Drawing
order: 12
---

# Procedural fields

A **field** is a pure function mapping a 3D point to a scalar number or a color. Fields express procedural textures—such
as stone, wood, grain, or clouds—at any resolution using compact JSON rather than bitmap assets. A **field description**
is a JSON object that can nest arbitrarily to compose complex patterns. Runtimes evaluate fields across sample grids,
such as the pixels of a layer's box (see [Field fills](#field-fills)).

This chapter defines the built-in field primitives mathematically so all conforming runtimes produce matching output,
and specifies how authors write custom compiled fields (see [Author fields](#author-fields)).

## Field descriptions

Every field description is a JSON object with a `field` string naming the field type and type-specific parameters, plus
two optional transform properties supported on all fields:

| Member | Type | Default | Description |
|---|---|---|---|
| `scale` | number, or array of 2–3 numbers | `1` | Divides the sample point per axis before evaluation (larger values produce larger features). |
| `offset` | array of 2–3 numbers | `[0, 0, 0]` | Added to the sample point after scaling. |

Sample points are 3D coordinates `[x, y, z]`; 2D surface evaluations use `z = 0` unless stated otherwise. Wherever a
parameter accepts a field description, a plain number MAY be supplied as a constant field.

An unknown `field` type is an error: the runtime MUST NOT paint anything from it and SHOULD report a diagnostic.

## Value types

A field evaluates to either a **number** or a **color**. Colors are unpremultiplied 4-channel `[r, g, b, a]` tuples in
linear sRGB (`srgb-linear` in [[CSS-COLOR-4](/spec/references#css-color-4)]). CSS color strings in field descriptions
are converted to `srgb-linear` on load. Where a number *v* is promoted to a color, it becomes grayscale `[v, v, v, 1]`.

Field arithmetic uses IEEE 754 `binary32` single precision [[IEEE-754](/spec/references#ieee-754)]. Built-in fields
MUST match the reference `binary64` algorithms below within `1e-4`.

## Built-in fields

### Gradient noise

`{"field": "noise"}` computes Ken Perlin's improved gradient noise [[PERLIN-2002](/spec/references#perlin-2002)],
returning a scalar roughly in `[-1, 1]`.

Let `P` be the standard 256-entry permutation table from Perlin (2002), doubled to 512 entries via `P[i + 256] = P[i]`.
For point `(x, y, z)`, let `(X, Y, Z) = (floor(x), floor(y), floor(z)) mod 256` and `(u, v, w) = (x − floor(x),
y − floor(y), z − floor(z))`. Using `fade(t) = t³(t(6t − 15) + 10)` and Perlin's 4-bit `grad(h, a, b, c)`, return the
trilinear interpolation—weighted by `fade(u)`, `fade(v)`, `fade(w)`—of
`grad(P[P[P[X + i] + Y + j] + Z + k], u − i, v − j, w − k)` over the 8 unit cube corners `i, j, k ∈ {0, 1}`.

### Fractal sums

`{"field": "fbm", "octaves": 5, "lacunarity": 2, "gain": 0.5}` and `{"field": "turbulence", …}` accept the same
parameters (`octaves` is an integer in `1..16`):

- `fbm(p) = Σ gainᵒ · noise(p · lacunarityᵒ)` for `o = 0 .. octaves − 1`
- `turbulence(p) = Σ gainᵒ · |noise(p · lacunarityᵒ)|` for `o = 0 .. octaves − 1`

### Cellular noise

`{"field": "cellular", "return": "f1"}` computes 3D Worley/Voronoi distance to scattered feature points, one per unit
cell [[WORLEY-1996](/spec/references#worley-1996)]. Cell `(X, Y, Z)` (integer coordinates modulo 256) places its feature
point at `(X, Y, Z) + (P[h] / 256, P[h + 1] / 256, P[h + 2] / 256)`, where `h = P[P[P[X] + Y] + Z]`. Search all 27
neighboring cells around the sample point. `return` selects `"f1"` (nearest distance), `"f2"` (second nearest), or
`"f2-f1"`.

### Operations

Combinator nodes (`{"field": <op>, …}`) take nested field descriptions or constant numbers as operands:

| `field` | Operands | Result |
|---|---|---|
| `add`, `sub`, `mul`, `div`, `min`, `max`, `pow` | `a`, `b` | Binary operation on `a` and `b` (applied per channel for colors). |
| `abs`, `sin`, `cos`, `sqrt`, `floor`, `fract` | `a` | Unary math function on `a`. |
| `mix` | `a`, `b`, `t` | Linear interpolation `a + (b − a) · t`. |
| `clamp` | `a`, `lo`, `hi` | `a` clamped to `[lo, hi]`. |
| `smoothstep` | `a`, `lo`, `hi` | Cubic Hermite interpolation of `a` between `lo` and `hi`. |
| `warp` | `of`, `by`, `amount` | Evaluates `of` at displaced point `p + amount · (by(p), by(p + [5.2, 1.3, 0]), by(p + [1.7, 9.2, 0]))`. |
| `ramp` | `of`, `stops` | Maps scalar `of` along ascending `[position, color]` stops via linear interpolation in `srgb-linear` (clamped at endpoints). |

All operands evaluate at the node's transformed point (after applying `scale` and `offset`), except `warp.of`, which
evaluates at the warped point.

### Example

White marble with gray veins formed by warping a sine wave with turbulence:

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

`{"field": "code", "lang": …, "source": …, "params": {…}}` defines a custom author-written field. Entries in `params`
pass constant numbers, 2–4 element numeric arrays, or CSS colors as uniforms; a parameter MAY also be a nested field
description passed as a callable function of a point.

Author fields MUST be **compiled** rather than interpreted per pixel: the runtime compiles the source once to its
target backend (such as a GPU shader or native machine code) and executes that compiled kernel. Runtimes MUST NOT force
authors to target a specific processor. If a runtime cannot compile an author field for any available backend, it MUST
report the field as unsupported rather than silently falling back to a slow interpreter, unless explicitly permitted by
the host.

### In ECMAScript

With `"lang": "js"`, `source` is an ECMAScript module [[ECMA-262](/spec/references#ecma-262)] whose default export
takes `(p, u)` (sample point and params) and returns a number or color:

```js
export default (p, u) => {
  const t = turbulence(p.x / 60, p.y / 60, 0, 6)
  return mix(u.base, u.vein, Math.pow(0.5 + 0.5 * Math.sin(u.k * p.x / 60 + u.amp * t), 12))
}
```

`source` MUST stay within the **field subset** of ECMAScript:

- Top-level function declarations and arrow functions only (no recursion).
- `const` and `let` variables holding numbers or vectors, plus simple and compound assignments to `let` bindings.
- Numeric literals and standard arithmetic, comparison, logical, and ternary operators.
- `if` / `else`, `for` loops with iteration counts bounded by a literal or `const` literal, `break`, `continue`, and
  `return`.
- Component accessors `x`, `y`, `z`, `w` (and `r`, `g`, `b`, `a`) on vectors and points.
- `Math` functions and constants except `Math.random`.
- Built-in library: `vec2`, `vec3`, `vec4` constructors; vector ops `add`, `sub`, `mul`, `div`, `dot`, `length`,
  `normalize`; `mix`, `clamp`, `smoothstep`, `fract`; and built-in fields `noise(x, y, z)`,
  `fbm(x, y, z, octaves, lacunarity, gain)`, `turbulence(x, y, z, octaves, lacunarity, gain)`, and
  `cellular(x, y, z)` (trailing arguments use the defaults above).

Every variable has a single static type (scalar or `vec2`/`vec3`/`vec4`) fixed at declaration and MUST NOT change type.
Code outside this subset MUST be rejected during document loading with an error naming the offending line and column.

Valid field-subset source is both legal ECMAScript and directly compilable to GPU shaders; runtimes MAY execute it on
a JIT-compiled JS engine where appropriate.

### In a shading language

- `"lang": "glsl"`: GLSL ES 3.00 [[GLSL-ES-3](/spec/references#glsl-es-3)] defining `vec4 field(vec3 p)`.
- `"lang": "wgsl"`: WGSL [[WGSL](/spec/references#wgsl)] defining `fn field(p: vec3f) -> vec4f`.

Parameters are exposed on a uniform struct `u` matching `params` in order (numbers as `float`/`f32`, 2–4 element arrays
and colors as vectors), with all built-in library helpers predeclared. Runtimes MAY cross-compile between shading
languages.

Returning a 4-component vector represents a color; to return a scalar, replicate it into the red channel (or all four
channels).

## Field fills

A `fill` effect (see [Effects](/spec/effects#effects)) MAY supply `field` instead of `color` or a gradient. Each pixel
inside the shape is painted with the field evaluated at the pixel center in local box coordinates (`x`, `y` in design
units from the top-left corner of the shape's box, `z = 0`), with alpha multiplied by the fill's `opacity`.

```json
{ "shape": "rect", "frame": { "l": 0, "t": 0, "w": 240, "h": 160 }, "radius": 12,
  "effects": [{ "type": "fill", "field": { "field": "ramp", "of": { "field": "fbm", "scale": 40 },
                                           "stops": [[-0.6, "#18242c"], [0.6, "#8fb4c9"]] } }] }
```

Runtimes MAY evaluate field fills at a lower resolution and interpolate, provided no channel differs from full-resolution
evaluation by more than 1 out of 255.

## Other uses *(non-normative)*

The same field format can drive non-2D renderers—for example, defining base color, roughness, or height maps across 3D
UV coordinates or world space.
