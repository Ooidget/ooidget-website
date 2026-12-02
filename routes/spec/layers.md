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
- `when`, a text layer's `text` and an input's `value`, `commit` and `decorate` are expressions themselves; they have
  no `Expr` form.
- **Computed runs.** `runsExpr` computes a layer's spans, as many as it gives, so their number may follow the state. A
  computed span's members are values, not expressions: its `text` is the string as it is, and a span without a string
  `text` is empty. The layer still has a `runs` member, which may be `[]`, to be a runs layer.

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
| `italic` | boolean | no | If true, the text is set in the family's italic face (CSS `font-style: italic`). Defaults to `false`. |
| `align` | string | no | The horizontal alignment within the box, one of `"left"`, `"center"` or `"right"`, or `"justify"` ([Paragraph layout](#paragraph-layout)). Defaults to `"left"`, and to `"center"` for a layer with `runs` that is not laid out in lines (as a [multi-line input](#multi-line-input) or a [paragraph](#paragraph-layout) is). |
| `alignBy` | string | no | What a line of `runs` is aligned by: `"ink"`, its glyphs' ink - from the left edge of its first glyph's ink to the right edge of its last's, their outer side bearings left out -, or `"advance"`, their advances - from its first glyph's origin to the end of its last one's advance, as CSS aligns text. Defaults to `"ink"` for a layer with `runs` set on one line, and to `"advance"` for a text layer and for lines a runtime lays out (a [paragraph](#paragraph-layout)'s, a [multi-line input](#multi-line-input)'s). |
| `valign` | string | no | The vertical alignment, one of `"top"`, `"middle"` or `"bottom"`; `"center"` is read as `"middle"`. Defaults to `"middle"`, and to `"top"` for a layer that wraps. |
| `wrap` | boolean | no | If true, the text wraps to the width of the box. If absent, the text is a single line. |
| `breaking` | string | no | `"greedy"` or `"optimal"`: the text is a [paragraph](#paragraph-layout), its lines broken so. Any other value is read as `"greedy"`, as another `align` or `valign` is read as its default. |
| `lineHeight` | number | no | The distance between a wrapped text's baselines, in ems of its `size`. Defaults to `1.35`. |
| `runs` | array | no | Styled spans used instead of `text`. Each span is `{ "text": Expression<string>, ...text properties }`; in a [paragraph](#paragraph-layout) a span may be an [inline box](#inline-boxes). |
| `selectable` | boolean | no | If true, the text can be selected and copied, as [Text selection](#text-selection) defines. |
| `cell` | object | no | A selectable layer's: `{ "table": t, "row": r }`, each a string or a number, saying its text is a cell of row `r` of table `t`, as [Copy](#text-selection) joins them. |
| `breaks` | array of number | no | The places the text's lines start, as [Given breaks](#given-breaks) defines: the text is a [paragraph](#paragraph-layout). |
| `indent` | number | no | A paragraph's: how far each of its paragraphs' first lines is set in, in design units. Defaults to `0`. |
| `hang` | number | no | A paragraph's: how far each line that continues a paragraph is set in past the paragraph's own indentation, in design units. Defaults to `0`. |
| `tabSize` | number | no | A paragraph's: the distance between tab stops, in advances of a space. Defaults to `0`, no stops. |

The text's line box - the face's ascent and descent at the size, as CSS `line-height: normal` has it for one line - is
placed at the top of the box, in its middle or at its bottom, as `valign` says; a wrapped text's lines are placed so, as
one block, `lineHeight × size` apart (CSS `line-height` with that number). A layer with `runs` sets its spans on one
line, centred across its box unless its `align` says otherwise; a paragraph's spans are set in its lines. A soft hyphen
(U+00AD) is drawn only where a line breaks at it, as a hyphen-minus; a line of runs, which breaks nowhere, draws none, and
the soft hyphen has no advance: it moves nothing after it.

Text is shaped and laid out as CSS would lay out the same string in the same font, size and weight
[[CSS-TEXT](/spec/references#css-text)]. A runtime MUST use the first available family of `font`, then the
host's default sans-serif face. A family is available when the component declares it among its
[fonts](/spec/document#fonts) or the platform has it.

## Paragraph layout

A text or runs layer that gives `breaking` or `breaks`, or whose `align` is `"justify"`, is a **paragraph**: the runtime
breaks its text into lines itself, as this section defines, whatever its `wrap`, and draws them in its box. A
[selectable](#text-selection) layer is a paragraph too. A paragraph's lines are a function of its characters' measured
widths, the box's width and the layer's options only, so two runtimes that measure the same widths MUST give the same
lines. A layer with an `input` is no paragraph: its lines are its input's, and those of a
[multi-line input](#multi-line-input) are this section's greedy breaking.

- **Runs.** The text is a list of runs: a text layer's `text` is one run in the layer's style; a runs layer's spans
  are its runs, each in the layer's style with the span's own over it. A run's style is its `font`, `size`, `weight`
  and `italic`, and its `letterSpacing` and `kern`.
- **Units and widths.** The text is a sequence of UTF-16 code units, and the positions in it are counted in them. Each
  unit is measured once, in its own run's style: its advance. The units are placed one after another, each by the
  previous one's advance (and `letterSpacing`), or by its ink (`kern: "optical"`), as on a line of runs. A soft hyphen
  (U+00AD) has no advance and moves nothing.
- **Tab stops.** With `tabSize` above `0`, a tab (U+0009) advances to the next stop instead of by its glyph's
  advance, and draws nothing. The stops are `tabSize` times the advance of a space, in the tab's run style, apart,
  counted from the origin of its paragraph's first unit, before any `indent` or `hang`: a tab at `x` ends at the stop
  `(⌊x / d + 10⁻⁴⌋ + 1) × d`, `d` that distance, so one at a stop goes on to the next. The tab stays a tab in the text,
  and a break opportunity.
- **Paragraphs.** A line feed (U+000A) is a forced break: the text is broken there into paragraphs, each laid out on
  its own; a run may span several.
- **Break opportunities.** A line may break
  - after a sequence of spaces (U+0020) and tabs, other than one that ends the paragraph: the line ends before them and
    they hang past its end, neither drawn nor counted in its width; the next line begins after them;
  - at a soft hyphen: the line ends after it and shows a hyphen-minus (U+002D) there, measured in the soft hyphen's run
    style; the next line begins after it. Without a break there the soft hyphen shows nothing;
  - at the paragraph's end, which ends its last line; its trailing spaces are not counted in that line's width.

  A line's **natural width** is the distance from its first unit's origin to the end of the advance of its last unit
  before its end, plus the hyphen's advance when it ends at a soft hyphen. A line's **spaces** are the spaces and tabs
  between its start and its end; a run of them that breaks the line is not among them.
- **Fits.** A width fits the box's width `W` when it is at most `W + 0.01`, a margin for single-precision rounding.

### Greedy breaking

`breaking: "greedy"` (the default) fills each line in turn, as editing does so that lines do not move while text is
typed. From a line's first unit, the units are taken in order until one other than a space or tab does not fit: the
natural width up to the end of its advance exceeds `W + 0.01`. The line then breaks at the last break opportunity
before that unit at which its natural width (a hyphen included) fits. When there is none, the line breaks before that
unit, inside a word: never inside a surrogate pair, which is kept whole (with the unit before it, or, if it begins the
line, on the line); a line keeps at least its first character. The next line begins at the break.

### Optimal breaking

`breaking: "optimal"` breaks the paragraph so that the sum of its lines' demerits is least, the total-fit method of
Knuth and Plass (*Breaking paragraphs into lines*, 1981), as TeX breaks paragraphs:

- **Glue.** Each space and tab in a line is glue: its advance, which may stretch by `stretch` and shrink by `shrink`
  times it. A line's stretch `Y` and shrink `Z` are its spaces' sums. Its last line ends in fill glue: it stretches
  without limit.
- **Adjustment ratio.** A line of natural width `L` has the ratio `r = (W − L) / Y` when `L < W`, `(W − L) / Z` when
  `L > W`, and `0` when `|W − L| ≤ 0.01`; a last line that fits has `r = 0`. With no glue to stretch or shrink, `r` is
  infinite. A line with `r < −1` is too wide, and so, as TeX takes it, is every line from the same start to a later
  break opportunity.
- **Badness** `b = 100 |r|³`, at most `10000` (TeX's infinitely bad: so a line with no glue to stretch has `b = 10000`).
  A line is feasible when `r ≥ −1` and `b ≤ tolerance`.
- **Fitness class:** tight (`r < −0.5`), decent (`−0.5 ≤ r ≤ 0.5`), loose (`0.5 < r ≤ 1`), very loose (`r > 1`).
- **Demerits** of a line: `(linePenalty + b)² + p²`, where `p` is `hyphenPenalty` for a line that ends at a soft
  hyphen and `0` otherwise (`−p²` for a negative penalty); plus `doubleHyphenDemerits` when it and the line before both
  end at a soft hyphen; plus `fitnessDemerits` when its fitness class and the line before's are not the same or
  adjacent (the first line's is taken to follow a decent one).
- **Search.** A runtime finds the breaking whose lines are all feasible and whose demerits sum least. Between breakings
  of equal sums, it takes the one whose last line is in the tighter class; then, line by line back from the last, the
  one whose line begins earlier, and then the one whose line before it is in the tighter class.
- **Starts, and their bound.** The search keeps candidate starts, as the active-node algorithm does: at each break
  opportunity, for each fitness class, the breaking of least demerits ending there in that class - for a class whose
  least is within `fitnessDemerits` of the opportunity's least (one further from it could never win) -, each dropped
  once a line from it is too wide. The starts are kept in the order they were made (by break opportunity, then fitness
  class). When more than 1024 are kept after a break opportunity (its new starts added), the one of the highest total
  demerits is dropped - of two with the same, the later in that order - until 1024 remain, the rest in their order; a
  paragraph's lines are the least among the breakings through the starts kept. *Informative:* the cost is the break
  opportunities times the starts kept, which grow with the words a line holds, so the bound keeps a box thousands of
  words wide linear in its words. Real lines keep far fewer starts (a technical book's prose 2400 units wide at most 85),
  and the bound left every line the same as the unbounded search gave for that prose and the reference core's perf
  chapter at widths from 240 to 20000; a paragraph of thousands of words a line may still break otherwise.
- **Final pass.** When no breaking has all its lines feasible at `tolerance`, the search is run again with
  `finalTolerance` in its place, as TeX's final pass: by default every line that is not too wide is then feasible.
  In this pass only, when no line from any start reaches a break opportunity without being too wide (a word wider than
  the box), that opportunity is reached by an **overfull** line from the latest start dropped there (among starts at
  the same opportunity, the one of least demerits), with the demerits of an infinitely bad line, `(linePenalty +
  10000)²` exactly - no penalty, fitness or double-hyphen term -, in the tight class; the lines around it are still
  total fit.
- **Greedy, last.** When the final pass finds no breaking either (a `finalTolerance` below `10000`), the paragraph is
  broken greedily.

| Parameter | Default | |
|---|---|---|
| `stretch` | `0.5` | how far a space may stretch, a fraction of its advance (TeX's 1/2 of an interword space) |
| `shrink` | `1/3` | how far it may shrink (TeX's 1/3) |
| `tolerance` | `200` | the greatest badness of a feasible line (TeX's `\tolerance`) |
| `finalTolerance` | `10000` | the same, in the final pass, run when the first finds no breaking: at `10000`, any line that is not too wide |
| `linePenalty` | `10` | added to each line's badness (TeX's `\linepenalty`) |
| `hyphenPenalty` | `50` | the penalty of a break at a soft hyphen (TeX's `\hyphenpenalty`) |
| `doubleHyphenDemerits` | `10000` | two hyphenated lines in a row (TeX's `\doublehyphendemerits`) |
| `fitnessDemerits` | `10000` | a jump of fitness class between two lines (TeX's `\adjdemerits`) |

A layer uses these defaults. They are named so that an interface that lays out text for a script or a host, and the
conformance suite, can give others.

### Given breaks

A layer's `breaks`, usually computed (`breaksExpr`), is a list of positions in its text, in UTF-16 code units counted
over the whole text, its runs one after another and each line feed one unit: the units its lines start at. It takes the
place of `breaking`: an author that breaks lines by its own measure, such as a reader that paginates, keeps its lines
exactly, while the runtime draws, hits and copies them. The lines of each paragraph run from one start to the next,
whatever their width. Entries are taken in ascending order, whatever order they are written in; an entry that is not a
positive number, repeats one, or does not fall after its paragraph's first unit and before its end is passed over.
Line feeds still end paragraphs.

Spaces and tabs before a start end the line before it as at any break: they hang past it, are not drawn, and stay in
the text. A start inside a word breaks it there. A given break shows no hyphen, but one right after a soft hyphen
ends its line at a hyphen, counted in the line's width as at any break there. A line wider than the box is shrunk, and with `align: "justify"` each line but a paragraph's last is set to the box's
width, as [Justification and placement](#justification-and-placement) says.

### Inline boxes

A span of a paragraph's `runs` with an `inlineBox` is drawn as a drawing in its line - a formula, an icon, a chip - in
place of its characters:

| Member | Type | Required | Description |
|---|---|---|---|
| `width`, `ascent`, `descent` | number | yes | The box: its advance, and how far it reaches above and below the baseline, in design units. Each is finite and at least `0` (at most `100000`), `ascent + descent` above `0`; a span whose box lacks that is a span of text. |
| `svg` | string | no | The [SVG fragment](/spec/effects#svg-subset) drawn in the box. Its `currentColor` is the span's `color`, as is the fill it inherits. |
| `viewBox` | array of 4 numbers | no | The part of the fragment's coordinates drawn onto the box, `[x, y, width, height]`, stretched to it. Without it, the fragment is in design units, its origin at the box's start on the baseline. |

A computed span (`runsExpr`) gives these as values.

- **One unit.** The span's characters are one unbreakable unit, `width` wide: none is measured or drawn as text, there
  is no break opportunity and no caret stop among them, no space among them stretches, a line feed among them ends no
  paragraph, and a [given break](#given-breaks) among them is passed over. The characters stay the layer's text: the positions of [Given breaks](#given-breaks) count them, the
  [selection](#text-selection) takes them whole and copies them, and a double click takes them with the word they stand
  in. A span with an empty `text` has no box.
- **Line height.** With `p` the paragraph's pitch (`lineHeight × size`) and `s` its `size`, a line holds a box that
  reaches at most `p / 2 + 0.3 s` above its baseline and `p / 2 − 0.3 s` below it. A line with a box that reaches
  further is as much higher on that side - by the greatest such excess of its boxes -, its baseline that much lower for
  an excess above; the lines after it follow. The rule uses no face's metrics, so an author that paginates by its own
  measure has the same heights.
- **Drawing.** The box stands on the line's baseline at its unit's place. A layer's boxes are one [svg
  op](/spec/draw-list#svg) after its runs op, so over the selection's highlight.

### Justification and placement

- **Justify.** With `align: "justify"`, each line other than a paragraph's last is set to the box's width: each of its
  spaces' advances grows by `δ = (W − L) / n`, its `n` spaces sharing the difference equally. A paragraph's last line,
  which a forced break or the text's end closes, is set at its natural width, at the left. Greedy lines are justified
  so too.
- **Shrunk lines.** A line wider than `W` at its natural width (an optimal breaking shrinks its glue) is set to `W`
  whatever the alignment, by the same `δ`, which is then negative, but never below `−shrink × Z₀ / n`, `Z₀` its
  spaces' advances: an overfull line shrinks its spaces that far and overflows the box. A line with no spaces is set at
  its natural width.
- **Alignment.** Other than justified, each line is placed across the box as `align` says, by its width as set.
- **Indents.** A paragraph's first line is set `indent` further in. A line that continues a paragraph is set in by
  `hang`, when it is not `0`, plus the advance of the spaces and tabs the paragraph begins with, so that a continued
  line of a listing stays under its own code. An inset is taken from the room a line is aligned in, and moves its
  places for the pointer and the selection with it. It does not narrow the width the lines are broken at, justified to
  or shrunk to: a layer that insets lines gives breaks, or a box, that leave the room. The one line of a
  [selectable](#text-selection) layer that is not broken at its box's width takes no `indent`: it is drawn where it
  would be without `selectable`.
- **Lines.** The lines are `lineHeight × size` apart, `size` the first run's - one with taller
  [boxes](#inline-boxes) further -, and placed as one block in the box (less its `padding`) as `valign` says, from the top by default; each line's line box (the face's ascent and descent) is
  centred in its pitch. A unit is drawn at its origin from the line's start plus `δ` for each of the line's spaces
  before it; the spaces that hang and the soft hyphens not broken at are not drawn.
- **Draw list.** A paragraph is a [runs op](/spec/draw-list#runs), with its lines.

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
| `passKeys` | array of string | Free text's: key names ([key events](/spec/interaction#events)) the edit does not use: each goes to the edited instance's `key` handler and then those of its ancestors, with Shift as held, and the edit goes on, as a search field's Enter and Escape. |
| `activate` | string | `"click"` (the default): a click begins the edit; `"doubleClick"`: a double click, Enter, Space or F2 does; `"key"`: none of those does ([Beginning an edit](#beginning-an-edit)). |
| `multiline` | boolean | If true, free text is edited over several lines, as [Multi-line input](#multi-line-input) defines. Ignored without `text`. |
| `scroll` | string | A multi-line input's: the state member that holds its vertical scroll offset, in design units. |
| `contentHeight` | string | A multi-line input's: the state member the runtime writes its text's height to, in design units. |
| `goTo` | string | A multi-line input's: a state member through which a place in the text is given, as [Places](#places) defines. |
| `place` | string | A multi-line input's: the state member the runtime writes the view's place in the text to, as [Places](#places) defines. |
| `decorate` | Expression or `{ "fn" }` | A multi-line input's: the function that styles its text, as [Decorated input](#decorated-input) defines. |
| `decorateData` | string | A decorated input's: the state member whose value `decorate` is given as `data`. |
| `caret`, `selection`, `selectionText` | Color | The caret's colour, the selection's, and the selected text's. |
| `selectionAlpha` | number | The selection's opacity. Defaults to `0.35`. |

While a field is edited, a press elsewhere or Tab commits the edit; Enter commits it, except in a multi-line input;
Escape ends it without a commit. A commit runs `commit` whether or not the text changed, with one exception: a
double-click field's free-text edit that ends with no change made to its text, or every change undone, commits nothing.
Left and Right move the caret by a character, with Ctrl (Cmd) by a word; Home and End to the text's ends; Backspace and
Delete remove a character, with Ctrl a word; Shift with a caret key extends the selection. Ctrl (Cmd) with A selects
all, with C, X and V copies, cuts and pastes, with Z undoes, and with Shift+Z or Y redoes. A runtime MUST pass any other
key held with Ctrl or Cmd on as a [key event](/spec/interaction#events), to the edited instance's `key` handler and then
those of its ancestors, as when nothing is edited, and the edit goes on: a component's Cmd+S reaches it while its text
is edited. Typed control characters are ignored. Pasted free text loses its control characters except tabs, and, in a
single-line field, its line breaks.

*Informative.* The reference core counts a Backspace at the text's start, or a Delete at its end, as a change, so such
an edit commits its unchanged text: a defect.

A press that begins an edit puts the caret where it was pressed, with nothing selected (unless `selectAll`). A runtime
that has not yet laid out the field's text when it is pressed keeps the press and places the caret there as soon as the
text is laid out; a key before then acts at the text's end, and MUST NOT replace the text. Select all drops a press
still to be placed.

With Shift held, a press on a free-text field while it is edited moves the caret to where it was pressed and extends the
selection to there, from its anchor, as a drag from it would; soon after another press, it still extends. A drag then
goes on from the same anchor.

### Beginning an edit

Besides a click, a double click or keys, as `activate` says, an edit begins when a handler of the instance asks for it
with [`$edit`](/spec/interaction#beginning-an-edit), and F2 begins that of a
[selected option](/spec/input#selected-options). An input with `"activate": "key"` begins an edit in these two ways
only, as a name that is renamed is: a press on it is its instance's, as if the layer had no input, and Enter, Space or
F2 on that instance, while it has focus, does not begin it.

While an instance's view has a truthy member `disabled`, none of its inputs begins an edit, in any way.

### Multi-line input

An input with `text` and `multiline` lays out its text in lines in its box, less the layer's `padding`, whether it is
edited or not. A layer with `runs` is laid out in its first run's style, as its edit is drawn.

- **Lines.** The text is split into paragraphs at each U+000A, and each is broken as
  [Paragraph layout](#paragraph-layout)'s greedy breaking breaks it, whatever the layer's `breaking`: a line takes as
  many glyphs as fit the box's width, the glyphs placed as on a line of runs (their advances, `letterSpacing`, `kern`).
  A line may break after a space (U+0020) or a tab, and the spaces at a break hang past the line's end, not counted in
  its width; or at a soft hyphen, which shows a hyphen-minus there and nothing where the line does not break. A word
  wider than the line breaks between glyphs, never inside a character. This is what CSS `white-space: pre-wrap` with
  `overflow-wrap: anywhere` gives for text whose break opportunities are its spaces.
- **Placement.** Lines are `lineHeight × size` apart (the pitch), the first at the top of the box; `valign` does not
  apply. Each line is aligned across the box as `align` says ([Text](#text)), `"justify"` read as `"left"`, and its
  line box (the face's ascent and descent) is centred in its pitch. The text is clipped to the layer's box. The content
  height is the number of lines times the pitch.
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

#### Places

A place is an offset in the input's text, in UTF-16 code units.

- **`goTo`.** When the member it names holds a number of 0 or more after a frame that lays the input out, and the instance
  is not disabled, the runtime sets the member to -1, begins the input's edit if it is not under way (an edit under way
  elsewhere is committed first), gives it the focus, puts the caret at that place (clamped to the text; the second unit
  of a surrogate pair counts as the first) with nothing selected, and scrolls the line holding it to the top of the box,
  as far as the text allows.
- **`place`.** While the input is edited and the caret's line is in sight, the runtime writes the caret's place to the
  member it names. Otherwise, when the scroll offset changed or the member holds no number of 0 or more, it writes the
  place at which the first line in sight starts. Else the member keeps its value, so ending an edit without scrolling
  keeps the caret's place. A change is written as a state patch after the frame. An application that gives the input
  another text sets the member to -1.

### Decorated input

A multi-line input with `decorate` draws its text styled - headings, emphasis, code, marks that show only near the
caret - while its value stays the plain source: the caret, the selection, the clipboard, undo and what is committed are
places in that text. The format knows nothing of any markup language.

```json
"input": { "text": true, "multiline": true, "value": "s.body", "commit": "({ body: v })",
           "decorate": { "fn": "markdown#decorate" } }
```

`decorate` is an expression in which `text`, `caret`, `state`, `within` and `data` are in scope, or `{ "fn": … }`, a
[module's function](/spec/document#code-modules) called `f(text, caret, state, within, data)`. It is called for **one
paragraph at a time**, the text between two line feeds:

| Argument | Value |
|---|---|
| `text` | The paragraph, without its line feed. |
| `caret` | The caret's offset in it, in UTF-16 code units, from 0 to `text.length`; `null` when the caret is in another paragraph, or the input is not edited. |
| `state` | What the paragraph before returned as its `state`; `null` for the first. |
| `within` | `true` for a paragraph that [watches](#blocks-that-watch-the-caret) the block the caret is in, when it is called as within it; else `false`. |
| `data` | The value of the state member `decorateData` names; `null` without one. |

It returns an array of spans, or `{ "spans": [...], "state": any JSON, "fold": …, "joins": boolean, "watches": boolean }`,
whose `state` is handed to the next paragraph (an open code fence, a list's depth), `null` when it is left out, whose
`fold` is a [fold](#folds), and whose `joins` and `watches` are [below](#blocks-that-watch-the-caret). A span is `{ "from", "to", "style" }`, `from` and
`to` UTF-16 offsets in the paragraph, held to it. Spans may overlap: each stretch's style is the styles of the spans
over it laid one on another in the array's order, member by member. Every member of a style is optional, and a value of
another kind than its member's is ignored:

| `style` member | Value |
|---|---|
| `font` | A font family, as a layer's `font`. |
| `size` | In design units, above 0. |
| `weight` | 1 to 1000. |
| `italic` | `true`: the family's italic face. |
| `color` | A colour, or `"$key"`, the view's member `key`. |
| `background` | A colour or `"$key"`, filled behind the stretch, line by line, as high as its face's line box. |
| `radius` | The background's corner radius, in design units. |
| `hidden` | `true`: the stretch takes no room, is not drawn, is no break opportunity, and has no caret stop inside it; its two edges are stops. |
| `block` | The paragraph's block, of any span in it, whatever its stretch; later spans' members over earlier ones'. |
| `box` | The name of one of the host's [boxes](#boxes), drawn in place of the span's stretch while it can be. |
| `boxError` | A colour or `"$key"`: the text of a `box`'s stretch while the box of that name says it failed. |

A **block** sets a paragraph as a whole:

| `block` member | Value |
|---|---|
| `indent` | The inset of its lines from the left, in design units, wrapped lines included. |
| `before`, `after` | The space above and below the paragraph. |
| `panel` | `{ "color", "radius", "pad" }`: a fill across the input's box, less its `padding`, behind the paragraph. Paragraphs that follow one another with an equal panel share one. `pad` is the room above its first line, below its last, and left and right of its text, added to `indent`. |

An empty paragraph's line takes the style of all its spans, such as `{ "from": 0, "to": 0, "style": … }`.

**Purity.** The function reads its arguments, its module's constants, `token()` and `env`, and not the component's
state: a colour that follows the state is written `"$key"`, and a value that changes how the text is set is the member
`decorateData` names. It MUST give the same answer for the same arguments, tokens and environment. A runtime calls it
again for a paragraph only when its text, the caret in it, the incoming state or `within` differs, and for all of them
when the definition, the tokens, `data` or an `env` it reads change. A call has the
[budget](/spec/expressions#results-and-errors) of an expression. A call that throws, exceeds its budget or returns
nothing (`undefined`) leaves its paragraph plain and hands on the state it got. A call that returns a value of another
shape - neither an array nor an object, or an object whose `spans` is not an array - leaves its paragraph plain and
hands on `null`. A runtime reports a call that throws, exceeds its budget or returns another shape.

**Spreading a change.** When a new state reaches far, a runtime MAY spread it over frames: in one update it asks at
most 64 paragraphs only because their incoming state changed, the others keeping their decoration - without its boxes
and fold, which the state it had gave - and each frame after
carries the change on until it reaches the end or a paragraph hands on the state it did before. It asks for frames
until then. A call that exceeds its budget ends that update's calls, and is not made again until its paragraph changes.
While the pointer is held on the input the decorations stay as they were at the press, so that what is pointed at does
not move, and follow the caret once it is let go.

**Limits.** A paragraph takes its first 2000 spans, and at each place the last 32 over it apply. A runtime keeps at
least 1023 distinct styles and 256 distinct panels of the paragraphs shown, and MAY draw further ones plain. A style's
`size` over 100 000 is ignored, like a value of another kind; a block's lengths and a `radius` are held to 0..100 000.

**Layout.** A line is as tall as the tallest visible run on it, its size times the layer's `lineHeight`; the runs of a
line share one baseline, their greatest ascent and descent centred in it. A line with nothing visible is as tall as its
hidden runs. Left and Right, by characters and by words, step over a hidden stretch. Up, Down, Page Up and Page Down
keep the goal x across lines of any height. A click takes the nearest caret stop, one of the block's in the space above
it or in its panel's `pad`; where a hidden stretch ends a line, the stop after it. The
[draw list](/spec/draw-list#runs) says what its runs op holds.

#### Blocks that watch the caret

A paragraph's answer may depend on a caret in another paragraph of the same block - a code block's opening line, shown
while the caret is anywhere inside it. A result's `joins: true` says its paragraph is of one block with the paragraph
before it; paragraphs that follow one another so are a block, and any other begins one of its own. A result's
`watches: true` says its paragraph is to be asked again while the caret is in its block. Once every paragraph has been
asked with `within` false, the runtime calls the function again, with `within` true and the same `text`, `caret` and
`state` as before, for each paragraph that watches the block holding the caret's paragraph, the caret's own too. That
second answer sets the paragraph - its spans, block and fold -; the `state` handed to the next paragraph, `joins` and
`watches` are the first answer's. While the pointer is held on the input, the block is that of the caret as it was at
the press.

#### Boxes

A decorated input may show a drawing in place of a stretch of its text - a formula, a picture, a chip - while the text
stays its value. The decorator reads no state, so it names the drawing, and the **host** gives the drawings: in a state
patch it applies to the instance, the member `#boxes`, an object, is not state. Each of its members is merged into the
instance's boxes under its name: an object replaces the box of that name, `null` removes it, and any other value is
ignored; so is a `#boxes` that is no object. The boxes are not part of the state: no expression reads them, the host is
not told them back, and the runtime keeps them until the host removes them or the instance is destroyed, a change of
root included. A runtime keeps at least 4096, MAY refuse names past those, and reports it when it does.

| Box member | Type | Description |
|---|---|---|
| `width`, `ascent`, `descent` | number | Its advance and how far it reaches above and below the baseline, in **ems** of the stretch's size, so that one drawing serves text of every size. Each is finite and at least `0` (held to `1000`), `ascent + descent` above `0`; a box that lacks that has no size. |
| `svg` | string | The [SVG fragment](/spec/effects#svg-subset) drawn in it. Its `currentColor` is the stretch's `color`, as is the fill it inherits. |
| `viewBox` | array of 4 numbers | The part of the fragment's coordinates stretched onto the box. Without it, the fragment is in ems, its origin at the box's start on the baseline. |
| `center` | boolean | A line that holds nothing visible but this box, spaces and tabs aside, is centred across its block, whatever `align` says. |
| `error` | boolean | There is no drawing: the stretch stays text, in its `boxError` colour, if it has one. |
| `minScale` | number | The least the box is scaled to where its line is narrower than it is, held to 0..1; 0 when left out. A box that would have to be scaled below it has no size there: its stretch stays text. |

A span with a `box` is the box's stretch. Other spans may cut it: drawn as its box, it is one box in the style at its
start, whatever they hide further on; as text, each part keeps its own style. A box span whose stretch is hidden at its
start has no box; and of box spans over one another the later is the box, one it lies over, in whole or part, having
none. Two box spans side by side are two boxes. The stretch is **drawn as its box** while a box of
its name has a size and neither end of the selection - the caret, or the anchor - is strictly inside it; otherwise it is
text, as it is without `box`. So a name the host has given nothing yet, and a place put inside by the host or a drag,
show the source.

- **One unit.** A box is laid out as a paragraph's [inline box](#inline-boxes): none of its characters is measured or
  drawn as text, and there is no break opportunity and no caret stop among them; its two edges are stops. A box wider
  than its lines' width (the input's, less the block's `indent` and panel `pad`) is scaled down to it, ascent and
  descent alike - unless that is below its `minScale`: then it is not drawn.
- **Line height.** With `s` the stretch's size, `h` the layer's `lineHeight`, and `a` and `d` the box's ascent and
  descent as drawn, the box asks of its line a height of the greater of `h × s` and `a + d + (h − 1) × s`, with ascent
  `a` and descent `d`. A line with a box is at least its greatest ascent and descent high.
- **Everything else** is the text's: the value, the caret's places, the selection (which covers the box's width), the
  clipboard, undo and the commit.
- **Drawing.** An input's boxes are one [svg op](/spec/draw-list#svg) after its runs op, clipped to the input's box. A
  runtime draws them anew when the host changes them.

#### Folds

A paragraph at a time cannot hide the paragraphs before it, so a result's `fold`, `{ "lines": n, "box": name,
"from": offset, "error": colour }` (`from` left out: 0; `error` left out: none), asks for its paragraph and the `n`
before it to be drawn as one box: a formula or a figure written over several lines. With a `from` above 0, the box
stands for the text from that UTF-16 offset of the first of those paragraphs on (held to the paragraph's end): what is
before it - a list item's marker, say - stays text as decorated, before the box. A runtime ignores a fold whose paragraphs would begin before the text's
first, or at or before the last paragraph of a fold before it.

- It is **taken** while the box of that name has a size, the caret is in none of its paragraphs (their ends included)
  and the anchor is not strictly inside them. Else the paragraphs are drawn as decorated; while the box of that name
  says it failed, all their text is in the `error` colour.
- A taken fold is one paragraph holding one box, its stretch the folded paragraphs' text from `from`, the line feeds
  between them included, in the input's own style: the box's ems are of the input's `size`. Before the box it holds the
  first paragraph's text up to `from`, in its spans' styles. Its block has the last paragraph's `indent` (less its
  panel's `pad`) - the first's where `from` is above 0 -, the first's `before`, the last's `after`, and no panel. The
  caret is in it, and opens it, anywhere in its paragraphs, what is before `from` included. The box's line is the lines'
  width less that text's advance: a wider box is scaled to it (and judged against its `minScale` by it), so that
  it stays on that line. A box span that reaches past `from` is text there.
- **Up and Down** (and Page Up and Page Down) that reach it put the caret at its start from above and at its end from
  below, whatever the goal x, which is kept. Left, Right, a click and a drag take its stops as any box's.

## Text selection

A text or runs layer with `selectable: true` holds text that the user can select and copy, as in a reader of documents.
`selectable` is ignored on a layer with an `input`: an edited field has a selection of its own ([Text input](#text-input)),
and a field being edited keeps it. It is ignored too on an instance that is a **control** - one whose interaction has a
`press`, `drag`, `release`, `click` or `dblclick` handler, or that is `focusable`, or has an `input` -: a control's text
is the control's, and the pointer and the keys are its as they would be without `selectable`.

- **Layout.** A selectable layer is a [paragraph](#paragraph-layout): the runtime lays out its text, so that it knows
  where each character is drawn. One that wraps, gives `breaking` or is justified is broken at its box's width (greedily
  unless it gives `breaking`) and placed as a paragraph is: by default at the left and from the top. Any other is broken
  only at its line feeds, as the line it would otherwise be, and keeps its alignment: `align` and `valign` as the layer
  gives them, else [Text](#text)'s defaults - `"left"` for a text layer, `"center"` for a runs layer; a text layer placed
  by its advances, as text is, a runs layer by its ink unless its `alignBy` says otherwise -, and its line is
  drawn where it would be without `selectable`, across and down. Selectable changes where the pointer finds characters,
  not where they are drawn. Its op is a paragraph's [runs op](/spec/draw-list#runs).
- **The selection.** A root has at most one selection. Its selectable layers are ordered as they are drawn: an
  instance's layers in the order of its `layers`, then its children as they are drawn
  ([Order and grouping](/spec/draw-list#order-and-grouping)). The selection runs from an **anchor** to a **focus**,
  each a place `{ path, layer, offset }`: the instance's path, the layer's index in its `layers`, and an offset in
  UTF-16 code units into the layer's text (its runs' texts one after another, as [Paragraph layout](#paragraph-layout)
  counts them, a line feed one unit). It covers the text between them in that order, whichever comes first, and
  nothing while they meet. Each frame, before it is drawn, a selection with an end in a layer that frame does not draw
  (its instance gone or hidden, its `when` false) is dropped, and the context menu over it closed; an offset past the end
  of a text that grew shorter is kept at its end.
- **Places.** A point in a selectable layer's box is at the [caret stop](#multi-line-input) nearest it on the line under
  it (the first line when it is above them, the last when below). On a justified or shrunk line each stop is where its
  character is drawn: its line's `δ` added for each of the line's spaces before it.
- **Press and drag.** A press is on selectable text when, from the instance under the pointer up through its ancestors,
  an instance that is not a control has a selectable layer whose box holds the point, and no instance before it on the
  way up is a control. Such a press puts the anchor and the focus there, and a drag moves the focus with the pointer. During a drag, a point outside every selectable
  layer is at the end of the last layer in drawing order whose box starts above the point, when the point is below that
  box, and at its nearest place when beside it; above them all, it is at the first layer's start. A drag past the edge of
  an ancestor of the anchor's instance that scrolls (it gives `wheelScroll`) scrolls it by as far as the pointer is past
  the edge, within its content; the innermost that can scroll does.
- **Clicks.** A press on selectable text is not given to the instances' handlers while it may become a selection. One
  released without having been a drag is a plain click: nothing is selected, and the instances are given its press,
  release and click as if the runtime had not held it back. A second press soon after the first and near it (a double
  click) selects the word under it - from after the white space before the place to the white space after it, as a
  multi-line input's double click does -, and a third the layer's whole text. With Shift held, a press on selectable text
  moves the focus there and keeps the anchor.
- **Clearing.** A press where no selectable text is clears the selection, and goes on to the instances as before.
- **Keys.** While nothing is edited, a key that no instance takes ([Events](/spec/interaction#events)) is the
  selection's: Ctrl or Cmd with A selects all the root's selectable text, from the first layer's start to the last
  one's end; with C it copies the selection; Escape clears it. The host's own Copy and Select All commands, while
  nothing is edited, do the same.
- **Highlight.** The selected part of each line is drawn under the line's glyphs, as a fill of its runs op: from where
  the selection starts on the line, or the line's start, to where it ends, or the line's end with the spaces it breaks
  at - and 0.3 em past it when the line ends a paragraph whose line feed is selected -, the line's height (its pitch,
  and what its [inline boxes](#inline-boxes) add). Its colour
  is the `selection` design token's, drawn at that colour's alpha when it is below 1 and at 0.35 otherwise; without the
  token, `#3d7bd9` at 0.35.
- **Copy.** The copied text is each selectable layer's selected part, in order, two line feeds (U+000A) between two
  parts, except between cells ([below](#text-selection)); a layer the selection leaves nothing of gives none. A part is its characters as UTF-8, a line feed between two
  of its paragraphs, with its soft hyphens (U+00AD) left out: a line broken at one shows a hyphen-minus, but the word is
  whole in the copy. The runtime gives the copied text to the host's [clipboard](/spec/host#clipboard).
- **Cells.** A selectable layer whose `cell` is an object with a `table` and a `row`, each a string or a number, is a
  cell; any other value of `cell` is as if absent. Between two parts that are cells of the same table (equal `table`
  values, of the same JSON type), the copy puts a tab (U+0009) when their `row` values are equal too, and one line feed
  when they are not; between any other two parts, two line feeds. An empty cell - its text of no characters - that is
  after the selection's first layer and before its last one in drawing order gives an empty part, so that its row keeps
  its columns. A table's cells are so drawn row by row, each row's from its first column. *Informative.* A table copied
  so pastes into a spreadsheet as its rows and columns; `cellExpr` computes a cell's table and row, as any property is
  computed.
- **Cursor.** Over selectable text, and while a selection is dragged, the [cursor](/spec/host#cursor) is `"text"` (an
  I-beam), unless an instance under the pointer gives its own.

### Context menu

While nothing is edited, a secondary press ([Input model](/spec/input#input-model): a right-click, a long press) on
selectable text opens the runtime's **context menu** at the pointer, and no `context` event is given. On the selection,
the menu's Copy is enabled; anywhere else on selectable text, the selection is first cleared and Copy is disabled. A
secondary press where the menu does not open is the instances' `context` event, or the field's
[`input.menu`](/spec/host#commands). While something is selected, Shift+F10 or the menu key (`ContextMenu`) opens the
menu at the selection's focus, at the bottom of its line. While the menu is open the pointer is its: a press outside it
only closes it, and the runtime tells its host of no [region](/spec/input#regions) under a point, so that a press on a
window's drag region moves no window.

- **Items.** Copy, enabled only while something is selected (shown disabled otherwise); a separator; Select All. Then,
  for the instance whose text it opened on and each of its ancestors to the root, each that gives `contextItems`: a
  separator and those items. Copy's shortcut is labelled `"⌘C"` and Select All's `"⌘A"` when `env.platform` is
  `"macos"` or `"ios"`, and `"Ctrl+C"` and `"Ctrl+A"` otherwise.
- **`contextItems`**, a member of a component's widget, is an array of items:
  `{ label, command, shortcut?, enabled?, swatch? }` (`enabled` defaults to `true`; `shortcut` is a label only, not a
  binding), or `{ separator: true }`. `swatch` is a colour, or a whole token reference `"{a.b}"` read from the design
  tokens as the menu opens: [swatch items](#swatch-rows) are drawn as colours, not as words. An entry with no
  label or no command is left out. Choosing an item gives the host the [command](/spec/interaction#commands)
  `{ "method": command, "params": { "text": t }, "from": path }`, `t` the copied text of the selection (`""` when
  nothing is selected) and `path` the instance's whose text the menu opened on.
- **Place.** The menu's top-left corner is at the point it opens at. Where it would cross the window's right edge it
  opens to the point's left, and where it would cross the bottom edge, above it; it is then moved to lie in the window
  as far as it fits.
- **Pointer and keys.** The pointer highlights the item under it that can be chosen (not a separator, not a disabled
  one); a press and a release on such an item chooses it. Up and Down move the highlight to the next item that can be
  chosen, round; Enter or Space chooses the highlighted item. Escape or Tab closes the menu; another key closes it and is
  then handled as if it had not been open. A press outside it closes it and is given to nothing else. A wheel closes it. Choosing an item
  closes the menu: Copy copies the selection, Select All selects all, any other gives its command.
- <a id="swatch-rows"></a>**Swatch rows.** Items with a `swatch` that follow one another are one row, each a dot of
  its colour; the item's `label` is the dot's name, which a host with [tooltips](/spec/document#the-widget-object)
  shows over the highlighted one (the runtime gives it as the hovered part's tooltip, its cell the part's box). The
  pointer highlights the dot under it. Up and Down take the row as one item, going to its first dot that can be chosen;
  Left and Right move along it, stopping at its ends. On any other item, Left and Right are keys like others. A runtime
  that draws no swatches shows each as an item with its label. A part's [menu](/spec/interaction#part-menus) takes
  them too.
- **Drawing.** The menu is drawn over everything: the last op of the [draw list](/spec/draw-list#order-and-grouping),
  a group whose `path` is `"#menu"`, its ops the format's own (shape and text ops). Its look is the runtime's, from the
  design tokens `menu.background`, `menu.text`, `menu.shortcut` (the shortcuts' labels), `menu.highlight` and
  `menu.highlightBorder` (the highlighted row's fill and outline), `menu.separator`, `menu.shadow`, `menu.radius` and
  `menu.size` (its labels' size, `13` by default), each defaulting to a light or a dark look as `env.dark` says.
  *Informative.* The reference core draws a panel with rounded corners and a soft drop shadow; each row its label at the
  left and its shortcut at the right in the dimmer colour; the highlighted row a rounded fill with an outline; a disabled
  item at 40% opacity.

The host reads, sets and clears the selection ([Selection](/spec/host#selection)). A selection it sets is taken as
`{ anchor, focus }` and is checked by the next frame like any other; clearing it also closes the menu.

## Image

| Property | Type | Required | Description |
|---|---|---|---|
| `image` | string | yes | An asset name, or `"$key"` for the name held by the view's member `key`. |
| `frames` | integer | no | The number of frames when the image is a **filmstrip**, a stack of frames of equal height from top to bottom. Defaults to `1`. |
| `frameBy` | string | no | The view member, a number in 0..1, that picks the frame. The frame drawn is `round(v × (frames − 1))`. |
| `fit` | string | no | The CSS `object-fit`, one of `"fill"` (the default), `"contain"` or `"cover"`. |
| `radius` | number or [number, number, number, number] | no | The corner radii of the layer's box, as a [shape](#shape)'s `radius` gives a rect's. The picture is clipped to the box with its corners so cut. If absent, the corners are square. |

Assets are PNG, JPEG, WebP or SVG. A missing asset draws nothing.

An image's corners are the `"round"` ones of [Corners](#shape). They are the box's, not the picture's: where `fit` leaves
a part of the box empty, as `"contain"` may, a corner of the picture within it stays as it is.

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
