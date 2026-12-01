---
title: Layout
description: Arranging children in rows and columns as CSS Flexible Box Layout does, size classes and adaptive layout.
section: Composition
order: 21
---

# Layout

The numbered steps in this chapter and the [conformance suite](/spec/conformance) are normative. An implementation is
an example of them and has no authority of its own. A runtime MUST place every box that the steps place. The layout
cases of the suite, which include a thousand random containers and a hundred random fits, hold every runtime to that
requirement. The [end of this chapter](#what-the-suite-does-not-test) lists what the suite does not yet test.

All numbers are IEEE 754 double-precision values [[ECMA-262](/spec/references#ecma-262)], and the suite compares
them to within 10<sup>−9</sup>. In the steps, *min*(*a*, *b*) and *max*(*a*, *b*) give NaN if either argument is NaN.
*Clamp*(*v*, *lo*, *hi*) is *min*(*hi*, *max*(*lo*, *v*)), so *hi* wins when *lo* passes it. A member that is absent or
null is *not given*.

## Absolute placement

A widget without `layout` places each child by its `frame` or `frameItem`, computed as a
[frame](/spec/layers#frames) inside the widget's box. A child without either is placed at `x`, `y` at its design size.

## Flex layout

The `layout` property of a widget arranges its children in a row or a column, with the semantics of a CSS flex
container [[CSS-FLEXBOX-1](/spec/references#css-flexbox-1)], or in a grid (see below). Its properties are those that
a design tool's layouts have, written as CSS writes them:

| Property | Type | CSS equivalent | Description |
|---|---|---|---|
| `dir` | string | `flex-direction` | One of `"row"` (the default), `"column"` or `"auto"`, which chooses between them by [what fits](#choosing-the-direction). |
| `flipAt` | number | | With `dir: "auto"`, how many times wider than tall the container must be to take a row when what fits does not decide. Defaults to `1`. |
| `gap` | number or [row, column] | `gap` | The space between adjacent children. Two values set the row and column gaps separately. Defaults to `0`. |
| `pad` | number, [v, h] or [t, r, b, l] | `padding` | The space inside the container's edges, which is the children's margin from them. Defaults to `0`. |
| `align` | string | `align-items` | One of `"stretch"` (the default), `"start"`, `"center"` or `"end"`. |
| `justify` | string | `justify-content` | One of `"start"` (the default), `"center"`, `"end"`, `"space-between"`, `"space-around"` or `"space-evenly"`. |
| `wrap` | boolean | `flex-wrap: wrap` | When true, children that do not fit move to a new line. If absent, the children stay on one line. |
| `grid` | object | `display: grid` | An object `{ columns, rows }` of tracks. Each track is a number (fixed), `"Nfr"` (a share of the remaining space), `"N%"` or `"auto"` (as wide as its widest child). Children fill the cells in turn, or take the cell that their `cell` names. |

### Items

| Property | Type | CSS equivalent | Description |
|---|---|---|---|
| `basis` | Expression&lt;number&gt; | `flex-basis` | The main size before growing. If absent, it is the child's design size on the main axis. |
| `flex` | number | `flex-grow` | The child's share of the free space. Defaults to `0`. |
| `min`, `max` | number | `min-width` / `max-width` (or heights) | The bounds that clamp the main size after growing. |
| `align` | string | `align-self` | Overrides the container's `align` for this child. |
| `margin` | number, [v, h] or [t, r, b, l] | `margin` | The space kept around the child, in addition to the gaps. |
| `aspect` | number or { min?, max? } | `aspect-ratio` | The ratio of width to height. In a container that does not wrap, a child with a number takes its main size from the container's cross size less its margins (`1` gives a square), and does not grow. A range instead keeps the child's proportions within it. The child's main size is then held, in addition to `min` and `max`, to what those proportions allow at that cross size, and the space it does not take goes to its siblings. |
| `cell` | object | `grid-column`, `grid-row` | In a grid, an object `{ column, row, columnSpan, rowSpan }`, with lines counted from 1. |
| `importance` | number | | How long the item keeps its space, relative to its siblings, when the items do not fit. The least important item gives way first (see [Collapsing](#collapsing)). If absent, the item never gives way. |
| `yield` | string | | How the item gives way. With `"fade"` (the default), it is drawn smaller and fainter at its own size. With `"shrink"`, it is laid out smaller down to its `min`, and then fades. |
| `minScale` | number | | The share of its space below which an item that gives way is removed. Defaults to `0.7`. |

Children whose `when` is false take no space. The cross size of a child that is not stretched is its design size on
the cross axis.

The model follows CSS: a row or column is laid out as a flex container whose items have `flex-shrink: 0`, and a grid as
a CSS grid. Where CSS would let items overflow, or does not define an outcome, the steps below decide and CSS does not.

### Reading sides and gaps

To read the four *sides* (top, right, bottom, left) of a `pad` or a `margin`:

<ol class="algo">
<li>If the value is a number <var>a</var>, return [<var>a</var>, <var>a</var>, <var>a</var>, <var>a</var>].</li>
<li>If the value is not a list, return [0, 0, 0, 0].</li>
<li>If the list has two values [<var>a</var>, <var>b</var>], return [<var>a</var>, <var>b</var>, <var>a</var>, <var>b</var>].</li>
<li>If the list has four values, return them in order.</li>
<li>Let <var>a</var> be the list's first value, or 0 if it has none. Return [<var>a</var>, <var>a</var>, <var>a</var>, <var>a</var>].</li>
</ol>

The two gaps of `gap` are a *row gap* and a *column gap*. From a list, they are its first and second values, each 0 if
not given. From a number, both are that number. Otherwise, both are 0.

### Choosing the direction

For `dir: "auto"`, with the container's inner width *iw* and inner height *ih*, the *fit* of a direction is:

<ol class="algo">
<li>Let <var>main</var> and <var>cross</var> be <var>iw</var> and <var>ih</var> for a row, or <var>ih</var> and <var>iw</var> for a column. Let <var>gap</var> be the column gap for a row, or the row gap for a column.</li>
<li>Let <var>need</var> be <var>gap</var> × <em>max</em>(0, <var>n</var> − 1), for <var>n</var> items, and let <var>tall</var> be 0.</li>
<li>For each item, let <var>least</var> be its <code>min</code>. If that is not given, let it be 0 if the item has an <code>importance</code>, and otherwise its <code>basis</code> or, if that is not given, its design size along <var>main</var>. Add <var>least</var> and the item's margins along <var>main</var> to <var>need</var>.</li>
<li>For each item with no <code>importance</code>, set <var>tall</var> to the larger of <var>tall</var> and the item's design size along <var>cross</var> plus its margins along <var>cross</var>.</li>
<li>The direction fits if <var>need</var> ≤ <var>main</var> and <var>tall</var> ≤ <var>cross</var>.</li>
</ol>

If exactly one direction fits, the container takes it. Otherwise, it is a row if *iw* ≥ *ih* × `flipAt`, and a column
if not.

### Laying out a row or column

These steps take a container of *W* × *H* and its items in order, and give each item a box [x, y, w, h] relative to the
container and a *fade*, the share of its space that it kept. A container with `grid` is laid out as a
[grid](#laying-out-a-grid) instead.

Let *pad* be the sides of `pad`. The inner box starts at (*pad*<sub>left</sub>, *pad*<sub>top</sub>), and its size is
*W* − *pad*<sub>right</sub> − *pad*<sub>left</sub> by *H* − *pad*<sub>top</sub> − *pad*<sub>bottom</sub>. The container
is a column if `dir` is `"column"`, or if `dir` is `"auto"` and [the choice](#choosing-the-direction) gives a column;
otherwise, it is a row. Let *main* and *cross* be the inner box's size along and across the line. Let *gap* be the
column gap for a row and the row gap for a column, and *lineGap* the other. An item's *main margins* are its two margins
along the line, and its *cross margins* the two across it. An item's `min` is 0 and its `max` is infinity if not given.

**Main sizes.** For each item:

<ol class="algo">
<li>Let <var>size</var> be its <code>basis</code>, or if that is not given its design size along the line. Set <var>size</var> to <em>clamp</em>(<var>size</var>, <code>min</code>, <code>max</code>).</li>
<li>If the container does not wrap and <code>aspect</code> is a non-zero number <var>a</var>, let <var>c</var> be <var>cross</var> less the cross margins. Set <var>size</var> to <var>c</var> × <var>a</var> for a row, or <var>c</var> ⁄ <var>a</var> for a column, and set the item's <code>flex</code> to 0.</li>
<li>If the container does not wrap and <code>aspect</code> is an object, let <var>c</var> be <var>cross</var> less the cross margins. A <code>min</code> or <code>max</code> of the aspect that is not given or is 0 is ignored. In a row, set the item's minimum to the larger of it and <var>c</var> × the aspect's <code>min</code>, and its maximum to the smaller of it and <var>c</var> × the aspect's <code>max</code>. In a column, set the item's maximum to the smaller of it and <var>c</var> ⁄ the aspect's <code>min</code>, and its minimum to the larger of it and <var>c</var> ⁄ the aspect's <code>max</code>. If the minimum now exceeds the maximum, set the minimum to the maximum. Set <var>size</var> to <em>clamp</em>(<var>size</var>, minimum, maximum).</li>
</ol>

**Lines.** If the container does not wrap, all items form one line. If it wraps:

<ol class="algo">
<li>Start an empty line, with <var>used</var> at 0.</li>
<li>For each item in order, let <var>need</var> be its size plus its main margins, plus <var>gap</var> if the line has an item. If the line has an item and <var>used</var> + <var>need</var> &gt; <var>main</var>, end the line, and start an empty one with <var>used</var> at 0.</li>
<li>Add the item's size and main margins to <var>used</var>, and <var>gap</var> if the line has an item. Add the item to the line.</li>
</ol>

Then, for each line in order, with *lineAt* starting at 0, the steps below run. The line's cross size *lc* is *cross* if
the container does not wrap. If it wraps, *lc* is the largest, over the line's items, of the design size across the line
plus the cross margins. Each item but the last starts with its *gap after* equal to *gap*, and the last with 0. The
*length* of the line is the sum of its items' sizes, main margins and gaps after. Each item starts with a fade of 1.

**Growing.** Items with a `flex` of 0 are frozen. Repeat at most *n* + 1 times, for a line of *n* items:

<ol class="algo">
<li>Let <var>free</var> be <var>main</var> less the line's length, and <var>total</var> the sum of the <code>flex</code> of the items not frozen. If no item is unfrozen, or <var>free</var> ≤ 0, or <var>total</var> ≤ 0, stop.</li>
<li>Note every item's size as its <var>base</var>.</li>
<li>For each item not frozen, let <var>want</var> be <var>base</var> + <var>free</var> × <code>flex</code> ⁄ <var>total</var>, and set its size to <em>clamp</em>(<var>want</var>, minimum, maximum). If the result is not <var>want</var>, freeze the item.</li>
<li>If no item was frozen in the previous step, stop. Otherwise, set each item that is not frozen back to its <var>base</var>.</li>
</ol>

**Collapsing.** Each item's *full* size is now its size. Let *over* be 0 if the container wraps, and otherwise the
line's length less *main*. Sort the items with an `importance` by importance, ascending, and by position among equals.
Items of exactly equal importance are one *group*. For each group in that order, while *over* > 10<sup>−9</sup>:

<ol class="algo">
<li>Let an item's <var>above</var> be <em>max</em>(0, its size − its <code>min</code>). Note that this <code>min</code> is the item's own, not one raised by an aspect range. Let <var>spare</var> be the sum of <var>above</var> over the group's items with <code>yield: "shrink"</code>.</li>
<li>If <var>spare</var> &gt; 0, let <var>give</var> be <em>min</em>(<var>over</var>, <var>spare</var>). From both the size and the full size of each of those items, take <var>give</var> × its <var>above</var> ⁄ <var>spare</var>. Take <var>give</var> from <var>over</var>. If <var>over</var> ≤ 10<sup>−9</sup>, stop collapsing.</li>
<li>Note the gaps beside the group, each once. If the line has more than one item, an item at position <var>i</var> counts the gap after the item at position <var>i</var> − 1 or, when it is first, its own gap after.</li>
<li>Let <var>room</var> be the sum of the group's sizes and of those gaps. Let <var>take</var> be <em>min</em>(<var>room</var>, <var>over</var>). Let <var>keep</var> be 1 − <var>take</var> ⁄ <var>room</var> if <var>room</var> &gt; 0, and otherwise 0.</li>
<li>Multiply those gaps and the size of each item in the group by <var>keep</var>. Set each such item's fade to its size ⁄ its full size, or to 0 if its full size is 0. Take <var>take</var> from <var>over</var>.</li>
</ol>

**Never overlapping.** If *over* is still more than 10<sup>−9</sup>, let *total* be the sum of the sizes of the items
whose fade is at least 1. If *total* > 0, multiply each such size by *max*(0, (*total* − *over*) ⁄ *total*), and set the
item's full size to the result. Margins and gaps are not reduced by this step.

**Justify and align.** Let *free* be *max*(0, *main* less the line's length). With *n* items on the line, the first
position and the extra space after each item are:

| `justify` | First position | Extra after each item |
|---|---|---|
| `"center"` | *free* ⁄ 2 | 0 |
| `"end"` | *free* | 0 |
| `"space-between"` | 0 | *free* ⁄ (*n* − 1), or 0 for one item |
| `"space-around"` | *free* ⁄ *n* ⁄ 2 | *free* ⁄ *n* |
| `"space-evenly"` | *free* ⁄ (*n* + 1) | *free* ⁄ (*n* + 1) |
| Anything else | 0 | 0 |

For each item in order, with *pos* starting at the first position:

<ol class="algo">
<li>Let <var>a</var> be the item's <code>align</code>, or if that is not given the container's, or if that is not given <code>"stretch"</code>.</li>
<li>Let <var>avail</var> be <var>lc</var> less the cross margins. Let <var>cs</var> be <var>avail</var> if <var>a</var> is <code>"stretch"</code>, and otherwise the design size across the line.</li>
<li>Let <var>co</var> be the item's leading cross margin (top for a row, left for a column), plus (<var>avail</var> − <var>cs</var>) ⁄ 2 if <var>a</var> is <code>"center"</code>, or plus <var>avail</var> − <var>cs</var> if <var>a</var> is <code>"end"</code>.</li>
<li>Let <var>at</var> be <var>pos</var> plus the item's leading main margin (left for a row, top for a column).</li>
<li>If the fade is 1, the box is at <var>at</var> along the line and <var>lineAt</var> + <var>co</var> across it, with size <var>size</var> along and <var>cs</var> across.</li>
<li>If the fade <var>f</var> is less than 1, the box has size <var>full</var> × <var>f</var> along the line and <var>cs</var> × <var>f</var> across it, centred at <var>at</var> + <var>size</var> ⁄ 2 along and <var>lineAt</var> + <var>co</var> + <var>cs</var> ⁄ 2 across.</li>
<li>Offset the box by the inner box's start. Add <var>size</var>, the main margins, the gap after and the extra to <var>pos</var>.</li>
</ol>

Add *lc* + *lineGap* to *lineAt*, and go on to the next line.

**Removing.** If the container does not wrap and any item's fade is below its `minScale` (`0.7` if not given), lay out
the container again from the start with only the items whose fade is at least their `minScale`. Those items take the
boxes and fades that gives. Each removed item takes the box [0, 0, 0, 0] and a fade of 0.

### Laying out a grid

An item's main-size members, `flex`, `importance` and `aspect` have no effect in a grid.

**Tracks.** The columns are `grid.columns`, or one track `"1fr"` if not given. The rows are `grid.rows`, or none if not
given. A track that is neither a number nor a string ending in `fr` or `%` is `auto`. *N* in `"Nfr"` and `"N%"` is the
longest decimal number at the start of the string, or 0 if there is none.

**Cells.** With *next* starting at 0 and *C* columns, for each item in order:

<ol class="algo">
<li>Let <var>cs</var> and <var>rs</var> be the <code>columnSpan</code> and <code>rowSpan</code> of its <code>cell</code>, each 1 if not given or 0.</li>
<li>If the <code>cell</code> gives a <code>column</code> or a <code>row</code>, the item's column index is that <code>column</code> less 1 and its row index that <code>row</code> less 1, a line that is not given or is 0 counting as 1.</li>
<li>Otherwise, the column index is <var>next</var> modulo <var>C</var>, and the row index is the floor of <var>next</var> ⁄ <var>C</var>.</li>
<li>Set <var>next</var> to the larger of <var>next</var> and row index × <var>C</var> + column index + <var>cs</var>.</li>
</ol>

The number of rows is the larger of the rows given and, over the items, row index + *rs*. A row past those given is
`auto`.

**The size of a track.** An `auto` track's *need* is the largest design size, on its axis, of the items that start in
it and span one track, or 0 if there are none. For each axis, with its length *len*, its gap *g* (the column gap for
columns, the row gap for rows, on the inner box) and its tracks:

<ol class="algo">
<li>Let <var>fixed</var> be <var>g</var> × <em>max</em>(0, number of tracks − 1), and <var>frs</var> be 0.</li>
<li>A number is its own size. <code>"N%"</code> has size <var>len</var> × N ⁄ 100. An <code>auto</code> track has size <var>need</var>. Add each of these to <var>fixed</var>. Add each N of <code>"Nfr"</code> to <var>frs</var>.</li>
<li>Let <var>left</var> be <em>max</em>(0, <var>len</var> − <var>fixed</var>). A track <code>"Nfr"</code> has size <var>left</var> × N ⁄ <var>frs</var>, or 0 if <var>frs</var> is 0.</li>
<li>The tracks follow each other from offset 0, with <var>g</var> between them.</li>
</ol>

**Placing.** For each item:

<ol class="algo">
<li>Let <var>x0</var> be the offset of its column, or 0 if the column index is past the last column. Let <var>x1</var> be the track at column index + <var>cs</var> − 1, or the last column if that is past it.</li>
<li>Let <var>y0</var> and <var>y1</var> come from the rows in the same way.</li>
<li>Let <var>cw</var> be the end of <var>x1</var> less <var>x0</var> less the left and right margins, and <var>ch</var> the end of <var>y1</var> less <var>y0</var> less the top and bottom margins.</li>
<li>Let <var>a</var> be the item's <code>align</code>, or the container's, or <code>"stretch"</code>. The box's size is <var>cw</var> × <var>ch</var> if <var>a</var> is <code>"stretch"</code>, and otherwise the design size.</li>
<li>In each axis, offset the box by half of what is left of the cell if <var>a</var> is <code>"center"</code>, and by all of it if <var>a</var> is <code>"end"</code>.</li>
<li>The box starts at the inner box's start plus <var>x0</var> plus the left margin plus that offset, and at the inner box's top plus <var>y0</var> plus the top margin plus that offset. Its fade is 1.</li>
</ol>

### Scrolling

A row or column with `scroll` on its main axis is laid out as long as its items need, never squeezed to its box, and
what goes past the box is scrolled to. Before the steps above, in a column with `scroll.y` the height *H* becomes the
larger of *H* and the items' lengths, the gaps between them, and the top and bottom padding. In a container that is not
a column with `scroll.x`, the width becomes the larger of *W* and the same measure across. An item's length here is its
`basis` or, if that is not given, its design size on that axis. Its `min`, `max` and margins are not counted. A grid
does not change size. Every box is then offset by minus the value of `scroll.x` and `scroll.y`.

### Virtual lists

A widget with `"virtual": true` builds only those of its children that are in sight, so that a list of many rows costs
what its visible rows do. Its children are listed, their `when` evaluated and their boxes placed
as any widget's are, and every one counts towards the content's size (`ui.contentW`, `ui.contentH`). A runtime need
compute the view of a child it does not build only where the child's `when` or place reads it: a child with neither, its
`basis` a number, costs its place alone. Then a child whose
box lies wholly outside the widget's box - past one of its edges, not merely touching it - is not built, with all its
descendants: it is not drawn, hit, focused or part of the accessibility tree, it hears no events, and a
[text selection](/spec/layers#text-selection) with an end in it is dropped. State the child has written is kept, as for
any instance, and it is built again when its box comes back into sight. A runtime MUST NOT build a child that is
wholly outside, since what is built shows in the draw list. A virtual widget usually also has `clip` and
[`scroll`](#scrolling).

### Collapsing

When the items' sizes after growing, together with their gaps, exceed the container's main size, the excess is taken
from the items that have an `importance`, least important first (in array order among equals). Importance is relative
to the item's siblings only, so each container ranks its own parts. Items of equal importance form one group and give
way together, so that a group (such as a row of buttons) is shown whole or not at all. Items with `yield: "shrink"`
first give up the part of their main size above their `min`, in proportion, and are laid out smaller. Then the group
gives up its space, together with the gaps beside its items (the gap before each item, or after it when it is
first), in proportion and continuously. Only then does the next group start.

An item left with a share *f* of its space (0 < *f* < 1) is laid out at its own size, that is, the box above divided by
*f* about its centre, and drawn scaled by *f* about that centre while it fades. With the item's `minScale` *m* (0.7 if absent), its
opacity is ((*f* − *m*) ⁄ (1 − *m*))². Below *f* = *m* the item is removed. The container is laid out again without
it, so its space and its gap go at once to the remaining items, and a part is never shown smaller than *m* of its
size. An author who wants parts hidden outright rather than shown faint sets `minScale: 1`. Below *f* = ½ the item
takes no input.

If the items still do not fit, every remaining item shrinks in proportion, below its `min` if necessary, so that
items never overlap one another. Where CSS would let them overflow, Ooidget does not.

Note: A component therefore sheds its least important parts one at a time as its space shrinks, and takes them back
in reverse order, without jumps. The same size always gives the same picture, and a resize animates without further
work.

## Snapping

An item of a row or column (arranged or not) may be placed at a distance from a sibling or from its container's
sides with `snap`, after the container's steps have placed every item. This is the model of CSS anchor positioning
[[CSS-ANCHOR-POSITION-1](/spec/references#css-anchor-position-1)], in which an inset is a distance from an anchor's
edge, applied over the flex result.

```json
"snap": { "left": { "to": "env", "side": "right", "gap": 6 }, "top": { "to": "@group", "side": "top" } }
```

| Member | Type | Description |
|---|---|---|
| key | `left`, `right`, `top`, `bottom`, `centerX` or `centerY` | The item's own edge (or centre line) that is placed. |
| `to` | string | A sibling's `id`; `"@group"`, the box around the items of the item's `group` (its container's inner box if it has none); or `"@parent"`, the container's inner box. |
| `side` | string | The target's edge or centre line, one of the keys above. Defaults to the item's own key. |
| `gap` | Expression&lt;number&gt; | The distance. Defaults to the container's column gap for `left`, `right` and `centerX`, and its row gap for the others. |

An item with `snap` and no `basis` takes no part in the container's steps: it is placed over their result at its
design size, from the inner box's start. Any other item first takes its place by the steps. Then, for each axis:

<ol class="algo">
<li>Let <var>t</var> be the target's edge named by <code>side</code>. For <code>left</code> and <code>top</code> the item's edge is at <var>t</var> + <var>gap</var>; for <code>right</code> and <code>bottom</code> at <var>t</var> − <var>gap</var>; for a centre line at <var>t</var> + <var>gap</var>.</li>
<li>If both edges of the axis are snapped, the item spans between them, whatever its size. If one edge or the centre line is, the item keeps its size and is moved so that edge or line lies there.</li>
</ol>

Items are snapped in an order in which every target is snapped before what snaps to it. The snaps of items on a cycle,
of items that wait on one, and of those naming no shown sibling, are ignored: such items keep their boxes. `snap` to `"@parent"` does what a `frame` does.

## Arranged rows

A wrapping row or column breaks its lines in array order, each item going to a new line as soon as it does not fit.
A container with `arrange` instead **chooses** its line breaks, the order of the items within the freedom the author
declares, and their sizes, as the arrangement of least *cost* among a bounded set. The choice is exact and
deterministic: every runtime given the same items and box chooses the same arrangement and the same boxes. A container
without `arrange` is laid out exactly as the steps above say.

### The container

`arrange` is a member of `layout`. It applies only when `wrap` is true and there is no `grid`; otherwise it is ignored.

| Property | Type | Default | Description |
|---|---|---|---|
| `arrange` | object or `true` | not given | Opts the container in. `true` is the object with every member at its default. |
| `fill` | Expression&lt;number&gt; | `1` | The weight of empty area, the term *E*. |
| `size` | Expression&lt;number&gt; | `0.3` | The weight of sizes away from those preferred, the term *S*. |
| `order` | Expression&lt;number&gt; | `0.2` | The weight of placement wishes not met, the term *P*. |
| `lines` | Expression&lt;number&gt; | `0.1` | The weight of each line after the first, the term *L*. |
| `target` | object | `{ aspect: inner width ⁄ inner height, weight: 0.3 }` | `{ aspect, weight }`, Expressions: the proportions, width ⁄ height, that the arranged items' bounding box should have, and the weight of the term *A*. |
| `step` | number | `1` | The quantum, in design units, to which sizes are rounded before they are costed. |
| `orders` | integer | `64` | The most item orders considered. Clamped to 1 to 256. |

A member that is not given takes the value of the design token `layout.arrange.`*name* (for example
`layout.arrange.fill`) when the document's tokens define one [[DTCG](/spec/references#dtcg)], and otherwise the default
above. So a design system sets the weights once for every arranged container.

### Items

The members of [Items](#items) keep their meaning. An arranged container adds these:

| Property | Type | Description |
|---|---|---|
| `id` | string | The item's name, which `place` and `snap` refer to. |
| `group` | string | Items with the same `group` form one **block**. A block's items stay on one line, next to each other, in array order; the block moves and wraps as one, at the position of its first item. |
| `prefer` | object | Soft wishes, `{ size?, aspect?, weight? }`. `size` is the preferred main size (default: the item's `basis`, or its design size along the line). `aspect` is the preferred width ⁄ height of the item's box. `weight` scales the item's share of *S* (default `1`). |
| `place` | object | Where the item may go, and where it would rather be (below). |

`place` has these members. Those marked hard limit the arrangements considered; the others add to the cost.

| Member | Type | Description |
|---|---|---|
| `pin` | `"start"`, `"end"` or `true` | Hard. `"start"` and `"end"` keep the item's block first or last in the container. `true` keeps it in its array position, which is also what an item without `before` or `after` does. |
| `before`, `after` | string or list of strings | Hard. The item's block may move from its array position to just before (or after) the block of any item named, by `id`. |
| `alone` | boolean | Hard. Breaks beside the item's block are allowed even where a neighbour's `breakBefore` or `breakAfter` is `"avoid"`. |
| `lineStart`, `lineEnd` | number | A cost when the item's block is not first (or last) on its line. |
| `with` | string | A cost of `1` when the item is not on the same line as the item named. |
| `breakBefore`, `breakAfter` | `"always"`, `"avoid"` or a number | `"always"`: a line ends there. `"avoid"`: no line ends there. A positive number *c*: a cost of *c* when no line ends there. A negative number −*c*: a cost of *c* when a line ends there. |

Only `place` moves an item. An item with no `before` or `after` keeps its array order, since an author's order is a
strong statement and freedom has to be declared.

### Sizes in an arranged line

Before an arrangement is costed, every `basis`, `min`, `max`, `prefer.size`, gap, margin and design size is rounded to
a multiple of `step` (round half to even), and so is the inner box. In an arranged container, an item's *least* size is
its `min` if given, and otherwise its basis (`yield` applies only when [collapsing](#collapsing)). An item's *basis*
here is *clamp*(`basis` or the design size along the line, least, `max`).

A **line** is a run of consecutive blocks. It *fits* when the sum of its items' least sizes, main margins and the gaps
between them is at most *main*; a line of one block always fits. The sizes of a line's items are:

<ol class="algo">
<li>If the bases, main margins and gaps fit in <var>main</var>, the items grow by the <a href="#laying-out-a-row-or-column">Growing</a> steps.</li>
<li>Otherwise, let <var>over</var> be the bases, margins and gaps less <var>main</var>, and <var>give</var> the sum over the items of (basis − least). Each item's size is its basis less <var>over</var> × (basis − least) ⁄ <var>give</var>, and not less than its least size. (This is the rule of <code>yield: "shrink"</code>.)</li>
<li>Round every size to <code>step</code>. Add the difference between the rounded total of the unrounded sizes and the sum of the rounded sizes to the last item with a <code>flex</code> above 0, if there is one.</li>
</ol>

The line's cross size *lc* is the largest of its items' design sizes across the line plus their cross margins.

### The cost of an arrangement

An **arrangement** is an order of the blocks, the line breaks, and the sizes those give. Its cost is

cost = `fill` × *E* + `size` × *S* + `order` × *P* + `lines` × *L* + `target.weight` × *A*

with each part computed as follows, *main* × *cross* being the inner box:

- *E*, the empty area. Each line counts the share of it left empty: ((*main* − its length) plus, for each item that is
  not stretched, (*lc* − its cross size and cross margins) × its size ⁄ *lc*) ⁄ *main*. A line that does not fit (one
  block wider than *main*) counts 2 × its overflow ⁄ *main* instead of the first part. Then, with *h* the
  arrangement's height (the lines' *lc* and the line gaps between them), the arrangement counts
  (*cross* − *h*) ⁄ *cross* when *h* < *cross*, or 2 × (*h* − *cross*) ⁄ *cross* when *h* > *cross*.
- *S*, the sizes: the sum over items of `prefer.weight` × ((size − preferred) ⁄ preferred)², preferred being
  `prefer.size` or the basis (and items with a preferred size of 0 left out). For an item with a `flex` above 0 and no
  `prefer.size`, a size above the preferred one counts ⅛ of that, since growing is what `flex` asks for. An item with
  `prefer.aspect` *a* adds `prefer.weight` × ((size ⁄ cross − *a*) ⁄ *a*)² in a row, or ((cross ⁄ size − *a*) ⁄ *a*)²
  in a column, where cross is the item's cross size in its line.
- *P*, the placement wishes: the costs of `lineStart`, `lineEnd`, `with`, `breakBefore` and `breakAfter` that apply,
  plus 0.05 for each block that `place` moved from its array position, so that array order wins at equal cost.
- *L*: the number of lines less 1.
- *A*: (ln(*main* ⁄ *h*) − ln(`target.aspect`))² in a row, or (ln(*h* ⁄ *main*) − ln(`target.aspect`))² in a column.
  *A* is 0 if `target.weight` is 0, or *main* or *h* is 0.

Each part is computed per line where it can be (all but the area below or past the lines, and *A*), in IEEE 754 double
precision [[IEEE-754](/spec/references#ieee-754)], multiplied by its weight, and converted to an integer number of
millionths by rounding half to even. Costs are sums of those integers, so the order of summation cannot change a
comparison.

### Choosing the arrangement

**Orders.** The blocks' orders are made as follows.

<ol class="algo">
<li>The <em>fixed</em> blocks are those none of whose items has <code>before</code> or <code>after</code>. A block with <code>pin: "start"</code> goes first, one with <code>pin: "end"</code> last, and the others between them in array order.</li>
<li>Each other block is <em>movable</em>. Its choices are, in this order: its array position, then for each <code>id</code> in <code>before</code> (in the order written) just before that item's block, then for each in <code>after</code> just after it. A choice naming an item that is not shown, or in the same block, is left out.</li>
<li>The combinations of choices are taken in lexicographic order of the movable blocks' choice indices, the first movable block in array order being the most significant.</li>
<li>For each combination, start from the fixed blocks. Insert each movable block, in array order, after the last block already placed that comes before it in array order (or first if there is none). Then, for each movable block in array order whose choice is not its array position, take it out and insert it before or after its target's block. A block is never put before a block pinned at the start or after one pinned at the end.</li>
<li>An order already made is skipped. Stop when <code>orders</code> orders are made, when 4 × <code>orders</code> combinations have been taken, or when there are no more.</li>
</ol>

**Breaks.** For each order of *n* blocks, the least-cost breaks are found exactly by dynamic programming over the
positions 0 to *n*. A state is a position *j*, a number of lines *k* and a height *h*; it holds the least cost of
blocks 0 to *j* − 1 broken into *k* lines of total height *h* (line gaps included). Its successors are the lines
from *j* to each *j*′ > *j* that fit and whose breaks are allowed. A line from *j* to *j*′ is allowed when no
boundary inside it is `"always"`, and the boundaries at *j* and *j*′ (where they are not 0 or *n*) are not `"avoid"`,
unless an item beside them has `alone`. The cost of a line covers its own *E*, *S* and *P* and the break wishes of its
inner boundaries and of its end at *j*′. At position *n*, the area below or past the lines, *L* and *A* are added.

**Ties.** Among arrangements of equal cost, the one taken has: (1) fewer lines; (2) an earlier order; (3) the smaller
list of line lengths, in blocks, compared from the first line (the earliest break). The search MUST consider exactly
these arrangements, and MUST NOT stop early on time or any other measure that differs between machines.

The arrangement chosen is laid out by the [Justify and align](#laying-out-a-row-or-column) steps with its sizes and
lines. Boxes are then snapped to the device's pixels as any others are; that snapping never changes the choice.

### When the items do not fit

An arrangement *fits* when each of its lines fits and its height is at most *cross*. When the chosen arrangement
does not fit, the container gives way in this order, choosing again after each step and stopping at the first
arrangement that fits:

<ol class="algo">
<li><strong>Compact.</strong> Take the items that have a <em>compact</em> presentation (below) and do not show it yet, by <code>importance</code> ascending (items without one last), items of equal importance together. Switch the first such group to its compact presentation, and repeat while the arrangement does not fit and a group is left.</li>
<li><strong>Optional.</strong> Take the items with <code>optional: true</code> in the same order. Remove the first such group, and repeat while it does not fit and a group is left. A removed item takes the box [0, 0, 0, 0] and a fade of 0. Items that are not optional are never removed here, whatever their <code>importance</code>.</li>
<li><strong>Scale.</strong> For <var>k</var> = 0.98, 0.96, … down to <code>scaleFloor</code> (and <code>scaleFloor</code> itself), lay the container out at <var>W</var> ⁄ <var>k</var> × <var>H</var> ⁄ <var>k</var> and take the first <var>k</var> whose arrangement fits. Every box is then multiplied by <var>k</var>, and each item is drawn at its laid-out size scaled by <var>k</var> about its box's centre.</li>
<li><strong>Scroll.</strong> If none fits, the container keeps the arrangement at <var>k</var> = <code>scaleFloor</code>, and what goes past its box is scrolled to, as [Scrolling](#scrolling) says.</li>
</ol>

`scaleFloor` is a member of `arrange` (an Expression, default `0.8`, token `layout.arrange.scaleFloor`). The
[Collapsing](#collapsing) steps do not run in an arranged container.

An item's presentations are listed in its component's widget as `presentations`, each an object with an `id`, and
`min`, `prefer` and `max` as [w, h] pairs. While a presentation is shown it replaces the item's sizes: its `min` and
`max` along the line are the item's `min` and `max`, its `prefer` (or else its `min`) along the line is the basis,
and its `prefer` (or `min`) across the line is the design size across. The first presentation is the one shown
unless another is chosen. The *compact* presentation is the one whose `id` is `"compact"` or, if none is, the last
of two or more.

| Property | Type | Description |
|---|---|---|
| `optional` | boolean | On an item of an arranged container: the item may be removed when the items do not fit even compact. |

### Presentations

A component may show itself in several **presentations**, from the richest to the least, and an arranged container
chooses which each item shows as part of its arrangement. A presentation has these members:

| Member | Type | Description |
|---|---|---|
| `id` | string | Its name. Inside the component, `ui.presentation` reads it. |
| `info` | Expression&lt;number&gt; | How much of the richest presentation's information it keeps, 0 to 1. Defaults to `1`. |
| `min`, `prefer`, `max` | [w, h] | Its sizes, as [above](#when-the-items-do-not-fit). |
| `orientation` | string or list | `"landscape"`, `"portrait"` or `"square"`, or a list of them: the presentation is a candidate only in those [orientations](#orientation). If absent, in all. |
| `layout`, `children`, `layers` | as in a widget | While it is shown, each one given replaces the widget's member of that name. |
| `detail` | object | Named flags for its level of detail, such as `{ "labels": "short", "values": false }`, read inside the component as `ui.detail`. |

A component without `presentations` has one, its own widget, with an `info` of 1. An item whose presentation is
pinned (by the container's fallbacks, or by a host) shows that one; any other item of an arranged container shows the
presentation that the search chooses, as follows.

**Cost.** The cost of an arrangement adds `info` × *I*, `info` being a member of `arrange` (an Expression, default
`2`, token `layout.arrange.info`), and *I* the sum over items of (1 + *r*) × (1 − the shown presentation's `info`),
where *r* is the item's `importance`, or the largest `importance` among the container's items plus 1 for an item
without one (or 1 if none has one). The least important items therefore lose detail first.

**Choice per line.** For a line, let the candidate heights be the distinct cross sizes of its items' presentations,
ascending. For each candidate height *c*, each item takes, among its presentations whose cross size is at most *c*,
the one of least (1 + *r*) × (1 − `info`) × the `info` weight, plus `fill` × (*c* − its cross size) × its preferred
main size ⁄ *c* ⁄ *main* when it is not stretched; at equal value, the earlier in its list. While the line has more
than one block and its least sizes, main margins and gaps pass *main*, one item is narrowed: among every item and
every presentation of it at most *c* across whose least size and main margins are smaller than its current one's,
the switch of least (increase in that value) ⁄ (width freed) is made, the first item and then the first presentation
winning ties. A height for which some item has no such presentation, or that no switch makes narrow enough, is
skipped; one that gives the same presentations as the height below it adds no line. The line so made, for each candidate height, is one of the lines the
break search considers from that position (a state's height takes the line's own cross size). Equal arrangements go
to the earlier candidate height.

### Placements

An item of an arranged container may list candidate places for itself in `placements`, and the container chooses
among them as part of its arrangement:

| Member | Type | Description |
|---|---|---|
| `id` | string | The candidate's name. |
| `edge` | `"top"`, `"bottom"`, `"left"` or `"right"` | Docked along that side of the container. If absent, the item stays in the flow (*inline*). |
| `presentation` | string | The `id` of the presentation the item shows there. If absent, the first when docked, or the search's choice inline. |
| `prefer` | number | A rank: the candidate costs `order` × 0.1 × `prefer`. Defaults to `0`. |
| `orientation` | string or list | As for a presentation: a candidate only in those orientations. |

`placement` on the item, an Expression&lt;string&gt;, pins it: only the candidate with that `id` is considered. An
item with `placements` takes no part in a `group`.

A docked item is placed as CSS grid layout [[CSS-GRID-1](/spec/references#css-grid-1)] places an item in an edge track:
the container's inner box gets a track along that edge, as thick as the item's presentation is across it (its
`prefer`, else its `min`), and the item fills it along the edge, its length clamped to the presentation's `min` and
`max` along the edge and placed at the track's start. A gap of the container's `gap` on that axis separates the
track from what is left. Docked items take their tracks in item order, each from what the earlier ones left. The other
items are arranged in the remaining area as a container of that size with no `pad`, including the fallbacks of
[When the items do not fit](#when-the-items-do-not-fit).

**Choosing.** A *configuration* gives each item with `placements` one of its candidates. Configurations are taken in
lexicographic order of the candidates' indices, the first such item the most significant, at most `placements` of
them (a member of `arrange`, default `16`, token `layout.arrange.placements`). For each, the remaining area is
arranged without the fallbacks; its cost adds, for each docked item, the [presentation](#presentations) term of its
presentation, `fill` × (the track's length not covered by the item × its thickness) ⁄ (the inner box's area), `size`
× the *S* of its length along the edge against its presentation's `prefer` there (as for an item in a line), and each
candidate's rank. The configuration taken is the cheapest of those whose arrangement fits, the earliest at equal cost.
If none fits, the cheapest configuration is taken and its remaining area is arranged again with the
[fallbacks](#when-the-items-do-not-fit).

### While the host resizes

The arrangement of a given box is the same whatever came before it, except while the host is resizing its area
(`env.resizing` true). Then the arrangement shown, its order, breaks, presentations and placements, is kept as long as
its lines still fit and its cost is no more than the best arrangement's plus `fill` × `hold` ⁄ *main*, the cost of a
line left `hold` design units short. `hold` is a member of `arrange` (an Expression, default `24`, token
`layout.arrange.hold`). Dragging back and forth over the point where two arrangements cost the same therefore changes
the arrangement once, not at every step. When the resize ends, the container takes the best arrangement again.

When the arrangement changes, each item that stays moves from its old box to its new one, eased out (cubic) over
220 ms, and is drawn at its new presentation from the start. An item that comes or goes does so by its `when`, as any
other. With reduced motion, items take their new boxes at once.

### Orientation

The runtime sets `env.orientation` and `env.frameAspect` from the root's area of W × H, before scaling: with *r* = W ⁄ H
and *t* the token `layout.orientation.threshold` (default `1.15`), the orientation is `"portrait"` when *r* < 1 ⁄ *t*,
`"landscape"` when *r* > *t*, and `"square"` otherwise. While the host is resizing its area (`env.resizing` true),
a change takes effect only once *r* has passed the threshold by a further share *h*, the token
`layout.orientation.hold` (default `0.05`): out of portrait above (1 ⁄ *t*) × (1 + *h*), into portrait below
(1 ⁄ *t*) × (1 − *h*), and likewise at *t* for landscape. Outside a resize, the plain thresholds apply, so the
orientation of any given area is the same whatever came before.

Note: For *n* blocks and at most `orders` orders, the work is bounded by `orders` × *n*² line evaluations, each
linear in the line's items, whatever the window. The line-breaking method is that of optimal paragraph filling,
applied to boxes of two sizes.

## Adapting to the container

A root instance in a host area that the host resizes (a window, a panel or a plug-in editor) adapts in three steps.
The widget declares its limits:

| Property | Type | Description |
|---|---|---|
| `minSize` | [w, h] | The smallest layout the widget works at, in design units. Below it, the picture is scaled down as a whole. |
| `maxSize` | [w, h] | The largest layout. Beyond it the layout stops growing, and the widget is centred in its area. |
| `scaling` | object | An object `{ min, max, base? }` that sets how far everything grows or shrinks together. If absent, nothing scales. |
| `aspect` | object or array | An object `{ min?, max? }` that sets the proportions the widget keeps, as width over height. In an area that is too tall or too wide, the long side of the layout is cut back to the nearest allowed proportion, and the widget is centred. A list of ranges, each `{ below?, min?, max? }`, selects the first range whose `below` is greater than the layout's width, or that has no `below`. This lets a narrow area, such as a phone's, take other proportions, for example a tall one with the layout stacked. |

Each of these properties is the author's choice. A widget that declares none of them is laid out at its area's size,
and nothing in it scales, shrinks or hides. A host MAY instead preview a component on its own, as a tool shows it rather
than as an application in its window: shown with no zoom, a root that declares none of them is then drawn at its design
size, centred, scaled to 0.9 of the scale that fits it in the area (CSS `object-fit: contain`), so that a margin is left
round it. A widget that needs a fixed picture declares `minSize` and `maxSize` equal
to its `size`. Only parts that have an `importance` ever give way.

The layout size and the shown factor of a root in an area of W × H are computed as follows. Let *size* be the widget's
`size`, or the area if not given.

<ol class="algo">
<li>If the widget has no <code>scaling</code>, let <var>k</var> be 1. Otherwise, let <var>base</var> be <code>scaling.base</code>, or <var>size</var> if not given, and let <var>k</var> be <em>clamp</em>(√((W ⁄ <var>base</var><sub>w</sub>) × (H ⁄ <var>base</var><sub>h</sub>)), <code>scaling.min</code>, <code>scaling.max</code>), which default to <code>0.5</code> and <code>2</code>.</li>
<li>Let <var>w</var> be <em>min</em>(<code>maxSize</code><sub>w</sub>, <em>max</em>(<code>minSize</code><sub>w</sub>, 1, the floor of W ⁄ <var>k</var>)), and <var>h</var> the same with the heights. An absent <code>minSize</code> is [0, 0], and an absent <code>maxSize</code> is unbounded.</li>
<li>If <code>aspect</code> is a list, let <var>r</var> be its first range with no <code>below</code>, or whose <code>below</code> is greater than <var>w</var>; if there is none, there is no limit. Otherwise, let <var>r</var> be <code>aspect</code>.</li>
<li>If <var>r</var> has a <code>min</code> and <var>w</var> ⁄ <var>h</var> is less than it, set <var>h</var> to the floor of <var>w</var> ⁄ <code>min</code>.</li>
<li>Then, if <var>r</var> has a <code>max</code> and <var>w</var> ⁄ <var>h</var> is greater than it, set <var>w</var> to the floor of <var>h</var> × <code>max</code>.</li>
<li>The layout size is <var>w</var> × <var>h</var>, and the picture is shown at <em>min</em>(<var>k</var>, W ⁄ <var>w</var>, H ⁄ <var>h</var>), centred in the area.</li>
</ol>

The aspect's cut comes last, so it can take the layout under `minSize`, and it is not undone.

In these terms, adapting has three parts:

1. **Scale.** The runtime computes the factor *k* = √((W ⁄ *base*w) × (H ⁄ *base*h)) for an area of W × H, clamped to
   [`min`, `max`], where *base* is `scaling.base` or, if absent, the widget's `size`. Type, controls, strokes and
   displays are all in design units, so they all grow and shrink by *k* together, in proportion, as design tokens scaled as one.
2. **Reflow.** The layout is computed at W ⁄ *k* × H ⁄ *k* design units, held within `minSize`, `maxSize` and `aspect`. Flex
   items grow, frames anchored to edges follow them, and expressions read the new size as `ui.w` and `ui.h`.
3. **Collapse.** Where even the minimum sizes do not fit, parts give way by [importance](#collapsing).

The picture is shown at *k*, or smaller when it is held at `minSize` in an area that is too small. These steps are
continuous in the area's size. There are no breakpoints, and growing back retraces shrinking.

Note: The model follows CSS. Steps 1 and 2 are what `clamp()` sizes and a flex container give a page. Collapsing has
no CSS property, and is defined here so that every runtime sheds parts in the same order.
[Size classes](#size-classes) remain for designs that are different, not only smaller, at a given size.

## Size classes

A root instance is shown in an area of the host's size. The runtime sets [`env.sizeClass`](/spec/expressions#the-environment)
from the area's width in design units:

| Size class | Width | Typical device |
|---|---|---|
| `watch` | below 240 | watches, round or rectangular |
| `compact` | 240 to below 600 | phones |
| `regular` | 600 to below 1024 | tablets, small windows |
| `wide` | 1024 and above | desktop windows |
| `spatial` | set by the host | panels in a 3D space |

A component adapts to size through conditions on `env` in `when`, in frames and in expressions. A component MAY also
provide **variants**, which are whole widgets for a size class, in `extensions.OOIDGET_VARIANTS` (see [Extensions](/spec/extensions)).

## What the suite does not test

The [conformance suite](/spec/conformance) tests boxes and fades from `layout`, `size` and `items`, and fits from
`widget` and `area`. It has no case yet for the following, which are normative all the same:

- Collapsing as drawn: the scale about the centre, the opacity, and no input below *f* = ½. The suite's `flex` cases
  check the box and the fade only.
- The [scrolling](#scrolling) measure, and the scrolled offset of a row or column.
- A root's picture centred in its area, and a host's resize reflowing it, including growing back retracing shrinking.
- A child coming or going by its `when`.
- Absolute placement of a child at `x`, `y`, and `frameItem`.
- [Size classes](#size-classes) and variants.
- Values outside the types above: a negative or fractional `cell` line or span, an empty `columns` list, members of the
  wrong type, an `"Nfr"` written with an exponent, and sizes that give NaN or a division by zero. Their outcome is not
  defined.
