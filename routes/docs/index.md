---
title: Ooidget for developers
description: What Ooidget is, how the pieces fit, and where to start.
---

# Ooidget for developers

Ooidget is an open format for interactive user interface, from a single control to an application's whole window,
written once as JSON and rendered alike on Windows, macOS, Linux, the web, iOS, Android, watches and, later,
spatial devices.

A component is data: its **state**, **layers** drawn from that state, the **children** it contains and how they are
**laid out**, and an **interaction** that turns input into new state. Nothing in a component is specific to a platform,
so the same file is the button in a desktop app, on a phone and on a web page.

## The pieces

| Piece | What it is | Licence |
|---|---|---|
| [Specification](/spec) | The normative definition of the format: its objects, processing model and conformance. | CC BY 4.0 |
| JSON Schema and conformance tests | Validation for documents; the test suite runtimes are measured against. | MIT |
| Web runtime | The reference implementation: two-dimensional components in a web page - it loads documents, keeps state, evaluates expressions, lays out and draws them, the reference rendering. | AGPL-3.0 or commercial |
| The editor | The commercial IDE for authoring components and applications. | proprietary |

The reference implementation covers the web, and two-dimensional components; extensions
specified outside the specification are not part of it. Reference implementations for native platforms may follow. Until then, a
native runtime is written from the specification and measured against the conformance tests.

## Built on standards

Ooidget specifies only its component model. Expressions and interactions are ECMAScript; layout is CSS flexbox and CSS
positioning; drawing is SVG and CSS painting; colours are CSS colours; design tokens are the W3C DTCG format;
accessibility is WAI-ARIA. If you know the web platform, you already know most of Ooidget.

## Where to start

- [Your first component](/docs/first-component): a toggle button, from an empty file to a running widget.
- [The specification](/spec), when you need the exact rules.
