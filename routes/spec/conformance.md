---
title: Conformance
description: Document and runtime conformance classes, runtime profiles, and how the conformance test suite validates implementations.
section: Runtimes
order: 43
---

# Conformance

## Documents

A **conforming document** is a component file or bundle that satisfies every document requirement in this
specification—including syntactically valid expressions and well-formed resource names.

## Runtimes

A **conforming runtime** fully implements one of the profiles below, applies the
[fallback rules](/spec/extensions#fallbacks) to features outside that profile, and passes every test case for that
profile.

### Profiles

| Profile | Required capabilities |
|---|---|
| **Static** | Documents, layers, effects, color, expressions, styles and design tokens, non-interactive children, and flex layout. Renders frames without handling input. |
| **Interactive** | All Static features plus interactions, events, input mapping, focus, hit-test regions, state updates, commands, and accessibility. |
| **Application** | All Interactive features plus size classes and variants, host slots, text input, and `OOIDGET_APP` (windows, menus, and chrome). |
| **Full** | All Application features plus motion and painters. |
| **Embedded** | All Interactive features over [compiled bundles](/spec/embedded#compiled-bundles) on microcontrollers, with scanline/band rendering and no post-startup heap allocation. See [Embedded devices](/spec/embedded). |

Conforming runtimes declare both their specification version and profile—for example, `"Ooidget 0.1 Interactive"`.

The [application host interface](/spec/app-host) is currently a draft and is not included in any profile.

## Tests

The conformance suite (`conformance/` in `ooidget-spec`) supplies documents, input sequences, expected intermediate
states, and reference renders at defined sizes and scales. A runtime passes a pixel rendering test when every channel
of every pixel differs by at most 2/255 away from anti-aliased edges and at most 64/255 on anti-aliased edges, with
at most 0.5% of pixels using the edge tolerance.

A **draw-list** case (`kind: "drawlist"`) provides documents, a root name, viewport size, zoom (host units per design
unit; `0` = auto-fit), device pixel ratio, optional state patch, input steps, and an expected
[draw list](/spec/draw-list). A runtime passes when every expected field matches recursively (arrays of equal length,
numbers within 10⁻⁴), testing the core engine independently of any pixel renderer.

A **paragraph** case (`kind: "paragraph"`) supplies [paragraph](/spec/layers#paragraph-layout) runs with explicit
character advance tables instead of font files, a box width, breaking options, and expected lines. Because results do
not depend on system fonts, every runtime supporting paragraph layout MUST match them within 10⁻⁴.

Runtimes supporting extensions list each extension and version alongside their profile and pass each extension's tests
([Conformance of extensions](/spec/extensions#conformance-of-extensions)), while still passing their base profile
suite with no extension modules or plugins loaded.

Automated runners communicate with a runtime over line-delimited JSON on stdin/stdout (`load`, `size`, `input`,
`state`, `render`).
