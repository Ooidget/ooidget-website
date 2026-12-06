---
title: Ooidget Component Format 0.1
description: Normative specification of the Ooidget Component Format, a JSON format for interactive UI components and applications.
---

# Ooidget Component Format 0.1

## Abstract

The Ooidget Component Format defines interactive user interface components as data. Each component is a JSON document
declaring its initial state, an ordered list of visual layers driven by that state, its child components and layout,
and an interaction mapping input events to state updates. Any conforming runtime can load these documents and render
them with consistent appearance and behavior across platforms.

The specification defines only the component model itself. For everything else, it builds on established open
standards: ECMAScript for expressions and interactions, CSS Flexible Box Layout and CSS positioning for layout, SVG and
CSS painting for drawing, CSS Color for color values, the W3C Design Tokens Community Group format for design tokens,
and WAI-ARIA for accessibility.

## Status of this document

This is an **Editor's Draft** published for review. It does not yet have interoperable implementations and may change—
including breaking changes—before version 1.0 is published. Implementers should not rely on it in production and should
follow the [specification repository](https://github.com/Ooidget/ooidget-spec) for updates.

This specification generalizes an earlier format used in production in Ooidget UI across a native C++ runtime and a
JavaScript web runtime. Where existing practice and this specification differ, this specification takes precedence;
see [Changes](/spec/changes) for a list of differences.

Feedback and issues are welcome in the specification repository.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHALL**, **SHALL NOT**, **SHOULD**, **SHOULD NOT**,
**RECOMMENDED**, **NOT RECOMMENDED**, **MAY**, and **OPTIONAL** in this document are to be interpreted as described in
BCP 14 [[RFC2119](/spec/references#rfc2119)] [[RFC8174](/spec/references#rfc8174)] when, and only when, they appear
in all capitals, as shown here.

All sections are normative unless explicitly marked *non-normative*, except for examples and notes. Requirements stated
as algorithms ("run these steps") may be implemented in any way that produces an equivalent observable result.

This specification defines conformance for two product classes (see [Conformance](/spec/conformance)):

- **Documents**: Ooidget component files and bundles.
- **Runtimes**: software that loads documents, maintains component state, and renders them under one of the
  [conformance profiles](/spec/conformance#profiles) (*Static*, *Interactive*, *Application*, or *Full*).

## Document conventions

JSON terminology (`object`, `member`, `array`, `string`, `number`, `true`, `false`, `null`) follows RFC 8259
[[RFC8259](/spec/references#rfc8259)]. "Member `x`" refers to an object property named `x`.

Property definitions are listed in tables with columns *Property*, *Type*, *Required*, and *Description*. A union type
such as `number | string` accepts either JSON type. A type written **Expression&lt;T&gt;** accepts either a literal
value of type `T` or a string [expression](/spec/expressions) that evaluates to `T`.

Examples are written in JSON and are non-normative:

```json
{
  "spec": "0.1",
  "about": "A toggle button.",
  "widget": {
    "size": [28, 22],
    "state": { "on": false },
    "layers": [
      { "shape": "rect", "radius": 5, "effects": [{ "type": "fill", "color": "#2a2b31" }] },
      { "shape": "rect", "radius": 5, "effects": [{ "type": "fill", "color": "#4a78c0" }], "when": "s.on" }
    ],
    "interaction": "({ click(s) { return { on: !s.on } } })"
  }
}
```

## Versioning

This specification uses *major.minor* versioning. Minor versions only add features: any document valid under 1.*n*
remains valid under 1.*n+1* and renders identically. Major versions may change the semantics of existing documents.

Each document declares its target specification version in its [`spec`](/spec/document#the-component-file) member. A
runtime MUST NOT reject a document solely because its minor version is newer than the version the runtime implements;
instead, it renders the features it supports and applies the [fallback rules](/spec/extensions#fallbacks) to the rest.
