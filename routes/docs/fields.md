---
title: Procedural fields
description: Textures computed from a few numbers - noise, stone, wood, clouds - written as JSON or as code in JavaScript or a shading language, compiled to run on the GPU, natively and on the web. With live examples you can edit.
section: Drawing
order: 20
---

# Procedural fields

A **field** gives a value at every point: a number, or a colour. Noise, marble, wood grain, clouds and cells are all
fields. They are computed, not stored, so they look sharp at any size and cost a few lines instead of an image.

You describe a field in JSON. Small fields combine into bigger ones, and when the built-in ones are not enough you write
your own in JavaScript or in a shading language. Either way the field is **compiled**, not interpreted: it becomes a GPU
shader, which the graphics driver turns into the GPU's own code. Native runtimes and the web compile a field the same
way, so it looks the same everywhere.

The format is defined in the specification: [Procedural fields](/spec/fields).

## Try it

Every example on this page is live: edit the JSON or the code and the picture follows as you type. Move **z** to slide
through the field's third dimension. (They need a browser that can run them on the GPU.)

<iframe src="/demo/fields/playground.html?preset=marble" title="Field playground: marble" loading="lazy" style="width:100%;height:520px;border:0;border-radius:12px"></iframe>

## Built-in fields

| Field | What it gives |
|---|---|
| `noise` | Smooth gradient noise, about −1 to 1: Perlin's improved noise, with his own permutation, so every runtime gives the same values |
| `fbm` | Fractal noise: octaves of noise, each finer and fainter (`octaves`, `lacunarity`, `gain`) |
| `turbulence` | The same, of the noise's absolute value: billowy, with sharp creases |
| `cellular` | Distance to the nearest of scattered points (`return`: `f1`, `f2`, `f2-f1`): cells, stones, cracks |

Every field takes `scale` (bigger features) and `offset` (move it).

<iframe src="/demo/fields/playground.html?only=fbm" title="Fractal noise" loading="lazy" style="width:100%;height:360px;border:0;border-radius:12px"></iframe>

<iframe src="/demo/fields/playground.html?only=cellular" title="Cellular noise" loading="lazy" style="width:100%;height:360px;border:0;border-radius:12px"></iframe>

## Combining fields

Operations take fields (or plain numbers) as their operands: `add`, `sub`, `mul`, `div`, `min`, `max`, `pow`, `abs`,
`sin`, `cos`, `sqrt`, `floor`, `fract`, `mix`, `clamp`, `smoothstep`. Two more do most of the visual work:

- **`ramp`** turns a number into a colour, along `stops`: `[[position, colour], …]`.
- **`warp`** moves the point by another field before evaluating: noise bent by noise.

<iframe src="/demo/fields/playground.html?only=warp" title="Domain warping" loading="lazy" style="width:100%;height:380px;border:0;border-radius:12px"></iframe>

## Your own fields, in JavaScript

`{"field": "code", "lang": "js", "source": …, "params": {…}}`. The source exports a function of the point `p` and the
parameters `u`:

```js
export default (p, u) => {
  const t = turbulence(p.x / 80, p.y / 80, p.z, 6)
  return mix(u.base, u.vein, Math.pow(0.5 + 0.5 * Math.sin(u.k * p.x / 80 + u.amp * t), 14))
}
```

It is ordinary JavaScript, from a subset that has a meaning on a GPU: numbers and vectors (`vec2`, `vec3`, `vec4`),
arithmetic, `if`, `for` loops with a fixed count, helper functions, `Math`, and the library - `noise`, `fbm`,
`turbulence`, `cellular`, `mix`, `clamp`, `smoothstep`, `fract`, `dot`, `length`, `normalize`, and `add`, `sub`, `mul`,
`div` for vectors. A value keeps the type it starts with. Anything else - an object, a string, an array, recursion,
`Math.random` - is reported where it is, with its line and column, when the field is compiled; it never silently runs
slower. The parameters (`params`) are numbers, 2 to 4 numbers, or colours.

<iframe src="/demo/fields/playground.html?only=wood" title="Walnut, in JavaScript" loading="lazy" style="width:100%;height:520px;border:0;border-radius:12px"></iframe>

## In a shading language

If you think in shaders, write the field in WGSL (on the web) or GLSL (natively): a function `field` of the point,
returning a colour, the parameters as `u.name` and the library already declared.

<iframe src="/demo/fields/playground.html?only=wgsl" title="A field in WGSL" loading="lazy" style="width:100%;height:440px;border:0;border-radius:12px"></iframe>

## In a component

A `fill` effect can take a field instead of a colour; `x` and `y` are the component's units from its box's top left:

```json
{ "shape": "rect", "frame": { "l": 0, "t": 0, "w": 240, "h": 160 }, "radius": 12,
  "effects": [{ "type": "fill", "field": { "field": "ramp", "of": { "field": "fbm", "scale": 40 },
                                           "stops": [[-0.6, "#18242c"], [0.6, "#8fb4c9"]] } }] }
```

## From C++

A native runtime evaluates fields on the CPU (the reference) or compiled for the GPU:

```cpp
#include "Fields.h"
#include "FieldShader.h"
using namespace ooidget;

const auto description = nlohmann::json::parse(text);
// on the CPU: the reference
const auto field = fields::Registry::standard().make(description);
const auto rgba = fields::raster(*field, 512, 512, 0, 0, 1);
// for the GPU: compiled once to a shader (GLSL), which the application runs with its own graphics
const fields::Shader s = fields::compileShader(description);
```

### Adding your own field types

The registry finds a type by name; add your own and use it in any description:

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

A type added in C++ runs on the CPU. For the GPU, write it as a `code` field: it compiles everywhere.
