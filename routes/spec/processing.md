---
title: Processing model
description: Step-by-step algorithms for building the instance tree, computing layout, producing a frame, and handling input events.
section: Runtimes
order: 41
---

# Processing model

This chapter specifies frame rendering and event dispatch as step-by-step algorithms. A runtime MAY implement them in
any way that produces identical observable results—for example, by caching or skipping subtrees whose inputs have not
changed.

## Producing a frame

To render a frame for a root instance inside a host area *A*:

<ol class="algo">
<li>Populate <code>env</code> from <var>A</var> and the host environment.</li>
<li>Compute <var>root</var>'s box from <var>A</var>, scaled from the component's <code>size</code> according to its <code>fit</code> mode.</li>
<li>Build the instance tree starting from the root. For each instance, compute its <a href="/spec/children#the-view-of-a-child">view</a>, resolve its children (expanding <code>each</code> and omitting entries where <code>when</code> is false), and position those children using <a href="/spec/layout">layout</a>.</li>
<li>Advance active <a href="/spec/motion">motions</a> to the current frame timestamp.</li>
<li>Traverse the tree depth-first. For each instance, draw its layers in order, followed by its children in order. Draw each layer whose <code>when</code> condition holds using its computed box and opacity. If the instance sets <code>clip</code> to true, clip its contents to its box. The output is the frame's <a href="/spec/draw-list">draw list</a>.</li>
<li>Report the boxes of all visible slots from this frame to the host.</li>
</ol>

## Handling an event

To dispatch an input event:

<ol class="algo">
<li>For pointer events, determine the target instance via <a href="/spec/input#hit-testing">hit-testing</a>. For keyboard or rotary events, use the currently focused instance as the target.</li>
<li>Walk upward from the target toward the root until finding the first instance whose handler object defines a handler for the event.</li>
<li>Invoke that handler with the arguments defined for the <a href="/spec/interaction#events">event</a>.</li>
<li>If the handler returns an object, strip any <a href="/spec/interaction#commands">command</a> properties and forward them to the host, then <a href="/spec/children#writing-state">write</a> the remaining state patch.</li>
<li>Schedule a new frame.</li>
</ol>

## Reference rendering

The reference rendering for any Ooidget document is the output of the web runtime running in a browser that conforms to
the referenced CSS and SVG specifications. Conformance tests compare other runtimes against reference renderings within
a defined tolerance (see [Conformance](/spec/conformance#tests)).
