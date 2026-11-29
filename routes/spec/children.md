---
title: Children
description: Components contained in a component, with their placement, state binding, repetition over arrays and conditional presence.
section: Composition
order: 20
---

# Children

A widget's `children` are interactive instances of other components, drawn after its layers. Unlike a
[`use` layer](/spec/layers#use), a child keeps its own state, runs its interaction and takes input.

## The child entry

| Property | Type | Required | Description |
|---|---|---|---|
| `use` | string | yes | The component's name. |
| `props` | object | no | Values placed over the child's initial state. |
| `bind` | object | no | An object of the form `{ childKey: parentKey }`. The child's member `childKey` *is* the parent view's member `parentKey`, for both reading and writing. |
| `when` | Expression&lt;boolean&gt; | no | The child exists only while this is true. It is evaluated against the parent's view, or against the item's view for a repeated child, with the parent's [motions](/spec/motion#motions-and-children) as `m`. |
| `x`, `y` | Expression&lt;number&gt; | no | The child's position at its design size, used when it has no `frame` and the parent has no `layout`. Defaults to `0`. |
| `frame` | [Frame](/spec/layers#frames) | no | The child's box, anchored to the parent's edges and evaluated against the parent's view, with its [motions](/spec/motion#motions-and-children) as `m`. |
| `each` | string | no | The name of an array member of the parent view. The child is repeated once for each element of that array. |
| `bindItem` | object | no | For a repeated child, an object of the form `{ childKey: itemField }` that binds a child member to a field of its array element. |
| `frameItem` | Frame | no | For a repeated child, its frame, evaluated against the item's view. |
| `basis`, `flex`, `min`, `max`, `align` | | no | The child's [flex item properties](/spec/layout#items). |
| `blend` | string | no | How the whole child, after its own layers, children and opacity, is composited onto what is under it: a blend mode, as [Blending](/spec/layers#blending) defines. Defaults to `"normal"`. |
| `isolate` | boolean | no | Whether the child is an isolated group, as CSS `isolation: isolate`: its layers' blend modes blend with what it drew itself only. `false` makes it a pass-through group, whose blended layers blend with what its parent drew under it. Defaults to `true`. See [Blending](/spec/layers#blending). |

## The view of a child

To compute the view of a child instance from its parent's view, run these steps:

<ol class="algo">
<li>Let <var>v</var> be a copy of the child component's initial <code>state</code>.</li>
<li>For each member of the entry's <code>props</code>, set it on <var>v</var>.</li>
<li>For each member the child itself has set (its own state, kept by the runtime per instance path), set it on <var>v</var>.</li>
<li>For each <code>childKey → parentKey</code> of <code>bind</code>, if the parent's view has <code>parentKey</code>, set <var>v</var>.<code>childKey</code> to it.</li>
<li>If the child is repeated, set <var>v</var>.<code>index</code> to its index, and for each <code>childKey → itemField</code> of <code>bindItem</code> set <var>v</var>.<code>childKey</code> to the element's <code>itemField</code>.</li>
<li>Return <var>v</var>.</li>
</ol>

## Writing state

When a child's interaction returns a state patch, the runtime routes each member as follows:

1. A member named in `bind` is written to the parent as `parentKey`, and from there up through each ancestor in the same way.
2. A member named in `bindItem` replaces that field of the element in the parent's array, and the whole array is then
   written to the parent.
3. Any other member is kept as the child's own state.

Writes to the parent are applied as if the parent's interaction had returned them.

## Instance paths

Each instance has a **path**. The root's path is `""`. A child's path is its parent's path, then `/`, then its index
in `children`. A repeated child's path continues with `.` and its item index, as in `"2/0.3"`. Paths identify
instances to the host, in diagnostics and in [commands](/spec/interaction#commands).
