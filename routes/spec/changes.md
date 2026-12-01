---
title: Changes
description: Changes between versions of this specification, and from the format as Ooidget UI implemented it.
section: Appendices
order: 91
---

# Changes

## Since the first draft

Changes to the Editor's Draft of 7 November 2026, since 27 October:

- A [context menu](/spec/layers#context-menu) item may be a `swatch`; swatch items that follow one another are one
  row of dots.
- A [decorated input](/spec/layers#decorated-input)'s function is also given `within` and `data` (`decorateData`), and
  its answer may [join and watch](/spec/layers#blocks-that-watch-the-caret) a block.
- Application host: the native hosts show [tooltips](/spec/document#the-widget-object); a face added after a window
  is open reaches it.
- A [decorated input](/spec/layers#decorated-input) draws the host's [boxes](/spec/layers#boxes) in place of
  stretches of its text (a span's `box` and `boxError`), and [folds](/spec/layers#folds) several paragraphs into one;
  a state patch's `#boxes` member gives them.
- While a [context menu](/spec/layers#context-menu) is open, no region is under a point: a press closes it, and moves
  no window.
- An overlay's interaction has [`shown` and `resized`](/spec/interaction#overlays) handlers: as it comes to be shown,
  and as its size changes while shown.

- Added the [application host interface](/spec/app-host): what a platform runtime gives an application.
- A [selectable](/spec/layers#text-selection) layer takes `cell`, its table and row: a copy joins a table's cells with
  tabs and its rows with line feeds.
- A [multi-line input](/spec/layers#multi-line-input) takes `goTo`, a place to edit at, and `place`, where its view is
  ([Places](/spec/layers#places)).
- A [text input](/spec/layers#text-input) takes `passKeys`, keys its edit passes to the part, and
  [`$edit`](/spec/interaction#beginning-an-edit) may name a part under the instance.
- An [image](/spec/layers#image) layer takes `radius`, rounding its box's corners as a rect's, and its
  [draw list op](/spec/draw-list#image) gives it.
- Application host: an application may ask for [windows of its own frame](/spec/app-host#windows); `env.windowFrame`
  may be `"overlay"`; `env.windowActive` and `env.windowMaximised` are added, and the region name `"maximise"`.
- A change of [themes](/spec/styles-tokens#themes) releases a press or key held; an edit under way, the focus and the
  selection go on.
- [Text input](/spec/layers#text-input): a press with Shift on the edited field extends its selection.
- Application host: closing a window [leaves its root](/spec/app-host#leaving-a-root) first, committing an edit under
  way.
- Specified what the reference core had and the text lacked: [`measure`](/spec/expressions#globals) with a weight;
  [given breaks](/spec/layers#given-breaks), `indent`, `hang`, `tabSize` and computed runs;
  [part menus](/spec/interaction#part-menus) (`$menu`) and [`$edit`](/spec/interaction#beginning-an-edit); inputs
  activated by key, and disabled instances not edited; the [selected option's keys](/spec/input#selected-options) and
  the `aria` member; [motions](/spec/motion#motions-and-children) in children's frames and `when`;
  `env.windowFrame`; the host's [reading and setting of a selection](/spec/host#selection) and the `input.menu`
  command; [virtual lists](/spec/layout#virtual-lists); and [decorated input](/spec/layers#decorated-input).
- [Text](/spec/layers#text): a soft hyphen on a line of runs - which breaks nowhere - is drawn nowhere and has no
  advance, as in a paragraph and a multi-line input, where it is drawn only where a line breaks at it. It was drawn as
  the face draws U+00AD, with its advance: a single-line runs layer's glyphs after one move left by that advance. A
  [runs op](/spec/draw-list#runs)'s span `text` is the characters it draws (the soft hyphen left out); it said the
  expression evaluated, which the reference core never gave for a multi-line input's lines. A
  line's `alignBy` (`"ink"` or `"advance"`) is specified. [Text selection](/spec/layers#text-selection) is added:
  `selectable`, the selection, its highlight and copy, and the runtime's context menu with a component's `contextItems`.

- The solids and baked components extensions are no longer defined here: they are the vendor extensions
  `ACME_SOLID` and `ACME_BAKE`, specified by their owner and listed in the [extension registry](/spec/registry).
  `OOIDGET_solids` and `OOIDGET_baked` are their earlier names.
- [Design tokens](/spec/styles-tokens#design-tokens): a reference that does not resolve, to a token there is none of or
  through aliases that loop, resolves to nothing, in properties and in expressions alike.
- Added the [Draw list](/spec/draw-list), the form in which a runtime gives a renderer each frame, and the suite's
  `drawlist` cases ([Conformance](/spec/conformance#tests)).
- The draw list gives its `spec` version and the root's `rect` and `zoom`; a shape op its `corner`, `smoothing`, `clip`
  and `snap`; a text op its `valign` and `wrap`, and the colour and weight it is drawn with; an image op its `fit`; a
  painter's op its `source`. Every op a layer gives carries the layer's `blend`, and a group a `use` layer draws the
  layer's opacity. A computed fragment has the widget's `defs` and its layer's `rotate`, and its `texts` are in its own
  op every frame.
- [Text](/spec/layers#text): a wrapped text's `valign` defaults to `"top"`, a layer with `runs` is centred by default,
  and `valign` places the text's line box. [Formulas](/spec/styles-tokens#formulas) read `hsl()`, `hsla()` and every
  named colour of CSS Color 4. A host MAY preview a root that declares nothing by which it adapts at 0.9 of its contain
  fit ([Adapting to the container](/spec/layout#adapting-to-the-container)).
- [The environment](/spec/expressions#the-environment) gives the host system: `platform`, `desktop` and
  `windowButtons`, so a window’s own buttons follow the system’s conventions.
- Added [Text input](/spec/layers#text-input), the `input` of a text layer, and its
  [multi-line input](/spec/layers#multi-line-input): lines broken at the box's width, Enter's line break, Up and Down
  with a goal x, Home and End on the line, a caret placed by the line pressed, the view scrolled to the caret, and its
  scroll and content height written to the state. An edit passes Ctrl or Cmd with a key it does not use on as a `key`
  event: the key reports itself used when a handler took it, where it reported itself unused before, single-line fields
  included. A press that begins an edit before its text is laid out is kept and placed once it is. The suite's scene
  steps may type `text` ([Conformance](/spec/conformance#tests)).
- Added [Paragraph layout](/spec/layers#paragraph-layout): a text or runs layer with `breaking` (`"greedy"` or
  `"optimal"`, Knuth and Plass's total fit, with its parameters and their defaults) or `align: "justify"` is broken
  into lines by the runtime, its runs measured each in its own style (the new `italic`), at spaces,
  tabs and soft hyphens; an optimal breaking that fits nothing within `tolerance` is searched again within
  `finalTolerance`, TeX's final pass, which sets a word wider than the box on an overfull line, and only then breaks
  greedily. A wrapped text's lines are `lineHeight × size` apart, `1.35` by default, which settles the line pitch of
  text a renderer wraps. Two changes to the [multi-line input](/spec/layers#multi-line-input): its lines are its
  layer's `lineHeight` apart, where they were always `1.35 × size`; and a soft hyphen in its text has no advance, is a
  break opportunity, and shows a hyphen-minus only where its line breaks, where before it was measured and drawn as the
  face draws U+00AD. A paragraph's runs op gives its `lines`, and a text or runs op's `align` may be `"justify"`
  ([Draw list](/spec/draw-list#runs)); the suite's `paragraph` cases give their own widths
  ([Conformance](/spec/conformance#tests)).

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
