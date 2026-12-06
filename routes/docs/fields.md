---
title: Procedural fields
description: Resolution-independent textures (noise, stone, wood, clouds) defined in JSON, JavaScript, or WGSL/GLSL and compiled to GPU shaders on native and web. Includes interactive demos.
section: Drawing
order: 20
---

# Procedural fields

A **field** maps every point in space to a number or a color. Noise, marble, wood grain, clouds, and cellular patterns
are all procedural fields. Because they are computed rather than stored as bitmaps, they stay sharp at any zoom level
and take only a few lines of JSON instead of large image files.

You can build fields by composing built-in JSON nodes, or write custom ones in JavaScript or a shading language (WGSL /
GLSL). Either way, fields are **compiled** into GPU shaders rather than interpreted per pixel. Native and web runtimes
compile the same definition identically, producing matching visuals everywhere.

See [Procedural fields](/spec/fields) in the specification for the normative format.

## Interactive playground

Every example on this page is live—edit the JSON or code and watch the preview update in real time. Drag **z** to slice
through the field's third dimension. (Requires a browser with WebGPU support.)

<iframe src="/demo/fields/playground.html?preset=marble" title="Field playground: marble" loading="lazy" style="width:100%;height:520px;border:0;border-radius:12px"></iframe>

## Built-in fields

| Field | Output |
|---|---|
| `noise` | Smooth gradient noise (roughly −1 to 1) using Ken Perlin's improved noise and standard permutation table, so every runtime produces identical values. |
| `fbm` | Fractal Brownian motion: layered octaves of noise with configurable `octaves`, `lacunarity`, and `gain`. |
| `turbulence` | Fractal sum of `abs(noise)`, producing billowy patterns with sharp creases. |
| `cellular` | Worley/Voronoi distance to scattered feature points (`return`: `f1`, `f2`, or `f2-f1`) for cells, stone, and cracks. |

All built-in fields accept `scale` (feature size) and `offset` (translation).

<iframe src="/demo/fields/playground.html?only=fbm" title="Fractal noise" loading="lazy" style="width:100%;height:360px;border:0;border-radius:12px"></iframe>

<iframe src="/demo/fields/playground.html?only=cellular" title="Cellular noise" loading="lazy" style="width:100%;height:360px;border:0;border-radius:12px"></iframe>

## Combining fields

Standard math nodes accept nested fields or constant numbers as operands: `add`, `sub`, `mul`, `div`, `min`, `max`,
`pow`, `abs`, `sin`, `cos`, `sqrt`, `floor`, `fract`, `mix`, `clamp`, and `smoothstep`. Two additional nodes handle
most styling work:

- **`ramp`** maps a scalar field to a color gradient along `stops`: `[[position, color], …]`.
- **`warp`** displaces the sample coordinates using another field before evaluating—useful for swirling marble or smoke.

<iframe src="/demo/fields/playground.html?only=warp" title="Domain warping" loading="lazy" style="width:100%;height:380px;border:0;border-radius:12px"></iframe>

## Writing custom fields in JavaScript

Use `{"field": "code", "lang": "js", "source": …, "params": {…}}` to write a custom field in JavaScript. The module
exports a default function taking the sample point `p` and uniform parameters `u`:

```js
export default (p, u) => {
  const t = turbulence(p.x / 80, p.y / 80, p.z, 6)
  return mix(u.base, u.vein, Math.pow(0.5 + 0.5 * Math.sin(u.k * p.x / 80 + u.amp * t), 14))
}
```

Custom JS fields use a GPU-compilable subset of JavaScript: numbers, vectors (`vec2`, `vec3`, `vec4`), standard
arithmetic, `if` statements, bounded `for` loops, helper functions, `Math`, and the built-in library (`noise`, `fbm`,
`turbulence`, `cellular`, `mix`, `clamp`, `smoothstep`, `fract`, `dot`, `length`, `normalize`, plus vector `add`,
`sub`, `mul`, and `div`). Variables keep a fixed type once initialized. Unsupported constructs—such as objects, strings,
arrays, recursion, or `Math.random`—produce a compile error with line and column numbers instead of silently falling
back to a slow path. Uniforms in `params` can be numbers, 2–4 element vectors, or colors.

<iframe src="/demo/fields/playground.html?only=wood" title="Walnut, in JavaScript" loading="lazy" style="width:100%;height:520px;border:0;border-radius:12px"></iframe>

## Writing fields in WGSL or GLSL

If you prefer shader languages directly, write the field in WGSL (for web) or GLSL (for native). Define a `field`
function taking a point and returning a color; parameters are exposed on `u.name` and the noise/math helpers are
predeclared.

<iframe src="/demo/fields/playground.html?only=wgsl" title="A field in WGSL" loading="lazy" style="width:100%;height:440px;border:0;border-radius:12px"></iframe>

## Using a field in a component

Pass `field` instead of `color` on any `fill` effect. Coordinates `x` and `y` are measured in design units from the
top-left corner of the layer's box:

```json
{ "shape": "rect", "frame": { "l": 0, "t": 0, "w": 240, "h": 160 }, "radius": 12,
  "effects": [{ "type": "fill", "field": { "field": "ramp", "of": { "field": "fbm", "scale": 40 },
                                           "stops": [[-0.6, "#18242c"], [0.6, "#8fb4c9"]] } }] }
```

## Using fields from C++

Native runtimes can evaluate fields on the CPU (reference evaluator) or compile them to a GLSL shader for GPU
rendering:

```cpp
#include "Fields.h"
#include "FieldShader.h"
using namespace ooidget;

const auto description = nlohmann::json::parse(text);
// CPU reference evaluation
const auto field = fields::Registry::standard().make(description);
const auto rgba = fields::raster(*field, 512, 512, 0, 0, 1);
// Compile once to a GLSL shader for your application's GPU pipeline
const fields::Shader s = fields::compileShader(description);
```

### Registering custom C++ field types

You can register new named field types on a `fields::Registry` and reference them from JSON:

```cpp
fields::Registry r = fields::Registry::standard();
r.add("stripes", [](const nlohmann::json& d, const fields::Registry&) -> fields::FieldPtr {
    struct Stripes : fields::Field {
        double width;
        fields::Value at(const fields::Point& p) const override { return fields::Value::number(std::fmod(std::floor(p[0] / width), 2.0)); }
    };
    auto s = std::make_shared<Stripes>(); s->width = d.value("width", 1.0); return s;
});
auto f = r.make(nlohmann::json::parse(R"({ "field": "mix", "a": "#000", "b": "#fff", "t": { "field": "stripes", "width": 8 } })"));
```

Custom C++ field types evaluate on the CPU only. To run on the GPU across native and web, write a `code` field instead.
