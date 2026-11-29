---
title: Motion
description: Named motions that ease view values over time with CSS easing functions and springs.
section: Interaction
order: 32
---

# Motion

A widget's `motions` member names values that follow a target in the view over time. These values are used for
drawing and for [placing children](#motions-and-children). Examples are an indicator that eases to a new position, a
meter's falling peak and a sidebar that slides out.

```json
"motions": {
  "needle": { "follow": "s.value", "duration": 180, "easing": "cubic-bezier(0.2, 0, 0, 1)" },
  "thumb":  { "follow": "s.value", "spring": { "stiffness": 300, "damping": 30 } }
}
```

| Property | Type | Description |
|---|---|---|
| `follow` | Expression&lt;number&gt; | The target. |
| `duration` | number | The time, in milliseconds, taken to reach a new target. |
| `easing` | string | A CSS `<easing-function>` [[CSS-EASING-1](/spec/references#css-easing-1)], which is a keyword, `cubic-bezier()`, or `linear()` through points [[CSS-EASING-2](/spec/references#css-easing-2)]. For example, `"linear(0, 0.3 65%, 1.03 88%, 1)"` speeds into its target, passes it a little and comes straight back, as a detent catches. Defaults to `ease`. |
| `spring` | object | A damped spring, used instead of `duration` and `easing`. It has `stiffness` and `damping`, both per unit mass. |

Expressions read the current value as `m.needle`. A motion starts at the first value of its target. When the target
changes during a motion, the motion continues from its current value and velocity. When the user prefers reduced
motion (`env.reducedMotion`), a runtime MUST set each motion to its target at once.

Motion values never reach interactions. An interaction sees the view, not `m`.

The steps below are normative, so that every runtime draws the same value at the same time. The motion and presence
cases of the [conformance suite](/spec/conformance) step them on a fixed clock. The host supplies the time *now*, in
milliseconds, and each frame reports whether anything is still moving. Numbers are IEEE 754 double-precision values
[[IEEE-754](/spec/references#ieee-754)].

## Motions and children

A widget's motions are `m` also in its children's entries: in each member of a child's `frame` and `frameItem`, and in
its `when` (a repeated child's evaluated against its item's view, with the parent's `m`). So a part can slide to a new
place, and stay until it has left. Each frame, a runtime steps the motions before it evaluates these, and while one is
moving, it places the children again at every frame. `m` is not in scope in a child's `x`, `y` or `basis`, in the
parent's `scroll`, or in its `layout`.

## Stepping a motion

A motion's state is its *value*, its *velocity*, the value it starts from (*from*), its target (*to*), the time its
target last changed (*t0*) and the time it was last stepped (*at*). To step a motion to *now* toward *target*:

<ol class="algo">
<li>If the motion has no state yet, set <var>value</var>, <var>from</var> and <var>to</var> to <var>target</var>, <var>velocity</var> to 0, and <var>t0</var> and <var>at</var> to <var>now</var>. It is not moving. Stop.</li>
<li>If it has a <code>spring</code>, step it as a <a href="#springs">spring</a>. Stop.</li>
<li>If <var>target</var> is not equal to <var>to</var>, set <var>from</var> to <var>value</var>, <var>to</var> to <var>target</var> and <var>t0</var> to <var>now</var>.</li>
<li>Let <var>d</var> be the <code>duration</code>, or 300 if it is not given, and not less than 1. Let <var>u</var> be <em>min</em>(1, (<var>now</var> − <var>t0</var>) ⁄ <var>d</var>).</li>
<li>Set <var>value</var> to <var>from</var> + (<var>to</var> − <var>from</var>) × <var>E</var>(<var>u</var>), where <var>E</var> is the motion's <a href="#easing-functions">easing function</a>, and <var>at</var> to <var>now</var>. The motion is moving while <var>u</var> &lt; 1.</li>
</ol>

## Easing functions

The `easing` text, with white space at either end removed (`ease` if it is not given), names a function *E* from
*u*, 0 to 1, to progress:

- `linear` is *E*(*u*) = *u*.
- `ease`, `ease-in`, `ease-out` and `ease-in-out` are the cubic Bézier curves of [[CSS-EASING-1](/spec/references#css-easing-1)],
  with the control points (0.25, 0.1, 0.25, 1), (0.42, 0, 1, 1), (0, 0, 0.58, 1) and (0.42, 0, 0.58, 1).
- `cubic-bezier(x1, y1, x2, y2)`, its four arguments decimal numbers separated by commas, is the curve with those
  control points.
- `linear(…)` is the piecewise linear function through points of [[CSS-EASING-2](/spec/references#css-easing-2)], as
  below.
- Any other text, including a `linear()` that is not valid, is `ease`.

**A cubic Bézier curve** runs from (0, 0) to (1, 1). With *B*(*a*, *b*, *s*) = 3*as*(1 − *s*)² + 3*bs*²(1 − *s*) + *s*³,
its point at parameter *s* is (*B*(x1, x2, *s*), *B*(y1, y2, *s*)). *E*(*u*) is 0 for *u* ≤ 0 and 1 for *u* ≥ 1.
Otherwise, *s* is found by 40 steps of bisection: with *lo* = 0 and *hi* = 1, each step sets *s* to (*lo* + *hi*) ⁄ 2,
then *lo* to *s* if *B*(x1, x2, *s*) < *u*, and *hi* to *s* if not. *E*(*u*) is *B*(y1, y2, *s*) for the *s* of the
last step.

**`linear()`** is read from the text between its parentheses, as a list separated by commas:

<ol class="algo">
<li>Split each entry at white space, and skip an empty one. Its first word is a value, and each further word a place, a percentage read as its number ⁄ 100. An entry of one word is a point with no place; an entry of more is one point for each place, all with that value.</li>
<li>If there are fewer than two points, or a value or a place is not a finite number, the text is not valid.</li>
<li>If the first point has no place, its place is 0; if the last has none, its place is 1.</li>
<li>Each place is raised to the largest place before it, where it is smaller.</li>
<li>A run of points with no place between two points with places <var>a</var> and <var>b</var> is spread evenly: the <var>k</var>th of <var>m</var> such points takes the place <var>a</var> + (<var>b</var> − <var>a</var>) × <var>k</var> ⁄ (<var>m</var> + 1).</li>
</ol>

Then *E*(*u*) is the first point's value if *u* is at most its place. Otherwise, for the first point *i* whose place is
at least *u*, it is the value on the straight line from point *i* − 1 to point *i*, or point *i*'s value if the two
have the same place. Past the last place, it is the last point's value.

## Springs

A spring has `stiffness` *k* (170 if not given) and `damping` *c* (26 if not given). It is integrated in steps of
exactly 1 ms by the semi-implicit Euler method, so that every runtime takes the same steps. To step it to *now* toward
*target*:

<ol class="algo">
<li>Set <var>to</var> to <var>target</var>. The velocity it had is kept.</li>
<li>While <var>at</var> + 1 ≤ <var>now</var>: let <var>a</var> be −<var>k</var> × (<var>value</var> − <var>to</var>) − <var>c</var> × <var>velocity</var>; add <var>a</var> ⁄ 1000 to <var>velocity</var>, then <var>velocity</var> ⁄ 1000 to <var>value</var>; add 1 to <var>at</var>. A fraction of a millisecond waits for the next step.</li>
<li>The spring is settled when |<var>value</var> − <var>to</var>| &lt; 10<sup>−4</sup> and |<var>velocity</var>| &lt; 10<sup>−3</sup>. Then set <var>value</var> to <var>to</var> and <var>velocity</var> to 0. It is moving while it is not settled.</li>
</ol>

## Presence

A part that comes and goes by its `when` is eased in or out over 220 ms. Its state is *show*, its share of being shown
from 0 to 1, whether it is *on*, the *from* it started at, and the time *t0* its `when` last turned. To step it to
*now*, with *on* the value of its `when`:

<ol class="algo">
<li>If it has no state yet, set <var>show</var> and <var>from</var> to 1 if <var>on</var>, and to 0 if not, and <var>t0</var> to <var>now</var>. It is shown or hidden at once, and not moving.</li>
<li>Otherwise, if <var>on</var> differs from the state's, set the state's <var>on</var>, <var>from</var> to <var>show</var> and <var>t0</var> to <var>now</var>.</li>
<li>If <var>show</var> is not yet 1 when on, or 0 when off: let <var>u</var> be <em>min</em>(1, (<var>now</var> − <var>t0</var>) ⁄ 220), and set <var>show</var> to <em>min</em>(1, <var>from</var> + <var>u</var>) when on, or <em>max</em>(0, <var>from</var> − <var>u</var>) when off.</li>
<li>With <var>s</var> = <var>show</var>, the part's <em>presence</em> is 1 if <var>s</var> is 1, 4<var>s</var>³ if <var>s</var> &lt; ½, and 1 − (2 − 2<var>s</var>)³ ⁄ 2 otherwise: an ease-in-out cubic. It is moving while <var>show</var> is not yet 1 when on, or 0 when off.</li>
</ol>
