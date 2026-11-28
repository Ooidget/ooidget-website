---
title: Effects and colour
description: How shapes are painted with fills, strokes, gradients and shadows, defined in terms of CSS and SVG, and the SVG subset.
section: Drawing
order: 11
---

# Effects and colour

## Colour

A **Color** is a string with the syntax of a CSS `<color>` [[CSS-COLOR-4](/spec/references#css-color-4)]. A runtime
MUST accept hex notations (`#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`), `rgb()`, `rgba()`, `hsl()`, `hsla()`, the named
colours and `transparent`, and SHOULD accept `oklch()`, `oklab()` and `color(display-p3 …)`. Colours are composited
in sRGB unless the runtime's output is wide-gamut.

Wherever a document gives a Color - an effect's `color`, a gradient's stops and `colors`, a text's or a span's `color` -
the string `"$key"` stands for the view's member `key`, as it does for `image`, `use` and `slot`. When the view has no
such member, the property is as if absent.

## Effects

A shape's `effects` are painted in array order. Each effect is an object with a `type`, as follows:

| `type` | CSS or SVG equivalent | Properties |
|---|---|---|
| `fill` | `background` | `color`, or one of the gradients `linear`, `radial` or `conic`; `opacity` |
| `stroke` | `border` / SVG `stroke` | `color`, or the gradient `linear` or `radial`; `width`, `position` (`"inside"`, `"center"` or `"outside"`, default `"inside"`), `inset`, `dash` (array), `opacity` |
| `dropShadow` | `box-shadow` | `x`, `y`, `blur`, `spread`, `color`, `opacity`, `knockout` |
| `innerShadow` | `box-shadow: inset` | `x`, `y`, `blur`, `spread`, `color`, `opacity` |
| `outerGlow` | `box-shadow` with no offset | `blur`, `spread`, `color`, `opacity` |
| `innerGlow` | `box-shadow: inset` with no offset | `blur`, `spread`, `color`, `opacity` |
| `bevel` | two `box-shadow: inset` | `style`, `size`, `soften`, `depth`, `angle`, `altitude`, `direction`, `highlight`, `shadow` |
| `blur` | `filter: blur()` | `radius`, `edge` |
| `adjust` | `filter: brightness() contrast() saturate() hue-rotate() invert() grayscale()` | `brightness`, `contrast`, `saturate`, `hueRotate`, `invert`, `grayscale` |
| `backdrop` | `backdrop-filter` | `blur`, `saturate`, `brightness`, `tint`, `refraction`, `source` |

The `blur` effect's `radius` and the `blur` of a shadow or glow are twice the standard deviation, as in CSS. For
example, `blur: 4` equals a `box-shadow` blur of 4px. An effect with an unknown `type` is skipped.

### Filters on the layer

`blur` and `adjust` filter what the layer's effects before them have painted, as one image; the effects after them
paint over the result unfiltered. `blur` is a Gaussian blur of standard deviation `radius / 2`
[[FILTER-EFFECTS-1](/spec/references#filter-effects-1)]; its `edge` is `"transparent"` (default: transparent past the
painted pixels, so the edge softens outward) or `"clamp"` (the result clipped to the shape, so a blurred plate keeps its
edge and shows no dark fringe). `adjust` applies, in this order, the CSS filter functions of the same names with these
values (each default leaves the colour as it is): `brightness` (default 1), `contrast` (1), `saturate` (1), `hueRotate`
(degrees, 0), `invert` (0..1, 0), `grayscale` (0..1, 0), as one colour matrix on sRGB-encoded colour, as those functions
define them.

```json
{ "type": "adjust", "brightness": 1.1, "saturate": 1.2 }
{ "type": "blur", "radius": 6, "edge": "clamp" }
```

### Grain

A `fill` MAY carry `grain`, visible noise as a look; a fill with only `grain` paints the noise alone:

| Member | Type | Default | Meaning |
|---|---|---|---|
| `amount` | number 0..1 | `0.05` | The noise's opacity. |
| `size` | number | `1` | Its grain size in units: the noise's base frequency is `1 / (2 × size)`. |
| `seed` | integer | `0` | Which noise. |
| `mono` | boolean | `true` | Grey noise (true) or a colour noise of three channels. |

The noise is Filter Effects 1's `feTurbulence` with `type="fractalNoise"`, `numOctaves="2"`, `stitchTiles="noStitch"`,
the base frequency and seed above, evaluated in the layer's units, so it scales with zoom and is the same in every
runtime: that filter primitive's algorithm is given in full by the specification. Its red channel (each of red, green
and blue, unless `mono`) is painted as grey (or colour) at `amount` over the fill, inside the outline.

```json
{ "type": "fill", "color": "#2a2a30", "grain": { "amount": 0.06, "size": 1 } }
```

### Shadows and glows

A `dropShadow` is the shape's outline grown outward by `spread` (shrunk when it is negative), moved by `x` and `y`,
filled with `color` at `opacity` and blurred by a Gaussian blur of standard deviation `blur / 2`
[[FILTER-EFFECTS-1](/spec/references#filter-effects-1)]. An `innerShadow` is the region outside the outline shrunk
inward by `spread` and moved by `x` and `y`, filled and blurred the same way, then clipped to the shape: it darkens (or
lights) the inside of the shape along the edges the offset faces away from.

A `dropShadow` with `knockout: true` is painted only outside the outline, so a translucent shape does not show its own
shadow through itself; the default, `false`, paints it under the shape too. A blur of standard deviation under 0.25
units is no blur.

An `outerGlow` is a `dropShadow` and an `innerGlow` an `innerShadow` with `x` and `y` both 0, whatever `x` and `y` they
are given: light spread evenly round the edge, outside the shape and inside it.

```json
{ "type": "outerGlow", "blur": 12, "spread": 2, "color": "#ff2a6d", "opacity": 0.8 }
{ "type": "innerGlow", "blur": 10, "spread": 1, "color": "#30a0c8", "opacity": 0.9 }
```

### Bevel and emboss

A `bevel` lights the shape's edge as if it were raised (or pressed in) under a distant light. It is defined as shadows
of the outline, so it is drawn as they are:

| Member | Type | Default | Meaning |
|---|---|---|---|
| `style` | string | `"inner"` | `"inner"` (the lit edge inside the outline), `"outer"` (outside it), `"emboss"` (both, each of half the `size`), `"pillow"` (inner raised, outer pressed in) |
| `size` | number | `4` | The width of the lit edge, in units. |
| `soften` | number | `0` | More blur, in units. |
| `depth` | number 0..10 | `1` | Multiplies both lights' opacity; the product is clamped to 1. |
| `angle` | number | `120` | The light's direction in degrees, in the CSS convention (0 from the top, clockwise). |
| `altitude` | number 0..90 | `30` | The light's height in degrees: 90 lights the shape evenly (no bevel). |
| `direction` | string | `"up"` | `"up"`, or `"down"`: the two lights swapped, a key pressed in. |
| `highlight` | object | `{ "color": "#ffffff", "opacity": 0.35 }` | The lit side's `color` and `opacity`. |
| `shadow` | object | `{ "color": "#000000", "opacity": 0.45 }` | The far side's `color` and `opacity`. |

Let `d = size × cos(altitude)` and `(lx, ly) = d × (sin angle, −cos angle)`, the offset towards the light. Let `H` be
the highlight and `S` the shadow, swapped when `direction` is `"down"`, each with its `opacity` times `depth`, at most 1.
Then, with `b = size + soften`:

- `"inner"` is two `innerShadow` effects, painted in this order: `H` at `x = −lx, y = −ly`, then `S` at `x = lx,
  y = ly`, each with `blur: b` and `spread: 0`. The edge facing the light is lit inside the shape, the far edge shaded.
- `"outer"` is two `dropShadow` effects painted only outside the outline: `H` at `x = lx, y = ly`, then `S` at
  `x = −lx, y = −ly`, the same blur. The ground beside the shape is lit on the light's side and shaded on the other.
- `"emboss"` is `"inner"` then `"outer"`, each with half the `size`.
- `"pillow"` is `"inner"`, then `"outer"` with `H` and `S` swapped.

```json
{ "type": "bevel", "style": "inner", "size": 4, "soften": 1, "angle": 120, "altitude": 30,
  "highlight": { "color": "#ffffff", "opacity": 0.35 }, "shadow": { "color": "#000000", "opacity": 0.45 } }
```

The light does not turn with the layer (below): a bevelled knob that turns keeps its lit edge towards the light.

### Backdrop and glass

A `backdrop` effect shows, inside the shape, what is painted below the layer, filtered: frosted or tinted glass.

| Member | Type | Default | Meaning |
|---|---|---|---|
| `blur` | number | `0` | Twice the standard deviation of a Gaussian blur of the backdrop, as `blur` elsewhere. |
| `saturate` | number | `1` | The backdrop's saturation, as CSS's `saturate()`. |
| `brightness` | number | `1` | The backdrop's brightness, as CSS's `brightness()`. |
| `tint` | object | none | A `color` and `opacity` laid over the filtered backdrop. |
| `refraction` | object | none | `amount` (units), `width` (units): the backdrop displaced towards the inside within `width` of the outline, by `amount × (1 − t)²` where `t` is the distance from the outline over `width` — a thick glass rim. |
| `source` | string | `"scene"` | `"scene"`, or `"page"` (below). |

**The backdrop.** With `source: "scene"`, the backdrop of a layer is what the runtime paints before it in the same root,
inside its outline: earlier layers of its instance, its ancestors' earlier layers and their earlier children, and the
host's background. The effect is painted first among the layer's effects, under the others, whatever its place in the
array. It is filtered in this order: blur (over the scene as painted round the outline, as far as three standard
deviations reach; transparent past the root's edges), then saturation and brightness as one colour matrix on
sRGB-encoded colour (`color-interpolation-filters="sRGB"`), then refraction, then tint [[FILTER-EFFECTS-1](/spec/references#filter-effects-1)]. A
backdrop inside a backdrop sees the outer glass unfiltered. Glass is a style, not a primitive: a `backdrop`, a `fill`
of a faint colour, an inside `stroke` with a gradient and an `innerGlow`, each its own effect.

*Informative.* A web runtime draws the scene's backdrop again inside the glass layer's clip: a `use` of each element
painted before it that reaches its bounds, under an SVG filter of `feGaussianBlur`, `feColorMatrix type="saturate"`,
`feComponentTransfer` (brightness as a linear slope), `feDisplacementMap` and `feFlood` with `feComposite` (the tint).
It needs no backdrop input from the engine, which current engines do not offer, so it works in any SVG renderer and in
an exported document. A native runtime filters a copy of what it has painted under the outline with the same steps.

**`source: "page"`.** In a runtime whose output is an element of an HTML page, the backdrop MAY instead be whatever the
page shows under the layer, the runtime's own drawing or not, through CSS's `backdrop-filter` with `blur()`,
`saturate()` and `brightness()` [[FILTER-EFFECTS-2](/spec/references#filter-effects-2)]. `refraction` is then ignored,
and a native runtime treats `"page"` as `"scene"`.

*Informative.* `source: "page"` is not yet implemented by the runtimes that draw the page as SVG elements: CSS's
`backdrop-filter` applies to an HTML element, so it waits for a runtime that places a glass layer as one. Until then
they treat it as `"scene"`.

**Limits.** A backdrop is only what the runtime itself paints (or, with `"page"`, what the page shows); a native window
cannot see the desktop or other applications under it. Glass costs a filter pass of its area whenever anything under it
changes. Dispersion, true diffraction, caustics and reflections of things not painted are outside these effects.

### Light on a turned layer

A layer turned by `rotate` turns its outline, and only its outline: its light stays where the screen has it. Every
lit member is read in the coordinates of the root, not of the turned layer:

- a shadow's `x` and `y` are an offset on the screen, so a shadow thrown down stays below the shape however it turns;
- a `linear` gradient's `angle`, and a `radial` gradient's centre and radii, are laid across the layer's box as the
  box would be unturned, then turned back by the layer's angle about the box's centre, so the gradient keeps its
  direction on the screen while the shape turns under it.

A knob drawn with a highlight at its top-left keeps the highlight at the top-left as it turns. A web runtime writes the
inverse turn as the gradient's `gradientTransform` and turns the shadow's offset by the inverse angle before it places
it inside the turned group [[SVG2](/spec/references#svg2)].

### Strokes

A `stroke`'s centre line is the outline offset by half its `width`: inward for `"inside"`, outward for `"outside"`,
not at all for `"center"`; then moved inward by `inset` units (default 0; a negative `inset` moves it outward). An
inner border is a stroke with an `inset`: a 1-unit highlight 1 unit inside a dark rim is two strokes,
`{ "width": 1, "position": "inside" }` and `{ "width": 1, "position": "inside", "inset": 1 }`. The outline is offset
by the runtime, not left to the renderer's stroking, so the page and the window stroke the same centre line. It is painted with round joins, as SVG's `stroke-linejoin="round"`, on a closed path. A stroke
MAY be painted with a `linear` or `radial` gradient in place of `color`: the gradient is laid across the shape's box, as
for a fill, and shows through the ring the stroke covers, so a ring lit from the top is light at its top and dark at its
bottom whatever its width.

```json
{ "type": "stroke", "width": 4, "position": "inside", "linear": { "angle": 180, "stops": [[0, "#ffffff"], [1, "#ffffff", 0]] } }
```

### Gradients

The `linear`, `radial` and `conic` members take the arguments of the CSS functions of the same names
[[CSS-IMAGES-3](/spec/references#css-images-3)], given as an object:

| Gradient | Properties |
|---|---|
| `linear` | `angle` (degrees, in the CSS convention where 0 points to the top and angles increase clockwise), `stops` |
| `radial` | `cx`, `cy` (0..1 of the box), `rx`, `ry` (0..1), `stops` |
| `conic` | `cx`, `cy`, `from` (degrees), `stops` |

The `stops` member is an array of `[offset, Color]` or `[offset, Color, alpha]` entries, with offsets from 0 to 1 in
increasing order.

A `conic` gradient's colour at a point is its stops sampled at the point's angle about (`cx`, `cy`), in degrees from the
top, clockwise, minus `from`, as a fraction of a turn: CSS's `conic-gradient()` [[CSS-IMAGES-4](/spec/references#css-images-4)].
A runtime computes its pixels, as it computes a dithered gradient's (below): each device pixel's colour at its centre,
premultiplied, rounded to the nearest level (or dithered, with `dither`), placed exactly on the device's pixels and
clipped to the outline. On a turned layer it stays on the screen, as every gradient does. A `conic` MAY carry `repeat`
and `dither` too.

A `linear` or `radial` gradient MAY carry `repeat`, a whole number of periods (default 1): its stops are laid over the
first `1 / repeat` of its length (of its radii, for a `radial`) and repeated to the end, as SVG's
`spreadMethod="repeat"` [[SVG2](/spec/references#svg2)]. `repeat: 4` on a `linear` from black to white gives four ramps,
each falling back to black where the next begins. A colour function (below) is one period of a repeated gradient.

Instead of `stops`, a gradient MAY give a **colour function**. It consists of `fn` and `colors`. The `fn` member is a
function of `u` (the position along the gradient, from 0 to 1) and `s` (the view) that returns a number from 0 to 1.
The `colors` member holds the two colours it mixes between. The runtime samples the function into stops. The `fn`
member is either inline JavaScript or a reference to an export of a [code module](/spec/document#code-modules).

Example:

```json
{ "type": "fill", "conic": { "colors": ["#3a4148", "#ffffff"], "fn": "0.5 + 0.5 * Math.cos(4 * Math.PI * u)" } }
{ "type": "fill", "radial": { "colors": ["$arcColor", "$arcColorEnd"], "fn": { "fn": "arcFade" } } }
```

### Dither

A `linear` or `radial` gradient of a `fill` MAY carry `dither`, which removes the bands an 8-bit gradient shows where a
channel changes by less than one level over several device pixels (a vivid colour fading over a dark base). It is
`true`, the same as `{ "amplitude": 1 }`, or an object:

| Member | Type | Default | Meaning |
|---|---|---|---|
| `amplitude` | number | `1` | The noise's peak, in 8-bit levels. 1 removes the bands; above 2 it reads as grain. |
| `seed` | integer | `0` | Shifts the noise tile by `(seed × 13) mod 64` across and `(seed × 29) mod 64` down, so that two layers' noise differs. |

Absent or `false`, the gradient is not dithered.

```json
{ "type": "fill", "linear": { "angle": 90, "stops": [[0, "#ff2a6d", 0], [1, "#ff2a6d", 1]], "dither": true } }
```

**The noise tile.** `T` is the 64 × 64 tile published with the conformance suite as `conformance/data/dither-tile.json`
(blue noise by the void-and-cluster method). Its byte `b` at column `x`, row `y` gives the uniform value
`U(x, y) = (b + 0.5) / 256` and the triangular value `T(x, y) = √(2U) − 1` when `U < 0.5`, else `1 − √(2 − 2U)`.
The tile repeats in both directions. It is indexed by **device pixels of the root**, not of the layer, so a layer that
moves keeps the noise of where it is and the noise never crawls. Each channel reads the tile at an offset: R at
`(0, 0)`, G at `(21, 37)`, B at `(43, 11)`, alpha at `(32, 53)`, each plus the seed's shift.

**The value.** For each device pixel `(px, py)` the dithered fill covers, let `c` be the gradient's colour at the pixel's
centre, premultiplied, its channels 0..1, as the gradient defines it, multiplied by the effect's `opacity`.

- If the effects painted before it in the same layer leave one opaque colour `u` (its first `fill` effects, each a
  plain colour, the first of them opaque, each later one composited over the earlier ones), the fill is composited over
  `u` and the result dithered, each channel `k` of R, G and B:
  `out_k = clamp(floor(255 × (c_k + u_k × (1 − c_a)) + A × T(px + o_k, py + o_k′) + 0.5), 0, 255)`, opaque.
- Otherwise its alpha is dithered first,
  `α = clamp(floor(255 × c_a + A × T(px + o_a, py + o_a′) + 0.5), 0, 255)`,
  then each premultiplied channel from that alpha, rounded by the uniform value:
  `p_k = min(α, clamp(floor((c_k / c_a) × α + 0.5 + A × (U(px + o_k, py + o_k′) − 0.5)), 0, 255))`,
  `0` where `c_a` is 0.

`A` is the amplitude and `o` the channel's offset with the seed's shift. Each value has the exact gradient as its mean,
which is what removes the bands. A fill composited over a colour its layer does not paint is exact in its own pixels,
but the renderer's 8-bit compositing of what lies under it rounds that share to whole levels, so a layer that needs no
bands at all puts its base colour in its own first fill.

**Conformance.** For the banding case (`#ff2a6d` from alpha 0 to 1 over 200 units on `#121216`, the base the layer's own
first fill), the mean over the gradient's columns of each column's mean error against the exact ramp MUST be at most
0.12 level in every channel, at any device pixel ratio. The same document rendered twice, and after a layer is moved by
a whole device pixel and back, MUST give identical pixels.

*Informative.* A web runtime renders a dithered gradient as an image it computes, its pixels exactly on the device's
(an SVG `image` with an in-document `data:` PNG, clipped to the layer's outline), not as an SVG gradient: filters run on
already rounded 8-bit buffers, so noise added by a filter hides bands without removing them. This and a conic
gradient, which SVG has no element for, are the effects whose web rendering is an image rather than SVG elements,
filters and CSS; it is derived from the description and made
again when the gradient, the layer's place or the device pixel ratio change. A native runtime places the same pixels
the same way, so the page and the window are identical. A turned layer's gradient stays on the screen as its light does,
so its image is made on the screen's pixels too and written outside the layer's turn, clipped by the outline as the
screen has it; the turn and its inverse are never composed over it. The SVG element itself is laid on whole device
pixels by the rendering engine wherever the page places it, so the image needs no fraction of a pixel added.

## SVG subset

SVG fragments in `svg` and `svgExpr` layers and in `defs` MUST use only these elements of SVG 2
[[SVG2](/spec/references#svg2)]: `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, `text`,
`tspan`, `defs`, `linearGradient`, `radialGradient`, `stop`, `clipPath`, `mask`, `pattern`, `use` (referring within
the document only), and `filter` with `feGaussianBlur`, `feOffset`, `feFlood`, `feComposite`, `feMerge`,
`feColorMatrix` and `feBlend`.

They MUST NOT contain `script`, `foreignObject`, `image` with an external reference, event attributes, or references
outside the document. A runtime MUST ignore any such element or attribute.
