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
| `ops` | array of [ops](#ops) | The root instance's ops, in the root's design units, in the order they are drawn. |
| `animating` | boolean | Whether anything is still moving: a [motion](/spec/motion) on its way, or a part fading in or out. When it is true, the host SHOULD request another frame. |
| `skipped` | array | Reserved. This version defines no entries, and a runtime gives it empty. A renderer MUST ignore it. |

A runtime MAY append to `ops`, after the root's own, a [group](#group) for each instance it draws over everything
else, in the root's units.

## Coordinates and units

Every op has a `rect`, `[x, y, w, h]`, in the **design units** of the instance whose ops contain it, relative to that
instance's top-left corner. The root's ops are in the root's design units. A [group](#group)'s `rect` is in the units
of the ops that contain it, and its `scale` is the number of those units in one of its own: its ops are drawn
translated to the corner of its `rect` and scaled by `scale`. Sizes inside an op, such as a text's `size`, an effect's
`width` or `blur`, or a fragment's coordinates, are in the same design units. The draw list is the same at every zoom
and device pixel ratio, except where the device's pixels move a box.

The root's own box is not in the draw list: the renderer places it as the host does, in the area the frame was
produced for. Given a zoom (host units per design unit), the root is drawn at that zoom, centred in the area, with its
top-left corner on a whole device pixel. Otherwise it is scaled to the area by its [fit](/spec/layout#adapting-to-the-container).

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

A layer gives one op (a computed fragment may give two, as [svg](#svg) says), except that it gives none when it is
not drawn: its `when` is false, its kind is unknown and it
has no `fallback` ([Fallbacks](/spec/extensions#fallbacks)), or it is a host-drawn layer with no name (a slot whose
`"$key"` names no string, a painter the document does not define). A [`use`](/spec/layers#use) layer that names a
component, and a layer of an [extension's kind](/spec/extensions#names) that is drawn, give a group. Groups nest to
any depth.

## Compositing

**Opacity.** An op's `opacity`, 0 to 1, is its layer's ([Common properties](/spec/layers#common-properties)). A
group's `opacity` is the instance's own, below 1 while it [collapses](/spec/layout#items); the group is then drawn as
one picture at that opacity, as CSS `opacity` draws an element [[CSS-COLOR-4](/spec/references#css-color-4)].

**Blending.** A layer op whose layer's [blend mode](/spec/layers#blending) is not `normal` carries it as `blend`; an op
without `blend` is drawn source-over. A group always carries its instance's `blend`. A group whose `blend` is not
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
| `d` | string | For a path: its data, in the coordinates of the layer's box, a `pathExpr`'s result included. |
| `rotate` | number | The degrees the outline is turned, clockwise, about the centre of `rect`. Absent when it is not turned. As on the layer, only the outline turns. |
| `effects` | array | The layer's [effects](/spec/effects), as drawn: a [style](/spec/styles-tokens#styles)'s first, then the layer's own; computed members written in; colours given as `"$key"` replaced by the view's member; token references resolved. |
| `opacity` | number | The layer's opacity, computed when it has `opacityExpr`. |

The renderer paints the effects in order, as [Effects and colour](/spec/effects) defines them, and skips an effect
whose `type` it does not know.

### text

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The layer's box. |
| `text` | string | The text, its expression evaluated. |
| `size` | number | The font size, in design units. |
| `font` | string or null | The layer's `font`, or `null`. |
| `color` | Color or null | The layer's colour, a `"$key"` replaced by the view's member; `null` when it has none, and the colour [Text](/spec/layers#text) gives by default is used. |
| `weight` | number | The CSS `font-weight`. |
| `align` | string | `"left"`, `"center"` or `"right"`. |
| `clip` | boolean | Present, and true, when the layer clips its text to its box. |
| `opacity` | number | The layer's opacity. |

The text is shaped and placed in `rect` as [Text](/spec/layers#text) defines.

### runs

A `runs` op has the members of a `text` op except `text`, and:

| Member | Type | Description |
|---|---|---|
| `runs` | array | The spans, in order. Each is the layer's members other than `runs`, with the span's own over them, and `text` its expression evaluated. |

### image

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The layer's box. |
| `name` | string | The asset's name, a `"$key"` replaced by the name the view holds; `""` when it holds none, and nothing is drawn. |
| `frame` | integer | The frame of a filmstrip to draw, from 0, as its `frameBy` picks it. |
| `frames` | integer | The number of frames, `1` for a single image. |
| `opacity` | number | The layer's opacity. |

The renderer draws the asset the host resolves `name` to ([Assets](/spec/host#assets)): for a filmstrip, the `frame`th
of `frames` equal bands from the top. A missing asset draws nothing.

### svg

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | The instance's box, `[0, 0, w, h]`. |
| `svg` | string | A complete SVG document [[SVG2](/spec/references#svg2)] whose `width`, `height` and `viewBox` are the instance's design size, or `""` when there is nothing to draw but `texts`. |
| `opacity` | number | The layer's opacity. |
| `texts` | array | Present when text is given to be placed by the renderer; see below. |

For a given fragment (`svg`) the document holds the widget's `defs`, then the fragment placed in the layer's box and
turned by its `rotate`, its token references resolved. For a computed one (`svgExpr`) it holds the `defs` elements of
the instance's other computed fragments (one document on the web), then the fragment placed in the layer's box; a
computed fragment is not turned. It is held to the [SVG subset](/spec/effects#svg-subset): anything outside it has been
removed, so a renderer draws the document as it is, scaled to `rect`.

A runtime MAY take the `text` elements out of a computed fragment (`svgExpr`) and give them in `texts`, either in the
op that has the rest of the fragment or in an `svg` op of their own after it. Each is an object, in the instance's
design units:

| Member | Type | Description |
|---|---|---|
| `x`, `y` | number | The text's position in the document. |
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
| `opacity` | number | Its opacity. |
| `blend` | string | Its blend mode, `"normal"` when it has none. |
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
| `layer` | object | The layer as drawn: its computed members written in, a `frame` resolved into `box`, a slot's `radius` resolved. |
| `state` | object | The view of the instance the layer belongs to. |

The host draws into the device box `rect` maps to, as [Host interface](/spec/host) defines for each kind; a slot's
pointer and keyboard input are the host's there. A painter's program is not in the op: it is the `painters` entry of
the document named by `name` ([Painters](/spec/host#painters)), and a `paint` op is given only when there is one. A
host that does not know a name draws the `fallback` that `layer` holds in its place, or nothing when it holds none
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

*Informative.* These are known gaps in this version of the draw list:

- A shape op carries neither the layer's `corner` and `smoothing`, nor its `clip`, nor its `snap`, so a renderer of
  the JSON alone draws round corners and unclipped, unsnapped strokes.
- A text op carries neither `valign` nor `wrap`; an image op does not carry `fit`.
- A draw list carries no version of its own, and does not give the root's box or zoom.
- Whether a computed fragment's text is given in `texts`, and in which op, can change from one frame to the next.
- A computed fragment sees the other computed fragments' `defs` but not the widget's, and its layer's `rotate` is not
  applied; a given fragment has both.
- Outside ASCII, the reference core writes each character of a `runs` span as `?`, and a character outside the Basic
  Multilingual Plane of a `text` op as two encoded surrogates, which is not valid UTF-8. Text in the draw list is meant
  to be the layer's text exactly.
- Text and runs ops may carry a `fontFile` member (the layer's own font file); renderers that do not know it ignore it,
  as they ignore any member this page does not list.
