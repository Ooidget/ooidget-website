---
title: Motion
description: Named animated values driven by CSS easing curves and deterministic damped springs, plus automatic presence transitions.
section: Interaction
order: 32
---

# Motion

A widget's `motions` object declares named animated values that smoothly track expressions in the view—useful for
animated needles, falling peak meters, sliding sidebars, and hover transitions—and can drive both layer rendering and
[child placement](#motions-and-children).

```json
"motions": {
  "needle": { "follow": "s.value", "duration": 180, "easing": "cubic-bezier(0.2, 0, 0, 1)" },
  "thumb":  { "follow": "s.value", "spring": { "stiffness": 300, "damping": 30 } }
}
```

| Property | Type | Description |
|---|---|---|
| `follow` | Expression&lt;number&gt; | Target value to track. |
| `duration` | number | Transition duration in milliseconds (default `300`, minimum `1`). |
| `easing` | string | CSS `<easing-function>` [[CSS-EASING-1](/spec/references#css-easing-1)]: keyword, `cubic-bezier()`, or piecewise `linear()` [[CSS-EASING-2](/spec/references#css-easing-2)] (e.g., `"linear(0, 0.3 65%, 1.03 88%, 1)"` for a slight detent overshoot). Defaults to `"ease"`. |
| `spring` | object | Damped spring `{ stiffness, damping }` (per unit mass), used instead of `duration` and `easing`. |

Expressions read the current animated value on `m` (for example, `m.needle`). Motions initialize directly to their
first target value with zero velocity. If the target changes mid-transition, the motion retargets smoothly from its
current value and velocity. When `env.reducedMotion` is `true`, runtimes MUST snap every motion immediately to its
target.

Motion values are strictly visual and never exposed to interaction handlers—interactions always read state (`s`), not
`m`.

The algorithms below are normative so every runtime evaluates identical values at any timestamp. Conformance tests step
them against a deterministic clock (`now` in milliseconds) in IEEE 754 double precision
[[IEEE-754](/spec/references#ieee-754)], and each frame reports whether any motion remains active.

## Motions and children

A parent's `m` object is also in scope inside its children's `frame`, `frameItem`, and `when` expressions (with
repeated children evaluating `when` against their item view plus the parent's `m`), allowing child panels to slide in
and remain mounted until an exit animation finishes. Runtimes step motions before evaluating child entries and
re-layout children each frame while any motion is active. `m` is not in scope inside `x`, `y`, `basis`, `scroll`, or
`layout`.

## Stepping a motion

Each motion tracks `value`, `velocity`, `from` (start value), `to` (target), `t0` (time target last changed), and `at`
(last stepped timestamp). To advance a motion to `now` toward `target`:

<ol class="algo">
<li>If uninitialized, set <var>value</var>, <var>from</var>, and <var>to</var> to <var>target</var>, <var>velocity</var> = 0, and <var>t0</var> = <var>at</var> = <var>now</var>. Report not moving and stop.</li>
<li>If configured with <code>spring</code>, advance via <a href="#springs">Springs</a> and stop.</li>
<li>If <var>target</var> ≠ <var>to</var>, set <var>from</var> = <var>value</var>, <var>to</var> = <var>target</var>, and <var>t0</var> = <var>now</var>.</li>
<li>Let <var>d</var> = <em>max</em>(1, <code>duration</code> or 300) and <var>u</var> = <em>min</em>(1, (<var>now</var> − <var>t0</var>) ⁄ <var>d</var>).</li>
<li>Set <var>value</var> = <var>from</var> + (<var>to</var> − <var>from</var>) × <var>E</var>(<var>u</var>) using the <a href="#easing-functions">easing function</a> <var>E</var>, and update <var>at</var> = <var>now</var>. The motion remains active while <var>u</var> &lt; 1.</li>
</ol>

## Easing functions

After trimming whitespace (defaulting to `"ease"`), `easing` selects a curve *E*(*u*) for *u* ∈ `[0, 1]`:

- `linear`: *E*(*u*) = *u*.
- `ease`, `ease-in`, `ease-out`, `ease-in-out`: standard CSS cubic Bézier curves
  [[CSS-EASING-1](/spec/references#css-easing-1)] with control points `(0.25, 0.1, 0.25, 1)`, `(0.42, 0, 1, 1)`,
  `(0, 0, 0.58, 1)`, and `(0.42, 0, 0.58, 1)`.
- `cubic-bezier(x1, y1, x2, y2)`: four comma-separated decimal numbers.
- `linear(…)`: piecewise linear easing [[CSS-EASING-2](/spec/references#css-easing-2)] as defined below.
- Any invalid or unrecognized string falls back to `ease`.

**Cubic Bézier evaluation.** With *B*(*a*, *b*, *s*) = 3*as*(1 − *s*)² + 3*bs*²(1 − *s*) + *s*³, return 0 for *u* ≤ 0
and 1 for *u* ≥ 1. Otherwise, solve *B*(x1, x2, *s*) = *u* using 40 bisection iterations on `[0, 1]` (`s = (lo + hi) / 2`,
updating `lo = s` if *B* < *u* else `hi = s`), and return *B*(y1, y2, *s*) from the final `s`.

**`linear()` parsing and evaluation.** Split the argument list on commas:

<ol class="algo">
<li>Split each entry on whitespace, skipping empty entries. The first token is the output value; each subsequent token is an input stop (percentages divide by 100). An entry with one token creates one point with an unspecified stop; multiple stops create one point per stop sharing that value.</li>
<li>Reject as invalid if fewer than two points result or any value or stop is non-finite.</li>
<li>Default an unspecified first stop to 0 and an unspecified last stop to 1.</li>
<li>Clamp every stop upward to at least the maximum preceding stop.</li>
<li>Distribute any run of <var>m</var> consecutive unspecified stops evenly between enclosing stops <var>a</var> and <var>b</var>: the <var>k</var>th point gets <var>a</var> + (<var>b</var> − <var>a</var>) × <var>k</var> ⁄ (<var>m</var> + 1).</li>
</ol>

For *u* at or below the first stop, return the first value; for *u* beyond the last stop, return the last value.
Otherwise, find the first point *i* with stop ≥ *u* and linearly interpolate between points *i* − 1 and *i* (returning
point *i*'s value if both share the same stop).

## Springs

Springs use `stiffness` *k* (default `170`) and `damping` *c* (default `26`), integrated in fixed 1 ms semi-implicit
Euler substeps so every runtime produces identical trajectories:

<ol class="algo">
<li>Update <var>to</var> = <var>target</var> while preserving <var>velocity</var>.</li>
<li>While <var>at</var> + 1 ≤ <var>now</var>: compute acceleration <var>a</var> = −<var>k</var> × (<var>value</var> − <var>to</var>) − <var>c</var> × <var>velocity</var>; update <var>velocity</var> += <var>a</var> ⁄ 1000, <var>value</var> += <var>velocity</var> ⁄ 1000, and <var>at</var> += 1. Any fractional millisecond remainder carries over to the next call.</li>
<li>If |<var>value</var> − <var>to</var>| &lt; 10<sup>−4</sup> and |<var>velocity</var>| &lt; 10<sup>−3</sup>, snap <var>value</var> = <var>to</var> and <var>velocity</var> = 0 (settled). Otherwise the spring remains active.</li>
</ol>

## Presence

Elements toggling in and out via `when` ease smoothly over 220 ms. Presence state tracks linear progress `show`
(`0..1`), boolean `on`, start progress `from`, and last toggle time `t0`:

<ol class="algo">
<li>If uninitialized, set <var>show</var> = <var>from</var> = (<var>on</var> ? 1 : 0) and <var>t0</var> = <var>now</var> (no animation on initial mount).</li>
<li>Otherwise, if <var>on</var> changed, update <var>on</var>, set <var>from</var> = <var>show</var>, and set <var>t0</var> = <var>now</var>.</li>
<li>While not yet at target (1 if <var>on</var>, 0 if off), let <var>u</var> = <em>min</em>(1, (<var>now</var> − <var>t0</var>) ⁄ 220) and set <var>show</var> = <em>min</em>(1, <var>from</var> + <var>u</var>) when on, or <em>max</em>(0, <var>from</var> − <var>u</var>) when off.</li>
<li>Compute eased <em>presence</em> from <var>s</var> = <var>show</var> using cubic ease-in-out: 1 if <var>s</var> = 1, 4<var>s</var>³ if <var>s</var> &lt; 0.5, else 1 − (2 − 2<var>s</var>)³ ⁄ 2. Presence remains active until <var>show</var> reaches its target.</li>
</ol>
