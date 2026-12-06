---
title: Draw list
description: Per-frame rendering contract between a runtime core and a renderer, covering operations, coordinates, compositing, host hooks, and versioning.
section: Runtimes
order: 41.5
---

# Draw list

The **draw list** is the complete, resolved sequence of drawing operations a runtime emits to a renderer for a single
frame, covering the root instance, its children, and any nested `use` components. It defines the boundary between a
runtime core—which manages the instance tree, layout, and expression evaluation
([Processing model](/spec/processing#producing-a-frame))—and any renderer that turns those operations into pixels.
Whenever a runtime passes frames to a renderer across an API or process boundary, it serializes the draw list as JSON
[[RFC8259](/spec/references#rfc8259)]. A renderer needs only the draw list, host assets and fonts, and (for painters)
the document's `painters`—all dynamic values have already been resolved.

*Informative.* The reference core returns the draw list from `oo_widget_frame` in its C API and from `list` in its
WebAssembly module. Its built-in renderers read the same in-memory structures directly before JSON serialization.

## The draw list object

| Member | Type | Description |
|---|---|---|
| `spec` | string | Specification version for this draw list, formatted as `"major.minor"` ([Versions](#versions)). |
| `rect` | [number, number, number, number] | Destination rectangle of the root instance in host units, snapped to whole device pixels (`[0, 0, 0, 0]` if nothing is drawn). |
| `zoom` | number | Host units per root design unit—either the requested zoom or the scale factor computed by [Adapting to the container](/spec/layout#adapting-to-the-container). |
| `ops` | array of [ops](#ops) | Ordered drawing operations for the root instance in root design units. |
| `animating` | boolean | `true` if any [motion](/spec/motion) or fade transition is still active; hosts SHOULD schedule another frame when `true`. |
| `skipped` | array | Reserved for future use; currently always empty. Renderers MUST ignore it. |

After the root's own operations, a runtime MAY append additional [group](#group) ops in root design units for
top-level overlays drawn above everything else.

*Informative.* The reference core emits such top-level groups for children marked `"overlay": true` (such as menus or
popovers) instead of placing them inside their parent's ops.

## Coordinates and units

Every operation carries a `rect` (`[x, y, w, h]`) in the **design units** of its containing instance, relative to that
instance's top-left corner. Root operations use root design units. A [group](#group)'s `rect` uses its parent's design
units, and its `scale` specifies parent design units per group design unit: the renderer translates to the group's
`rect` origin and scales by `scale`. All lengths inside an operation (font `size`, stroke `width`, blur radii, SVG
coordinates) are expressed in the same design units. Aside from pixel snapping on instance boxes, the draw list is
independent of zoom and device pixel ratio.

The renderer draws the root's `ops` translated to `rect`'s origin and scaled by `zoom`. When an explicit zoom is given,
the root is centered in the viewport at that zoom with its top-left corner aligned to a whole device pixel; otherwise
it scales via [Adapting to the container](/spec/layout#adapting-to-the-container).

When a host previews a standalone component ([Adapting to the container](/spec/layout#adapting-to-the-container)), it
scales the root to `0.9` of its contain fit, reflected directly in `rect` and `zoom`.

*Informative.* The reference core applies this preview scaling whenever no explicit zoom is passed and the host has not
enabled `fillArea` (or when the root declares no adaptive sizing bounds); the web custom element always fits its
container.

**Device pixel alignment.** Each instance's outer bounds are snapped to whole device pixels (rounding half up on each
edge). A group's `rect` reflects this snapped box, and full-bleed layers inside that instance cover the snapped box.
Individual non-instance layers are not snapped to device pixels unless `snap: "hairline"` is set.

All coordinates are JSON numbers. Runtimes MAY compute them in single precision; the
[conformance suite](/spec/conformance#tests) compares draw list numbers within 10⁻⁴.

## Order and grouping

Operations paint in array order from back to front. An instance emits:

1. One operation per visible layer (`when` is true) in `layers` order.
2. One [group](#group) per visible child, ordered by [`zIndex`](/spec/document#the-widget-object) and then `children`
   array order (with `each` expansions in array order).

Layers produce no operation when `when` is false, when their kind is unknown with no `fallback`
([Fallbacks](/spec/extensions#fallbacks)), or when a host-drawn layer resolves to no name (e.g., an unset `"$key"` slot
or missing painter). A [`use`](/spec/layers#use) layer resolving to a component and any active extension layer emit a
`group`. Groups nest to arbitrary depth.

Whenever a runtime-drawn menu is open—either a text [context menu](/spec/layers#context-menu) or a
[part menu](/spec/interaction#part-menus)—it appears as the final overlay group in `ops` with `path: "#menu"`, `rect`
set to the menu's bounds, and standard `shape` and `text` child ops.

## Compositing

**Opacity.** Every op carries `opacity` in `0..1` (resolving `opacityExpr` and clamping to `0..1`). For groups,
`opacity` reflects the instance's opacity (such as a [collapsing](/spec/layout#items) fade) or the layer's opacity for
layer-generated groups. A group with `opacity < 1` composites as a single offscreen picture, matching CSS `opacity`
[[CSS-COLOR-4](/spec/references#css-color-4)].

**Blending.** Any layer op whose [blend mode](/spec/layers#blending) is not `"normal"` includes `blend`; omitting it
implies normal source-over compositing. Groups always include `blend` (from the instance or layer). Any group with
`blend !== "normal"` or `opacity < 1` composites as a single offscreen layer. When `isolated` is `true`, blended ops
inside the group blend only against earlier ops in that group; when `false`, they blend against the backdrop beneath
the group. A runtime MAY emit `isolated: false` on an isolated instance that contains no blended descendants since the
visual result is identical. The root ops always form an isolated group.

**Clipping.** A group with `clip: true` clips all its operations and nested groups to `rect`, and acts as an isolation
boundary for nested groups regardless of `isolated` ([Blending](/spec/layers#blending)). A `text` or `runs` op with
`clip: true` clips its text to its own `rect`.

## Ops

Every operation object identifies its type via `op`:

| `op` | Source |
|---|---|
| [`shape`](#shape) | [Shape](/spec/layers#shape) layer with resolved effects |
| [`text`](#text) | Single-style [Text](/spec/layers#text) layer |
| [`runs`](#runs) | Multi-span `runs` layer, paragraph, or text input |
| [`image`](#image) | [Image](/spec/layers#image) layer |
| [`svg`](#svg) | Static or computed [SVG](/spec/layers#svg) layer |
| [`group`](#group) | Child instance, resolved `use` layer, or extension layer |
| [`host`](#host) | [Host-drawn](/spec/layers#host-drawn-layers) layer or unresolved `use` layer |

Every op includes `op` and `rect`, and layer ops MAY include `blend`.

### shape

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | Layer box. |
| `shape` | string | `"rect"`, `"ellipse"`, or `"path"`. |
| `radius` | number or array | Corner radii for `"rect"` (including merged style radii), or `0` if none. |
| `corner` | string | Corner style ([Shape](/spec/layers#shape)): `"round"` (default), `"smooth"`, `"chamfer"`, or `"notch"`. |
| `smoothing` | number | Smoothing factor for `"smooth"` corners, clamped to `0..1` (default `0.6`). |
| `d` | string | Resolved SVG path data (including `pathExpr`) in local box coordinates for `"path"`. |
| `rotate` | number | Clockwise rotation in degrees around the center of `rect` (omitted when 0). Rotates only the outline, not lighting. |
| `clip` | [number, number, number, number] | Clipping rectangle (the layer's box when `clip: true`); omitted when unclipped. |
| `snap` | string | `"hairline"` when pixel-snapped ([Pixel snap](/spec/layers#pixel-snap)); omitted otherwise (including rotated shapes). |
| `effects` | array | Resolved [effects](/spec/effects) array: style effects followed by layer effects, with computed properties, `"$key"` colors, and tokens already resolved. |
| `opacity` | number | Resolved layer opacity. |

*Informative.* The reference core also accepts an explicit `[x, y, w, h]` box in `clip`, emitting that rectangle as
`clip` on the op.

Renderers paint `effects` in order following [Effects and color](/spec/effects) and skip unrecognized effect `type`
values.

### text

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | Layer box. |
| `text` | string | Evaluated UTF-8 text content. |
| `size` | number | Font size in design units. |
| `font` | string or null | CSS `font-family` list, or `null`. |
| `fontFile` | string or null | Optional font asset path resolved by the host ([Assets](/spec/host#assets)), or `null`. |
| `color` | Color | Resolved text color (including `"$key"` lookup), defaulting to `"#000000"`. |
| `weight` | number | CSS `font-weight` (default `400`). |
| `align` | string | `"left"`, `"center"`, `"right"`, or `"justify"` (default `"left"`). Justified text uses a [paragraph](#runs) `runs` op with per-line `delta`. |
| `valign` | string | `"top"`, `"middle"`, or `"bottom"` (`"center"` normalized to `"middle"`). Defaults to `"top"` for wrapped text and paragraphs, and `"middle"` for single-line text and single-line `runs`. |
| `wrap` | boolean | Whether text wraps to `rect` width. |
| `italic` | boolean | Present and `true` for italic text. |
| `clip` | boolean | Present and `true` when clipped to `rect`. |
| `opacity` | number | Layer opacity. |

Renderers shape and align text within `rect` as specified in [Text](/spec/layers#text).

*Informative.* For backward compatibility, the reference core treats legacy `"bold": true` as `weight: 600` when
`weight` is absent.

### runs

A `runs` op shares all `text` op members except `text` and `wrap`, and adds:

| Member | Type | Description |
|---|---|---|
| `runs` | array | Ordered styled spans inheriting layer defaults overridden by span properties. Each span carries its resolved UTF-8 `text` and `color`. For non-paragraph single-line runs, soft hyphens (U+00AD) are stripped; for multi-line inputs, lines are joined by U+000A; for paragraphs, spans preserve exact evaluated text (including soft hyphens) indexed by `lines`. Paragraph [inline box](/spec/layers#inline-boxes) spans keep `inlineBox` (minus `svg`) and are not drawn as glyphs; their artwork is emitted in a following `svg` op. |
| `lines` | array | Present for [paragraphs](/spec/layers#paragraph-layout) only. Ordered entries `{ start, end, x, baseline, delta, hyphen }`: UTF-16 code-unit range across concatenated runs, starting origin `x` and `baseline` in `rect` units, per-space width adjustment `delta` (negative when compressed), and whether to draw a trailing hyphen-minus at a soft-hyphen break. |
| `fills` | array | Optional background rectangles painted behind glyphs in order. Each `{ rect, color, alpha, radius }` uses `rect`-relative units, `"#rrggbb"` color, opacity `0..1`, and corner radius. Used for [text selection](/spec/layers#text-selection) highlights, [decorated input](/spec/layers#decorated-input) panels and span backgrounds, and active input selections and carets ([Text input](/spec/layers#text-input)). |

Single-line `runs` ops default `align` to `"center"`; paragraphs default to `"left"`. Un-decorated
[multi-line inputs](/spec/layers#multi-line-input) emit a single span with lines separated by U+000A. For paragraph
ops, renderers draw each line's UTF-16 slice `[start, end)` in its respective span styles starting at `(x, baseline)`,
adjusting each space advance by `delta`, skipping soft hyphens, and appending a hyphen-minus when `hyphen` is `true`.

[Decorated inputs](/spec/layers#decorated-input) emit one span per distinct visible style (omitting hidden characters).
This specification version does not constrain span ordering, empty spans, or which span carries U+000A line breaks in
decorated input ops; character coordinates are therefore not fully represented in JSON for decorated inputs. Replaced
[boxes](/spec/layers#boxes) are omitted from span text and rendered together in a following clipped [`svg`](#svg) op.

*Informative.* The reference core's built-in renderers read its internal glyph-layout structures directly, where every
character's position is explicit.

### image

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | Layer box. |
| `name` | string | Resolved asset name (after `"$key"` lookup), or `""` to draw nothing. |
| `frame` | integer | Zero-based filmstrip frame index selected via `frameBy`. |
| `frames` | integer | Total filmstrip frames (`1` for a single image). |
| `fit` | string | CSS `object-fit` mode: `"fill"` (default), `"contain"`, or `"cover"`. |
| `opacity` | number | Layer opacity. |
| `radius` | number or array | Corner clip radii for `rect` (`0` if none). |

Renderers load `name` through the host ([Assets](/spec/host#assets)), slice vertical band `frame` of `frames` for
filmstrips, fit it to `rect` using `fit`, and clip to `rect`'s rounded corners ([Image](/spec/layers#image)). Missing
assets draw nothing.

### svg

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | Instance box `[0, 0, w, h]`. |
| `svg` | string | Self-contained SVG 2 document [[SVG2](/spec/references#svg2)] sized to the instance's `width`, `height`, and `viewBox`, or `""` if only `texts` are present. |
| `opacity` | number | Layer opacity. |
| `snap` | string | `"hairline"` when strokes are pixel-snapped ([Pixel snap](/spec/layers#pixel-snap)); omitted otherwise. |
| `texts` | array | Optional extracted text primitives to be drawn by the renderer (see below). |

`svg` embeds the widget's `defs` followed by the positioned, rotated, token-resolved fragment (for `svgExpr`, also
including `<defs>` from sibling computed SVG layers). Content has already been sanitized to the
[SVG subset](/spec/effects#svg-subset).

*Informative.* In static `svg` fragments, the reference core substitutes `currentColor` with `s.ink` when `s.ink` is a
string, letting icons inherit a caller-provided color.

A runtime MAY extract `<text>` elements from computed `svgExpr` fragments into `texts` (consistently across frames) so
renderers can draw them with their native text engine. Each entry uses instance design units:

| Member | Type | Description |
|---|---|---|
| `x`, `y` | number | Text origin after applying fragment transforms and layer rotation. |
| `size` | number | Font size. |
| `fill` | integer | Fill color packed as `0xRRGGBB`. |
| `alpha` | number | Fill opacity in `0..1`. |
| `anchor` | string | SVG `text-anchor` value, or `""` if unspecified. |
| `family` | string | SVG `font-family` value, or `""` if unspecified. |
| `weight` | number | Numeric `font-weight`, or `0` if unspecified. |
| `spacing` | number | SVG `letter-spacing`. |
| `content` | string | Text string. |
| `joined` | boolean | `true` if continuing the previous text run (like a `tspan` with `dx`/`dy`). |

Renderers draw `texts` on top of the SVG document using SVG default attributes for omitted fields.

### group

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | Destination rectangle in parent design units. |
| `scale` | number | Parent design units per child design unit. |
| `component` | string | Referenced component name (for `use`) or extension kind for layer-generated groups; `""` for child instances. |
| `path` | string | Instance [path](/spec/children#instance-paths), or `<instancePath>#<layerIndex>` for layer-generated groups. |
| `clip` | boolean | Whether child ops clip to `rect`. |
| `opacity` | number | Group opacity. |
| `blend` | string | Group blend mode (`"normal"` if none). |
| `isolated` | boolean | Whether the group creates an isolation boundary. |
| `ops` | array of ops | Child operations in this group's own design units. |

A `use` layer group renders the referenced component at its design size, uniformly scaled and centered to fit the
layer's box ([Use](/spec/layers#use)). An extension layer group contains either the extension module's output or its
`fallback` filling the box.

### host

| Member | Type | Description |
|---|---|---|
| `rect` | [number, number, number, number] | Layer box. |
| `kind` | string | `"slot"`, `"primitive"`, `"paint"`, or `"use"` (for an unresolved `use` component name). |
| `name` | string | Resolved resource name (after `"$key"` lookup). |
| `source` | string | For `"paint"`, the painter source string from the defining widget's `painters` map ([Painters](/spec/host#painters)). |
| `layer` | object | Resolved layer object (computed properties applied, `frame` resolved into `box`, slot `radius` resolved). |
| `state` | object | Current view of the owning instance. |

The host renders into the device rectangle mapped from `rect` per [Host interface](/spec/host); for `"slot"`, the host
also owns pointer and keyboard input inside that rectangle. Painters resolve within the defining widget's own
`painters` map (emitting no op if absent). If the host does not recognize `name`, it renders `layer.fallback` if
present, or nothing ([Fallbacks](/spec/extensions#fallbacks)).

## Unknown ops and members

To preserve forward compatibility with newer minor versions, every renderer:

- MUST skip unknown `op` types and their contents;
- MUST ignore unrecognized properties as well as any `*Expr` property (whose evaluated value is already populated);
- MUST skip unrecognized effect `type` values and treat unrecognized `blend` values as `"normal"`;
- MUST draw nothing for unrecognized `host` `kind` values;
- MUST NOT error on any of the above.

## Versions

Draw list versions track the specification version. A runtime emits the draw list version it implements regardless of
the document's declared [`spec`](/spec/document#the-component-file) version. Within a major version, minor revisions
only add op kinds, properties, and enum values, so older renderers continue working via the rules above. Renderers MUST
accept any minor version within their supported major version; major versions MAY introduce breaking changes.

## Issues

*Informative.* Known limitations in version 0.1 and the reference renderers:

- Extracted `texts` inside rotated `svgExpr` fragments carry rotated `(x, y)` coordinates but no rotation angle, so
  native canvases currently draw them upright. Adding an angle field is planned for a future minor version.
- The web SVG renderer fits filmstrip frames according to `fit` only after image decode completes; before natural
  dimensions are known, filmstrip frames temporarily fit as squares.
