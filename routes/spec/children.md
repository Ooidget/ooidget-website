---
title: Children
description: Child component instances inside a widget, including placement, state binding, array repetition, and conditional rendering.
section: Composition
order: 20
---

# Children

A widget's `children` are interactive instances of other components, drawn on top of its own layers. Unlike a
[`use` layer](/spec/layers#use), a child maintains its own state, executes its own interaction, and receives input.

## The child entry

| Property | Type | Required | Description |
|---|---|---|---|
| `use` | string | yes | Name of the child component. |
| `props` | object | no | Initial values overlaid onto the child's default state. |
| `bind` | object | no | Mapping of `{ childKey: parentKey }` binding `childKey` in the child directly to `parentKey` in the parent's view for both reading and writing. |
| `when` | Expression&lt;boolean&gt; | no | Condition controlling whether the child exists. Evaluated against the parent's view (or the item's view for a repeated child), with the parent's [motions](/spec/motion#motions-and-children) available as `m`. |
| `x`, `y` | Expression&lt;number&gt; | no | Position at the child's design size when neither `frame` nor a parent `layout` is set. Defaults to `0`. |
| `frame` | [Frame](/spec/layers#frames) | no | Child bounding box anchored to the parent's edges, evaluated against the parent's view with its [motions](/spec/motion#motions-and-children) as `m`. |
| `each` | string | no | Name of an array property in the parent's view. Instantiates one child per element in that array. |
| `bindItem` | object | no | For a repeated child, a `{ childKey: itemField }` mapping binding a child property to a field on its corresponding array element. |
| `frameItem` | Frame | no | Frame for a repeated child, evaluated against each item's view. |
| `basis`, `flex`, `min`, `max`, `align` | | no | [Flex item properties](/spec/layout#items) for this child. |
| `blend` | string | no | Blend mode applied when compositing the entire child (after its layers, descendants, and opacity) onto the backdrop. See [Blending](/spec/layers#blending). Defaults to `"normal"`. |
| `isolate` | boolean | no | Whether the child creates an isolated compositing group (equivalent to CSS `isolation: isolate`), restricting its blended layers to blend only with the child's own content. Setting `false` creates a pass-through group so blended layers blend with the parent's backdrop. Defaults to `true`. See [Blending](/spec/layers#blending). |

## The view of a child

To compute a child instance's view from its parent's view:

<ol class="algo">
<li>Let <var>v</var> be a copy of the child component's initial <code>state</code>.</li>
<li>Copy every member of the entry's <code>props</code> onto <var>v</var>.</li>
<li>Apply any local state the child itself has written (stored by the runtime per instance path) onto <var>v</var>.</li>
<li>For each <code>childKey → parentKey</code> entry in <code>bind</code>, if the parent's view contains <code>parentKey</code>, set <var>v</var>.<code>childKey</code> to that value.</li>
<li>If the child is repeated via <code>each</code>, set <var>v</var>.<code>index</code> to its array index, and for each <code>childKey → itemField</code> entry in <code>bindItem</code>, set <var>v</var>.<code>childKey</code> to the corresponding field on the array element.</li>
<li>Return <var>v</var>.</li>
</ol>

## Writing state

When a child's interaction returns a state patch, the runtime routes each property as follows:

1. Any key listed in `bind` is written to the parent under `parentKey`, propagating upward through ancestors the same way.
2. Any key listed in `bindItem` updates that field on the corresponding element of the parent's array, and writes the
   updated array back to the parent.
3. All other keys are stored as the child's local state.

State writes routed to a parent are applied identically to patches returned by the parent's own interaction.

## Instance paths

Every instance has a unique **path**. The root instance's path is `""`. A child's path appends `/` and its index in
`children` to its parent's path. A repeated child further appends `.` and its item index (for example, `"2/0.3"`).
Paths identify instances to the host in diagnostics and [commands](/spec/interaction#commands).
