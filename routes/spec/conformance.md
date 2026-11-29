---
title: Conformance
description: Conformance classes for documents and runtimes, the profiles a runtime may claim, and the conformance test suite.
section: Runtimes
order: 43
---

# Conformance

## Documents

A **conforming document** is a component file or bundle that meets every requirement this specification places on
documents. In particular, expressions MUST parse and names MUST be well-formed.

## Runtimes

A **conforming runtime** implements one of the profiles below completely, applies the
[fallback rules](/spec/extensions#fallbacks) to everything outside that profile, and passes that profile's tests.

### Profiles

| Profile | Requires |
|---|---|
| **Static** | Documents, layers, effects, colour, expressions, styles and tokens, children without interactions, and flex layout. A Static runtime renders a view and takes no input. |
| **Interactive** | Everything in Static, plus interactions, events, input mapping, focus, regions, writing state, commands and accessibility. |
| **Application** | Everything in Interactive, plus size classes and variants, host slots, the platform's text input, and the `OOIDGET_APP` extension (windows, menus and chrome). |
| **Full** | Everything in Application, plus motion and painters. |
| **Embedded** | Everything in Interactive, over [compiled bundles](/spec/embedded#compiled-bundles), on microcontrollers. An Embedded runtime renders line by line and allocates no memory after start-up. See [Embedded devices](/spec/embedded). |

A runtime states the profile it conforms to and the version of this specification, for example
"Ooidget 0.1 Interactive".

The [application host interface](/spec/app-host) is a draft that is part of no profile.

## Tests

The conformance suite (`conformance/` in the repository) holds the following for each test: one or more documents, a
sequence of inputs, the expected state after each input, and reference images at stated sizes and scales. A runtime
passes a rendering test when, at every pixel, each channel differs from the reference by at most 2 of 255 outside
anti-aliased edges and by at most 64 of 255 on them, and no more than 0.5% of pixels are at the edge tolerance.

A draw-list case (`kind` `drawlist`) gives one or more documents, the root, the area's size, the zoom (host units per
design unit, `0` for fitted) and the device pixels per host unit, a state patch and a sequence of inputs, and the
expected [draw list](/spec/draw-list) of the frame after them. A runtime passes it when every member the expectation
names is equal in the runtime's draw list, arrays element by element and of the same length, numbers within 10⁻⁴.
A draw-list case tests the runtime's core without a renderer; it does not test pixels.

A paragraph case (`kind` `paragraph`) gives a [paragraph](/spec/layers#paragraph-layout)'s runs, each with its own
table of advances in place of a face, the box's width and the breaking's options, and the expected lines. Its answers
depend on no face, so every runtime that lays out paragraphs passes them as they are, numbers within 10⁻⁴.

A runtime that supports extensions also states each one with its version, and passes that extension's own cases
([Conformance of extensions](/spec/extensions#conformance-of-extensions)). It passes its profile's tests with no
extension modules or plugins loaded.

The suite is run through a small test protocol. The runtime under test reads requests from standard input, one JSON
object per line (`load`, `size`, `input`, `state`, `render`), and answers each request on standard output.
