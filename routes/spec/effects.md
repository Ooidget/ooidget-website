---
title: Effects and color
description: Painting shapes with fills, strokes, gradients, shadows, filters, and backdrops using CSS and SVG semantics, plus the allowed SVG subset.
section: Drawing
order: 11
---

# Effects and color

## Color

A **Color** is a CSS `<color>` string [[CSS-COLOR-4](/spec/references#css-color-4)]. A runtime MUST accept hex notations
(`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`), `rgb()`, `rgba()`, `hsl()`, `hsla()`, CSS named colors, and `transparent`,
and SHOULD accept `oklch()`, `oklab()`, and `color(display-p3 …)`. Colors are composited in sRGB unless the runtime
targets a wide-gamut output.

Anywhere a document accepts a Color—such as an effect's `color`, gradient `stops` or `colors`, or text/span `color`—the
string `"$key"` reads property `key` from the instance's view (just like `image`, `use`, and `slot`). If that key is
absent from the view, the property is treated as omitted.

## Effects

A shape's `effects` array is painted in order from first to last. Each effect object specifies a `type`:

| `type` | CSS / SVG equivalent | Properties |
|---|---|---|
| `fill` | `background` | `color`, or a gradient (`linear`, `radial`, `conic`), or a procedural `field`; `opacity`, `grain` |
| `stroke` | `border` / SVG `stroke` | `color`, or `linear` / `radial` gradient; `width`, `position` (`"inside"`, `"center"`, or `"outside"`, default `"inside"`), `inset`, `dash` (array), `opacity` |
| `dropShadow` | `box-shadow` | `x`, `y`, `blur`, `spread`, `color`, `opacity`, `knockout` |
| `innerShadow` | `box-shadow: inset` | `x`, `y`, `blur`, `spread`, `color`, `opacity` |
| `outerGlow` | un-offset `box-shadow` | `blur`, `spread`, `color`, `opacity` |
| `innerGlow` | un-offset `box-shadow: inset` | `blur`, `spread`, `color`, `opacity` |
| `bevel` | dual `box-shadow: inset` | `style`, `size`, `soften`, `depth`, `angle`, `altitude`, `direction`, `highlight`, `shadow` |
| `blur` | `filter: blur()` | `radius`, `edge` |
| `adjust` | `filter: brightness() contrast() saturate() hue-rotate() invert() grayscale()` | `brightness`, `contrast`, `saturate`, `hueRotate`, `invert`, `grayscale` |
| `backdrop` | `backdrop-filter` | `blur`, `saturate`, `brightness`, `tint`, `refraction`, `source` |

Both `blur.radius` and shadow/glow `blur` equal twice the Gaussian standard deviation, matching CSS (for example,
`blur: 4` matches a CSS `box-shadow` blur of `4px`). Effects with unrecognized `type` values are skipped.

### Filters on the layer

`blur` and `adjust` filter the combined output of all preceding effects on the same layer; subsequent effects paint
unfiltered on top. `blur` applies a Gaussian blur with standard deviation `radius / 2`
[[FILTER-EFFECTS-1](/spec/references#filter-effects-1)]. Its `edge` mode is `"transparent"` (default, extending
transparent pixels beyond the shape so edges soften outward) or `"clamp"` (clipping the blurred result to the shape so
edges stay crisp without dark fringing). `adjust` applies the CSS filter functions in order—`brightness` (default `1`),
`contrast` (`1`), `saturate` (`1`), `hueRotate` (degrees, `0`), `invert` (0..1, `0`), and `grayscale` (0..1, `0`)—as a
single color matrix in sRGB-encoded space.

```json
{ "type": "adjust", "brightness": 1.1, "saturate": 1.2 }
{ "type": "blur", "radius": 6, "edge": "clamp" }
```

### Grain

A `fill` MAY include `grain` to overlay visible noise texture; a `fill` with only `grain` paints the noise alone:

| Member | Type | Default | Description |
|---|---|---|---|
| `amount` | number (0..1) | `0.05` | Opacity of the grain overlay. |
| `size` | number | `1` | Grain feature size in design units (base frequency = `1 / (2 × size)`). |
| `seed` | integer | `0` | Noise generator seed. |
| `mono` | boolean | `true` | Monochrome grayscale noise (`true`) or 3-channel RGB noise (`false`). |

Grain is generated using Filter Effects 1 `feTurbulence` with `type="fractalNoise"`, `numOctaves="2"`,
`stitchTiles="noStitch"`, and the base frequency and seed above, evaluated in layer design units so it scales cleanly
with zoom and produces identical output across runtimes. The red channel (or all three RGB channels when `mono` is
`false`) is composited at opacity `amount` over the fill inside the shape outline.

```json
{ "type": "fill", "color": "#2a2a30", "grain": { "amount": 0.06, "size": 1 } }
```

### Shadows and glows

A `dropShadow` expands the shape's outline outward by `spread` (or contracts it if negative), offsets it by `(x, y)`,
fills it with `color` at `opacity`, and applies a Gaussian blur of standard deviation `blur / 2`
[[FILTER-EFFECTS-1](/spec/references#filter-effects-1)]. An `innerShadow` takes the complement outside the outline
contracted inward by `spread` and offset by `(x, y)`, fills and blurs it the same way, and clips the result to the
shape—shading inner edges facing away from the offset.

When `dropShadow` sets `knockout: true`, the shadow renders only outside the shape outline so translucent fills do not
show their own shadow underneath; the default (`false`) paints behind the shape as well. A blur whose standard
deviation is below `0.25` design units produces no blur.

`outerGlow` is equivalent to `dropShadow` with `x = 0, y = 0`, and `innerGlow` is equivalent to `innerShadow` with
`x = 0, y = 0` (any supplied `x` or `y` is ignored), casting light evenly around the outline.

```json
{ "type": "outerGlow", "blur": 12, "spread": 2, "color": "#ff2a6d", "opacity": 0.8 }
{ "type": "innerGlow", "blur": 10, "spread": 1, "color": "#30a0c8", "opacity": 0.9 }
```

### Bevel and emboss

A `bevel` shades a shape's edge as if raised or recessed under a directional light source, defined directly in terms of
shadow effects:

| Member | Type | Default | Description |
|---|---|---|---|
| `style` | string | `"inner"` | `"inner"` (inside outline), `"outer"` (outside outline), `"emboss"` (both at half `size`), or `"pillow"` (inner raised, outer recessed). |
| `size` | number | `4` | Width of the beveled edge in design units. |
| `soften` | number | `0` | Additional blur in design units. |
| `depth` | number (0..10) | `1` | Multiplier on highlight and shadow opacities (clamped to `1`). |
| `angle` | number | `120` | Light direction in CSS degrees (`0` = top, increasing clockwise). |
| `altitude` | number (0..90) | `30` | Light elevation angle in degrees (`90` = directly overhead, producing no bevel). |
| `direction` | string | `"up"` | `"up"` (raised) or `"down"` (recessed, swapping highlight and shadow). |
| `highlight` | object | `{ "color": "#ffffff", "opacity": 0.35 }` | Highlight `color` and `opacity`. |
| `shadow` | object | `{ "color": "#000000", "opacity": 0.45 }` | Shadow `color` and `opacity`. |

Let `d = size × cos(altitude)` and `(lx, ly) = d × (sin angle, −cos angle)` be the offset toward the light. Let `H` and
`S` be the highlight and shadow (swapped when `direction` is `"down"`), each with opacity `min(1, opacity × depth)`.
With `b = size + soften`:

- `"inner"`: two `innerShadow` passes—`H` at `(−lx, −ly)` followed by `S` at `(lx, ly)`—each with `blur: b`, `spread: 0`.
- `"outer"`: two knocked-out `dropShadow` passes painted strictly outside the outline—`H` at `(lx, ly)` followed by `S`
  at `(−lx, −ly)`—with `blur: b`.
- `"emboss"`: `"inner"` followed by `"outer"`, each using `size / 2`.
- `"pillow"`: `"inner"` followed by `"outer"` with `H` and `S` swapped.

```json
{ "type": "bevel", "style": "inner", "size": 4, "soften": 1, "angle": 120, "altitude": 30,
  "highlight": { "color": "#ffffff", "opacity": 0.35 }, "shadow": { "color": "#000000", "opacity": 0.45 } }
```

Because lighting stays fixed in root coordinates (see below), a rotating beveled knob keeps its lit edge aligned with
the global light source.

### Backdrop and glass

A `backdrop` effect filters whatever was painted behind the layer inside its shape outline—used for frosted or tinted
glass surfaces.

| Member | Type | Default | Description |
|---|---|---|---|
| `blur` | number | `0` | Twice the Gaussian blur standard deviation applied to the backdrop. |
| `saturate` | number | `1` | Backdrop saturation factor (CSS `saturate()`). |
| `brightness` | number | `1` | Backdrop brightness factor (CSS `brightness()`). |
| `tint` | object | none | Optional `{ color, opacity }` tint composited over the filtered backdrop. |
| `refraction` | object | none | `{ amount, width }` in design units: displaces the backdrop inward near the rim by `amount × (1 − t)²` where `t = distanceFromOutline / width`. |
| `source` | string | `"scene"` | `"scene"` (default) or `"page"` (see below). |

**Scene backdrops.** With `source: "scene"`, the backdrop consists of everything painted earlier in the same root
instance (prior layers, ancestor layers/children, and the host background) within the shape outline. `backdrop` always
paints first among a layer's effects regardless of its position in `effects`. Filtering runs in order: Gaussian blur
(sampling up to three standard deviations around the outline, transparent outside the root bounds), combined
saturation and brightness in sRGB-encoded space (`color-interpolation-filters="sRGB"`), refraction displacement, and
finally tint [[FILTER-EFFECTS-1](/spec/references#filter-effects-1)]. Nested backdrops sample the outer backdrop
unfiltered. Glass surfaces are composed from standard effects—for example, a `backdrop`, a subtle `fill`, an inner
gradient `stroke`, and an `innerGlow`.

*Informative.* Web runtimes reproduce scene backdrops by re-referencing earlier overlapping elements inside the layer's
clip via SVG `<use>` under an SVG filter (`feGaussianBlur`, `feColorMatrix type="saturate"`, `feComponentTransfer`,
`feDisplacementMap`, and `feFlood` + `feComposite`). Because this does not rely on `BackgroundImage` filter input, it
works across all SVG renderers and static exports. Native runtimes filter a snapshot of the framebuffer region behind
the outline using the same pipeline.

**Page backdrops (`source: "page"`).** In HTML-embedded runtimes, `source: "page"` MAY filter arbitrary page content
behind the component via CSS `backdrop-filter: blur() saturate() brightness()`
[[FILTER-EFFECTS-2](/spec/references#filter-effects-2)]. In this mode `refraction` is ignored. Native runtimes treat
`"page"` identically to `"scene"`.

*Informative.* SVG-based web runtimes currently fall back to `"scene"` for `"page"`, since CSS `backdrop-filter`
requires an HTML element backdrop.

**Scope and cost.** Backdrops only observe content drawn by the runtime (or the host web page for `"page"`); native
windows do not sample the OS desktop behind them. Each `backdrop` triggers a filter pass over its bounds whenever
underlying layers change. Physical optical effects such as chromatic dispersion, diffraction, caustics, and offscreen
reflections are out of scope.

### Light on a turned layer

Rotating a layer via `rotate` rotates only its outline while keeping scene lighting fixed in screen (root) coordinates:

- Shadow `(x, y)` offsets remain in screen coordinates, so a downward shadow stays underneath a shape as it rotates.
- Linear gradient `angle` and radial gradient center/radii are defined in the unrotated box and counter-rotated by the
  layer's angle around the box center, keeping highlights stationary on screen as the shape turns underneath.

For example, a rotating knob with a top-left highlight keeps that highlight at the top-left at every angle. Web
runtimes apply the inverse rotation via `gradientTransform` and counter-rotate shadow offsets inside the rotated group
[[SVG2](/spec/references#svg2)].

### Strokes

A `stroke`'s centerline offsets the shape outline by `width / 2` inward (`"inside"`), outward (`"outside"`), or zero
(`"center"`), then shifts inward by `inset` design units (default `0`; negative values shift outward). Nested borders
can be stacked with `inset`—for instance, `{ "width": 1, "position": "inside" }` paired with
`{ "width": 1, "position": "inside", "inset": 1 }`. Runtimes compute the offset outline explicitly rather than relying
on renderer-specific stroke alignment so web and native render identical centerlines. Closed paths use round joins
(`stroke-linejoin="round"`). Strokes MAY use a `linear` or `radial` gradient instead of a solid `color`, mapped across
the shape's box like a fill so a top-lit ring stays lighter at the top and darker at the bottom at any stroke width.

```json
{ "type": "stroke", "width": 4, "position": "inside", "linear": { "angle": 180, "stops": [[0, "#ffffff"], [1, "#ffffff", 0]] } }
```

### Gradients

`linear`, `radial`, and `conic` gradients mirror their CSS counterparts
[[CSS-IMAGES-3](/spec/references#css-images-3)]:

| Gradient | Properties |
|---|---|
| `linear` | `angle` (CSS degrees: `0` points upward, increasing clockwise), `stops` |
| `radial` | `cx`, `cy` (0..1 box coordinates), `rx`, `ry` (0..1 box fractions), `stops` |
| `conic` | `cx`, `cy` (0..1 box coordinates), `from` (starting angle in degrees), `stops` |

`stops` is an array of `[offset, Color]` or `[offset, Color, alpha]` tuples with offsets from `0` to `1` in ascending
order.

A `conic` gradient samples its stops by clockwise angle from the top around `(cx, cy)` minus `from`, expressed as a
fraction of a full turn—matching CSS `conic-gradient()` [[CSS-IMAGES-4](/spec/references#css-images-4)]. Runtimes
rasterize conic gradients directly onto device pixels (premultiplied, rounded or dithered at each pixel center and
clipped to the outline), keeping lighting fixed on rotated layers. `conic` gradients also accept `repeat` and `dither`.

`linear` and `radial` gradients MAY specify an integer `repeat` count (default `1`), compressing stops into the first
`1 / repeat` of the gradient span and tiling to the end like SVG `spreadMethod="repeat"`
[[SVG2](/spec/references#svg2)]. A color function (below) represents one period of a repeated gradient.

Instead of explicit `stops`, any gradient MAY provide a **color function** via `fn` and `colors`. `fn(u, s)` maps
gradient position `u` (0..1) and view `s` to a mix factor in `0..1` between the two colors in `colors`, which the
runtime samples into stops. `fn` may be an inline expression or a [code module](/spec/document#code-modules) reference.

```json
{ "type": "fill", "conic": { "colors": ["#3a4148", "#ffffff"], "fn": "0.5 + 0.5 * Math.cos(4 * Math.PI * u)" } }
{ "type": "fill", "radial": { "colors": ["$arcColor", "$arcColorEnd"], "fn": { "fn": "arcFade" } } }
```

### Dither

A `linear`, `radial`, or `conic` fill gradient MAY enable `dither` to eliminate 8-bit color banding across shallow
ramps (such as a vivid glow fading into a dark background). Passing `true` is shorthand for `{ "amplitude": 1 }`:

| Member | Type | Default | Description |
|---|---|---|---|
| `amplitude` | number | `1` | Peak noise amplitude in 8-bit levels (`1` eliminates banding; values above `2` appear visibly grainy). |
| `seed` | integer | `0` | Offsets the noise tile by `(seed × 13) mod 64` horizontally and `(seed × 29) mod 64` vertically so adjacent layers do not correlate. |

When omitted or `false`, no dithering is applied.

```json
{ "type": "fill", "linear": { "angle": 90, "stops": [[0, "#ff2a6d", 0], [1, "#ff2a6d", 1]], "dither": true } }
```

**Blue-noise tile.** `T` uses the 64 × 64 void-and-cluster blue-noise tile published in the conformance suite at
`conformance/data/dither-tile.json`. Each byte `b` at `(x, y)` yields uniform noise `U(x, y) = (b + 0.5) / 256` and
triangular PDF noise `T(x, y) = √(2U) − 1` for `U < 0.5` or `1 − √(2 − 2U)` otherwise. The tile wraps infinitely in
both axes and is indexed in **root device pixels** so noise stays stationary when a layer translates. Channels read at
distinct offsets plus the seed shift: R `(0, 0)`, G `(21, 37)`, B `(43, 11)`, and alpha `(32, 53)`.

**Per-pixel quantization.** For each covered device pixel `(px, py)`, let `c` be the premultiplied gradient color at
the pixel center (channels in 0..1) scaled by the effect's `opacity`:

- If earlier effects on the same layer establish a single opaque solid base color `u` (leading solid-color `fill`
  effects starting with an opaque fill, composited sequentially), composite `c` over `u` and dither each RGB channel
  `k`: `out_k = clamp(floor(255 × (c_k + u_k × (1 − c_a)) + A × T(px + o_k, py + o_k′) + 0.5), 0, 255)` with full
  opacity.
- Otherwise, dither alpha first:
  `α = clamp(floor(255 × c_a + A × T(px + o_a, py + o_a′) + 0.5), 0, 255)`,
  then dither each premultiplied RGB channel against `α` using uniform noise:
  `p_k = min(α, clamp(floor((c_k / c_a) × α + 0.5 + A × (U(px + o_k, py + o_k′) − 0.5)), 0, 255))`
  (or `0` when `c_a = 0`).

Here `A` is `amplitude` and `(o_k, o_k′)` is the channel's tile offset plus seed shift. Because each quantized pixel's
expected value equals the exact continuous ramp, banding disappears. For completely band-free gradients over a known
background, place the opaque base fill earlier in the same layer's `effects` so blending does not suffer intermediate
8-bit rounding.

**Conformance.** On the reference banding test (`#ff2a6d` fading from alpha 0 to 1 over 200 design units on top of a
`#121216` first fill in the same layer), the mean across columns of each column's mean error against the analytical
ramp MUST be at most `0.12` 8-bit levels per channel at any device pixel ratio. Rendering the document twice—or
translating a layer by an integer number of device pixels and back—MUST produce bit-identical pixels.

*Informative.* Web runtimes rasterize dithered and conic gradients into device-pixel-aligned inline `data:` PNGs inside
SVG `<image>` elements clipped to the shape outline, regenerating only when the gradient, position, or DPR changes
(SVG filters run on already-quantized 8-bit buffers and cannot eliminate banding, and SVG lacks native conic
gradients). Native runtimes run the identical pixel formula so web and native output match. On rotated layers, the
rasterized gradient image stays unrotated in screen space and is clipped by the rotated outline.

## SVG subset

SVG fragments in `svg`, `svgExpr`, and `defs` MUST use only this subset of SVG 2 [[SVG2](/spec/references#svg2)]:
`g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `text`, `tspan`, `defs`, `linearGradient`,
`radialGradient`, `stop`, `clipPath`, `mask`, `pattern`, `use` (internal document references only), and `filter` with
`feGaussianBlur`, `feOffset`, `feFlood`, `feComposite`, `feMerge`, `feColorMatrix`, and `feBlend`.

Fragments MUST NOT include `script`, `foreignObject`, `image` with external URLs, inline event handler attributes, or
external document references. Runtimes MUST strip or ignore disallowed elements and attributes.
