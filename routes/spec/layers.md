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
| `align` | string | no | The horizontal alignment within the box, one of `"left"`, `"center"` or `"right"`. Defaults to `"left"`, and to `"center"` for a layer with `runs` that is not a [multi-line input](#multi-line-input). |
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

## Text input

A text layer with an `input` object is a field the user edits in place. An `input` with no `text` or `runs` of its own
shows its `value`, as a text layer whose `text` is that expression.

| Member | Type | Description |
|---|---|---|
| `value` | Expression&lt;string&gt; | The text an edit begins with, evaluated with `s`. |
| `commit` | Expression | Evaluated with `s` and `v`, the edited text, when an edit ends with a commit: a state patch, which may carry a [command](/spec/interaction#commands). |
| `text` | boolean | If true, the field edits free text: any characters. If absent, it edits the digits of its `mask`. |
| `mask` | string | A numeric field's places: `_` holds a digit, any other character is a literal. Defaults to `"________"`. |
| `live` | boolean | If true, free text is committed at every change, not only when the edit ends. |
| `selectAll` | boolean | If true, a click begins the edit with all of its text selected, instead of the caret where it was clicked. |
| `activate` | string | `"click"` (the default): a click begins the edit; `"doubleClick"`: a double click, Enter, Space or F2 does. |
| `multiline` | boolean | If true, free text is edited over several lines, as [Multi-line input](#multi-line-input) defines. Ignored without `text`. |
| `scroll` | string | A multi-line input's: the state member that holds its vertical scroll offset, in design units. |
| `contentHeight` | string | A multi-line input's: the state member the runtime writes its text's height to, in design units. |
| `caret`, `selection`, `selectionText` | Color | The caret's colour, the selection's, and the selected text's. |
| `selectionAlpha` | number | The selection's opacity. Defaults to `0.35`. |

While a field is edited, a press elsewhere or Tab commits the edit; Enter commits it, except in a multi-line input;
Escape ends it without a commit. Left and Right move the caret by a character, with Ctrl (Cmd) by a word; Home and End
to the text's ends; Backspace and Delete remove a character, with Ctrl a word; Shift with a caret key extends the
selection. Ctrl (Cmd) with A selects all, with C, X and V copies, cuts and pastes, with Z undoes, and with Shift+Z or
Y redoes. A runtime MUST pass any other key held with Ctrl or Cmd on as a [key event](/spec/interaction#events), to the
edited instance's `key` handler and then those of its ancestors, as when nothing is edited, and the edit goes on: a
component's Cmd+S reaches it while its text is edited. Typed control characters are ignored. Pasted free text loses
its control characters except tabs, and, in a single-line field, its line breaks.

A press that begins an edit puts the caret where it was pressed, with nothing selected (unless `selectAll`). A runtime
that has not yet laid out the field's text when it is pressed keeps the press and places the caret there as soon as the
text is laid out; a key before then acts at the text's end, and MUST NOT replace the text. Select all drops a press
still to be placed.

### Multi-line input

An input with `text` and `multiline` lays out its text in lines in its box, less the layer's `padding`, whether it is
edited or not. A layer with `runs` is laid out in its first run's style, as its edit is drawn.

- **Lines.** The text is split into paragraphs at each U+000A. A runtime breaks each paragraph greedily: a line takes
  as many glyphs as fit the box's width, the glyphs placed as on a line of runs (their advances, `letterSpacing`,
  `kern`). A line may break after a space (U+0020) or a tab, and the spaces at a break hang past the line's end, not
  counted in its width. A word wider than the line breaks between glyphs, never inside a character. This is what CSS
  `white-space: pre-wrap` with `overflow-wrap: anywhere` gives for text whose break opportunities are its spaces.
- **Placement.** Lines are `1.35 × size` apart (the pitch), the first at the top of the box; `valign` does not apply.
  Each line is aligned across the box as `align` says ([Text](#text)), and its line box (the face's ascent and
  descent) is centred in its pitch. The text is clipped to the layer's box. The content height is the number of lines
  times the pitch.
- **Caret stops.** A caret stands before a character on a line, or at the line's end: on a line that breaks at a space,
  before that space; on the last line of a paragraph, after its last character. On a line broken inside a word, a caret
  after its last glyph is drawn at that line's end, and the same place reached from the next line is drawn at that
  line's start.
- **Keys.** Enter and Shift+Enter insert a line break (U+000A); Ctrl+Enter (Cmd+Enter) commits the edit and ends it. Up
  and Down move the caret to the nearest caret stop on the line above or below, at the goal x: the caret's x when the
  first of a series of Up, Down, Page Up and Page Down was pressed. Up on the first line moves it to the text's start,
  Down on the last to its end. Page Up and Page Down move it by as many lines as the box shows whole, at least one. Home
  and End move it to the start and the end of its line; with Ctrl (Cmd), to the text's ends. Left and Right move across
  line breaks. Pasted text keeps its line breaks, each CR LF or CR becoming a LF.
- **Pointer.** A press puts the caret at the caret stop nearest the pointer on the line under it, the first line above
  the text and the last below it; a drag selects from there. A second press soon after the first, near it, selects the
  word under it (the characters between two spaces), not the whole text.
- **Caret and selection.** The caret is drawn 1 design unit wide, its line box high. A selection is drawn on each line
  it covers, from its start on that line, or the line's, to its end on that line, or the line's, the line's pitch high;
  a selected line break shows 0.3 em past its line's end.
- **Scroll.** The lines are scrolled up by an offset between 0 and the content height less the box's height (at least
  0). When `scroll` names a state member, that member is the offset, so the component may scroll the text (its wheel,
  its scrollbar); otherwise the runtime keeps the offset, and a wheel notch over the edited field scrolls it by three
  lines. After a key, a character, a paste, a command or a press that moves the caret, the runtime scrolls by the least
  that shows the caret's whole line. When the offset or the content height changed in a frame, the runtime writes them,
  in design units, to the members `scroll` and `contentHeight` name, as a state patch after that frame.
- **Draw list.** Each line's glyphs are placed on its own baseline in the layer's [runs op](/spec/draw-list#runs), and
  each line of the selection and the caret is a fill. A runtime MAY leave out of the op the lines outside the box.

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
