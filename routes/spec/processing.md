---
title: Processing model
description: How a runtime builds the instance tree, lays it out, draws it and handles an event, step by step.
section: Runtimes
order: 41
---

# Processing model

This section defines the production of a frame and the handling of an event as algorithms. A runtime MAY implement
them in any way that gives the same result. In particular, it MAY skip recomputing parts whose inputs have not
changed.

## Producing a frame

To produce a frame of a root instance shown in an area *A*, run these steps:

<ol class="algo">
<li>Set <code>env</code> from <var>A</var> and the host.</li>
<li>Let <var>root</var>'s box be <var>A</var>, scaled from the component's <code>size</code> according to its <code>fit</code>.</li>
<li>Build the instance tree from the root. For each instance, compute its <a href="/spec/children#the-view-of-a-child">view</a>, then compute its children, expanding <code>each</code> and dropping those whose <code>when</code> is false, then place the children by <a href="/spec/layout">layout</a>.</li>
<li>Advance <a href="/spec/motion">motions</a> to the frame's time.</li>
<li>Draw the tree depth-first. For each instance, draw its layers in order, then its children in order. Each layer whose <code>when</code> holds is drawn at its box with its opacity. If the instance's <code>clip</code> is true, clip to the instance's box. The result is the frame's <a href="/spec/draw-list">draw list</a>.</li>
<li>Give the host the boxes of the slots shown in this frame.</li>
</ol>

## Handling an event

To deliver an input event, run these steps:

<ol class="algo">
<li>For a pointer event, find the target by <a href="/spec/input#hit-testing">hit-testing</a>. For a key or rotary input, take the focused instance as the target.</li>
<li>Walk from the target towards the root to the first instance whose handler object has a handler for the event.</li>
<li>Call the handler with the arguments of its <a href="/spec/interaction#events">event</a>.</li>
<li>If the handler returned an object, remove any <a href="/spec/interaction#commands">command</a> from it and pass the command on, then <a href="/spec/children#writing-state">write</a> the rest.</li>
<li>Request a frame.</li>
</ol>

## Reference rendering

The reference rendering of a document is the rendering produced by the web runtime (the reference rendering) in a browser that
conforms to the referenced CSS and SVG specifications. Conformance tests compare a runtime's output with reference
renderings within a stated tolerance ([Conformance](/spec/conformance#tests)).
