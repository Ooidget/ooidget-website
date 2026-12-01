---
title: Documents and components
description: The component file, the widget object and how components are named and resolved.
section: Foundations
order: 2
---

# Documents and components

## The component file

A component file is a JSON text [[RFC8259](/spec/references#rfc8259)] encoded in UTF-8 whose top-level value is an
object. Its media type is `application/ooidget+json`. Its file name extension SHOULD be `.json`, and a bundle of
several components SHOULD use `.ooidget.json`.

| Property | Type | Required | Description |
|---|---|---|---|
| `spec` | string | no | The version of this specification the file was written for, as `"major.minor"`. Defaults to `"0.1"`. |
| `about` | string | no | A human-readable description of the component. Runtimes MUST NOT interpret it. |
| `folder` | string | no | A grouping for authoring tools. Runtimes MUST NOT interpret it. |
| `widget` | [Widget](#the-widget-object) | no | The component's drawing, state, children and interaction. |
| `interface` | object | no | The component's [props, events and methods](/spec/interface) for a host. |
| `tests` | array | no | The [tests](/spec/interface#tests) the component carries, which any runtime can run. |
| `interaction` | string | no | The source of a [shared interaction](/spec/interaction#shared-interactions). It is present instead of `widget`. |
| `extensionsUsed` | array of string or object | no | The [extensions](/spec/extensions#declaring-extensions) the file uses: names, or `{ name, version }`. |
| `extensionsRequired` | array of string or object | no | The extensions, and their features, without which the file cannot be rendered: names, or `{ name, version, features }`. |
| `extensions` | object | no | Extension-specific data, keyed by extension name. |

A file MUST contain `widget` or `interaction`, and MUST NOT contain both.

## Names and namespaces

Components, shared interactions and code are referred to by **name** and are never copied. A name is a path of
**segments** separated by `/`. Each segment consists of ASCII letters, digits, `_` and `-`, and begins with a letter.
Names are case-sensitive. The last segment names the thing. The segments before it are its **namespace**, which is
the folder it lives in, relative to the project's root.

| Name | Refers to |
|---|---|
| `knob` | `knob.json` (or `knob.interaction.js`) at the project's root |
| `controls/knob` | `controls/knob.json` |
| `@ooidget/controls/knob` | `knob.json` in the package `@ooidget/controls`. A scoped package name is `@` followed by its scope, a slash and the package name. |

A function is referred to as `{ "fn": "module#export" }`, which is the export `export` of the code module
`module.js`, named as above. Without `#`, `{ "fn": "export" }` refers to an export of the referring component's own
code module.

| Reference | Function |
|---|---|
| `{ "fn": "road" }` | `road` exported by this component's `name.js` |
| `{ "fn": "geometry#arc" }` | `arc` exported by `geometry.js` at the project's root |
| `{ "fn": "@ooidget/std/colour#mix" }` | `mix` exported by `colour.js` in the package `@ooidget/std` |

Names resolve within the project first, then in its packages. A project MUST NOT define a name twice. Where a
document refers to a component, as a [`use` layer](/spec/layers#use), a [child](/spec/children) or a
[shared interaction](/spec/interaction#shared-interactions) does, the runtime resolves its name through the host's
**component resolver**. A name that does not resolve is not an error. The referring layer or child is skipped, and a
runtime SHOULD report the name to the host as a diagnostic.

Both forms are valid everywhere code is accepted. Code can be given inline as ECMAScript in a string, which suits
short expressions and small interactions (`s.on && !ui.down`, `` `${s.tempo} bpm` ``,
`({ click(s) { return { on: !s.on } } })`), or as a reference to a function in a code module. Authoring tools SHOULD
move code longer than a line or two into a code module, where it is written, read and checked as ECMAScript.

## Project folders

A component's source is kept as a **project folder**. A project folder holds one file per reusable thing, and each
file is referred to by name and never copied into the files that use it.

| File | Holds | Referred to by |
|---|---|---|
| `name.json` | A [component file](#the-component-file), which holds data only. | `use` layers, children, `"interaction": { "use": name }` |
| `name.js` | A [code module](#code-modules). It is either the component's own module, beside its `name.json`, or a shared one. | `{ "fn": "export" }` in its component, `{ "fn": "name#export" }` anywhere |
| `name.interaction.js` | A [shared interaction](/spec/interaction#shared-interactions), which is an ECMAScript module whose default export is a function from settings to a handler object. | `"interaction": { "use": name, ...settings }` |
| `styles.json` | [Styles](/spec/styles-tokens#styles), keyed by name. | a layer's `style` |
| `tokens.json` | [Design tokens](/spec/styles-tokens#design-tokens) in the DTCG format. | token references |
| `fonts.json` | [Font faces](#fonts), which are families and the font files that draw them. | a text's `font` |
| `assets/` | Images and fonts. | `image` layers, `fonts.json` |

Authoring tools SHOULD write projects in this form. A name MUST NOT be defined by more than one file of a project. A
[bundle](#bundles) is the packed form of a project folder, used for distribution. Tools pack a project folder into a
bundle and unpack it again without loss.

## Code modules

Short code MAY be written inline as ECMAScript in a string, as in [expressions](/spec/expressions) and a short
[interaction](/spec/interaction). Longer code, such as an interaction with several handlers, a computed drawing or a
painter, belongs in the component's **code module**. The code module is an ECMAScript module `name.js` beside
`name.json`.

| Export | Is |
|---|---|
| `interaction` | The component's [handler object](/spec/interaction). It is used when the component's widget has no `interaction` member. |
| any other name | A function that a value of the component refers to. |

Wherever this specification accepts an Expression&lt;T&gt;, a document MAY instead give `{ "fn": "name" }`. This
refers to the code module's export of that name, which is called with the expression's parameters (`s`, `ui`, `m`,
`env`) and returns the value. An [input](/spec/layers#text-input)'s `commit` and `decorate` have parameters of their own
([The scope](/spec/expressions#the-scope)): a `commit` export is called `f(s, v)` and a `decorate` export
`f(text, caret, state)`.

*Informative.* The reference core does not pass `v` to a `commit` export: a defect. A `commit` written as an expression
has it.

Example: a road drawn from state.

```json title="cluster.json"
{ "svgExpr": { "fn": "road" } }
```

```js title="cluster.js"
/** The road ahead, its dashes moving with the distance driven. */
export function road(s, ui) {
  let o = "";
  for (let i = 0; i < 12; i++) o += dash(i, s.trip);
  return o;
}
```

A code module MUST NOT have side effects when imported. Its exports MUST behave as
[expressions and interactions](/spec/expressions#globals) do, which means no I/O, no access to time and no
randomness. Runtimes load a code module in the same sandbox as expressions and interactions. Because a code module is
already code, a runtime does not need `eval` to load it.

A code module MAY import other code modules of the project, and only those. It imports them by relative path with the
`.js` extension (`import { detents } from "./detents.js"`), and the path is resolved as
[names](#names-and-namespaces) are, relative to the importing module's folder. Imports of anything else, such as
packages, URLs or the host's modules, are not allowed.

In a [bundle](#bundles), a component's code module is carried as the `module` member of its component file, whose
value is the module's source text.

## Bundles

A **bundle** is a single JSON object that carries several components and the resources they share. Bundles are used
for distribution and on the web.

| Property | Type | Required | Description |
|---|---|---|---|
| `spec` | string | no | The same as for a component file. |
| `components` | object | yes | Component files, keyed by name. |
| `styles` | object | no | [Styles](/spec/styles-tokens#styles), keyed by name. |
| `tokens` | object | no | [Design tokens](/spec/styles-tokens#design-tokens) in the DTCG format. |
| `assets` | object | no | Asset contents, keyed by name, as `data:` URLs [[RFC2397](/spec/references#rfc2397)]. |
| `fonts` | array | no | [Font faces](#fonts), as in `fonts.json`. |
| `root` | string | no | The component that a host shows by default. |

A runtime given a bundle MUST resolve component names against its `components` before asking the host.

## Fonts

A component draws text in the families that its text layers name in `font`, which is a CSS `font-family` list
[[CSS-FONTS](/spec/references#css-fonts)]. A family that the component brings with it is declared once, in the same
way that CSS declares one with `@font-face`. A project's `fonts.json`, or a bundle's `fonts`, is a list of
**font faces**.

| Property | Type | Required | Description |
|---|---|---|---|
| `family` | string | yes | The family name that text layers use. It corresponds to `font-family` in `@font-face`. |
| `src` | string | yes | The asset that holds the font. The font is an OpenType or TrueType file [[OPENTYPE](/spec/references#opentype)] or a WOFF 2 file [[WOFF2](/spec/references#woff2)]. |
| `weight` | number or string | no | The weight the face draws, or a range such as `"200 800"` for a variable font. It corresponds to `font-weight` in `@font-face`. Defaults to 400. |
| `style` | string | no | `"normal"` or `"italic"`. Defaults to `"normal"`. |
| `stretch` | string | no | A keyword or a range of percentages, as for `font-stretch` in `@font-face`. Defaults to `"normal"`. |
| `license` | string | no | The asset that holds the font's licence, which travels with the font. |

```json
[
  { "family": "Manrope",  "src": "fonts/Manrope[wght].ttf",  "weight": "200 800", "license": "fonts/OFL-Manrope.txt" },
  { "family": "Orbitron", "src": "fonts/Orbitron[wght].ttf", "weight": "400 900", "license": "fonts/OFL-Orbitron.txt" }
]
```

A family MAY be given as a design token (`"font": "{font.family}, sans-serif"`), so that a theme can change it.

A runtime MUST make every declared face available before it first draws text. It MUST resolve a `font` list against
the declared faces first, then against the platform's own fonts, then against its default sans-serif face, in that
order and family by family, as CSS does. Text MUST NOT be drawn in a fallback face while a declared face is still
loading if doing so would change the text's layout. Instead, a runtime waits for the face, or lays the text out again
once the face has loaded. A face is chosen within its family by `weight`, `style` and `stretch`, as CSS font matching
chooses it.

A native runtime registers the font files with the platform's text system for the component only, so they are not
installed for other programs. A web runtime declares each face as an `@font-face` rule (or a `FontFace` object) whose
source is the asset as served beside the bundle, not a font service elsewhere. A component must work offline, and
loading it must not tell a third party who loaded it. Tools that export for the web SHOULD convert fonts to WOFF 2.
When a component shows no text that a person types, these tools SHOULD keep only the characters and axes that the
component uses. An [embedded](/spec/embedded) compiler rasterises the declared faces.

A font is software with its own licence. Authoring tools SHOULD refuse to bundle a font whose licence does not allow
embedding, and SHOULD keep the font's `license` asset beside it.

## The widget object

| Property | Type | Required | Description |
|---|---|---|---|
| `size` | [number, number] | yes | The component's design size, `[width, height]`, in design units. Both values MUST be positive. |
| `state` | object | no | The initial state. Defaults to `{}`. |
| `layers` | array of [Layer](/spec/layers) | no | The layers, drawn in order with the first at the back. |
| `children` | array of [Child](/spec/children) | no | The components contained in this one. |
| `layout` | [Layout](/spec/layout) | no | How children are arranged. If absent, each child is placed by its own frame. |
| `interaction` | string or object | no | The [interaction](/spec/interaction), given as its source or as a reference to a shared interaction. |
| `regions` | object | no | Named [regions](/spec/input#regions) for hit-testing. |
| `tooltip` | Expression&lt;string&gt; | no | Text that the host MAY show while the pointer rests on the instance. |
| `cursor` | Expression&lt;string&gt; | no | The pointer's cursor over the instance, or while the instance is pressed. The value is a CSS `cursor` keyword [[CSS-UI](/spec/references#css-ui)] such as `"grab"`, `"grabbing"`, `"pointer"` or `"ew-resize"`. The value `""` means the parent's cursor. A host with a pointer SHOULD show the cursor. |
| `contextItems` | array | no | Items the instance adds to the context menu over its selected text: each `{ label, command, shortcut?, enabled?, swatch? }` or `{ separator: true }`, as [Context menu](/spec/layers#context-menu) defines. |
| `zIndex` | Expression&lt;number&gt; | no | The instance's place in the stack among its siblings, as CSS `z-index` [[CSS2](/spec/references#css2)]. An instance is drawn over siblings with a lower value and takes the pointer before them. Siblings with equal values follow the order in which they are listed. Defaults to 0. The instance's room in a layout is unchanged. |
| `focusable` | boolean | no | Whether the instance takes [keyboard focus](/spec/input#focus). Defaults to `false`. |
| `clip` | boolean | no | Whether layers and children are clipped to the instance's box. Defaults to `false`. |
| `fit` | string | no | How a root instance fills a host area larger or smaller than its size. The value is `"contain"` (the default) or `"fill"`. |
| `scroll` | object | no | `{ "x": Expression<number>, "y": Expression<number> }`. The offsets are subtracted from the children's positions. |
| `defs` | string | no | An SVG fragment of definitions (gradients, patterns, filters) that this widget's SVG layers share. |
| `role` | string | no | The instance's [WAI-ARIA role](/spec/input#accessibility). |
| `label` | Expression&lt;string&gt; | no | The instance's accessible name. |
| `aria` | object | no | WAI-ARIA states and properties of the instance, each an Expression or a literal, named without `aria-`, such as `{ "selected": "s.id === s.current" }`. See [Accessibility](/spec/input#accessibility). |
| `virtual` | boolean | no | If true, only the children in sight are built, as [Virtual lists](/spec/layout#virtual-lists) defines. Defaults to `false`. |
| `minSize`, `maxSize`, `aspect` | | no | The smallest and largest layout of a root instance, and the proportions it keeps. See [Adapting to the container](/spec/layout#adapting-to-the-container). |
| `scaling` | object | no | `{ min, max, base? }`, which sets how far the instance scales as a whole with its area. |

Runtimes MUST ignore members not defined here or by an extension, and validators SHOULD report them.
