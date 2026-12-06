---
title: Changes
description: Revision history across Editor's Drafts and differences from the original Ooidget UI format.
section: Appendices
order: 91
---

# Changes

## Since the first draft

Changes in the Editor's Draft of 7 November 2026 relative to 27 October 2026:

- Added `swatch` support to [context menu](/spec/layers#context-menu) items so consecutive swatch items render as a
  horizontal row of color dots.
- Extended [decorated input](/spec/layers#decorated-input) callbacks with `within` and `data` (`decorateData`), plus
  `joins` and `watches` for [caret-aware multi-paragraph blocks](/spec/layers#blocks-that-watch-the-caret).
- Updated the application host draft: native hosts show [tooltips](/spec/document#the-widget-object), and fonts
  registered after window creation apply to open windows.
- Added host-supplied inline [boxes](/spec/layers#boxes) (`#boxes`, `box`, `boxError`) and multi-paragraph
  [folds](/spec/layers#folds) to [decorated inputs](/spec/layers#decorated-input).
- Clarified that open [context menus](/spec/layers#context-menu) suppress host hit-test regions so outside clicks
  dismiss the menu without dragging the window.
- Added [`shown` and `resized`](/spec/interaction#overlays) overlay lifecycle handlers.
- Added the draft [application host interface](/spec/app-host).
- Added tabular `cell` metadata (`table`, `row`) to [selectable](/spec/layers#text-selection) layers for tab/newline
  spreadsheet copy formatting.
- Added `goTo` and `place` cursor/viewport tracking ([Places](/spec/layers#places)) to
  [multi-line inputs](/spec/layers#multi-line-input).
- Added `passKeys` to [text inputs](/spec/layers#text-input) and descendant path targeting to
  [`$edit`](/spec/interaction#beginning-an-edit).
- Added rounded-corner clipping (`radius`) to [image](/spec/layers#image) layers and their
  [draw list ops](/spec/draw-list#image).
- Added custom [application window frames](/spec/app-host#windows), `env.windowFrame: "overlay"`, `env.windowActive`,
  `env.windowMaximised`, and the `"maximise"` region.
- Specified that switching [themes](/spec/styles-tokens#themes) releases active pointer presses and held keys while
  preserving active edits, focus, and selections.
- Added Shift-click selection extension to [text inputs](/spec/layers#text-input).
- Specified that closing an application window [leaves its root](/spec/app-host#leaving-a-root) first to commit active
  edits.
- Documented features already present in the reference core: `weight` on [`measure`](/spec/expressions#globals);
  [given breaks](/spec/layers#given-breaks), `indent`, `hang`, `tabSize`, and computed `runsExpr`;
  [part menus](/spec/interaction#part-menus) (`$menu`) and [`$edit`](/spec/interaction#beginning-an-edit);
  `"activate": "key"` and `disabled` guards on inputs; [selected option shortcuts](/spec/input#selected-options) and
  `aria`; [motions](/spec/motion#motions-and-children) in child frames and `when`; `env.windowFrame`; host
  [selection](/spec/host#selection) APIs and `input.menu`; [virtual lists](/spec/layout#virtual-lists); and
  [decorated inputs](/spec/layers#decorated-input).
- Fixed [Text](/spec/layers#text) soft-hyphen handling on single-line `runs` layers (zero advance, never drawn);
  aligned [`runs` op](/spec/draw-list#runs) `text` with drawn characters; specified `alignBy` (`"ink"` vs
  `"advance"`); added [text selection](/spec/layers#text-selection) (`selectable`, highlights, copying, and context
  menus with `contextItems`).
- Clarified that unresolved [design token](/spec/styles-tokens#design-tokens) references (missing tokens or alias
  cycles) resolve to nothing in both static properties and expressions.
- Added the [Draw list](/spec/draw-list) specification and `drawlist` conformance cases
  ([Conformance](/spec/conformance#tests)), including `spec`, root `rect`/`zoom`, shape `corner`/`smoothing`/`clip`/`snap`,
  text `valign`/`wrap`/`color`/`weight`, image `fit`, painter `source`, per-op `blend`, `use` opacity, and consistent
  SVG `defs`/`rotate`/`texts`.
- Updated [Text](/spec/layers#text) defaults (`valign: "top"` for wrapped text, centered `runs`, line-box vertical
  alignment), added `hsl()`/`hsla()` and CSS Color 4 named colors to [Formulas](/spec/styles-tokens#formulas), and
  documented 0.9 contain-fit host previews ([Adapting to the container](/spec/layout#adapting-to-the-container)).
- Added `platform`, `desktop`, and `windowButtons` to [The environment](/spec/expressions#the-environment).
- Added [Text input](/spec/layers#text-input) and [Multi-line input](/spec/layers#multi-line-input) (word wrapping,
  navigation, goal `x`, scrolling, Ctrl/Cmd shortcut passthrough, deferred initial click placement, and `text` steps in
  scene tests).
- Added [Paragraph layout](/spec/layers#paragraph-layout) (`breaking: "greedy" | "optimal"` with Knuth–Plass total-fit
  and TeX final-pass fallback, `align: "justify"`, `italic`, `lineHeight` default `1.35`, paragraph `lines` in `runs`
  ops, and font-independent `paragraph` conformance cases).

## 0.1 Editor's Draft, 27 October 2026

Initial draft, generalizing the original Ooidget UI format with the following changes:

- Added `spec`, `extensionsUsed`, `extensionsRequired`, and `extensions` to component files and bundles.
- Added extension versioning, `requires`/`enhances` dependencies, features, extension points, loadable extension
  modules (including custom operations and expression functions), fallback rules, and the public
  [extension registry](/spec/registry).
- Standardized uppercase extension names (`OOIDGET_APP`, `OOIDGET_VARIANTS`, `OOIDGET_EMBEDDED`) while retaining
  lowercase legacy aliases for backward compatibility.
- Defined expressions as sandboxed ECMAScript with `env` and expanded `ui` (`focused`, `pointerType`, `shift`).
- Renamed `behaviour` to `interaction` (across widget properties, `name.interaction.js` files, and module exports)
  while keeping `behaviour` readable as a legacy alias.
- Added `rotate` (falling back to `wheel`) and `context` interaction handlers.
- Generalized `*Expr` [computed properties](/spec/layers#computed-properties) across all layer and effect fields.
- Added WAI-ARIA `role` and `label` properties.
- Extended `"$key"` dynamic lookups to `slot` layers (matching `image` and `use`).
- Standardized on CSS Color 4 colors and W3C DTCG design tokens.
- Added size classes and `fallback` layers.
- Specified flex layout as a deterministic subset of CSS flexbox, adding `justify`.
- Added `motions` with CSS easing functions and deterministic springs.
- Added DTCG `$themes` support along with `env.themes` and `env.tokens`.
- Added bundled font declarations (`fonts.json` and bundle `fonts`) modeled on CSS `@font-face`.
