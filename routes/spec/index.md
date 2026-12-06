---
title: Ooidget Component Format 0.1
description: The normative specification of the Ooidget Component Format, a JSON format for interactive user interface components and applications.
---

# Ooidget Component Format 0.1

## Abstract

The Ooidget Component Format defines interactive user interface components as data. A component is a JSON document
that declares its initial state, an ordered list of layers drawn from that state, the components it contains, how
they are laid out, and an interaction that maps input events to changes of state. A conforming runtime reads such
documents and renders them, on any platform, with the same appearance and the same response to input.

The format specifies only its component model. For expressions it references ECMAScript; for layout, CSS Flexible
Box Layout and CSS positioning; for drawing, SVG and CSS painting; for colour, CSS Color; for design tokens, the W3C
Design Tokens Community Group format; for accessibility, WAI-ARIA.

## Status of this document

This is an **Editor's Draft**, published for review. It has not been implemented interoperably and may change in
any way, including incompatibly, before a version 1.0 is published. Implementers should not depend on it for
products and should follow the [repository](https://github.com/Ooidget/ooidget-spec) for changes.

The format described here generalises one that has been in production use in Ooidget UI, with a
native runtime in C++ and a web runtime in JavaScript. Where that practice and this document differ, this document
is the target. The [changes](/spec/changes) page lists the differences.

Comments are welcome as issues in the repository.

## Conformance

The key words **MUST**, **MUST NOT**, **REQUIRED**, **SHALL**, **SHALL NOT**, **SHOULD**, **SHOULD NOT**,
**RECOMMENDED**, **NOT RECOMMENDED**, **MAY** and **OPTIONAL** in this document are to be interpreted as described
in BCP 14 [[RFC2119](/spec/references#rfc2119)] [[RFC8174](/spec/references#rfc8174)] when, and only when, they
appear in all capitals, as shown here.

All sections are normative except those marked *non-normative*, and except examples and notes. Requirements phrased
as algorithms ("run these steps") may be implemented in any manner, provided the result is equivalent.

This specification defines conformance for two classes of product, set out in [Conformance](/spec/conformance):

- a **document**: an Ooidget file; and
- a **runtime**: software that loads documents, maintains their state and renders them, in one of the
  [profiles](/spec/conformance#profiles) *Static*, *Interactive*, *Application* and *Full*.

## Document conventions

JSON terminology (object, member, array, string, number, `true`, `false`, `null`) is that of RFC 8259
[[RFC8259](/spec/references#rfc8259)]. "Member `x`" means the member of an object whose name is `x`.

Property definitions are given in tables with the columns *Property*, *Type*, *Required* and *Description*. A type
written `number | string` accepts either JSON type. A type written **Expression&lt;T&gt;** accepts a literal of type
`T` or a string that is an [expression](/spec/expressions) evaluating to `T`.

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

This specification is versioned *major.minor*. A minor version only adds features. A document valid under 1.*n* is valid under
1.*n+1* and renders the same. A major version may change the meaning of existing documents.

A document declares the version it was written for in its [`spec`](/spec/document#the-component-file) member. A
runtime MUST NOT refuse a document whose minor version is higher than the one it implements. It renders what it
understands and applies the [fallback rules](/spec/extensions#fallbacks) to the rest.
