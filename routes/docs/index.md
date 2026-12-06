---
title: Ooidget for developers
description: What Ooidget is, how the pieces fit together, and where to start.
---

# Ooidget for developers

Ooidget is an open format for interactive user interfaces—from a single control to an entire application window.
Components are written once as JSON and render consistently on Windows, macOS, Linux, the web, iOS, Android, watches,
and future spatial devices.

A component is pure data: its **state**, visual **layers** driven by that state, **children** and their **layout**, and
an **interaction** that maps input events to state updates. Nothing in a component is tied to a specific platform, so
the same file can serve as a button in a desktop app, a mobile app, and a web page.

## Components of the ecosystem

| Component | Description | License |
|---|---|---|
| [Specification](/spec) | Normative definition of the format: object schemas, processing model, and conformance profiles. | MIT |
| Conformance tests | Headless test suite that runtimes are verified against. There is no JSON Schema for Ooidget documents—the specification text is the authority (individual components use JSON Schema keywords inside `interface.props` to describe their own state). | MIT |
| Core | Reference core library in portable C++, reused across runtimes. Loads documents, manages state, evaluates expressions, computes layout, and produces a draw list. | MIT |
| Web runtime | Runs the core as WebAssembly in the browser and renders its draw list (the reference renderer). | MIT |
| Native hosts and Swift kit | Desktop platform hosts built on the portable core, plus Swift bindings for Apple platforms. | MIT |

The specification and conformance suite are the sole authority—if an implementation disagrees with them, the
implementation has a bug. The C++ core is a reference implementation only in a practical sense: other runtimes reuse it
for the processing model (state, expressions, layout, and draw-list generation), not as the definition of the format.
Likewise, the web runtime serves as the reference renderer for 2D draw lists. Extensions defined outside the core
specification are not part of either reference implementation. Native hosts are not reference renderers; any
implementation is written against the specification and validated against the conformance suite.

## Built on existing standards

Ooidget specifies only its component model. Everything else builds on established open standards: ECMAScript for
expressions and interactions, CSS flexbox and positioning for layout, SVG and CSS painting for drawing, CSS Color for
colors, W3C DTCG for design tokens, and WAI-ARIA for accessibility. If you are familiar with the web platform, you
already know most of Ooidget.

## Next steps

- [Your first component](/docs/first-component): build a working toggle button step by step.
- [The specification](/spec): full reference for exact rules and algorithms.
