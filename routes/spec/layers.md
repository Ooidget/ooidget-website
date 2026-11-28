---
title: Layers
description: The drawing instructions of a widget, which are shapes, text, images, SVG, nested components and host-drawn boxes, and the properties they share.
section: Drawing
order: 10
---

# Layers

A widget's `layers` are drawn in array order, with the first at the back. Each layer is a JSON object. Its **kind** is
given by the first of these members it has, in this order: `kind` (an [extension's](/spec/extensions#names) layer kind, by its name), `use`, `slot`, `primitive`, `paint`, `image`,
`svg` / `svgExpr`, `shape` / `style` / `pathExpr`, `text` / `runs`. A layer that has none of them is unknown, and an
implementation skips it ([fallbacks](/spec/extensions#fallbacks)). In a frame, each layer that is drawn becomes an op
of the [draw list](/spec/draw-list#ops), with its computed properties resolved.

## Common properties

| Property | Type | Required | Description |
|---|---|---|---|
| `when` | Expression&lt;boolean&gt; | no | The layer is drawn only while this is true. If absent, the layer is always drawn. |
| `frame` | [Frame](#frames) | no | The layer's box, anchored to the instance's edges. |
| `box` | [number, number, number, number] | no | The layer's box, as fixed values. Ignored when `frame` is present. |
| `boxExpr` | Expression&lt;box&gt; | no | The layer's box, as a computed value. It takes precedence over `frame` and `box` when it yields a box. |
| `opacity` | number | no | The layer's opacity, from 0 to 1. Defaults to `1`. |
| `opacityExpr` | Expression&lt;number&gt; | no | The layer's computed opacity, clamped to 0..1. It takes precedence over `opacity`. |
| `rotate` | number or Expression&lt;number&gt; | no | The number of degrees the layer's outline is turned, clockwise, about the centre of its box. Only the outline turns. The light stays where it is, so the layer's shading, gradients and shadows fall as before. A layer that turns with a value, such as a knob's edge or its pointer, is therefore the same drawing at every value, turned. Defaults to `0`. |
| `clip` | boolean | no | If true, the layer is clipped to its box. |
| `region` | string | no | The name under which the layer's box is exposed as a [region](/spec/input#regions). |
| `blend` | string | no | How the layer is composited onto what is under it: a blend mode, as [Blending](#blending) defines. Defaults to `"normal"`. It may be computed (`blendExpr`). |
| `snap` | string | no | `"hairline"` puts a shape or SVG layer's strokes on the device's pixels, as [Pixel snap](#pixel-snap) defines. Defaults to `"none"`. |

A layer with none of `frame`, `box` or `boxExpr` covers the instance. Its box is `[0, 0, ui.w, ui.h]`.

## Computed properties

Any property of a layer, or of anything a layer contains (an effect, a gradient, a stop), may be computed. A member
named `nameExpr` whose value is an [expression](/spec/expressions) stands for the member `name` beside it: the
expression is evaluated each time the layer is drawn, and its result is used as the value of `name`, with `name`'s
type. When both are present, `nameExpr` takes precedence.

```json
{ "shape": "rect", "radius": 6, "effects": [
  { "type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'" },
  { "type": "stroke", "color": "#ffffff", "widthExpr": "ui.hover ? 2 : 1" }
] }
```

- A result of `undefined` leaves `name` as written, or absent. Any other result is used as that value written in the
  document would be.
- Computed values are written into the layer as authored, before a style it names is merged: an effect's position in
  `effects` is its position in the layer as written.
- The layer's `pathExpr`, `opacityExpr`, `boxExpr` and `svgExpr` are instances of this rule, with the precise
  behaviour their own sections give.
- `when`, a text layer's `text` and an input's `value` and `commit` are expressions themselves; they have no `Expr`
  form.

## Blending

A layer's `blend`, and a child entry's (see [Children](/spec/children#the-child-entry)), name a `<blend-mode>` of
Compositing and Blending Level 1 [[COMPOSITING-1](/spec/references#compositing-1)]: `normal`, `multiply`, `screen`,
`overlay`, `darken`, `lighten`, `color-dodge`, `color-burn`, `hard-light`, `soft-light`, `difference`, `exclusion`,
`hue`, `saturation`, `color` or `luminosity`; or `plus-lighter`, of Compositing and Blending Level 2. Any other value,
a computed one included, is `normal`.

```json
{ "shape": "circle", "box": [8, 8, 48, 48], "blend": "luminosity",
  "effects": [{ "type": "fill", "radial": { "cx": 0.35, "cy": 0.3, "rx": 0.8, "ry": 0.8, "stops": [[0, "#d0d0d0"], [1, "#3a3a3a"]] } }] }
{ "use": "knob", "isolate": false }
```

**What a blended layer blends with.** Its backdrop is everything painted before it inside its nearest isolated group:
the earlier layers of its instance and, through each instance that is not isolated, what that instance's parent painted
before it. An instance is an isolated group unless its entry says `"isolate": false`, so a component looks the same
wherever it is placed; a pass-through instance's blended layers blend with the panel it sits on. The root is always
isolated. An instance whose own `blend` is not `normal`, or that is drawn with an opacity below 1, is isolated whatever
its `isolate` says, because it is composited as one picture, as in CSS. An instance whose children are clipped
(`clip`) is, for those children, an isolated group too.

**The colour.** The mode's formula is applied to non-premultiplied colour components in the sRGB encoding (0..1), and
the result composited source-over with the layer's alpha, as Compositing and Blending Level 1 defines it
(`Cs' = (1 − αb) · Cs + αb · B(Cb, Cs)`). There is no linear-light blending. A runtime SHOULD compute each pixel in at
least single precision and round once; it uses the formulas of the current recommendation for `color-dodge` and
`color-burn` (`B(0, Cs) = 0`, `B(1, Cs) = 1`). The conformance tolerance is one level per channel, and two for
`difference` and `exclusion` of a source whose alpha is below 1, which a renderer working in 8-bit premultiplied
arithmetic rounds twice.

**Cost.** A blended layer, and an isolated instance with blending in it, are drawn as a group of their own and combined
with what is under them over the area they reach. A runtime MAY keep the picture of a static isolated instance, but
never puts a blended layer into a picture of its earlier layers alone.

*Informative.* A web runtime writes `mix-blend-mode` on the layer's element and `isolation: isolate` on an isolated
instance's group; a pass-through instance's group gets neither, nor the opacity, filter, mask or clip that would isolate
it. `feBlend` is not used: a filter cannot read what is under its element.

## Pixel snap

A shape or SVG layer with `"snap": "hairline"` draws its strokes crisply at any device pixel ratio. With `k` the device
pixels per unit where the layer is drawn (its zoom and the root's scale included):

- each stroke's width `w` becomes `max(1, round(w × k)) / k`: a whole number of device pixels, at least one;
- each straight horizontal or vertical stretch of a stroke's centre line is moved, by less than half a device pixel,
  so that it lies on the centre of a device pixel when that whole width is odd, and on the edge between two when it is
  even; a point where a horizontal and a vertical stretch meet takes both;
- a curve keeps its shape; its end, and the control point next to it, move with the straight stretch they join.

On a shape layer this applies to its `stroke` effects, and a snapped stroke is drawn as the area between its centre
line offset outward and inward by half its whole width, with mitred corners (bevelled past a mitre of 4), filled with
its paint: a right-angled corner is square, and the same area on every renderer, whatever its rules for joins or for
strokes one pixel thin. On an SVG layer it applies to each stroked element that no
`transform` reaches: a `rect`'s edges, a `line`'s ends, a `polyline`'s or `polygon`'s points and a `path`'s straight
stretches, with every `stroke-width` made whole; anything else in the fragment is drawn as written. Fills, shadows and
other effects are not moved. A turned shape layer is not snapped. The snapped geometry is computed again when the
device pixel ratio, or where the layer falls on the device's pixels, changes.

*Informative.* A runtime computes the snapped geometry itself and writes it as plain coordinates and widths, so that
every renderer draws the same coverage; `shape-rendering` is not used, as its result is not specified.

## Frames

A **frame** places a box relative to the instance's edges, with the meaning of CSS absolute positioning
[[CSS2](/spec/references#css2) §9.3]. The members `l`, `t`, `r` and `b` are the CSS `left`, `top`, `right` and
`bottom` offsets, and `w` and `h` are the `width` and `height`. Each is a number or an Expression&lt;number&gt;.

To compute a frame's box inside an area of width *W* and height *H*, run these steps:

<ol class="algo">
<li>Let <var>w</var> be the value of <code>w</code> if present, else <var>W</var>. Let <var>h</var> be the value of <code>h</code> if present, else <var>H</var>.</li>
<li>If <code>l</code> and <code>r</code> are both present, let <var>x</var> be <code>l</code> and set <var>w</var> to <var>W</var> − <code>l</code> − <code>r</code>. Otherwise, if <code>l</code> is present, let <var>x</var> be <code>l</code>; if <code>r</code> is present, let <var>x</var> be <var>W</var> − <code>r</code> − <var>w</var>; otherwise let <var>x</var> be (<var>W</var> − <var>w</var>) / 2.</li>
<li>Compute <var>y</var> and <var>h</var> from <code>t</code>, <code>b</code> and <var>H</var> in the same way.</li>
<li>Return [<var>x</var>, <var>y</var>, <var>w</var>, <var>h</var>].</li>
</ol>

## Shape

A shape is a primitive outline that its [effects](/spec/effects) paint.

| Property | Type | Required | Description |
|---|---|---|---|
| `shape` | string | yes | One of `"rect"`, `"ellipse"` or `"path"`. |
| `radius` | number or [number, number, number, number] | no | The corner radii of a rect, in the order top-left, top-right, bottom-right, bottom-left. Each is clamped to half the shorter side. A list of fewer than four repeats its last. |
| `corner` | string | no | How a rect's corners are cut: `"round"` (default), `"smooth"`, `"chamfer"` or `"notch"`. |
| `smoothing` | number 0..1 | no | For `"smooth"` corners: how far the curve runs along the sides and how square it is. Default 0.6. |
| `d` | string | for `path` | The SVG path data [[SVG2](/spec/references#svg2) §9.3], in the coordinates of the layer's box. |
| `pathExpr` | Expression&lt;string&gt; | no | The computed path data. Its presence implies `shape: "path"`. |
| `effects` | array of [Effect](/spec/effects) | no | The effects, painted in order. If absent, nothing is painted. |
| `style` | string | no | A [style](/spec/styles-tokens#styles) whose `radius` and `effects` come before the layer's own. Its presence implies `shape: "rect"`. |

**Corners.** Each corner of a rect with radius `r` is replaced, between the point `r` along one side from the corner and
the point `r` along the other, by:

- `"round"`: a quarter circle of radius `r`, centred `r` in from both sides;
- `"smooth"`: a quarter of the superellipse `|x / e|ⁿ + |y / e|ⁿ = 1` with `n = 2 + 3 × smoothing`, centred `e` in from
  both sides, where `e = r × (1 + smoothing)` clamped to half the shorter side, running from `e` along one side to `e`
  along the other; at `smoothing` 0 it is the round corner, and higher values give the continuous-curvature corners of
  icon grids;
- `"chamfer"`: a straight line;
- `"notch"`: a quarter circle of radius `r` centred on the corner itself, cut inward.

The corner is part of the outline, so every effect follows it. A runtime samples each curved corner at 16 equal steps
of its angle; the page writes the outline as a path, the window fills the same points.

## Text

| Property | Type | Required | Description |
|---|---|---|---|
| `text` | Expression&lt;string&gt; | yes | The text. A literal is quoted inside the expression, as in `"'Play'"`. |
| `size` | number | no | The font size in design units. Defaults to `12`. |
| `color` | Color | no | The text colour, a [CSS colour](/spec/effects#colour). Defaults to `#000000`. |
| `font` | string | no | A CSS `font-family` list [[CSS-FONTS](/spec/references#css-fonts)]. |
| `weight` | number | no | The CSS `font-weight`, from 1 to 1000. Defaults to `400`. |
| `align` | string | no | The horizontal alignment within the box, one of `"left"`, `"center"` or `"right"`. Defaults to `"left"`, and to `"center"` for a layer with `runs`. |
| `valign` | string | no | The vertical alignment, one of `"top"`, `"middle"` or `"bottom"`; `"center"` is read as `"middle"`. Defaults to `"middle"`, and to `"top"` for a layer that wraps. |
| `wrap` | boolean | no | If true, the text wraps to the width of the box. If absent, the text is a single line. |
| `runs` | array | no | Styled spans used instead of `text`. Each span is `{ "text": Expression<string>, ...text properties }`. |

The text's line box - the face's ascent and descent at the size, as CSS `line-height: normal` has it for one line - is
placed at the top of the box, in its middle or at its bottom, as `valign` says; a wrapped text's lines are placed so, as
one block. A layer with `runs` sets its spans on one line, centred across its box unless its `align` says otherwise.

Text is shaped and laid out as CSS would lay out the same string in the same font, size and weight
[[CSS-TEXT](/spec/references#css-text)]. A runtime MUST use the first available family of `font`, then the
host's default sans-serif face. A family is available when the component declares it among its
[fonts](/spec/document#fonts) or the platform has it.

## Image

| Property | Type | Required | Description |
|---|---|---|---|
| `image` | string | yes | An asset name, or `"$key"` for the name held by the view's member `key`. |
| `frames` | integer | no | The number of frames when the image is a **filmstrip**, a stack of frames of equal height from top to bottom. Defaults to `1`. |
| `frameBy` | string | no | The view member, a number in 0..1, that picks the frame. The frame drawn is `round(v × (frames − 1))`. |
| `fit` | string | no | The CSS `object-fit`, one of `"fill"` (the default), `"contain"` or `"cover"`. |

Assets are PNG, JPEG, WebP or SVG. A missing asset draws nothing.

## SVG

| Property | Type | Required | Description |
|---|---|---|---|
| `svg` | string | yes | An SVG fragment, which is the content of an `<svg>` element whose viewport is the layer's box. |
| `svgExpr` | Expression&lt;string&gt; | no | A computed fragment. It takes precedence over `svg`. |

The fragment MUST use only the [SVG subset](/spec/effects#svg-subset). It is drawn in a coordinate system whose
origin is the top-left corner of the box and whose unit is the design unit. The widget's `defs` are in scope.

## Use

A `use` layer draws another component inside the layer's box.

| Property | Type | Required | Description |
|---|---|---|---|
| `use` | string | yes | A component name, or `"$key"` for the name held by the view's member `key`. |
| `props` | object | no | Values placed over the used component's initial state. A string value `"$key"` stands for the view's member `key`. |

The used component is drawn at its design size, scaled uniformly to fit the box and centred in it, as with CSS
`object-fit: contain`. It is drawn in its initial state. Its interaction does not run and it takes no input. A
component that must respond to input is a [child](/spec/children), not a layer.

If the name does not resolve to a component, the layer is passed to the host as a [host draw](/spec/host#use).

## Host-drawn layers

| Kind | Property | Description |
|---|---|---|
| Slot | `slot`: string | A box whose contents and input the host owns, such as an editor's canvas, a video or a native view. `"$key"` names the slot with the name held by the view's member `key`. |
| Primitive | `primitive`: string | A drawing that the host performs from the layer and the view, for what layers cannot express. |
| Painter | `paint`: string | A named painter program. See [Painters](/spec/host#painters). |

The runtime passes the layer, its box and the view to the host. A host that does not know the name draws nothing.
