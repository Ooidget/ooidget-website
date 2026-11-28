---
title: Changes
description: Changes between versions of this specification, and from the format as Ooidget UI implemented it.
section: Appendices
order: 91
---

# Changes

## Since the first draft

Changes to the Editor's Draft of 7 November 2026, since 27 October:

- The solids and baked components extensions are no longer defined here: they are the vendor extensions
  `ACME_SOLID` and `ACME_BAKE`, specified by their owner and listed in the [extension registry](/spec/registry).
  `OOIDGET_solids` and `OOIDGET_baked` are their earlier names.
- [Design tokens](/spec/styles-tokens#design-tokens): a reference that does not resolve, to a token there is none of or
  through aliases that loop, resolves to nothing, in properties and in expressions alike.
- Added the [Draw list](/spec/draw-list), the form in which a runtime gives a renderer each frame, and the suite's
  `drawlist` cases ([Conformance](/spec/conformance#tests)).

## 0.1 Editor's Draft, 27 October 2026

This is the first draft. Compared with the format as Ooidget UI implemented it, it makes the following changes:

- Added `spec`, `extensionsUsed`, `extensionsRequired` and `extensions` to component files, and bundles.
- Extensions have versions, dependencies (requires and enhances), features and extension points, and a document
  declares minimum versions and required features. Extension modules can also register operations and expression
  functions. Unknown operations and functions fall back. Prefixes and names are listed in a public
  [registry](/spec/registry).
- Extension names are uppercase: `OOIDGET_APP`, `OOIDGET_VARIANTS` and `OOIDGET_EMBEDDED`. Their first spellings
  are still read as legacy spellings, and are written in the new spelling.
- Expressions are specified as ECMAScript with a defined scope and sandbox. `env` is new. `ui` gains
  `focused`, `pointerType` and `shift`, of which `shift` already existed.
- `behaviour` is now `interaction`. This applies to a widget's member, to a shared interaction's file
  `name.interaction.js` and to a module's export. The old name is still read.
- Added `rotate` (rotary input) and `context` to interactions, with `wheel` as the fallback for `rotate`.
- Any property of a layer or of anything in it may be computed: `nameExpr` stands for `name`
  ([computed properties](/spec/layers#computed-properties)). `pathExpr`, `opacityExpr`, `boxExpr` and `svgExpr`
  are instances of the rule.
- Added `role` and `label` for accessibility.
- `slot` takes `"$key"`, as `image` and `use` do: the slot's name held by the view's member `key`.
- Colours are CSS colours. Design tokens follow the DTCG format, which Ooidget UI's tokens already used.
- Added size classes and the fallback rules. `fallback` layers are new.
- Specified flex layout as a subset of CSS flexbox. `justify` is new.
- Motion is specified with CSS easing functions and springs.
- Added themes: named choices of token sets (`$themes`), selected by the host, and `env.themes` and `env.tokens` for
  expressions.
- Components declare the fonts they bring in the way `@font-face` declares them. A project declares them in
  `fonts.json`, and a bundle in `fonts`.
