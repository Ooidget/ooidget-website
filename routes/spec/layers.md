---
title: Layers
description: Widget drawing primitives—shapes, text, paragraphs, text inputs, selection, context menus, images, SVG, nested components, and host-drawn boxes.
section: Drawing
order: 10
---

# Layers

A widget's `layers` array paints in order from back to front. Each layer is a JSON object whose **kind** is determined
by the first matching key in this precedence order: `kind` (an [extension](/spec/extensions#names) layer kind), `use`,
`slot`, `primitive`, `paint`, `image`, `svg` / `svgExpr`, `shape` / `style` / `pathExpr`, `text` / `runs`. A layer
matching none of these keys is treated as unknown and skipped (applying [fallbacks](/spec/extensions#fallbacks) if
present). Each rendered layer emits an operation in the frame's [draw list](/spec/draw-list#ops) with all computed
properties evaluated.

## Common properties

| Property | Type | Required | Description |
|---|---|---|---|
| `when` | Expression&lt;boolean&gt; | no | Condition controlling whether the layer draws. Always drawn if omitted. |
| `frame` | [Frame](#frames) | no | Layer box anchored to the instance's edges. |
| `box` | [number, number, number, number] | no | Fixed `[x, y, width, height]` box. Ignored when `frame` is present. |
| `boxExpr` | Expression&lt;box&gt; | no | Computed `[x, y, width, height]` box. Overrides `frame` and `box` when it returns a valid box. |
| `opacity` | number | no | Layer opacity in `0..1`. Defaults to `1`. |
| `opacityExpr` | Expression&lt;number&gt; | no | Computed opacity, clamped to `0..1`. Overrides `opacity`. |
| `rotate` | number or Expression&lt;number&gt; | no | Clockwise rotation in degrees around the center of the layer's box. Rotates only the outline while keeping lighting, gradients, and shadows fixed in root coordinates—ideal for rotating knob rims or pointers. Defaults to `0`. |
| `clip` | boolean | no | If `true`, clips the layer to its box. |
| `region` | string | no | Exposes the layer's box as a named hit-test [region](/spec/input#regions). |
| `blend` | string | no | Compositing [blend mode](#blending). Defaults to `"normal"`. May also be computed via `blendExpr`. |
| `snap` | string | no | `"hairline"` snaps shape or SVG strokes to device pixels ([Pixel snap](#pixel-snap)). Defaults to `"none"`. |

If none of `frame`, `box`, or `boxExpr` is given, the layer fills the entire instance (`[0, 0, ui.w, ui.h]`).

## Computed properties

Any property on a layer—or inside its effects, gradients, or gradient stops—can be computed dynamically by adding an
`Expr` suffix (`nameExpr`). On each frame, the runtime evaluates the [expression](/spec/expressions) and assigns its
result to `name` using `name`'s expected type. When both `name` and `nameExpr` are present, `nameExpr` takes
precedence.

```json
{ "shape": "rect", "radius": 6, "effects": [
  { "type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'" },
  { "type": "stroke", "color": "#ffffff", "widthExpr": "ui.hover ? 2 : 1" }
] }
```

- Evaluating to `undefined` leaves `name` at its static value (or absent). Any other value replaces `name` as if
  authored directly in JSON.
- Computed values are resolved on the authored layer before merging any referenced `style`, so effect indices refer to
  the layer's authored `effects` array.
- `pathExpr`, `opacityExpr`, `boxExpr`, and `svgExpr` follow this same mechanism with additional details in their
  respective sections.
- `when`, text `text`, and text-input `value`, `commit`, and `decorate` are already expressions and have no `*Expr`
  variant.
- **Computed runs:** `runsExpr` dynamically generates a runs layer's spans array. Properties inside generated span
  objects are literal values rather than expressions (`text` is used directly as a string, defaulting to `""` if not a
  string). The layer MUST still include a `runs` property (such as `[]`) to be recognized as a runs layer.

## Blending

`blend` on a layer or child entry ([The child entry](/spec/children#the-child-entry)) accepts any `<blend-mode>` from
Compositing and Blending Level 1 [[COMPOSITING-1](/spec/references#compositing-1)] (`normal`, `multiply`, `screen`,
`overlay`, `darken`, `lighten`, `color-dodge`, `color-burn`, `hard-light`, `soft-light`, `difference`, `exclusion`,
`hue`, `saturation`, `color`, `luminosity`) plus `plus-lighter` from Level 2. Any other value falls back to `normal`.

```json
{ "shape": "circle", "box": [8, 8, 48, 48], "blend": "luminosity",
  "effects": [{ "type": "fill", "radial": { "cx": 0.35, "cy": 0.3, "rx": 0.8, "ry": 0.8, "stops": [[0, "#d0d0d0"], [1, "#3a3a3a"]] } }] }
{ "use": "knob", "isolate": false }
```

**Backdrop and isolation.** A blended layer blends against everything painted before it inside its nearest isolated
group: prior layers of its own instance, and (through non-isolated parents) prior content from ancestor instances. Every
instance is isolated by default so components render consistently anywhere they are placed; setting `"isolate": false`
creates a pass-through group whose blended layers interact with the backdrop behind the component. The root is always
isolated. Any instance with `blend !== "normal"` or `opacity < 1` is automatically isolated regardless of `isolate`,
matching CSS compositing rules. An instance with `clip: true` also isolates its children.

**Color math.** Blending operates on unpremultiplied sRGB-encoded channels (`0..1`) composited source-over with layer
alpha per Compositing and Blending Level 1 (`Cs' = (1 − αb) · Cs + αb · B(Cb, Cs)`), not in linear light. Runtimes
SHOULD compute in at least single precision with single rounding, using the current Recommendation formulas for
`color-dodge` and `color-burn` (`B(0, Cs) = 0`, `B(1, Cs) = 1`). Conformance tolerance is 1 level per 8-bit channel
(2 levels for translucent `difference` and `exclusion`, which 8-bit premultiplied renderers round twice).

**Performance note.** Blended layers and isolated groups containing blending composite via an intermediate buffer over
their affected bounds. Runtimes MAY cache static isolated instances, but MUST NOT bake a blended layer into a cached
backdrop image that excludes what lies beneath it.

*Informative.* Web runtimes map `blend` to CSS `mix-blend-mode` and isolated groups to `isolation: isolate`, avoiding
extra isolation triggers (opacity, filters, masks, clips) on pass-through groups. SVG `feBlend` is not used because SVG
filters cannot sample the underlying scene backdrop.

## Pixel snap

Setting `"snap": "hairline"` on a shape or SVG layer aligns axis-aligned strokes crisply to device pixels at any scale
factor. Letting `k` be the effective device pixels per design unit (including zoom and root scale):

- Each stroke width `w` snaps to `max(1, round(w × k)) / k` (an integer number of device pixels, at least 1).
- Each horizontal or vertical stroke centerline segment shifts by less than 0.5 device pixels to land on a pixel center
  for odd pixel widths, or on a pixel boundary for even pixel widths; corners joining horizontal and vertical segments
  receive both adjustments.
- Curved segments keep their shape, with their endpoints and adjacent control points moving alongside connecting
  straight segments.

On shape layers, snapped `stroke` effects are rendered as filled bands offset outward and inward by half the snapped
width with miter joins (beveled beyond miter limit 4), ensuring crisp square right-angle corners across all renderers.
On SVG layers, snapping applies to untransformed `rect`, `line`, `polyline`, `polygon`, and straight `path` segments,
rounding all `stroke-width` values to whole pixels while leaving other elements untouched. Fills, shadows, and rotated
shape layers are not snapped. Snapped geometry recomputes whenever DPR or subpixel placement changes.

*Informative.* Runtimes compute explicit snapped coordinates rather than relying on SVG `shape-rendering`, whose
behavior varies across engines.

## Frames

A **frame** positions a box relative to its containing instance's edges, following CSS absolute positioning
[[CSS2](/spec/references#css2) §9.3]. `l`, `t`, `r`, and `b` correspond to `left`, `top`, `right`, and `bottom`; `w`
and `h` correspond to `width` and `height`. Each accepts a number or `Expression<number>`.

To compute a frame's `[x, y, w, h]` inside an area of width *W* and height *H*:

<ol class="algo">
<li>Let <var>w</var> be <code>w</code> if present, else <var>W</var>. Let <var>h</var> be <code>h</code> if present, else <var>H</var>.</li>
<li>If both <code>l</code> and <code>r</code> are present, set <var>x</var> = <code>l</code> and <var>w</var> = <var>W</var> − <code>l</code> − <code>r</code>. Else if only <code>l</code> is present, <var>x</var> = <code>l</code>. Else if only <code>r</code> is present, <var>x</var> = <var>W</var> − <code>r</code> − <var>w</var>. Else center horizontally: <var>x</var> = (<var>W</var> − <var>w</var>) / 2.</li>
<li>Compute <var>y</var> and <var>h</var> from <code>t</code>, <code>b</code>, and <var>H</var> identically.</li>
<li>Return [<var>x</var>, <var>y</var>, <var>w</var>, <var>h</var>].</li>
</ol>

## Shape

A shape layer defines a vector outline painted by its [effects](/spec/effects).

| Property | Type | Required | Description |
|---|---|---|---|
| `shape` | string | yes | `"rect"`, `"ellipse"`, or `"path"`. |
| `radius` | number or [number, number, number, number] | no | Corner radii for `"rect"` (top-left, top-right, bottom-right, bottom-left), each clamped to half the shorter side. Shorter arrays repeat their last value. |
| `corner` | string | no | Corner geometry for `"rect"`: `"round"` (default), `"smooth"`, `"chamfer"`, or `"notch"`. |
| `smoothing` | number (0..1) | no | Squircle curvature factor for `"smooth"` corners. Defaults to `0.6`. |
| `d` | string | for `path` | SVG path data [[SVG2](/spec/references#svg2) §9.3] in layer box coordinates. |
| `pathExpr` | Expression&lt;string&gt; | no | Computed SVG path data; implies `shape: "path"`. |
| `effects` | array of [Effect](/spec/effects) | no | Ordered list of visual effects. If omitted, nothing paints. |
| `style` | string | no | Named [style](/spec/styles-tokens#styles) whose `radius` and `effects` prepend to this layer's own; implies `shape: "rect"`. |

**Corners.** Each corner of a `"rect"` with radius `r` replaces the corner between distance `r` along each adjacent
side with:

- `"round"`: a quarter-circle arc of radius `r`, centered `r` inward from both edges.
- `"smooth"`: a quarter superellipse `|x / e|ⁿ + |y / e|ⁿ = 1` with `n = 2 + 3 × smoothing`, centered `e` inward from
  both edges where `e = min(r × (1 + smoothing), shortSide / 2)`. At `smoothing: 0`, this matches `"round"`; higher
  values produce continuous-curvature squircles.
- `"chamfer"`: a straight bevel segment connecting the two points.
- `"notch"`: an inward-curving quarter circle of radius `r` centered on the corner vertex.

All effects follow this exact corner outline. Runtimes sample curved corners at 16 equal angular steps so web paths
and native renderers share identical geometry.

## Text

| Property | Type | Required | Description |
|---|---|---|---|
| `text` | Expression&lt;string&gt; | yes | Expression producing the displayed string (literal strings must be quoted inside the expression, e.g. `"'Play'"`). |
| `size` | number | no | Font size in design units. Defaults to `12`. |
| `color` | Color | no | Text color ([CSS Color](/spec/effects#color)). Defaults to `#000000`. |
| `font` | string | no | CSS `font-family` fallback list [[CSS-FONTS](/spec/references#css-fonts)]. |
| `weight` | number | no | CSS `font-weight` (`1`–`1000`). Defaults to `400`. |
| `italic` | boolean | no | Selects the italic face (`font-style: italic`). Defaults to `false`. |
| `align` | string | no | Horizontal alignment: `"left"`, `"center"`, `"right"`, or `"justify"` ([Paragraph layout](#paragraph-layout)). Defaults to `"left"` for text layers and multi-line/paragraph layers, and `"center"` for single-line `runs` layers. |
| `alignBy` | string | no | Alignment metric for `runs`: `"ink"` (glyph ink bounding box excluding outer side bearings) or `"advance"` (glyph advance box, matching CSS). Defaults to `"ink"` for single-line `runs` layers, and `"advance"` for plain text, paragraphs, and multi-line inputs. |
| `valign` | string | no | Vertical alignment: `"top"`, `"middle"`, or `"bottom"` (`"center"` aliases `"middle"`). Defaults to `"middle"` for single-line layers and `"top"` for wrapped layers. |
| `wrap` | boolean | no | Wraps text to the layer box width when `true`. Single line if omitted. |
| `breaking` | string | no | `"greedy"` or `"optimal"`—enables [Paragraph layout](#paragraph-layout) using that line-breaking mode (unrecognized values fall back to `"greedy"`). |
| `lineHeight` | number | no | Baseline-to-baseline spacing in multiples of `size` for wrapped text. Defaults to `1.35`. |
| `runs` | array | no | Styled spans used instead of `text`: each `{ "text": Expression<string>, ...textProps }`, or an [inline box](#inline-boxes) inside a paragraph. |
| `selectable` | boolean | no | Enables user [text selection](#text-selection) and copying. |
| `cell` | object | no | Table cell metadata `{ "table": t, "row": r }` (strings or numbers) on a selectable layer for tabular copy formatting ([Text selection](#text-selection)). |
| `breaks` | array of number | no | Explicit UTF-16 line-start offsets ([Given breaks](#given-breaks)), enabling [Paragraph layout](#paragraph-layout). |
| `indent` | number | no | First-line indentation for paragraphs in design units. Defaults to `0`. |
| `hang` | number | no | Hanging indentation for wrapped continuation lines in design units. Defaults to `0`. |
| `tabSize` | number | no | Tab-stop spacing in space-character advances for paragraphs. Defaults to `0` (disabled). |

Single-line text aligns its font line box (ascent + descent, like CSS `line-height: normal`) vertically according to
`valign`; wrapped text aligns the entire multi-line block with baselines spaced `lineHeight × size` apart. A non-paragraph
`runs` layer sets its spans on one centered line unless `align` overrides it. Soft hyphens (`U+00AD`) have zero advance
and render as hyphen-minus (`U+002D`) only at a soft-hyphen line break (never on non-wrapping `runs` lines).

Text shaping and layout follow CSS Text [[CSS-TEXT](/spec/references#css-text)]. Runtimes MUST pick the first available
family in `font`—checking document-declared [fonts](/spec/document#fonts) first, then system fonts, then the host's
default sans-serif.

## Paragraph layout

Any `text` or `runs` layer specifying `breaking`, `breaks`, `align: "justify"`, or `selectable: true` is laid out as a
**paragraph** by the runtime regardless of `wrap`. Paragraph line breaks depend strictly on measured glyph advances,
box width, and paragraph options, so any two runtimes with matching glyph metrics MUST produce identical lines. Layers
with `input` are not paragraphs (though [multi-line inputs](#multi-line-input) reuse the greedy breaker below).

- **Runs.** A `text` layer acts as a single run; a `runs` layer merges each span's style properties (`font`, `size`,
  `weight`, `italic`, `letterSpacing`, `kern`) over the layer's base style.
- **Units and widths.** Offsets count UTF-16 code units across concatenated runs. Each unit is measured in its run's
  style and placed sequentially by advance + `letterSpacing` (or optical ink spacing with `kern: "optical"`). Soft
  hyphens (`U+00AD`) have zero width.
- **Tab stops.** When `tabSize > 0`, a tab (`U+0009`) draws nothing and advances to the next stop at multiples of
  `d = tabSize × spaceAdvance` measured from the paragraph's unindented origin: from `x`, it jumps to
  `(⌊x / d + 10⁻⁴⌋ + 1) × d`. Tabs remain in the logical text and act as break opportunities.
- **Paragraphs.** Line feeds (`U+000A`) force a paragraph break, splitting the text into independently laid-out
  paragraphs (runs may span multiple paragraphs).
- **Break opportunities.** A line may break:
  - after a contiguous run of spaces (`U+0020`) and tabs (except at paragraph end): trailing spaces hang past the line
    end without drawing or counting toward natural width, and the next line starts after them;
  - immediately after a soft hyphen (`U+00AD`), appending a visible hyphen-minus (`U+002D`) measured in that run's
    style;
  - at paragraph end (closing the final line, excluding trailing spaces from natural width).

  A line's **natural width** is the distance from its first unit's origin to the end of its last drawn unit's advance
  (plus the trailing hyphen's advance if broken at a soft hyphen). A line's **spaces** are the internal spaces and tabs
  between its start and end (excluding hanging break spaces).
- **Fit tolerance.** A width fits box width `W` if it is at most `W + 0.01`, allowing for single-precision rounding.

### Greedy breaking

`breaking: "greedy"` (default) fills each line sequentially so earlier lines stay stable during editing. Consume units
until a non-space/non-tab unit causes the natural width to exceed `W + 0.01`, then break at the latest prior break
opportunity whose width (including any hyphen) fits. If none exists, break right before the overflowing unit inside the
word—never splitting a UTF-16 surrogate pair—and always keeping at least one character on the line.

### Optimal breaking

`breaking: "optimal"` implements Knuth–Plass total-fit line breaking (*Breaking Paragraphs into Lines*, 1981) to
minimize total paragraph demerits:

- **Glue.** Each internal space or tab acts as stretchable/shrinkable glue with stretch `stretch × advance` and shrink
  `shrink × advance`. Sum these over the line's spaces to obtain `Y` (total stretch) and `Z` (total shrink). The final
  line ends with infinite stretch glue.
- **Adjustment ratio.** For natural width `L`, `r = (W − L) / Y` when `L < W`, `(W − L) / Z` when `L > W`, and `0` when
  `|W − L| ≤ 0.01` (or on a fitting last line). If `Y = 0` or `Z = 0` when needed, `r` is infinite. Lines with
  `r < −1` are overfull (and as in TeX, any longer line from the same start is also overfull).
- **Badness.** `b = min(10000, 100 |r|³)`. A line is feasible when `r ≥ −1` and `b ≤ tolerance`.
- **Fitness classes:** tight (`r < −0.5`), decent (`−0.5 ≤ r ≤ 0.5`), loose (`0.5 < r ≤ 1`), very loose (`r > 1`).
- **Demerits.** `(linePenalty + b)² + sgn(p) × p²`, where `p = hyphenPenalty` at a soft hyphen break else `0`, plus
  `doubleHyphenDemerits` for consecutive hyphenated lines, plus `fitnessDemerits` if the fitness class jumps by more
  than one step from the previous line (the first line assumes a preceding `decent` line).
- **Optimal selection and tie-breaking.** Choose the all-feasible breaking with minimum total demerits. Break ties by
  tighter final fitness class, then walking backward line by line: earlier line start, then tighter preceding fitness
  class.
- **Bounded active starts.** Maintain active candidate starts per Knuth–Plass: at each break opportunity and fitness
  class, keep the lowest-demerit path within `fitnessDemerits` of that opportunity's best total, dropping starts once
  lines from them become overfull. Keep active starts ordered by `(opportunity, fitnessClass)`. If more than 1,024
  active starts accumulate after adding a break opportunity, evict the highest-demerit start (breaking ties by later
  order) until 1,024 remain. *Informative:* this cap keeps runtime linear even on pathological multi-thousand-word
  lines while producing identical breaks to unbounded search on normal prose (typical wide technical prose keeps under
  85 active starts).
- **Final pass.** If no feasible breaking exists at `tolerance`, retry using `finalTolerance` (default `10000`, making
  every non-overfull line feasible). During this pass only, if an opportunity is unreachable without overflowing (e.g.,
  a word wider than `W`), allow an **overfull** line from the latest dropped start at that opportunity (lowest demerits
  on ties) with fixed demerits `(linePenalty + 10000)²` in the tight class so surrounding lines remain globally
  optimized.
- **Greedy fallback.** If the final pass also fails (when `finalTolerance < 10000`), fall back to greedy breaking.

| Parameter | Default | Meaning |
|---|---|---|
| `stretch` | `0.5` | Space stretch factor relative to space advance (TeX `1/2`). |
| `shrink` | `1/3` | Space shrink factor relative to space advance (TeX `1/3`). |
| `tolerance` | `200` | Maximum badness for first-pass feasibility (TeX `\tolerance`). |
| `finalTolerance` | `10000` | Maximum badness for the fallback pass (`10000` allows any non-overfull line). |
| `linePenalty` | `10` | Constant added to line badness (TeX `\linepenalty`). |
| `hyphenPenalty` | `50` | Penalty for breaking at a soft hyphen (TeX `\hyphenpenalty`). |
| `doubleHyphenDemerits` | `10000` | Extra demerits for consecutive hyphenated lines (TeX `\doublehyphendemerits`). |
| `fitnessDemerits` | `10000` | Extra demerits for non-adjacent fitness classes (TeX `\adjdemerits`). |

Layers use these defaults; programmatic layout APIs and conformance tests may supply custom values.

### Given breaks

When `breaks` (typically via `breaksExpr`) provides an array of UTF-16 code-unit offsets, those offsets specify exact
line starts instead of running `breaking`. This allows custom pagination engines to control breaks while delegating
drawing, hit-testing, and copying to the runtime. Offsets are sorted ascending; non-positive, duplicate, or
out-of-paragraph entries are ignored. Line feeds (`U+000A`) still divide paragraphs.

Hanging spaces and tabs before a break behave identically to automatic breaking. Breaks inside a word split there
without adding a hyphen unless placed immediately after a soft hyphen (which renders a hyphen-minus counted in natural
width). Overfull lines shrink and `align: "justify"` stretches non-final lines per
[Justification and placement](#justification-and-placement).

### Inline boxes

A `runs` span inside a paragraph may specify `inlineBox` to render an inline graphic (formula, icon, chip) in place of
its text characters:

| Member | Type | Required | Description |
|---|---|---|---|
| `width`, `ascent`, `descent` | number | yes | Advance width and distances above/below the baseline in design units. Each must be finite in `[0, 100000]` with `ascent + descent > 0`; otherwise the span renders as normal text. |
| `svg` | string | no | [SVG fragment](/spec/effects#svg-subset) drawn in the box (`currentColor` and inherited fill use the span's `color`). |
| `viewBox` | [number, number, number, number] | no | `[x, y, width, height]` region stretched into the box; if omitted, coordinates are in design units with origin at the box's left baseline. |

In computed runs (`runsExpr`), these properties are plain values.

- **Atomic unit.** The span's characters form one indivisible unit of width `width`: no glyphs draw, no internal line
  breaks or caret stops exist, internal spaces do not stretch, internal line feeds do not end paragraphs, and internal
  `breaks` are ignored. The underlying characters still count toward UTF-16 offsets, copy/selection, and double-click
  word selection. An empty `text` span creates no box.
- **Line height expansion.** Given line pitch `p = lineHeight × size` and font size `s`, normal lines accommodate up to
  `p / 2 + 0.3 s` above the baseline and `p / 2 − 0.3 s` below. Any inline box exceeding either limit expands that side
  of the line by the maximum excess (shifting the baseline downward for ascent excess and pushing subsequent lines down)
  independently of font metrics.
- **Rendering.** Boxes sit on the line baseline and emit together as a single [`svg` op](/spec/draw-list#svg) right
  after the paragraph's `runs` op (painting above selection highlights).

### Justification and placement

- **Justification.** With `align: "justify"`, every non-final line of a paragraph expands its `n` internal spaces by
  `δ = (W − L) / n` each to match box width `W`. Final lines (ended by a line feed or end-of-text) remain left-aligned
  at natural width. Both greedy and optimal breaks support justification.
- **Shrunk lines.** Any line whose natural width exceeds `W` shrinks its spaces by negative `δ = (W − L) / n`, clamped
  below at `−shrink × Z₀ / n` (where `Z₀` is total space advance), overflowing if still too wide. Lines without spaces
  stay at natural width.
- **Horizontal alignment.** Non-justified lines position horizontally inside `W` according to `align` using their
  adjusted width.
- **Indentation.** First lines indent by `indent`; wrapped continuation lines indent by `hang` (when non-zero) plus the
  advance of any leading spaces/tabs on that paragraph (keeping wrapped code listings aligned). Indentation shifts
  alignment, hit-testing, and selection offsets, but does not reduce the wrapping width `W`. Single-line unwrapped
  [selectable](#text-selection) layers ignore `indent` so their rendering stays identical to non-selectable text.
- **Vertical placement.** Lines space by `lineHeight × size` (using the first run's `size`, plus any
  [inline box](#inline-boxes) expansion) and align as a block inside the padded box per `valign` (default `"top"`),
  with each line's ascent/descent box centered in its pitch. Glyphs offset by `δ` for each preceding internal space;
  hanging spaces and unbroken soft hyphens are skipped.
- **Draw list.** Paragraphs emit a [`runs` op](/spec/draw-list#runs) with `lines`.

## Text input

Adding an `input` object turns a text layer into an editable field. If `text` and `runs` are omitted, the layer
displays `input.value`.

| Member | Type | Description |
|---|---|---|
| `value` | Expression&lt;string&gt; | Initial edit value evaluated with `s`. |
| `commit` | Expression | Evaluated with `(s, v)` on commit, returning a state patch (optionally carrying a [command](/spec/interaction#commands)). |
| `text` | boolean | Enables free-form text editing when `true`; if omitted, edits masked numeric digits via `mask`. |
| `mask` | string | Numeric mask where `_` represents a digit and other characters are literals. Defaults to `"________"`. |
| `live` | boolean | When `true`, runs `commit` on every keystroke instead of only when finishing the edit. |
| `selectAll` | boolean | When `true`, clicking to begin editing selects all text instead of placing the caret at the click point. |
| `passKeys` | array of string | Key names ([Events](/spec/interaction#events)) forwarded to the instance's `key` handler (and ancestors) without ending the edit (e.g., Enter/Escape in a search field). |
| `activate` | string | `"click"` (default) starts editing on click; `"doubleClick"` starts on double-click, Enter, Space, or F2; `"key"` disables pointer/key activation ([Beginning an edit](#beginning-an-edit)). |
| `multiline` | boolean | Enables [Multi-line input](#multi-line-input) (requires `text: true`). |
| `scroll` | string | State key holding vertical scroll offset (design units) for a multi-line input. |
| `contentHeight` | string | State key where the runtime writes multi-line content height (design units). |
| `goTo` | string | State key for jumping to a text offset ([Places](#places)). |
| `place` | string | State key where the runtime reports the current caret or top visible offset ([Places](#places)). |
| `decorate` | Expression or `{ "fn" }` | Styling callback for [Decorated input](#decorated-input). |
| `decorateData` | string | State key passed as `data` to `decorate`. |
| `caret`, `selection`, `selectionText` | Color | Colors for the caret, selection highlight, and selected glyphs. |
| `selectionAlpha` | number | Opacity of the selection highlight. Defaults to `0.35`. |

Clicking outside or pressing Tab commits the active edit; Enter commits single-line edits; Escape cancels without
committing. Committing invokes `commit` even if unchanged, except for `"doubleClick"` free-text edits where no net text
change occurred. Standard editing keys apply: Left/Right (character, +Ctrl/Cmd word), Home/End, Backspace/Delete
(+Ctrl/Cmd word), Shift+navigation (extend selection), Ctrl/Cmd+A/C/X/V/Z, and Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y (redo).
Any other Ctrl/Cmd key shortcut MUST bubble as a standard [key event](/spec/interaction#events) to the instance and its
ancestors without ending the edit (allowing shortcuts like Cmd+S while typing). Typed control characters are ignored;
pasted free text strips control characters other than tabs (and strips newlines in single-line fields).

*Informative.* The reference core currently has a defect where Backspace at offset 0 or Delete at end-of-text marks an
edit dirty, causing an unchanged `"doubleClick"` edit to commit.

Clicking to start an edit places the caret at the clicked offset with an empty selection (unless `selectAll` is `true`).
If text layout has not run yet when clicked, the runtime defers click placement until layout finishes; any keystroke
before then acts at the end of the text and MUST NOT overwrite the existing text. Select-all cancels any pending
deferred click.

Shift-clicking inside an active free-text edit extends the selection from the current anchor to the clicked point
(even shortly after a previous click), and dragging continues from that anchor.

### Beginning an edit

In addition to `activate` triggers, editing can start programmatically via [`$edit`](/spec/interaction#beginning-an-edit)
or by pressing F2 on a [selected option](/spec/input#selected-options). Inputs with `"activate": "key"` start editing
only through those two mechanisms—clicks go to the instance's normal pointer handlers, and pressing Enter, Space, or F2
while focused does not begin editing.

No input on an instance can begin editing while `s.disabled` is truthy.

### Multi-line input

When both `text: true` and `multiline: true` are set, the input lays out wrapped lines inside its padded box whether or
not it is currently focused (using the first run's style for `runs` layers).

- **Line breaking.** Split into paragraphs at `U+000A` and break each with [greedy breaking](#greedy-breaking)
  regardless of `breaking`, matching CSS `white-space: pre-wrap; overflow-wrap: anywhere`.
- **Placement.** Lines space by `pitch = lineHeight × size` from the top (`valign` is ignored), align horizontally per
  `align` (`"justify"` treated as `"left"`), center each line box in its pitch, and clip to the layer box. Total
  content height is `lineCount × pitch`.
- **Caret stops.** Carets stand before each character or at line end (before hanging spaces on space breaks, after the
  last character on final paragraph lines). At mid-word wraps, the end of line *k* and the start of line *k+1* share an
  offset but display at their respective ends depending on navigation direction.
- **Keyboard.** Enter and Shift+Enter insert `U+000A`; Ctrl/Cmd+Enter commits and exits. Up/Down/PageUp/PageDown
  preserve a goal `x` coordinate across consecutive vertical moves (Up on line 0 goes to start; Down on the last line
  goes to end; PageUp/PageDown step by at least one whole visible page). Home/End move to line ends (+Ctrl/Cmd to
  document ends). Left/Right cross line breaks. Pasted CR+LF and CR normalize to LF.
- **Pointer.** Clicking places the caret at the nearest stop on that line (clamped to first/last line above/below);
  dragging extends selection. Double-clicking selects the whitespace-delimited word under the pointer rather than the
  whole document.
- **Caret and selection.** The caret is 1 design unit wide and line-box tall. Selection fills cover each spanned line
  at full pitch height, extending `0.3 em` past line end to indicate a selected newline.
- **Scrolling.** Vertical scroll clamps to `[0, max(0, contentHeight − boxHeight)]`. If `scroll` names a state key,
  that state controls scrolling; otherwise the runtime tracks scroll internally and mouse wheel notches scroll by 3
  lines. Any edit or caret movement scrolls minimally to keep the caret's line fully visible. Changes to `scroll` or
  `contentHeight` write back as a state patch after the frame.
- **Draw list.** Emits a [`runs` op](/spec/draw-list#runs) with per-line glyph placement plus `fills` for selection and
  caret; runtimes MAY omit offscreen lines.

#### Places

A *place* is a UTF-16 code-unit offset into the input's text.

- **`goTo`:** After a layout frame, if the state key named by `goTo` holds a number ≥ 0 and the instance is not
  disabled, the runtime resets `goTo` to `-1`, commits any other active edit, starts editing and focuses this input,
  places the caret at that offset (clamped to text bounds, snapping trail surrogates to their lead surrogate) with no
  selection, and scrolls that line as close to the top of the box as possible.
- **`place`:** While editing with the caret's line visible, the runtime writes the caret's offset to `place`. Otherwise,
  if scroll changed or `place` is not a number ≥ 0, it writes the start offset of the first visible line; else it
  preserves `place` so ending an edit without scrolling keeps the last caret offset. Updates emit as a post-frame state
  patch. Applications loading new text into the input reset `place` to `-1`.

### Decorated input

A multi-line input with `decorate` applies rich inline styling (headings, syntax highlighting, inline previews,
caret-sensitive markup) while keeping the underlying state, caret, selection, clipboard, and undo history as plain
text. Ooidget itself is agnostic to any specific markup language.

```json
"input": { "text": true, "multiline": true, "value": "s.body", "commit": "({ body: v })",
           "decorate": { "fn": "markdown#decorate" } }
```

`decorate` is either an expression with `(text, caret, state, within, data)` in scope or a
[code module function](/spec/document#code-modules) `f(text, caret, state, within, data)`. It runs **one paragraph at a
time** (each substring between line feeds):

| Argument | Description |
|---|---|
| `text` | Paragraph text without its trailing line feed. |
| `caret` | Caret UTF-16 offset (`0..text.length`) if inside this paragraph during an active edit, else `null`. |
| `state` | Carry-over `state` returned by the previous paragraph (`null` for the first paragraph). |
| `within` | `true` on the second pass for paragraphs [watching](#blocks-that-watch-the-caret) the caret's block; else `false`. |
| `data` | Value of the state property named by `decorateData` (or `null` if unset). |

`decorate` returns either an array of spans or `{ "spans": [...], "state"?, "fold"?, "joins"?, "watches"? }`, passing
`state` (default `null`) to the next paragraph (e.g., open code fence state). Each span `{ "from", "to", "style" }`
uses clamped UTF-16 offsets. Overlapping spans merge property-by-property in array order; omitted or mistyped properties
are ignored:

| `style` member | Description |
|---|---|
| `font` | Font family list (same as layer `font`). |
| `size` | Font size in design units (> 0). |
| `weight` | Numeric weight (`1`–`1000`). |
| `italic` | `true` for italic face. |
| `color` | Color or `"$key"` lookup from view. |
| `background` | Color or `"$key"` painted behind each line of the span at line-box height. |
| `radius` | Corner radius for `background` in design units. |
| `hidden` | `true` hides the span completely (zero width, no line breaks, no interior caret stops; edges remain valid stops). |
| `block` | Paragraph-level block layout properties (merged across spans in array order). |
| `box` | Name of a host-supplied [box](#boxes) rendered in place of this span while available. |
| `boxError` | Color or `"$key"` applied to the span's source text when the named box reports `error: true`. |

**Block properties (`block`):**

| `block` member | Description |
|---|---|
| `indent` | Left indentation in design units for all lines of the paragraph. |
| `before`, `after` | Vertical spacing above and below the paragraph. |
| `panel` | `{ "color", "radius", "pad" }`: full-width background card behind the paragraph (consecutive paragraphs with identical panels merge into one card; `pad` adds padding around the text and adds to `indent`). |

Empty paragraphs take the style of spans covering `[0, 0]`.

**Purity and caching.** `decorate` MAY read only its arguments, module constants, `token()`, and `env`—never component
state directly (use `"$key"` for state-driven colors and `decorateData` for state-driven inputs). It MUST be pure and
deterministic. Runtimes re-invoke `decorate` for a paragraph only when `text`, `caret`, incoming `state`, or `within`
changes, and for all paragraphs when the function, tokens, `data`, or referenced `env` fields change. Each call uses
the standard [expression budget](/spec/expressions#results-and-errors). Throwing, timing out, or returning `undefined`
renders the paragraph unstyled and forwards incoming `state`; returning an invalid shape renders unstyled and forwards
`null`. Runtimes report errors and invalid return values.

**Incremental propagation.** When a `state` change cascades across many paragraphs, a runtime MAY process at most 64
downstream paragraphs per frame (leaving un-updated paragraphs with their previous spans, minus old boxes/folds) and
continue on subsequent animation frames until reaching the end or a paragraph whose outgoing `state` matches its
previous output. A budget timeout stops further decoration for that update until the paragraph changes. While the
pointer is pressed inside the input, decorations freeze at press-time caret state so text does not jump under the
cursor, updating on release.

**Limits.** At most 2,000 spans per paragraph and 32 overlapping spans per position apply. Runtimes support at least
1,023 distinct styles and 256 distinct panels among visible paragraphs (further entries may draw plain). `size` above
`100000` is ignored; block lengths and `radius` clamp to `[0, 100000]`.

**Layout and navigation.** Each line's height equals `max(visibleRun.size) × lineHeight` (or hidden run height if no
characters are visible), aligning runs along a shared centered baseline. Horizontal navigation skips over `hidden`
spans; vertical navigation preserves goal `x` across variable-height lines; clicks snap to the nearest stop (mapping
clicks in `before` or panel `pad` to that block, and placing clicks after trailing hidden spans at their end).

#### Blocks that watch the caret

Multi-paragraph blocks (such as fenced code blocks) can reveal syntax markers whenever the caret enters any paragraph
in the block. Returning `joins: true` attaches a paragraph to the same logical block as the preceding paragraph;
returning `watches: true` requests re-evaluation whenever the caret is anywhere inside its block. After the initial
pass (`within: false`), the runtime re-calls `decorate` with `within: true` (and the same `text`, `caret`, `state`) on
every watching paragraph in the caret's block, applying the second result's `spans`, `block`, and `fold` while keeping
the first pass's outgoing `state`, `joins`, and `watches`. While the pointer is held down, the active block remains
that of the press-time caret.

#### Boxes

Decorated inputs can replace inline text spans with host-provided SVG graphics (math formulas, diagrams, badges) while
preserving plain text editing. The host registers or removes named drawings by sending a `#boxes` object inside a state
patch: object entries add/replace boxes by name, `null` removes them, and non-objects are ignored. `#boxes` is not
stored in component state (invisible to expressions and state-change callbacks) and lives until removed or until the
instance is destroyed (including root swaps). Runtimes support at least 4,096 boxes per instance and report if capacity
is exceeded.

| Box member | Type | Description |
|---|---|---|
| `width`, `ascent`, `descent` | number | Advance width and vertical bounds in **ems** of the span's font size, finite in `[0, 1000]` with `ascent + descent > 0` (invalid boxes have no size). |
| `svg` | string | [SVG fragment](/spec/effects#svg-subset) rendered in the box (`currentColor` and inherited fill use span `color`). |
| `viewBox` | [number, number, number, number] | Coordinate region stretched into the box; if omitted, coordinates are in ems with origin at left baseline. |
| `center` | boolean | Centers the line horizontally across its block if this box is the only visible content on the line (ignoring whitespace), overriding `align`. |
| `error` | boolean | Marks the box as failed: renders the span as source text colored by `boxError` if set. |
| `minScale` | number | Minimum allowed downscale factor (`0..1`, default `0`) when a line is narrower than the box; falls back to source text if scaling would drop below `minScale`. |

A span specifying `box` replaces its text with that drawing whenever a valid sized box exists under that name and
neither the caret nor the selection anchor lies strictly inside the span; otherwise it displays as styled source text.
Hidden starts disable boxing; for overlapping box spans, the later span wins and cancels overlapped earlier box spans;
adjacent box spans produce separate boxes.

- **Layout:** Treated as an atomic unit like a paragraph [inline box](#inline-boxes) with caret stops only at its
  edges. Boxes wider than the available line width (minus `indent` and panel `pad`) scale down uniformly (unless below
  `minScale`, in which case they revert to text).
- **Line height:** For font size `s`, `lineHeight` `h`, and drawn box metrics `a` (ascent) and `d` (descent), the box
  requests height `max(h × s, a + d + (h − 1) × s)`.
- **Editing & rendering:** Selection, copy, undo, and commit operate on the underlying text. All active boxes emit in a
  single clipped [`svg` op](/spec/draw-list#svg) after the `runs` op and redraw whenever `#boxes` changes.

#### Folds

Because `decorate` runs one paragraph at a time, multi-line regions (such as display equations or diagrams) use `fold`:
`{ "lines": n, "box": name, "from"?: offset, "error"?: color }`. This folds the current paragraph together with the
preceding `n` paragraphs into a single box named `name`. If `from > 0` (clamped to the first folded paragraph's
length), text before `from` (such as a list bullet) remains visible as decorated text ahead of the box. Folds that
extend before paragraph 0 or overlap an earlier fold are ignored.

- A fold is **active** while its named box has valid dimensions, the caret is not in any of its paragraphs (including
  endpoints), and the selection anchor is not strictly inside them. Otherwise the paragraphs render normally (colored
  with `error` if the box reports `error: true`).
- Active folds render as a single paragraph containing any un-folded prefix before `from` followed by the box (sized in
  ems of the input's `size`, spanning the remaining line width and respecting `minScale`). Block spacing uses the first
  paragraph's `before`, the last paragraph's `after`, no panel, and the last paragraph's unpadded `indent` (or the
  first's when `from > 0`). Placing the caret anywhere in the folded paragraphs—including before `from`—unfolds them.
- Vertical keyboard navigation entering a fold snaps to its start from above or end from below while preserving goal `x`.

## Text selection

Setting `selectable: true` on a `text` or `runs` layer allows users to select and copy text across layers, as in a
document viewer. `selectable` is ignored on layers with `input` and on **controls** (instances that handle `press`,
`drag`, `release`, `click`, or `dblclick`, are `focusable`, or contain an `input`).

- **Layout.** Selectable layers use [Paragraph layout](#paragraph-layout) so character positions are known. Layers with
  `wrap`, `breaking`, or `align: "justify"` wrap to their box width; other selectable layers break only at explicit
  line feeds and preserve their exact non-selectable `align`, `valign`, and `alignBy` positioning. All selectable
  layers emit paragraph [`runs` ops](/spec/draw-list#runs).
- **Selection model.** Each root holds at most one selection spanning selectable layers in draw order, represented by
  `anchor` and `focus` points `{ path, layer, offset }` (UTF-16 offsets across concatenated runs). Before each frame,
  any selection whose endpoint layer is no longer drawn is cleared (along with any open context menu), and offsets past
  shortened text clamp to text end.
- **Hit-testing & dragging.** Points map to the nearest [caret stop](#multi-line-input) on the line under the pointer
  (accounting for justification `δ`). Pressing on a selectable layer (with no control instance between it and the
  pointer) starts a potential selection; dragging moves `focus` (mapping out-of-bounds drags to the start/end of the
  nearest layer in draw order) and auto-scrolls the innermost scrollable ancestor (`wheelScroll`) when dragged past its
  edges.
- **Clicks.** Plain clicks without dragging clear selection and replay `press`, `release`, and `click` normally to the
  underlying instances. Double-clicking selects the word under the pointer; triple-clicking selects the entire layer;
  Shift-clicking moves `focus` while keeping `anchor`. Clicking outside selectable text clears the selection and
  dispatches normally.
- **Keyboard.** When no input is active and no instance consumes the key, Ctrl/Cmd+A selects all selectable text in the
  root, Ctrl/Cmd+C copies the selection, and Escape clears it. Host Copy and Select All commands behave identically.
- **Highlight.** Selected line ranges emit background `fills` on their `runs` op (extending `0.3 em` past a selected
  paragraph newline), colored by the `selection` design token (using its alpha if `< 1`, else `0.35`; fallback
  `#3d7bd9` at `0.35`).
- **Copy formatting.** Copying joins selected non-empty layer excerpts in draw order separated by two line feeds
  (`U+000A U+000A`), stripping soft hyphens (`U+00AD`), and passes the UTF-8 string to the host
  [clipboard](/spec/host#clipboard).
- **Table cells.** Selectable layers with valid `{ "table": t, "row": r }` `cell` metadata (same value and JSON type)
  join cells in the same table and row with a tab (`U+0009`) and cells in different rows of the same table with a
  single line feed (`U+000A`). Empty cells between the selection's first and last layers contribute empty strings so
  columns stay aligned when pasting into spreadsheets.
- **Cursor.** Hovering over or dragging selectable text sets the [cursor](/spec/host#cursor) to `"text"` (I-beam)
  unless an instance specifies an explicit `cursor`.

### Context menu

When no text input is active, a secondary click or long press ([Input model](/spec/input#input-model)) on selectable
text opens the runtime's **context menu** at the pointer without firing `context`. Right-clicking inside an active
selection enables Copy; right-clicking elsewhere on selectable text clears the selection first and disables Copy.
Secondary presses outside selectable text dispatch `context` (or [`input.menu`](/spec/host#commands) on inputs). When
text is selected, Shift+F10 or the `ContextMenu` key opens the menu below the selection focus. While open, the menu
captures pointer input (clicking outside dismisses it) and suppresses host hit-test [regions](/spec/input#regions) such
as window drag areas.

- **Items.** Starts with Copy (enabled only with a non-empty selection), a separator, and Select All, followed by a
  separator and any `contextItems` declared on the target instance and its ancestors up to the root. Shortcuts display
  `"⌘C"` / `"⌘A"` on `"macos"` and `"ios"`, and `"Ctrl+C"` / `"Ctrl+A"` elsewhere.
- **`contextItems`:** Array of `{ label, command, shortcut?, enabled?, swatch? }` (`enabled` defaults to `true`;
  `shortcut` is display-only) or `{ separator: true }`. Entries missing `label` or `command` are skipped. `swatch`
  accepts a color or whole token reference `"{a.b}"` resolved when opening. Selecting an item sends the host
  [command](/spec/interaction#commands) `{ "method": command, "params": { "text": selectedText }, "from": path }`.
- **Placement.** Opens with its top-left corner at the trigger point, flipping left or upward if it would overflow the
  window's right or bottom edges, then clamping within window bounds.
- **Interaction.** Hover highlights enabled items; clicking chooses them; Up/Down cycle enabled items; Enter/Space
  activates the highlighted item; Escape/Tab dismisses the menu; any other key closes the menu and processes normally;
  outside clicks and wheel scrolling close the menu without propagating.
- <a id="swatch-rows"></a>**Swatch rows.** Consecutive items with `swatch` render as a horizontal row of colored dots
  whose `label` appears as a tooltip when hovered or highlighted. Up/Down treat the row as one vertical step (landing
  on its first enabled dot), while Left/Right move across dots in the row. Runtimes without swatch support render them
  as normal labeled items. [Part menus](/spec/interaction#part-menus) support swatch rows too.
- **Rendering.** Emitted as the final top-level group (`path: "#menu"`) in the [draw list](/spec/draw-list#order-and-grouping),
  styled via tokens `menu.background`, `menu.text`, `menu.shortcut`, `menu.highlight`, `menu.highlightBorder`,
  `menu.separator`, `menu.shadow`, `menu.radius`, and `menu.size` (default `13`), with light/dark defaults driven by
  `env.dark`.

Hosts can inspect, set (`{ anchor, focus }`), or clear selections via [Selection](/spec/host#selection); clearing a
selection also closes any open context menu.

## Image

| Property | Type | Required | Description |
|---|---|---|---|
| `image` | string | yes | Asset name, or `"$key"` to read the asset name from the view. |
| `frames` | integer | no | Number of vertically stacked equal-height filmstrip frames. Defaults to `1`. |
| `frameBy` | string | no | View key holding a `0..1` number selecting frame `round(v × (frames − 1))`. |
| `fit` | string | no | CSS `object-fit`: `"fill"` (default), `"contain"`, or `"cover"`. |
| `radius` | number or [number, number, number, number] | no | Rounded clip radii applied to the layer box (same rules as `"round"` corners in [Shape](#shape)). Square if omitted. |

Supported formats are PNG, JPEG, WebP, and SVG. Missing assets draw nothing. Corner radii clip the layer's box rather
than the inner fitted image—if `"contain"` leaves letterboxing inside the box, inner image corners are not rounded.

## SVG

| Property | Type | Required | Description |
|---|---|---|---|
| `svg` | string | yes | Inline SVG fragment placed inside an `<svg>` viewport matching the layer box. |
| `svgExpr` | Expression&lt;string&gt; | no | Computed SVG fragment; overrides `svg`. |

Fragments MUST conform to the [SVG subset](/spec/effects#svg-subset). Coordinates start at the box's top-left corner in
design units, with the widget's `defs` in scope.

## Use

A `use` layer renders another component non-interactively inside its box.

| Property | Type | Required | Description |
|---|---|---|---|
| `use` | string | yes | Component name, or `"$key"` read from the view. |
| `props` | object | no | Values overlaid onto the referenced component's initial state (`"$key"` values read from the caller's view). |

The referenced component renders at its design size, scaled uniformly and centered inside the box (`object-fit: contain`),
in its initial state. Its interaction does not execute and it receives no input—use a [child](/spec/children) for
interactive subcomponents.

If the name does not resolve to a component, the layer is forwarded to the host as a [host draw](/spec/host#use).

## Host-drawn layers

| Kind | Property | Description |
|---|---|---|
| Slot | `slot`: string | Region whose rendering and input are owned by the host (such as a canvas, video surface, or native view). Supports `"$key"` lookup. |
| Primitive | `primitive`: string | Custom host-rendered graphic driven by the layer object and instance view. |
| Painter | `paint`: string | Named painter program defined on the widget ([Painters](/spec/host#painters)). |

The runtime supplies the resolved layer, box, and view to the host. Unrecognized names draw nothing.
