---
title: Documents and components
description: Component files, project folders, code modules, bundles, fonts, and the widget object.
section: Foundations
order: 2
---

# Documents and components

## The component file

A component file is a UTF-8 JSON document [[RFC8259](/spec/references#rfc8259)] whose top-level value is an object. Its
media type is `application/ooidget+json`. Component files SHOULD use the `.json` extension, and multi-component bundles
SHOULD use `.ooidget.json`.

| Property | Type | Required | Description |
|---|---|---|---|
| `spec` | string | no | Target specification version in `"major.minor"` format. Defaults to `"0.1"`. |
| `about` | string | no | Human-readable description of the component. Runtimes MUST NOT interpret it. |
| `folder` | string | no | Grouping label for authoring tools. Runtimes MUST NOT interpret it. |
| `widget` | [Widget](#the-widget-object) | no | Visual layers, state, children, layout, and interaction for the component. |
| `interface` | object | no | Public [props, events, and methods](/spec/interface) exposed to a host. |
| `tests` | array | no | Built-in [component tests](/spec/interface#tests) that any runtime can execute. |
| `interaction` | string | no | Source code for a [shared interaction](/spec/interaction#shared-interactions). Used instead of `widget`. |
| `extensionsUsed` | array of string or object | no | [Extensions](/spec/extensions#declaring-extensions) used by this file, as names or `{ name, version }` objects. |
| `extensionsRequired` | array of string or object | no | Extensions (and optional features) required to render this file, as names or `{ name, version, features }` objects. |
| `extensions` | object | no | Extension-specific payload data, keyed by extension name. |

A component file MUST contain either `widget` or `interaction`, and MUST NOT contain both.

## Names and namespaces

Components, shared interactions, and code modules are referenced by **name** rather than copied. A name is a
`/`-separated path of **segments**. Each segment starts with an ASCII letter and contains only ASCII letters, digits,
`_`, and `-`. Names are case-sensitive. The final segment identifies the resource; preceding segments form its
**namespace**, corresponding to its folder path relative to the project root.

| Name | Resolves to |
|---|---|
| `knob` | `knob.json` (or `knob.interaction.js`) at the project root |
| `controls/knob` | `controls/knob.json` |
| `@ooidget/controls/knob` | `knob.json` inside package `@ooidget/controls` (scoped package names begin with `@scope/package`) |

Functions in code modules are referenced with `{ "fn": "module#export" }`, pointing to `export` in `module.js`. When
`#` is omitted, `{ "fn": "export" }` refers to an export from the referring component's own code module.

| Reference | Target function |
|---|---|
| `{ "fn": "road" }` | `road` exported from the component's own `name.js` |
| `{ "fn": "geometry#arc" }` | `arc` exported from `geometry.js` at the project root |
| `{ "fn": "@ooidget/std/colour#mix" }` | `mix` exported from `colour.js` in package `@ooidget/std` |

Names resolve within the current project first, then in installed packages. A project MUST NOT define the same name
more than once. Whenever a document references another component—through a [`use` layer](/spec/layers#use), a
[child](/spec/children), or a [shared interaction](/spec/interaction#shared-interactions)—the runtime resolves the name
through the host's **component resolver**. An unresolved name is not a fatal error: the referring layer or child is
skipped, and the runtime SHOULD report the missing name to the host as a diagnostic.

Both inline strings and code-module references are valid anywhere code is accepted. Inline ECMAScript strings work well
for short expressions and simple interactions (`s.on && !ui.down`, `` `${s.tempo} bpm` ``,
`({ click(s) { return { on: !s.on } } })`). Authoring tools SHOULD extract code longer than a line or two into a code
module so it can be edited, reviewed, and checked as standard ECMAScript.

## Project folders

Component sources are organized in a **project folder** with one file per reusable resource. Resources reference each
other by name rather than duplicating content.

| File | Contents | Referenced by |
|---|---|---|
| `name.json` | A [component file](#the-component-file) containing JSON data only. | `use` layers, children, `"interaction": { "use": name }` |
| `name.js` | A [code module](#code-modules), either paired with `name.json` or shared across components. | `{ "fn": "export" }` within its component, `{ "fn": "name#export" }` anywhere |
| `name.interaction.js` | A [shared interaction](/spec/interaction#shared-interactions): an ECMAScript module whose default export takes settings and returns a handler object. | `"interaction": { "use": name, ...settings }` |
| `styles.json` | Named [styles](/spec/styles-tokens#styles). | Layer `style` property |
| `tokens.json` | [Design tokens](/spec/styles-tokens#design-tokens) in W3C DTCG format. | Token references |
| `fonts.json` | [Font face](#fonts) declarations mapping family names to font files. | Text layer `font` property |
| `assets/` | Images, fonts, and other binary assets. | `image` layers, `fonts.json` |

Authoring tools SHOULD write projects in this layout. No two files in a project may define the same name. A
[bundle](#bundles) packs a project folder into a single JSON file for distribution; packaging tools convert between
project folders and bundles losslessly.

## Code modules

Short expressions and simple [interactions](/spec/interaction) MAY be written inline as ECMAScript strings. Longer
logic—multi-handler interactions, procedural path generators, or custom painters—belongs in a **code module** stored as
`name.js` alongside `name.json`.

| Export | Meaning |
|---|---|
| `interaction` | The component's [handler object](/spec/interaction), used when `widget.interaction` is omitted. |
| any other name | A helper function referenced by `{ "fn": "name" }` inside the component. |

Anywhere this specification accepts an Expression&lt;T&gt;, a document MAY supply `{ "fn": "name" }` instead. The
runtime invokes that export with the standard expression arguments (`s`, `ui`, `m`, `env`) and uses its return value.
Text [input](/spec/layers#text-input) hooks have their own signatures ([The scope](/spec/expressions#the-scope)):
`commit` receives `(s, v)` and `decorate` receives `(text, caret, state)`.

*Informative.* The reference core currently has a defect where it does not pass `v` to a `commit` module export; inline
`commit` expressions receive `v` as specified.

Example of a computed SVG layer backed by a code module:

```json title="cluster.json"
{ "svgExpr": { "fn": "road" } }
```

```js title="cluster.js"
/** Draw road dashes shifted by trip distance. */
export function road(s, ui) {
  let o = "";
  for (let i = 0; i < 12; i++) o += dash(i, s.trip);
  return o;
}
```

Code modules MUST NOT produce side effects on import. Their exported functions MUST obey the same sandbox constraints
as [expressions and interactions](/spec/expressions#globals): no I/O, no wall-clock access, and no randomness. Runtimes
execute code modules inside the same sandbox as expressions. Because code modules are standard ES modules, runtimes do
not need `eval` to load them.

A code module MAY import other code modules from the same project using relative paths with a `.js` extension (such as
`import { detents } from "./detents.js"`), resolved relative to the importing module's directory using the same naming
rules as [Names and namespaces](#names-and-namespaces). Imports from external packages, URLs, or host modules are
disallowed.

Inside a [bundle](#bundles), a component's code module is embedded as the `module` string member on its component
object.

## Bundles

A **bundle** packages multiple components and their shared resources into a single JSON object for distribution and web
delivery.

| Property | Type | Required | Description |
|---|---|---|---|
| `spec` | string | no | Same as in a component file. |
| `components` | object | yes | Map of component names to component file objects. |
| `styles` | object | no | Named [styles](/spec/styles-tokens#styles). |
| `tokens` | object | no | [Design tokens](/spec/styles-tokens#design-tokens) in W3C DTCG format. |
| `assets` | object | no | Map of asset names to `data:` URLs [[RFC2397](/spec/references#rfc2397)]. |
| `fonts` | array | no | [Font face](#fonts) declarations, matching `fonts.json`. |
| `root` | string | no | Default root component name for hosts to display. |

When loading from a bundle, a runtime MUST resolve component names against `components` before querying the host
resolver.

## Fonts

Text layers specify font families in `font` using standard CSS `font-family` syntax
[[CSS-FONTS](/spec/references#css-fonts)]. Custom fonts bundled with a project are declared in `fonts.json` (or a
bundle's `fonts` array), analogous to CSS `@font-face` rules.

| Property | Type | Required | Description |
|---|---|---|---|
| `family` | string | yes | Font family name referenced by text layers (equivalent to `@font-face` `font-family`). |
| `src` | string | yes | Asset path to an OpenType/TrueType [[OPENTYPE](/spec/references#opentype)] or WOFF 2 [[WOFF2](/spec/references#woff2)] font file. |
| `weight` | number or string | no | Numeric weight or variable-font range such as `"200 800"` (equivalent to `font-weight`). Defaults to `400`. |
| `style` | string | no | `"normal"` or `"italic"`. Defaults to `"normal"`. |
| `stretch` | string | no | Keyword or percentage range matching `font-stretch`. Defaults to `"normal"`. |
| `license` | string | no | Asset path to the font's license file, distributed alongside the font. |

```json
[
  { "family": "Manrope",  "src": "fonts/Manrope[wght].ttf",  "weight": "200 800", "license": "fonts/OFL-Manrope.txt" },
  { "family": "Orbitron", "src": "fonts/Orbitron[wght].ttf", "weight": "400 900", "license": "fonts/OFL-Orbitron.txt" }
]
```

A `font` value MAY reference a design token (`"font": "{font.family}, sans-serif"`) so themes can swap typefaces.

A runtime MUST load all declared font faces before rendering text. It MUST resolve a `font` family list against
declared faces first, then platform-installed fonts, and finally the platform's default sans-serif face, matching CSS
fallback order. Runtimes MUST NOT render text in a fallback face while a declared face is still loading if doing so
would alter text layout—instead, either wait for the font to load or re-layout once it becomes available. Face matching
by `weight`, `style`, and `stretch` follows CSS font matching rules.

Native runtimes register bundled fonts privately for the process rather than installing them system-wide. Web runtimes
register each face via `@font-face` or `FontFace` pointing at the locally served asset—never an external font CDN—so
components work offline without leaking usage to third parties. Web export tools SHOULD convert fonts to WOFF 2 and,
for components without user-entered text, SHOULD subset glyphs and variable axes to those actually used. An
[embedded](/spec/embedded) compiler pre-rasterizes declared faces.

Fonts are licensed software. Authoring tools SHOULD refuse to bundle fonts whose licenses prohibit embedding and SHOULD
preserve each font's `license` asset alongside it.

## The widget object

| Property | Type | Required | Description |
|---|---|---|---|
| `size` | [number, number] | yes | Design size `[width, height]` in design units. Both numbers MUST be positive. |
| `state` | object | no | Initial state object. Defaults to `{}`. |
| `layers` | array of [Layer](/spec/layers) | no | Visual layers drawn in array order from back to front. |
| `children` | array of [Child](/spec/children) | no | Child component entries contained by this widget. |
| `layout` | [Layout](/spec/layout) | no | Child layout configuration. If omitted, children are positioned individually via `frame` or `x`/`y`. |
| `interaction` | string or object | no | Component [interaction](/spec/interaction), given inline or as a reference to a shared interaction. |
| `regions` | object | no | Named hit-test [regions](/spec/input#regions). |
| `tooltip` | Expression&lt;string&gt; | no | Tooltip text that the host MAY display when hovering over the instance. |
| `cursor` | Expression&lt;string&gt; | no | Pointer cursor over the instance (or while pressed), using CSS `cursor` keywords [[CSS-UI](/spec/references#css-ui)] such as `"grab"`, `"grabbing"`, `"pointer"`, or `"ew-resize"`. `""` inherits the parent cursor. Hosts with pointer devices SHOULD display this cursor. |
| `contextItems` | array | no | Extra items appended to the context menu over selected text: `{ label, command, shortcut?, enabled?, swatch? }` or `{ separator: true }`. See [Context menu](/spec/layers#context-menu). |
| `zIndex` | Expression&lt;number&gt; | no | Stacking order among siblings, matching CSS `z-index` [[CSS2](/spec/references#css2)]. Higher values paint on top and receive pointer events first; ties follow array order. Defaults to `0` and does not affect layout. |
| `focusable` | boolean | no | Whether the instance can receive [keyboard focus](/spec/input#focus). Defaults to `false`. |
| `clip` | boolean | no | Whether to clip layers and children to the instance's box. Defaults to `false`. |
| `fit` | string | no | How a root instance fits a host viewport of a different size: `"contain"` (default) or `"fill"`. |
| `scroll` | object | no | `{ "x": Expression<number>, "y": Expression<number> }` scroll offset subtracted from child positions. |
| `defs` | string | no | Shared SVG `<defs>` fragment (gradients, patterns, filters) available to this widget's SVG layers. |
| `role` | string | no | [WAI-ARIA role](/spec/input#accessibility) for the instance. |
| `label` | Expression&lt;string&gt; | no | Accessible name for the instance. |
| `aria` | object | no | WAI-ARIA states and properties (omitting the `aria-` prefix), each an Expression or literal—for example `{ "selected": "s.id === s.current" }`. See [Accessibility](/spec/input#accessibility). |
| `virtual` | boolean | no | If `true`, only visible children are instantiated; see [Virtual lists](/spec/layout#virtual-lists). Defaults to `false`. |
| `minSize`, `maxSize`, `aspect` | | no | Minimum and maximum root layout dimensions and aspect ratio bounds. See [Adapting to the container](/spec/layout#adapting-to-the-container). |
| `scaling` | object | no | `{ min, max, base? }` configuring proportional root scaling with viewport size. |

Runtimes MUST ignore unrecognized members not defined here or by an active extension; validators SHOULD flag them.
