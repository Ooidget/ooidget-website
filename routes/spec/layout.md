---
title: Layout
description: Flex and grid child layout, collapsing, snapping, arranged rows, adaptive sizing, and size classes.
section: Composition
order: 21
---

# Layout

The numbered algorithms in this chapter and the [conformance suite](/spec/conformance) are normative. No single
implementation has authority over them. A runtime MUST compute the exact boxes produced by these steps. The layout
conformance tests—including 1,000 randomized containers and 100 randomized fits—verify compliance. See
[What the suite does not test](#what-the-suite-does-not-test) for normative requirements not yet covered by automated
cases.

All calculations use IEEE 754 double-precision floating-point numbers [[ECMA-262](/spec/references#ecma-262)], compared
within 10<sup>−9</sup> in the conformance suite. In the steps below, *min*(*a*, *b*) and *max*(*a*, *b*) return NaN if
either argument is NaN, and *clamp*(*v*, *lo*, *hi*) is *min*(*hi*, *max*(*lo*, *v*)), meaning *hi* wins if *lo* > *hi*.
A property that is absent or `null` is considered *not given*.

## Absolute placement

When a widget has no `layout`, each child is positioned using its `frame` or `frameItem`, resolved as a
[frame](/spec/layers#frames) within the widget's box. A child with neither is placed at `(x, y)` at its design size.

## Flex layout

A widget's `layout` arranges its children in a row or column following CSS Flexible Box Layout
[[CSS-FLEXBOX-1](/spec/references#css-flexbox-1)], or in a CSS-style grid (see below). Its properties mirror common
design-tool layout controls using CSS semantics:

| Property | Type | CSS equivalent | Description |
|---|---|---|---|
| `dir` | string | `flex-direction` | `"row"` (default), `"column"`, or `"auto"`, which picks between row and column based on [what fits](#choosing-the-direction). |
| `flipAt` | number | | With `dir: "auto"`, minimum aspect ratio (width / height) required to choose a row when fit alone does not decide. Defaults to `1`. |
| `gap` | number or [row, column] | `gap` | Spacing between adjacent children. A two-element array sets row and column gaps separately. Defaults to `0`. |
| `pad` | number, [v, h], or [t, r, b, l] | `padding` | Inner padding around the container's edges. Defaults to `0`. |
| `align` | string | `align-items` | `"stretch"` (default), `"start"`, `"center"`, or `"end"`. |
| `justify` | string | `justify-content` | `"start"` (default), `"center"`, `"end"`, `"space-between"`, `"space-around"`, or `"space-evenly"`. |
| `wrap` | boolean | `flex-wrap: wrap` | When `true`, items wrap onto additional lines instead of overflowing a single line. Defaults to `false`. |
| `grid` | object | `display: grid` | Grid definition `{ columns, rows }` of track sizes: a fixed number, `"Nfr"` (share of remaining space), `"N%"`, or `"auto"` (sized to the widest item). Children auto-place sequentially or occupy an explicit `cell`. |

### Items

| Property | Type | CSS equivalent | Description |
|---|---|---|---|
| `basis` | Expression&lt;number&gt; | `flex-basis` | Initial main-axis size before growing. Defaults to the child's design size along the main axis. |
| `flex` | number | `flex-grow` | Share of free main-axis space allocated during growth. Defaults to `0`. |
| `min`, `max` | number | `min-width` / `max-width` (or height) | Lower and upper bounds clamping main-axis size after growing. |
| `align` | string | `align-self` | Overrides the container's `align` for this child. |
| `margin` | number, [v, h], or [t, r, b, l] | `margin` | Outer margin around the child in addition to container gaps. |
| `aspect` | number or { min?, max? } | `aspect-ratio` | Width-to-height ratio. In a non-wrapping container, a numeric ratio derives main size from available cross size minus cross margins (`1` produces a square) and disables `flex` growth. An object range constrains the item's main size within those proportions at its cross size (in addition to `min` and `max`), leaving unused space for siblings. |
| `cell` | object | `grid-column`, `grid-row` | Explicit grid placement `{ column, row, columnSpan, rowSpan }` using 1-based line numbers. |
| `importance` | number | | Priority relative to siblings when items overflow. Lower values collapse first (see [Collapsing](#collapsing)). Items without `importance` never collapse. |
| `yield` | string | | Collapse behavior: `"fade"` (default) scales and fades the item from its layout size; `"shrink"` first shrinks the item down to its `min` before fading. |
| `minScale` | number | | Minimum retained scale fraction before a collapsing item is removed completely. Defaults to `0.7`. |

Children whose `when` evaluates to false occupy no space. Unstretched children keep their design size along the cross
axis.

Rows and columns follow CSS flexbox with `flex-shrink: 0`, and grids follow CSS grid. Where CSS would allow overflow or
leaves behavior unspecified, the algorithms below define the exact result.

### Reading sides and gaps

To resolve the four *sides* `[top, right, bottom, left]` from a `pad` or `margin` value:

<ol class="algo">
<li>If the value is a number <var>a</var>, return [<var>a</var>, <var>a</var>, <var>a</var>, <var>a</var>].</li>
<li>If the value is not a list, return [0, 0, 0, 0].</li>
<li>If the list has two elements [<var>a</var>, <var>b</var>], return [<var>a</var>, <var>b</var>, <var>a</var>, <var>b</var>].</li>
<li>If the list has four elements, return them in order.</li>
<li>Let <var>a</var> be the first element, or 0 if empty. Return [<var>a</var>, <var>a</var>, <var>a</var>, <var>a</var>].</li>
</ol>

`gap` resolves to a *row gap* and a *column gap*. For a list, these are the first and second elements (defaulting to 0
if absent). For a number, both gaps equal that number. Otherwise, both are 0.

### Choosing the direction

When `dir` is `"auto"`, given inner width *iw* and inner height *ih*, test whether each candidate direction fits:

<ol class="algo">
<li>Let <var>main</var> and <var>cross</var> be <var>iw</var> and <var>ih</var> for a row, or <var>ih</var> and <var>iw</var> for a column. Let <var>gap</var> be the column gap for a row, or the row gap for a column.</li>
<li>Initialize <var>need</var> to <var>gap</var> × <em>max</em>(0, <var>n</var> − 1) for <var>n</var> items, and <var>tall</var> to 0.</li>
<li>For each item, let <var>least</var> be its <code>min</code>. If <code>min</code> is not given, use 0 if the item has <code>importance</code>, otherwise use <code>basis</code> or its design size along <var>main</var>. Add <var>least</var> and the item's margins along <var>main</var> to <var>need</var>.</li>
<li>For each item without <code>importance</code>, set <var>tall</var> to the maximum of <var>tall</var> and the item's design size plus margins along <var>cross</var>.</li>
<li>The direction fits if <var>need</var> ≤ <var>main</var> and <var>tall</var> ≤ <var>cross</var>.</li>
</ol>

If exactly one direction fits, use it. Otherwise, choose `"row"` if *iw* ≥ *ih* × `flipAt`, and `"column"` otherwise.

### Laying out a row or column

Given a container of size *W* × *H* and its ordered items, compute each item's box `[x, y, w, h]` relative to the
container along with its *fade* (fraction of space retained). Containers with `grid` use
[Laying out a grid](#laying-out-a-grid) instead.

Resolve *pad* from `pad`. The inner box begins at (*pad*<sub>left</sub>, *pad*<sub>top</sub>) with size
(*W* − *pad*<sub>right</sub> − *pad*<sub>left</sub>) × (*H* − *pad*<sub>top</sub> − *pad*<sub>bottom</sub>). The
container is a column if `dir` is `"column"`, or if `dir` is `"auto"` and [Choosing the direction](#choosing-the-direction)
selects a column; otherwise it is a row. Let *main* and *cross* be the inner dimensions along and across the main axis,
*gap* be the gap along the main axis (column gap for rows, row gap for columns), and *lineGap* be the gap between
wrapped lines. An item's *main margins* and *cross margins* are its margin pairs along and across the main axis. Absent
`min` defaults to `0`, and absent `max` defaults to infinity.

**Main sizes.** For each item:

<ol class="algo">
<li>Let <var>size</var> be <code>basis</code>, or its main-axis design size if not given. Set <var>size</var> to <em>clamp</em>(<var>size</var>, <code>min</code>, <code>max</code>).</li>
<li>If the container does not wrap and <code>aspect</code> is a non-zero number <var>a</var>, let <var>c</var> be <var>cross</var> minus the item's cross margins. Set <var>size</var> to <var>c</var> × <var>a</var> for a row or <var>c</var> ⁄ <var>a</var> for a column, and set the item's <code>flex</code> to 0.</li>
<li>If the container does not wrap and <code>aspect</code> is an object, let <var>c</var> be <var>cross</var> minus the item's cross margins, ignoring absent or zero <code>min</code>/<code>max</code> bounds. For a row, raise the item's minimum to at least <var>c</var> × aspect <code>min</code> and lower its maximum to at most <var>c</var> × aspect <code>max</code>. For a column, lower its maximum to at most <var>c</var> ⁄ aspect <code>min</code> and raise its minimum to at least <var>c</var> ⁄ aspect <code>max</code>. If minimum now exceeds maximum, set minimum equal to maximum. Set <var>size</var> to <em>clamp</em>(<var>size</var>, minimum, maximum).</li>
</ol>

**Lines.** Non-wrapping containers place all items on a single line. Wrapping containers break lines greedily:

<ol class="algo">
<li>Start an empty line with <var>used</var> = 0.</li>
<li>For each item in order, let <var>need</var> be its size plus main margins, plus <var>gap</var> if the line is non-empty. If the line is non-empty and <var>used</var> + <var>need</var> &gt; <var>main</var>, close the current line and start a new empty line with <var>used</var> = 0.</li>
<li>Add the item's size and main margins (plus <var>gap</var> if the line is non-empty) to <var>used</var>, and append the item to the line.</li>
</ol>

Process each line sequentially with *lineAt* starting at 0. For non-wrapping containers, the line's cross size *lc*
equals *cross*; for wrapping containers, *lc* is the maximum across the line's items of cross-axis design size plus
cross margins. Assign every item except the last a *gap after* equal to *gap* (0 for the last item). Define the line's
*length* as the sum of its items' sizes, main margins, and *gap after* values. Initialize every item's fade to 1.

**Growing.** Freeze all items with `flex` = 0. Repeat at most *n* + 1 times for a line of *n* items:

<ol class="algo">
<li>Let <var>free</var> be <var>main</var> minus the line's length, and let <var>total</var> be the sum of <code>flex</code> across all unfrozen items. If no items remain unfrozen, <var>free</var> ≤ 0, or <var>total</var> ≤ 0, stop.</li>
<li>Record each item's current size as <var>base</var>.</li>
<li>For each unfrozen item, compute <var>want</var> = <var>base</var> + <var>free</var> × <code>flex</code> ⁄ <var>total</var>, and set its size to <em>clamp</em>(<var>want</var>, minimum, maximum). If clamping changed the value, freeze the item.</li>
<li>If no item was frozen in step 3, stop. Otherwise, restore every still-unfrozen item back to <var>base</var>.</li>
</ol>

**Collapsing.** Record each item's current size as its *full* size. Let *over* be 0 if the container wraps, or the
line's length minus *main* otherwise. Sort items with `importance` by ascending importance, breaking ties by array
position, and group items with equal importance together. For each group in order while *over* > 10<sup>−9</sup>:

<ol class="algo">
<li>For each item, let <var>above</var> = <em>max</em>(0, size − <code>min</code>), using the item's own <code>min</code> rather than an aspect-adjusted minimum. Let <var>spare</var> be the sum of <var>above</var> across items in the group with <code>yield: "shrink"</code>.</li>
<li>If <var>spare</var> &gt; 0, let <var>give</var> = <em>min</em>(<var>over</var>, <var>spare</var>). Subtract <var>give</var> × <var>above</var> ⁄ <var>spare</var> from both the size and full size of each shrinking item, and subtract <var>give</var> from <var>over</var>. If <var>over</var> ≤ 10<sup>−9</sup>, stop collapsing.</li>
<li>Collect the distinct gaps adjacent to items in the group: for a multi-item line, an item at index <var>i</var> claims the gap after item <var>i</var> − 1 (or its own <em>gap after</em> if <var>i</var> = 0).</li>
<li>Let <var>room</var> be the sum of the group's item sizes plus those adjacent gaps. Let <var>take</var> = <em>min</em>(<var>room</var>, <var>over</var>), and <var>keep</var> = 1 − <var>take</var> ⁄ <var>room</var> if <var>room</var> &gt; 0, else 0.</li>
<li>Multiply those gaps and each group item's size by <var>keep</var>. Set each item's fade to size ⁄ full size (or 0 if full size is 0). Subtract <var>take</var> from <var>over</var>.</li>
</ol>

**Preventing overlap.** If *over* still exceeds 10<sup>−9</sup>, let *total* be the sum of sizes of items with fade ≥ 1.
If *total* > 0, multiply each such item's size by *max*(0, (*total* − *over*) ⁄ *total*) and update its full size to
match. Margins and gaps are unchanged in this pass.

**Justify and align.** Let *free* = *max*(0, *main* − line length). For *n* items on a line, compute the initial offset
and per-item extra spacing from `justify`:

| `justify` | Initial offset | Extra spacing after each item |
|---|---|---|
| `"center"` | *free* ⁄ 2 | 0 |
| `"end"` | *free* | 0 |
| `"space-between"` | 0 | *free* ⁄ (*n* − 1), or 0 if *n* = 1 |
| `"space-around"` | *free* ⁄ *n* ⁄ 2 | *free* ⁄ *n* |
| `"space-evenly"` | *free* ⁄ (*n* + 1) | *free* ⁄ (*n* + 1) |
| Any other value | 0 | 0 |

Iterate over items in order with *pos* initialized to the initial offset:

<ol class="algo">
<li>Let <var>a</var> be the item's <code>align</code>, falling back to the container's <code>align</code>, then <code>"stretch"</code>.</li>
<li>Let <var>avail</var> be <var>lc</var> minus cross margins. Let <var>cs</var> be <var>avail</var> if <var>a</var> is <code>"stretch"</code>, or the item's cross-axis design size otherwise.</li>
<li>Let <var>co</var> be the leading cross margin (top for rows, left for columns), plus (<var>avail</var> − <var>cs</var>) ⁄ 2 for <code>"center"</code> or <var>avail</var> − <var>cs</var> for <code>"end"</code>.</li>
<li>Let <var>at</var> be <var>pos</var> plus the leading main margin (left for rows, top for columns).</li>
<li>If fade is 1, position the box at <var>at</var> along the main axis and <var>lineAt</var> + <var>co</var> along the cross axis, with dimensions <var>size</var> × <var>cs</var>.</li>
<li>If fade <var>f</var> &lt; 1, size the box to (<var>full</var> × <var>f</var>) × (<var>cs</var> × <var>f</var>), centered at (<var>at</var> + <var>size</var> ⁄ 2, <var>lineAt</var> + <var>co</var> + <var>cs</var> ⁄ 2).</li>
<li>Translate the box by the inner box origin. Advance <var>pos</var> by <var>size</var> + main margins + gap after + extra spacing.</li>
</ol>

Advance *lineAt* by *lc* + *lineGap* before processing the next line.

**Removing collapsed items.** In a non-wrapping container, if any item's fade falls below its `minScale` (default `0.7`),
re-run layout from the start excluding all items below their `minScale`. Remaining items keep the boxes and fades from
the re-run; removed items receive box `[0, 0, 0, 0]` and fade `0`.

### Laying out a grid

`basis`, `flex`, `min`, `max`, `importance`, and `aspect` have no effect inside a grid.

**Tracks.** Columns default to `["1fr"]` if `grid.columns` is omitted; rows default to empty if `grid.rows` is omitted.
Any track that is neither a number nor a string ending in `fr` or `%` is treated as `auto`. In `"Nfr"` and `"N%"`, *N*
is the leading decimal prefix (or 0 if none).

**Cells.** With *next* = 0 and *C* columns, assign each item in order:

<ol class="algo">
<li>Let <var>cs</var> and <var>rs</var> be <code>cell.columnSpan</code> and <code>cell.rowSpan</code>, each defaulting to 1 if omitted or 0.</li>
<li>If <code>cell</code> specifies <code>column</code> or <code>row</code>, convert them to 0-based indices (subtracting 1; omitted or 0 counts as line 1).</li>
<li>Otherwise, place at column <var>next</var> mod <var>C</var> and row floor(<var>next</var> ⁄ <var>C</var>).</li>
<li>Update <var>next</var> to <em>max</em>(<var>next</var>, row × <var>C</var> + column + <var>cs</var>).</li>
</ol>

The total row count is the maximum of the explicitly declared rows and the largest `row + rs` across all items.
Implicit extra rows use `auto` sizing.

**Track sizes.** An `auto` track's *need* is the largest design size along that axis among single-span items starting
in that track (or 0 if none). For each axis with inner length *len*, gap *g* (column gap for columns, row gap for rows),
and its track list:

<ol class="algo">
<li>Initialize <var>fixed</var> = <var>g</var> × <em>max</em>(0, track count − 1) and <var>frs</var> = 0.</li>
<li>Assign fixed numeric tracks their value, <code>"N%"</code> tracks <var>len</var> × N ⁄ 100, and <code>auto</code> tracks their <var>need</var>, adding each to <var>fixed</var>. Sum N across all <code>"Nfr"</code> tracks into <var>frs</var>.</li>
<li>Let <var>left</var> = <em>max</em>(0, <var>len</var> − <var>fixed</var>). Each <code>"Nfr"</code> track gets <var>left</var> × N ⁄ <var>frs</var> (or 0 if <var>frs</var> = 0).</li>
<li>Position tracks sequentially starting at offset 0, separated by <var>g</var>.</li>
</ol>

**Placing items.** For each item:

<ol class="algo">
<li>Let <var>x0</var> be the starting offset of its column (0 if out of range), and let <var>x1</var> be the ending track at column + <var>cs</var> − 1 (clamped to the last column).</li>
<li>Determine <var>y0</var> and <var>y1</var> from the rows in the same way.</li>
<li>Let <var>cw</var> be the end of <var>x1</var> minus <var>x0</var> minus horizontal margins, and <var>ch</var> be the end of <var>y1</var> minus <var>y0</var> minus vertical margins.</li>
<li>Let <var>a</var> be the item's <code>align</code>, falling back to the container's <code>align</code>, then <code>"stretch"</code>. Box size is <var>cw</var> × <var>ch</var> for <code>"stretch"</code>, or the item's design size otherwise.</li>
<li>Along each axis, add half of the remaining cell space for <code>"center"</code> or all of it for <code>"end"</code>.</li>
<li>Position the box at inner box origin + (<var>x0</var> + left margin + x offset, <var>y0</var> + top margin + y offset) with fade 1.</li>
</ol>

### Scrolling

A row or column with `scroll` enabled along its main axis expands to fit its full content rather than compressing items,
allowing overflow to scroll. Before running layout, if a column has `scroll.y`, expand *H* to at least the sum of item
lengths, gaps, and vertical padding; if a row has `scroll.x`, expand *W* to at least the sum of item lengths, gaps, and
horizontal padding. Here, each item's length is its `basis` (or design size along that axis), ignoring `min`, `max`,
and margins. Grids do not expand. After layout, subtract `(scroll.x, scroll.y)` from every child box.

### Virtual lists

When a widget sets `"virtual": true`, the runtime instantiates only visible children so large lists scale with viewport
size rather than total item count. All children are still enumerated, filtered by `when`, and laid out so content
dimensions (`ui.contentW`, `ui.contentH`) remain accurate. Runtimes only need to evaluate the view of an offscreen
child if its `when` expression or placement reads it; a child with neither and a fixed numeric `basis` costs only its
box calculation.

Any child whose box lies completely outside the widget's box (strictly beyond an edge, not merely touching it) is not
instantiated along with its subtree: it is omitted from rendering, hit-testing, focus order, accessibility, and events,
and any [text selection](/spec/layers#text-selection) anchored inside it is cleared. Local state previously written by
that child is preserved and restored if it scrolls back into view. Because instantiated children affect the draw list,
a runtime MUST NOT instantiate children that lie completely outside the widget's box. Virtual containers are typically
paired with `clip` and [`scroll`](#scrolling).

### Collapsing

When non-wrapping items plus gaps exceed the container's main size after growing, overflow is reclaimed from items with
an `importance` value, starting with the lowest importance (breaking ties by array order). Importance is scoped to
siblings within the same container. Equal-importance items form a group and collapse together—so related controls such
as a button cluster hide as a unit. Within a group, items with `yield: "shrink"` first shrink proportionally down toward
their `min` size. If overflow remains, the entire group—along with its adjacent gaps (the preceding gap, or the
following gap for the first item)—yields space proportionally and continuously before the next group begins collapsing.

An item retaining a fraction *f* of its space (0 < *f* < 1) still lays out internally at its full size (its scaled box
divided by *f* about its center), and renders scaled by *f* around that center with opacity
((*f* − *m*) ⁄ (1 − *m*))², where *m* is `minScale` (default `0.7`). Once *f* drops below *m*, the item is removed and
the container re-runs layout without it so its space immediately returns to remaining siblings—preventing items from
appearing smaller than *m*. Set `minScale: 1` to hide items immediately instead of fading them. Items with *f* < 0.5
do not receive pointer or keyboard input.

If overflow still remains after all collapsible items are removed, remaining items scale down proportionally—even below
their `min`—so siblings never overlap. Unlike CSS, Ooidget flex rows and columns never let items collide.

Note: As a container narrows, lower-priority elements drop out smoothly one group at a time and return in reverse order
as space increases. Layout depends solely on the current size, with no sudden jumps.

## Snapping

Any child in a row or column (arranged or standard) may declare `snap` to align its edges or center relative to a
sibling or container boundary after flex layout runs. This follows CSS anchor positioning
[[CSS-ANCHOR-POSITION-1](/spec/references#css-anchor-position-1)], offsetting edges from anchor targets on top of the
flex result.

```json
"snap": { "left": { "to": "env", "side": "right", "gap": 6 }, "top": { "to": "@group", "side": "top" } }
```

| Member | Type | Description |
|---|---|---|
| key | `left`, `right`, `top`, `bottom`, `centerX`, or `centerY` | Edge or centerline of this item being positioned. |
| `to` | string | Target anchor: a sibling's `id`, `"@group"` (bounding box of the item's `group`, or container inner box if ungrouped), or `"@parent"` (container inner box). |
| `side` | string | Edge or centerline on the target (same valid keys as above). Defaults to the same key. |
| `gap` | Expression&lt;number&gt; | Offset distance. Defaults to the container's column gap for horizontal keys (`left`, `right`, `centerX`) and row gap for vertical keys. |

An item with `snap` and no `basis` is excluded from flex layout and starts at its design size at the inner box origin.
Other snapped items take their initial box from flex layout. Then, for each axis:

<ol class="algo">
<li>Let <var>t</var> be the coordinate of the target's <code>side</code>. Set the item's edge to <var>t</var> + <var>gap</var> for <code>left</code>, <code>top</code>, or a centerline, and <var>t</var> − <var>gap</var> for <code>right</code> or <code>bottom</code>.</li>
<li>If both opposite edges along an axis are snapped, stretch the item to span between them. If only one edge or centerline is snapped, move the item to align that edge while preserving its size.</li>
</ol>

Snaps are resolved in topological order so targets are positioned before dependents. Snaps involved in a cycle,
depending on a cycle, or targeting an absent/hidden sibling are ignored and leave those items at their pre-snap boxes.
Snapping to `"@parent"` behaves like a `frame`.

## Arranged rows

Standard wrapping rows break lines greedily in array order. Adding `arrange` enables an exact, deterministic optimizer
that selects line breaks, allowed item reorderings, and item sizes to minimize a cost function over a bounded search
space. Every runtime produces identical arrangements for the same inputs. Containers without `arrange` follow the
standard flex steps above.

### The container

`arrange` is a property on `layout` that takes effect only when `wrap` is `true` and `grid` is absent.

| Property | Type | Default | Description |
|---|---|---|---|
| `arrange` | object or `true` | not given | Enables arranged layout. `true` uses default values for all options. |
| `fill` | Expression&lt;number&gt; | `1` | Weight for unused area (*E*). |
| `size` | Expression&lt;number&gt; | `0.3` | Weight for deviation from preferred sizes (*S*). |
| `order` | Expression&lt;number&gt; | `0.2` | Weight for unsatisfied placement preferences (*P*). |
| `lines` | Expression&lt;number&gt; | `0.1` | Weight for each extra line beyond the first (*L*). |
| `target` | object | `{ aspect: inner width ⁄ inner height, weight: 0.3 }` | `{ aspect, weight }` expressions defining the desired bounding-box aspect ratio (width / height) and weight of *A*. |
| `step` | number | `1` | Rounding quantum (in design units) applied to sizes before evaluating cost. |
| `orders` | integer | `64` | Maximum candidate item orders evaluated, clamped to `[1, 256]`. |

Any omitted property falls back to the design token `layout.arrange.<name>` (such as `layout.arrange.fill`) if defined
[[DTCG](/spec/references#dtcg)], and otherwise to the default above—allowing a design system to configure arrangement
weights globally.

### Items

Standard [Items](#items) properties apply, along with these additional properties for arranged containers:

| Property | Type | Description |
|---|---|---|
| `id` | string | Unique identifier referenced by `place` and `snap`. |
| `group` | string | Items sharing a `group` form an indivisible **block** that stays together on one line in array order, moving and wrapping as a single unit anchored at its first item. |
| `prefer` | object | Soft sizing preferences `{ size?, aspect?, weight? }`. `size` defaults to `basis` or main-axis design size; `aspect` is preferred width / height; `weight` scales the item's contribution to *S* (default `1`). |
| `place` | object | Hard ordering constraints and soft line-placement costs (below). |

`place` supports the following members (hard constraints restrict the search space; soft rules add to cost):

| Member | Type | Description |
|---|---|---|
| `pin` | `"start"`, `"end"`, or `true` | Hard. `"start"` or `"end"` locks the block at the beginning or end of the container; `true` keeps it at its original array position (the default when `before` and `after` are omitted). |
| `before`, `after` | string or array of strings | Hard. Allows the block to move directly before or after the block containing any referenced item `id`. |
| `alone` | boolean | Hard. Permits line breaks adjacent to this block even if a neighbor specifies `breakBefore: "avoid"` or `breakAfter: "avoid"`. |
| `lineStart`, `lineEnd` | number | Cost penalty when this block is not first (`lineStart`) or last (`lineEnd`) on its line. |
| `with` | string | Adds a cost of `1` if this item is not placed on the same line as the named item `id`. |
| `breakBefore`, `breakAfter` | `"always"`, `"avoid"`, or number | `"always"` forces a line break; `"avoid"` forbids one. A positive number *c* penalizes omitting a break by *c*; a negative number −*c* penalizes inserting a break by *c*. |

Only explicit `before` / `after` declarations allow reordering; items without them preserve array order.

### Sizes in an arranged line

Before costing, round `basis`, `min`, `max`, `prefer.size`, gaps, margins, design sizes, and inner box dimensions to
multiples of `step` using round-half-to-even. An item's *least* size is `min` if given, else its basis (`yield` is not
used in arranged containers). Its *basis* is *clamp*(`basis` or main-axis design size, least, `max`).

A **line** is a contiguous run of blocks. It *fits* if the sum of its items' least sizes, main margins, and gaps is at
most *main*; a single-block line always fits. Compute item sizes on a line as follows:

<ol class="algo">
<li>If bases, main margins, and gaps fit within <var>main</var>, grow items using the <a href="#laying-out-a-row-or-column">Growing</a> steps.</li>
<li>Otherwise, let <var>over</var> be total bases, margins, and gaps minus <var>main</var>, and <var>give</var> be the sum of (basis − least) across all items. Set each item's size to basis − <var>over</var> × (basis − least) ⁄ <var>give</var>, clamped below by its least size.</li>
<li>Round each size to <code>step</code>. Add any rounding discrepancy (rounded sum of unrounded sizes minus sum of rounded sizes) to the last item with <code>flex</code> &gt; 0, if one exists.</li>
</ol>

The line's cross size *lc* is the maximum across its items of cross-axis design size plus cross margins.

### The cost of an arrangement

An **arrangement** consists of a block order, line breaks, and the resulting item sizes. Its total cost is:

cost = `fill` × *E* + `size` × *S* + `order` × *P* + `lines` × *L* + `target.weight` × *A*

Given inner dimensions *main* × *cross*:

- ***E* (empty area):** For each line, compute the unfilled fraction:
  ((*main* − line length) + ∑<sub>unstretched</sub> (*lc* − item cross size − item cross margins) × item size ⁄ *lc*) ⁄ *main*.
  If a single-block line overflows *main*, replace the first term with 2 × overflow ⁄ *main*. For total arrangement
  cross height *h* (sum of *lc* plus line gaps), add (*cross* − *h*) ⁄ *cross* when *h* < *cross*, or
  2 × (*h* − *cross*) ⁄ *cross* when *h* > *cross*.
- ***S* (size deviation):** Sum over all items (skipping preferred = 0) of
  `prefer.weight` × ((size − preferred) ⁄ preferred)², where `preferred` is `prefer.size` or basis. For flexible items
  (`flex` > 0) without an explicit `prefer.size`, multiply deviations above `preferred` by ⅛ so growth is not overly
  penalized. If `prefer.aspect` *a* is specified, add `prefer.weight` × ((size ⁄ cross − *a*) ⁄ *a*)² in a row or
  ((cross ⁄ size − *a*) ⁄ *a*)² in a column, where `cross` is the item's cross size on its line.
- ***P* (placement penalties):** Sum of triggered `lineStart`, `lineEnd`, `with`, `breakBefore`, and `breakAfter` costs,
  plus 0.05 for each block moved away from its original array position so array order wins ties.
- ***L* (line count):** Number of lines minus 1.
- ***A* (target aspect):** (ln(*main* ⁄ *h*) − ln(`target.aspect`))² for rows, or
  (ln(*h* ⁄ *main*) − ln(`target.aspect`))² for columns. Set to 0 if `target.weight`, *main*, or *h* is 0.

Compute each component per line where separable (everything except trailing vertical empty area and *A*) in IEEE 754
double precision [[IEEE-754](/spec/references#ieee-754)], multiply by its weight, and quantize to integer millionths
using round-half-to-even. Summing these integers guarantees summation order cannot affect comparisons.

### Choosing the arrangement

**Candidate orders.** Generate candidate block orders deterministically:

<ol class="algo">
<li>Blocks with no <code>before</code> or <code>after</code> constraints are <em>fixed</em>: place blocks with <code>pin: "start"</code> first, <code>pin: "end"</code> last, and the rest between them in array order.</li>
<li>Every remaining block is <em>movable</em>. Its candidate slots, in order, are: its original array position, immediately before each block named in <code>before</code> (in written order), and immediately after each block named in <code>after</code>. Omit targets that are hidden or in the same block.</li>
<li>Enumerate choice combinations in lexicographic order of choice indices, with the earliest movable block in array order as most significant.</li>
<li>For each combination, start with the fixed blocks. Insert every movable block in array order after the last already-placed block that precedes it in array order (or at index 0 if none). Then, for each movable block whose chosen slot is not its array position, remove and reinsert it before or after its target block. Never insert before a <code>pin: "start"</code> block or after a <code>pin: "end"</code> block.</li>
<li>Skip duplicate orders. Stop once <code>orders</code> unique orders are generated, 4 × <code>orders</code> combinations have been tried, or combinations are exhausted.</li>
</ol>

**Optimal line breaks.** For each order of *n* blocks, find minimum-cost breaks via dynamic programming over block
indices 0..*n*. A DP state `(j, k, h)` stores the minimum cost to arrange blocks `0..j−1` into *k* lines of total
height *h* (including line gaps). Transitions advance from *j* to every *j*′ > *j* forming a line that fits and obeys
hard break rules: no interior boundary is `"always"`, and neither boundary at *j* nor *j*′ (when interior to `0..n`) is
`"avoid"` unless an adjacent block sets `alone`. Each line transition contributes its *E*, *S*, *P*, and break costs;
at *j* = *n*, add the container-level empty area, *L*, and *A*.

**Tie-breaking.** When arrangements have equal quantized cost, prefer: (1) fewer lines, (2) earlier candidate order,
(3) lexicographically smaller sequence of block counts per line (preferring earlier breaks). Runtimes MUST evaluate
this exact search space and MUST NOT terminate early based on elapsed time or platform-dependent heuristics.

Position items from the winning arrangement using [Justify and align](#laying-out-a-row-or-column). Device pixel
snapping runs afterward and never alters the chosen arrangement.

### When the items do not fit

An arrangement *fits* if every line fits and total height is at most *cross*. If the optimal arrangement overflows,
fall back through these stages in order, re-running arrangement after each step and stopping at the first result that
fits:

<ol class="algo">
<li><strong>Compact.</strong> Gather items that have a <em>compact</em> presentation (defined below) not yet active, ordered by ascending <code>importance</code> (unranked items last), grouped by equal importance. Switch the first group to its compact presentation and repeat while overflowing.</li>
<li><strong>Optional.</strong> Gather items marked <code>optional: true</code> in the same order. Remove one group at a time while overflowing; removed items get box [0, 0, 0, 0] and fade 0. Non-optional items are never removed regardless of <code>importance</code>.</li>
<li><strong>Scale.</strong> Try scale factors <var>k</var> = 0.98, 0.96, … down to <code>scaleFloor</code> (including <code>scaleFloor</code> itself), arranging at virtual dimensions <var>W</var> ⁄ <var>k</var> × <var>H</var> ⁄ <var>k</var>. Take the first <var>k</var> that fits, multiply all resulting boxes by <var>k</var>, and draw each item scaled by <var>k</var> around its box center.</li>
<li><strong>Scroll.</strong> If overflow persists at <var>k</var> = <code>scaleFloor</code>, keep that arrangement and scroll any overflow as described in <a href="#scrolling">Scrolling</a>.</li>
</ol>

`scaleFloor` is an Expression on `arrange` (default `0.8`, token `layout.arrange.scaleFloor`). Standard flex
[Collapsing](#collapsing) does not run inside arranged containers.

A component declares presentations in `widget.presentations`, where each entry specifies `id` and `[w, h]` bounds
`min`, `prefer`, and `max`. While active, a presentation supplies the item's `min` and `max` along the main axis,
`prefer` (or `min`) as main-axis basis, and `prefer` (or `min`) as cross-axis design size. The first presentation is
the default. The *compact* presentation is the one with `id: "compact"`, or the last entry if two or more exist.

| Property | Type | Description |
|---|---|---|
| `optional` | boolean | On an item in an arranged container: permits removing the item if compact presentations still overflow. |

### Presentations

A component may define multiple **presentations** ranging from full detail to compact summaries, letting arranged
containers choose the best presentation per item automatically:

| Member | Type | Description |
|---|---|---|
| `id` | string | Presentation identifier, exposed inside the component as `ui.presentation`. |
| `info` | Expression&lt;number&gt; | Information density from `0` to `1` relative to the richest presentation. Defaults to `1`. |
| `min`, `prefer`, `max` | [w, h] | Size bounds as defined [above](#when-the-items-do-not-fit). |
| `orientation` | string or array | Restricts this presentation to specific [orientations](#orientation) (`"landscape"`, `"portrait"`, or `"square"`). Available in all orientations if omitted. |
| `layout`, `children`, `layers` | same as widget | When active, overrides the corresponding widget member. |
| `detail` | object | Custom detail flags (such as `{ "labels": "short", "values": false }`) exposed inside the component as `ui.detail`. |

Components without `presentations` behave as having a single presentation (their base widget) with `info: 1`. If an
item's presentation is pinned by a fallback or host, that presentation is used directly; otherwise the optimizer chooses
as follows.

**Information loss cost.** Arrangement cost adds `info` × *I*, where `info` is an Expression on `arrange` (default `2`,
token `layout.arrange.info`) and *I* is the sum over items of `(1 + r) × (1 − active info)`. Here *r* is the item's
`importance`, defaulting to one plus the maximum `importance` in the container (or `1` if no item has `importance`), so
less important items shed detail first.

**Per-line selection.** For a candidate line, collect all distinct cross sizes of its items' presentations in ascending
order. For each candidate height *c*, assign each item its valid presentation (cross size ≤ *c*) that minimizes
`(1 + r) × (1 − info) × infoWeight` plus `fill × (c − crossSize) × preferredMain / c / main` (for unstretched items),
breaking ties by earlier list order. If a multi-block line still exceeds *main* at minimum widths, repeatedly narrow
one item: across all items and narrower presentations with cross size ≤ *c* that reduce `least + mainMargins`, apply
the switch with the smallest ratio `(costIncrease) / (widthFreed)`, breaking ties by item order then presentation order.
Skip any height where an item has no valid presentation or the line cannot be narrowed to fit, and deduplicate heights
that produce identical presentation assignments. Each resulting line enters the DP break search with its actual cross
size; ties favor the smaller candidate height.

### Placements

Items inside an arranged container may also list candidate `placements` so the optimizer can dock items to container
edges or keep them inline:

| Member | Type | Description |
|---|---|---|
| `id` | string | Candidate placement identifier. |
| `edge` | `"top"`, `"bottom"`, `"left"`, or `"right"` | Docks the item along that container edge. If omitted, the item stays in the normal arranged flow (*inline*). |
| `presentation` | string | Presentation `id` used for this placement. Defaults to the first presentation when docked, or the optimizer's choice when inline. |
| `prefer` | number | Preference rank adding `order × 0.1 × prefer` to cost. Defaults to `0`. |
| `orientation` | string or array | Restricts this candidate to matching orientations. |

Setting `placement` (an Expression&lt;string&gt;) on an item pins it to the matching candidate `id`. Items with
`placements` cannot belong to a `group`.

Docked items carve edge tracks from the container's inner box like CSS Grid [[CSS-GRID-1](/spec/references#css-grid-1)]:
each docked item claims a strip along its edge as thick as its presentation's cross size (`prefer`, else `min`), spans
along that edge clamped between `min` and `max` (aligned to track start), and reserves a container `gap` separating it
from the remaining area. Docked items allocate tracks sequentially in item order; all remaining inline items are then
arranged inside the leftover rectangle with zero padding (applying [When the items do not fit](#when-the-items-do-not-fit)
if needed).

**Selecting placements.** A *configuration* assigns one candidate placement to each item with `placements`. Enumerate
configurations in lexicographic order of candidate indices (first item most significant), capped at `placements`
configurations (an `arrange` option, default `16`, token `layout.arrange.placements`). Evaluate each configuration's
remaining area without fallbacks, adding for every docked item: its [presentation](#presentations) info cost, unused
track area cost `fill × (uncoveredLength × thickness) / innerArea`, size deviation `size × S` along the edge, and
candidate rank penalty. Select the lowest-cost configuration that fits (breaking ties by earliest configuration). If
none fit, pick the lowest-cost configuration and re-run its remaining area with [fallbacks](#when-the-items-do-not-fit).

### While the host resizes

Layout normally depends only on the current container size. However, while the host is actively resizing
(`env.resizing` is true), the container retains its current order, line breaks, presentations, and placements as long
as all lines still fit and its cost stays within `bestCost + fill × hold / main` (equivalent to leaving a line `hold`
design units short). `hold` is an Expression on `arrange` (default `24`, token `layout.arrange.hold`). This hysteresis
prevents layouts from flickering back and forth across equal-cost boundaries while dragging a window edge. Once
resizing ends, the globally optimal arrangement resumes.

When an arrangement switches, persisting items animate smoothly from their old box to their new box over 220 ms with a
cubic ease-out while displaying their new presentation immediately. Appearing and disappearing items follow their
`when` conditions normally. Under reduced-motion preferences, boxes snap immediately without animation.

### Orientation

The runtime derives `env.orientation` and `env.frameAspect` from the unscaled root area *W* × *H*. With *r* = *W* ⁄ *H*
and threshold *t* from token `layout.orientation.threshold` (default `1.15`), orientation is `"portrait"` when
*r* < 1 ⁄ *t*, `"landscape"` when *r* > *t*, and `"square"` otherwise. While `env.resizing` is true, orientation
transitions require crossing a hysteresis margin *h* from token `layout.orientation.hold` (default `0.05`): leaving
portrait requires *r* > (1 ⁄ *t*) × (1 + *h*), entering portrait requires *r* < (1 ⁄ *t*) × (1 − *h*), and analogously
around *t* for landscape. Outside active resizes, plain thresholds apply so orientation is stateless.

Note: For *n* blocks and up to `orders` candidate orders, worst-case runtime is bounded by `orders × n²` line
evaluations—each linear in line length—regardless of viewport size. This adapts Knuth–Plass optimal line breaking to
two-dimensional boxes.

## Adapting to the container

A root widget placed inside a resizable host surface (window, panel, or plugin editor) adapts in three stages using
optional sizing bounds:

| Property | Type | Description |
|---|---|---|
| `minSize` | [w, h] | Minimum layout dimensions in design units. Below this threshold, the entire rendered output scales down uniformly. |
| `maxSize` | [w, h] | Maximum layout dimensions. Above this limit, layout stops expanding and centers inside the host area. |
| `scaling` | object | `{ min, max, base? }` enabling proportional zoom with viewport size. Omitting it disables uniform scaling. |
| `aspect` | object or array | `{ min?, max? }` constraining width-to-height ratio; oversized axes clamp to the nearest allowed ratio and center. Alternatively, an array of `{ below?, min?, max? }` rules selects the first entry whose `below` exceeds layout width (or has no `below`), letting narrow viewports like phones switch to taller stacked proportions. |

All four properties are optional. A root widget omitting all of them lays out at the exact host area size with no
uniform scaling or collapsing. Hosts previewing standalone components (such as design tools) MAY render an unbounded
root at its design size, centered and scaled to `0.9 × containScale` so a visual margin surrounds it. Widgets requiring
fixed dimensions set both `minSize` and `maxSize` equal to `size`. Only items with `importance` ever collapse.

To compute the root layout size and display scale for a host area *W* × *H* (letting *size* be `widget.size`, or
`[W, H]` if omitted):

<ol class="algo">
<li>If <code>scaling</code> is omitted, set <var>k</var> = 1. Otherwise, let <var>base</var> be <code>scaling.base</code> (default <var>size</var>), and set <var>k</var> = <em>clamp</em>(√((W ⁄ <var>base</var><sub>w</sub>) × (H ⁄ <var>base</var><sub>h</sub>)), <code>scaling.min</code>, <code>scaling.max</code>), where <code>min</code> and <code>max</code> default to <code>0.5</code> and <code>2</code>.</li>
<li>Set <var>w</var> = <em>min</em>(<code>maxSize</code><sub>w</sub>, <em>max</em>(<code>minSize</code><sub>w</sub>, 1, floor(W ⁄ <var>k</var>))) and compute <var>h</var> identically for height. Omitted <code>minSize</code> defaults to [0, 0]; omitted <code>maxSize</code> is unbounded.</li>
<li>If <code>aspect</code> is an array, let <var>r</var> be the first entry without <code>below</code> or with <code>below</code> &gt; <var>w</var> (none if no entry matches); otherwise let <var>r</var> be <code>aspect</code>.</li>
<li>If <var>r</var> has <code>min</code> and <var>w</var> ⁄ <var>h</var> &lt; <code>min</code>, set <var>h</var> = floor(<var>w</var> ⁄ <code>min</code>).</li>
<li>If <var>r</var> has <code>max</code> and <var>w</var> ⁄ <var>h</var> &gt; <code>max</code>, set <var>w</var> = floor(<var>h</var> × <code>max</code>).</li>
<li>Lay out the root at <var>w</var> × <var>h</var> design units, and display it centered in the host area at scale <em>min</em>(<var>k</var>, W ⁄ <var>w</var>, H ⁄ <var>h</var>).</li>
</ol>

Aspect clamping runs last and is not re-clamped against `minSize`.

In summary, responsive adaptation works in three continuous stages:

1. **Scale:** Compute *k* = √((W ⁄ *base*<sub>w</sub>) × (H ⁄ *base*<sub>h</sub>)), clamped to `[min, max]`. Because
   typography, strokes, and controls all use design units, everything scales proportionally together.
2. **Reflow:** Compute layout at *W* ⁄ *k* × *H* ⁄ *k* design units within `minSize`, `maxSize`, and `aspect`. Flex
   items grow, anchored frames track edges, and expressions observe the updated `ui.w` and `ui.h`.
3. **Collapse:** When content cannot fit even at minimum sizes, items collapse in order of [importance](#collapsing).

When constrained by `minSize` in a smaller viewport, the final rendered output scales below *k* to fit. Every stage is
continuous with no hard breakpoints, and enlarging a window retraces shrinking smoothly.

Note: Stages 1 and 2 mirror CSS `clamp()` scaling and flex containers. Collapsing is specified here so every runtime
sheds low-priority controls consistently. Use [Size classes](#size-classes) when a different layout structure—not just
scaling or collapsing—is needed at a given viewport width.

## Size classes

Runtimes set [`env.sizeClass`](/spec/expressions#the-environment) based on the root viewport's width in design units:

| Size class | Width | Typical device |
|---|---|---|
| `watch` | below 240 | Round or rectangular watches |
| `compact` | 240 to under 600 | Phones |
| `regular` | 600 to under 1024 | Tablets and small windows |
| `wide` | 1024 and above | Desktop windows |
| `spatial` | set by host | Panels in 3D/spatial environments |

Components can branch on `env.sizeClass` inside `when`, frames, and expressions, or supply entire alternate widget
definitions per size class via `extensions.OOIDGET_VARIANTS` (see [Extensions](/spec/extensions)).

## What the suite does not test

The [conformance suite](/spec/conformance) currently verifies computed flex/grid/arranged boxes, fades, and root fit
calculations. The following behaviors remain normative even though automated test cases do not yet cover them:

- Visual rendering of collapsing items (centered scaling, opacity curve, and disabling input below *f* = 0.5); `flex`
  cases currently verify only boxes and fade values.
- Scrollable content-size expansion and scroll offset translation for rows and columns.
- Centering of the root viewport and symmetric resize reflow behavior.
- Dynamic child insertion/removal via `when`.
- Absolute child placement via `x`, `y`, and `frameItem`.
- [Size classes](#size-classes) and `OOIDGET_VARIANTS`.
- Malformed or out-of-domain inputs (negative or fractional grid `cell` lines/spans, empty `columns` arrays, wrong
  property types, scientific notation in `"Nfr"`, or inputs causing NaN or division by zero), whose behavior is
  undefined.
