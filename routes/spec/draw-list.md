---
title: Draw list
description: What a runtime gives a renderer for each frame, covering the ops, their units and order, compositing, host-drawn boxes, unknown ops and versions.
section: Runtimes
order: 41.5
---

# Draw list

The **draw list** is what a runtime gives a renderer for a frame: every drawing of the root instance, its children
and the components its layers use, resolved and in order. It is the contract between a runtime's core, which builds
the instance tree, lays it out and evaluates its layers ([Processing model](/spec/processing#producing-a-frame)), and
any renderer that turns the result into pixels. A runtime that hands its frames to a renderer, through an API or across
a process boundary, gives them in this form, as a JSON text [[RFC8259](/spec/references#rfc8259)]. A renderer needs
only the draw list, the host's assets and fonts and, for painters, the document's `painters`: everything a layer
computes has been computed.

*Informative.* The reference core gives the draw list from `oo_widget_frame` in its C API and from `list` in its
WebAssembly module. Its own renderers read the same structures before they are written as JSON.

## The draw list object

| Member | Type | Description |
|---|---|---|
| `spec` | string | The version of this specification whose draw list it is, as `"major.minor"` ([Versions](#versions)). |
| `rect` | [number, number, number, number] | Where the root is drawn in the area the frame was produced for, in the host's units, on whole device pixels; `[0, 0, 0, 0]` when nothing is drawn. |
| `zoom` | number | The host's units in one of the root's design units: the zoom the frame was produced at, or the scale its [fit](/spec/layout#adapting-to-the-container) gives. |
| `ops` | array of [ops](#ops) | The root instance's ops, in the root's design units, in the order they are drawn. |
| `animating` | boolean | Whether anything is still moving: a [motion](/spec/motion) on its way, or a part fading in or out. When it is true, the host SHOULD request another frame. |
| `skipped` | array | Reserved. This version defines no entries, and a runtime gives it empty. A renderer MUST ignore it. |

A runtime MAY append to `ops`, after the root's own, a [group](#group) for each instance it draws over everything
else, in the root's units.

*Informative.* The reference core gives such a group for each child whose entry has `"overlay": true`, such as a menu
or a popover, and none for it among its parent's ops.

## Coordinates and units

Every op has a `rect`, `[x, y, w, h]`, in the **design units** of the instance whose ops contain it, relative to that
instance's top-left corner. The root's ops are in the root's design units. A [group](#group)'s `rect` is in the units
of the ops that contain it, and its `scale` is the number of those units in one of its own: its ops are drawn
translated to the corner of its `rect` and scaled by `scale`. Sizes inside an op, such as a text's `size`, an effect's
`width` or `blur`, or a fragment's coordinates, are in the same design units. The draw list is the same at every zoom
and device pixel ratio, except where the device's pixels move a box.

The root's box is the draw list's `rect`, and its scale its `zoom`: the renderer draws the root's ops translated to the
corner of `rect` and scaled by `zoom`. Given a zoom (host units per design unit), the root is drawn at that zoom, centred
in the area, with its top-left corner on a whole device pixel. Otherwise it is scaled to the area by its
[fit](/spec/layout#adapting-to-the-container).

A host that previews a component ([Adapting to the container](/spec/layout#adapting-to-the-container)) has it drawn
at 0.9 of its contain fit; the draw list's `rect` and `zoom` say where it went.

*Informative.* The reference core previews so any root shown with no zoom whose host has not asked it to fill its area
(the native host's `fillArea`), and a root that declares none of the members by which it adapts even when it has; a
page's element fits every root.

**Device pixels.** Each instance is drawn on the device's pixels: each edge of its box, in device pixels, is rounded
to the nearest whole pixel, a half rounding up. A group's `rect` is that rounded box, and a layer that covers the
instance covers the rounded box. Layers inside an instance are not rounded.

Numbers are JSON numbers. A runtime MAY compute them in single precision; the
[conformance suite](/spec/conformance#tests) compares them within 10⁻⁴.

## Order and grouping

Ops are drawn in array order, the first at the back. An instance's ops are:

1. the ops of its layers whose `when` holds, in the order of its `layers`;
2. then a group for each of its children that is shown, in the order they are drawn
   ([`zIndex`](/spec/document#the-widget-object), then the order of `children`, each repetition of an `each` child in
   the order of its items).

A layer gives one op, except that it gives none when it is not drawn: its `when` is false, its kind is unknown and it
has no `fallback` ([Fallbacks](/spec/extensions#fallbacks)), or it is a host-drawn layer with no name (a slot whose
`"$key"` names no string, a painter the document does not define). A [`use`](/spec/layers#use) layer that names a
component, and a layer of an [extension's kind](/spec/extensions#names) that is drawn, give a group. Groups nest to
any depth.

While a menu the runtime draws - its [context menu](/spec/layers#context-menu) over selected text, or a
[part's](/spec/interaction#part-menus) - is open, it is the last of the groups
drawn over everything else, after the root's own ops: a group whose `path` is `"#menu"`, its `rect` the menu's box, its
ops shape and text ops.

## Compositing

**Opacity.** An op's `opacity`, 0 to 1, is its layer's ([Common properties](/spec/layers#common-properties)), an
`opacityExpr`'s result included, clamped to 0..1. A group's `opacity` is the instance's own, below 1 while it
[collapses](/spec/layout#items); a group a layer draws has the layer's. The group is then drawn as one picture at that
opacity, as CSS `opacity` draws an element [[CSS-COLOR-4](/spec/references#css-color-4)].

**Blending.** Every op a layer gives whose [blend mode](/spec/layers#blending) is not `normal` carries it as `blend`:
a shape's, a text's, an image's, an SVG's, a host's, and the group of a `use` layer or of an extension's kind. An op
without `blend` is drawn source-over. A group always carries its `blend`: its instance's, or the layer's for a group a
layer draws. A group whose `blend` is not
`normal` or whose `opacity` is below 1 is composited as one picture. A group whose `isolated` is true is an isolated
group: what blends inside it blends with what it drew itself. When `isolated` is false, the group's ops are drawn onto
what is under it, so that what blends inside it reaches through it. A runtime MAY give `false` for an isolated instance
when nothing inside it blends, since the two are then the same; a renderer draws either the same. The root's ops are an
isolated group.

**Clipping.** A group whose `clip` is true clips its ops, its nested groups included, to its `rect`, and is isolated
for its nested groups ([Blending](/spec/layers#blending)): what blends in them does not reach past it,
whatever its own `isolated`. A text or runs op
whose `clip` is true is clipped to its own `rect`.

## Ops

Each op is an object whose `op` member names its kind:

| `op` | Drawn from |
|---|---|
| [`shape`](#shape) | a [shape](/spec/layers#shape) layer, with its effects |
| [`text`](#text) | a [text](/spec/layers#text) layer |
| [`runs`](#runs) | a text layer with `runs` |
| [`image`](#image) | an [image](/spec/layers#image) layer |
| [`svg`](#svg) | an [SVG](/spec/layers#svg) layer, given or computed |
| [`group`](#group) | a child instance, a `use` layer naming a component, or a layer of an extension's kind |
| [`host`](#host) | a [host-drawn](/spec/layers#host-drawn-layers) layer, or a `use` layer naming no component |

Every op has `op` and `rect`. A layer op MAY also have `blend`.

### shape

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The layer's box. |
| `shape` | string | `"rect"`, `"ellipse"` or `"path"`. |
| `radius` | number or array | A rect's corner radii, as the layer gives them, a style's included. `0` when it has none. |
| `corner` | string | How a rect's corners are cut ([Corners](/spec/layers#shape)): `"round"`, `"smooth"`, `"chamfer"` or `"notch"`; `"round"` when the layer gives none or another value. |
| `smoothing` | number | For `"smooth"` corners, the layer's `smoothing` clamped to 0..1; `0.6` when it gives none. |
| `d` | string | For a path: its data, in the coordinates of the layer's box, a `pathExpr`'s result included. |
| `rotate` | number | The degrees the outline is turned, clockwise, about the centre of `rect`. Absent when it is not turned. As on the layer, only the outline turns. |
| `clip` | [number, number, number, number] | The box the shape and its effects are clipped to: the layer's box when its `clip` is true. Absent when it is not clipped. |
| `snap` | string | `"hairline"` when its strokes are put on the device's pixels ([Pixel snap](/spec/layers#pixel-snap)); absent otherwise, as for a turned shape. |
| `effects` | array | The layer's [effects](/spec/effects), as drawn: a [style](/spec/styles-tokens#styles)'s first, then the layer's own; computed members written in; colours given as `"$key"` replaced by the view's member; token references resolved. |
| `opacity` | number | The layer's opacity, computed when it has `opacityExpr`. |

*Informative.* The reference core also takes a `clip` that is a box, `[x, y, w, h]` in the instance's units, and clips
the shape to it; the op's `clip` is then that box.

The renderer paints the effects in order, as [Effects and colour](/spec/effects) defines them, and skips an effect
whose `type` it does not know.

### text

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The layer's box. |
| `text` | string | The text, its expression evaluated: the characters it gives, exactly, as UTF-8. |
| `size` | number | The font size, in design units. |
| `font` | string or null | The layer's `font`, or `null`. |
| `fontFile` | string or null | The layer's own font file, an asset the host resolves ([Assets](/spec/host#assets)), or `null`. |
| `color` | Color | The colour the text is drawn in: the layer's, a `"$key"` replaced by the view's member, or `"#000000"`, the colour [Text](/spec/layers#text) gives by default, when it has none. |
| `weight` | number | The CSS `font-weight`: the layer's `weight`, else `400`. |
| `align` | string | `"left"`, `"center"`, `"right"` or `"justify"`: the layer's, else `"left"`. A justified op is a [paragraph](/spec/layers#paragraph-layout)'s runs op, its lines each set to the width by its `delta`. |
| `valign` | string | `"top"`, `"middle"` or `"bottom"`: where the text's line box, or a wrapped text's lines, are placed in `rect` ([Text](/spec/layers#text)). The layer's, `"center"` written as `"middle"`; when it gives none or another value, `"top"` for a text that wraps and `"middle"` otherwise. A `runs` op's is the layer's, else `"middle"`, and a paragraph's `"top"`. |
| `wrap` | boolean | Whether the text wraps to the width of `rect`. |
| `italic` | boolean | Present, and true, when the layer sets its text in italic. |
| `clip` | boolean | Present, and true, when the layer clips its text to its box. |
| `opacity` | number | The layer's opacity. |

The text is shaped and placed in `rect` as [Text](/spec/layers#text) defines.

*Informative.* The reference core also reads a layer's `"bold": true`, from the format's earlier practice, as the
weight 600 when it gives no `weight`; the op's `weight` is then `600`.

### runs

A `runs` op has the members of a `text` op except `text` and `wrap`, and:

| Member | Type | Description |
|---|---|---|
| `runs` | array | The spans, in order. Each is the layer's members other than `runs`, with the span's own over them, `text` the characters it draws, as UTF-8: its expression evaluated, less a soft hyphen (U+00AD) it is not broken at - a line of runs breaks at none -, a soft hyphen it is broken at given as the hyphen-minus it draws, and a multi-line input's lines joined by U+000A, as below (a decorated one's spans are given there too); a paragraph's spans keep their texts as evaluated, soft hyphens and all, which its `lines` index. And `color`, the colour it is drawn in, as a `text` op's. A paragraph's [inline box](/spec/layers#inline-boxes) span keeps its `inlineBox` without its `svg`: its characters are not drawn as text, and the layer's boxes are drawn by an `svg` op that follows the runs op. |
| `lines` | array | A [paragraph](/spec/layers#paragraph-layout)'s lines, in order; absent for any other op. Each is `{ start, end, x, baseline, delta, hyphen }`: the UTF-16 positions in the spans' texts, one after another, of its first unit and of the end of its last one drawn; where its first unit's origin is placed, and its baseline, in the units of `rect`; `δ`, what each of its spaces' advances grows by (negative: shrinks by); and whether it ends at a soft hyphen, drawn as a hyphen-minus after its last unit. |
| `fills` | array | Boxes drawn under its glyphs, in order, before them; absent when there are none. Each is `{ rect, color, alpha, radius }`: the box, in the units of `rect`; its colour, `"#rrggbb"`; its opacity, 0 to 1; its corners' radius. They are a [selection](/spec/layers#text-selection)'s lines; a [decorated input](/spec/layers#decorated-input)'s panels, from the top, then its backgrounds, line by line and left to right, one for each stretch of a line with the same background and radius, as high as the line boxes of the faces in it; and an edited field's selection and caret ([Text input](/spec/layers#text-input)), after those. |

A `runs` op's `align` is `"center"` when the layer gives none, as [Text](/spec/layers#text) has it: the spans' line is
centred in `rect`. A [multi-line input](/spec/layers#multi-line-input)'s op without `decorate` is its one span, its
`text` the lines it draws, each followed by the next after a U+000A. A paragraph's op (a text layer's is its one span,
in the layer's style) has its spans' texts as evaluated and its `lines`, and its `align` is `"left"` when the layer
gives none; the renderer draws each line's units from `start` to `end` in their spans' styles, from `x` on `baseline`,
each space widened by `delta`, leaving out its soft hyphens, and then its hyphen.

A [decorated input](/spec/layers#decorated-input)'s op has a span for each distinct style it is drawn in, the input's
style with the decoration's members over it, its `text` the characters drawn in that style, hidden ones left out. This
version does not specify the order of those spans, whether spans with no text are given, or among which texts the line
breaks (U+000A) go. Such an op therefore does not say where each character is drawn. The characters drawn as a
[box](/spec/layers#boxes) are in no span's text; when any box is in sight, one [svg op](#svg) follows the runs op, its
document drawing the boxes, clipped to the layer's box.

*Informative.* The reference core's own renderers draw from its structures, which place every character.

### image

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The layer's box. |
| `name` | string | The asset's name, a `"$key"` replaced by the name the view holds; `""` when it holds none, and nothing is drawn. |
| `frame` | integer | The frame of a filmstrip to draw, from 0, as its `frameBy` picks it. |
| `frames` | integer | The number of frames, `1` for a single image. |
| `fit` | string | How the image fills `rect`, as CSS `object-fit`: `"fill"`, `"contain"` or `"cover"`; `"fill"` when the layer gives none or another value. |
| `opacity` | number | The layer's opacity. |
| `radius` | number or array | The corner radii of `rect`, as the layer gives them. `0` when it has none. |

The renderer draws the asset the host resolves `name` to ([Assets](/spec/host#assets)), fitted to `rect` by `fit`: for a
filmstrip, the `frame`th of `frames` equal bands from the top. What it draws is clipped to `rect` with its corners cut by
`radius`, as [Image](/spec/layers#image) defines. A missing asset draws nothing.

### svg

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The instance's box, `[0, 0, w, h]`. |
| `svg` | string | A complete SVG document [[SVG2](/spec/references#svg2)] whose `width`, `height` and `viewBox` are the instance's design size, or `""` when there is nothing to draw but `texts`. |
| `opacity` | number | The layer's opacity. |
| `snap` | string | `"hairline"` when the layer's strokes are put on the device's pixels ([Pixel snap](/spec/layers#pixel-snap)); absent otherwise. |
| `texts` | array | Present when text is given to be placed by the renderer; see below. |

The document holds the widget's `defs`, then the fragment placed in the layer's box and turned by its `rotate`, its
token references resolved. For a computed fragment (`svgExpr`) it also holds, before the fragment, the `defs` elements
of the instance's other computed fragments (one document on the web). It is held to the
[SVG subset](/spec/effects#svg-subset): anything outside it has been removed, so a renderer draws the document as it
is, scaled to `rect`.

*Informative.* In a given fragment, the reference core replaces `currentColor` with the view's member `ink` when that
is a string, so that an icon is drawn in the colour its user gives it.

A runtime MAY take the `text` elements out of a computed fragment (`svgExpr`) and give them in `texts`, in the op that
has the rest of the fragment, in every frame alike. Each is an object, in the instance's design units:

| Member | Type | Description |
|---|---|---|
| `x`, `y` | number | The text's position in the document, where the fragment's transforms, its turn included, put it. |
| `size` | number | Its font size. |
| `fill` | integer | Its fill colour, as the integer `0xRRGGBB`. |
| `alpha` | number | Its fill opacity, 0 to 1. |
| `anchor` | string | Its `text-anchor`; `""` when it has none. |
| `family` | string | Its `font-family`; `""` when it has none. |
| `weight` | number | Its `font-weight`; `0` when it has none. |
| `spacing` | number | Its `letter-spacing`. |
| `content` | string | Its text. |
| `joined` | boolean | Whether it continues the text before it, as a `tspan` placed by `dx` and `dy` does. |

The renderer draws them over the document, as SVG would draw the elements they were taken from, with SVG's initial
values for what they do not give.

### group

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | Where the instance is drawn, in the units of the ops that contain the group. |
| `scale` | number | The number of those units in one of the instance's design units. |
| `component` | string | For a group a layer draws, the component's name (a `use` layer's) or the extension's kind; `""` for an instance. |
| `path` | string | The instance's [path](/spec/children#instance-paths). For a group a layer draws, its instance's path, then `#`, then the layer's index. |
| `clip` | boolean | Whether its ops are clipped to `rect`. |
| `opacity` | number | Its opacity: the instance's, or the layer's for a group a layer draws. |
| `blend` | string | Its blend mode, `"normal"` when it has none: the instance's, or the layer's for a group a layer draws. |
| `isolated` | boolean | Whether its ops are composited as an isolated group. |
| `ops` | array of ops | Its ops, in its own design units. |

A `use` layer's group is the used component at its design size, scaled uniformly to fit the layer's box and centred
in it ([Use](/spec/layers#use)). A layer of an extension's kind gives the group of what its module draws, or else of
its `fallback` filling its box.

### host

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The layer's box. |
| `kind` | string | `"slot"`, `"primitive"`, `"paint"`, or `"use"` for a `use` layer whose name is not a component. |
| `name` | string | The slot's, primitive's, painter's or component's name, a `"$key"` replaced by the name the view holds. |
| `source` | string | For a `"paint"` op: the painter's program, the entry `name` names in the `painters` of the widget the layer is in ([Painters](/spec/host#painters)). |
| `layer` | object | The layer as drawn: its computed members written in, a `frame` resolved into `box`, a slot's `radius` resolved. |
| `state` | object | The view of the instance the layer belongs to. |

The host draws into the device box `rect` maps to, as [Host interface](/spec/host) defines for each kind; a slot's
pointer and keyboard input are the host's there. A painter is looked up in the widget whose layer names it, a used
component's own for a layer of a used component, and a `paint` op is given only when that widget has it. A host that
does not know a name draws the `fallback` that `layer` holds in its place, or nothing when it holds none
([Fallbacks](/spec/extensions#fallbacks)).

## Unknown ops and members

So that a renderer keeps working with runtimes of later versions, a renderer:

- MUST skip an op whose `op` it does not know, with everything in it;
- MUST ignore a member it does not know, and a member whose name ends in `Expr`, which is authoring data whose result
  is already in the op;
- MUST skip an effect whose `type` it does not know, and draw an unknown `blend` as `normal`;
- MUST draw nothing for a `host` op whose `kind` it does not know;
- MUST NOT fail on any of these.

## Versions

The draw list is versioned with this specification. A runtime gives the draw list of the version it implements,
whatever version a document's [`spec`](/spec/document#the-component-file) names, once it accepts the document. Within a
major version, a later minor version only adds op kinds, members and member values, so that a renderer for an earlier
minor version of the same major version draws the later list by the rules above. A renderer MUST accept a draw list
of its own major version and any minor version. A new major version MAY change the draw list in any way.

## Issues

*Informative.* These are known gaps in this version of the draw list and in the reference core's renderers of it:

- A text in a turned computed fragment is given in `texts` at the place the turn moves it to, but drawn upright: an
  entry of `texts` has no angle, and the native canvas that draws it places text on horizontal lines only. Giving it an
  angle is a later minor version's member, once a renderer can draw turned text.
- The page's renderer fits a filmstrip's frame by `fit` once it has the frame's pixels: until the asset has loaded and the
  frame is cut out of it, the frame's proportions are not known to it, and the frame is fitted as a square.
