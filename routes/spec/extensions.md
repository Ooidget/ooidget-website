---
title: Extensions and fallbacks
description: Extending Ooidget with versioned extensions, dependency and feature resolution, loadable extension modules, and forward-compatible fallback rules.
section: Runtimes
order: 42
---

# Extensions and fallbacks

## Extensions

An **extension** can introduce new object properties, layer kinds, operations, effect types, expression functions,
events, or full-component renderers. Anyone MAY define an extension—proprietary extensions do not need public
specifications—and register its name in the public [extension registry](/spec/registry).

### Names

Extension names follow the pattern `PREFIX_NAME`:

- `PREFIX`: 2–16 uppercase ASCII letters and digits, starting with a letter.
- `NAME`: uppercase ASCII letters, digits, and `_`, starting with a letter.

Symbols added by an extension use the same casing after a dot (for example, `ACME_GAUGES.NEEDLE`).

**Legacy spellings.** Early extensions used lowercase `NAME` suffixes (such as `OOIDGET_variants`); the
[registry](/spec/registry) records these aliases.

- Runtimes MUST accept legacy spellings everywhere an extension name appears (`extensionsUsed`, `extensionsRequired`,
  and keys of `extensions`).
- Authoring tools MUST emit the current uppercase spelling.
- If a document contains data under both spellings, the current uppercase key wins.
- Newly registered extensions MUST NOT use lowercase names.

Prefixes fall into three tiers:

| Prefix | Scope |
|---|---|
| `OOIDGET` | Official specification extensions with open definitions and conformance tests. |
| `EXT` | Open multi-vendor extensions and candidates for adoption into `OOIDGET`. |
| Vendor prefix | Owned by a single vendor registered in the [registry](/spec/registry), who controls all extensions under that prefix. |

Every symbol introduced by an extension—layer kinds, operations, effect types, expression functions, events, renderers,
and [features](#dependencies)—MUST be named either `PREFIX_NAME` or `PREFIX_NAME.SUFFIX` (e.g., `ACME_GAUGES.NEEDLE`).
Extension payload data lives under `extensions.PREFIX_NAME` on the component or extended object.

### Versions

Extensions use `MAJOR.MINOR` versioning: minor versions are strictly additive, while major versions MAY introduce
breaking changes. A provided version `p` **satisfies** minimum version `m` when both share the same major version and
`p.minor >= m.minor`.

### Declaring extensions

Components list every extension they use in `extensionsUsed`, and every extension essential to meaningful rendering in
`extensionsRequired`. Entries take either of two forms:

- A plain string name (any version).
- An object `{ "name", "version"?, "features"? }`, where `version` sets the minimum required version and `features`
  (meaningful in `extensionsRequired` only) lists required extension [features](#dependencies).

```json
"extensionsUsed": [{ "name": "ACME_CHARTS", "version": "1.2" }, { "name": "ACME_THEMES", "version": "1.0" }],
"extensionsRequired": [{ "name": "ACME_THEMES", "version": "1.0" }]
```

Every extension listed in `extensionsRequired` is implicitly included in `extensionsUsed`.

### Dependencies

An extension definition MAY declare versioned dependencies on other extensions in two ways:

- **`requires`:** hard dependency without which the extension cannot run.
- **`enhances`:** optional integration that unlocks named **features** when the other extension is also supported.

Each feature lists the dependencies it needs (all of which MUST appear in the extension's `requires` or `enhances`).
For example, `ACME_THEMES` works standalone and enhances `ACME_CHARTS` with feature `ACME_THEMES.CHARTS`, active only
when `ACME_CHARTS` is supported. Mutual `enhances` relationships are permitted; cycles in `requires` are invalid.

An extension MAY also declare named **extension points** (such as `ACME_CHARTS.TARGET`) where extensions that require
or enhance it can register capabilities while both are active. Runtimes MUST reject contributions to extension points
of extensions that the contributor neither requires nor enhances.

### Resolving a document's extensions

Before building an instance, a runtime resolves declared extensions as follows:

1. **Used closure:** Start with `extensionsUsed` (including `extensionsRequired`) and transitively add all `requires`
   dependencies with their declared minimum versions.
2. **Required closure:** Start with `extensionsRequired` and transitively add `requires` dependencies (never
   propagating through `enhances`).
3. **Supported set:** An extension is supported if the runtime provides a version satisfying the document's minimum
   version *and* all of its `requires` dependencies are supported at their required minimums.
4. **Active features:** A feature of a supported extension is active if all of its declared dependencies are supported
   at their required minimums.
5. **Acceptance or refusal:** If any required extension is unsupported or any feature listed in `extensionsRequired` is
   inactive, the runtime MUST refuse to render the component and report the missing extensions/features to the host.
   Otherwise, it renders the component, applying [fallbacks](#fallbacks) for unsupported optional extensions and
   inactive features.

Fallbacks apply independently at every link of a dependency chain. When a single object carries data for multiple
extensions, the runtime uses the most capable supported extension and ignores the rest as unknown properties.

Runtimes supporting loadable extension plugins initialize them in dependency order (`requires` first, then enhanced
extensions before enhancers so extension points exist before registration; mutually enhancing extensions initialize
both first before exchanging contributions).

### Example

Suppose `ACME_THEMES` enhances `ACME_CHARTS`, and a dashboard uses both:

| Runtime supports | Rendering result |
|---|---|
| Both | Themed charts |
| `ACME_THEMES` only | Themed component without charts (`ACME_THEMES.CHARTS` inactive, chart theme data ignored) |
| `ACME_CHARTS` only | Unthemed charts |
| Neither | Layer `fallback` |

A themed component with no charts lists only `ACME_THEMES`; runtimes without it render the component unthemed.

## Extension modules

An extension MAY ship a portable **extension module** so runtimes without built-in support can load it dynamically. A
module can register new layer kinds, effect types, operations, expression functions, full-component renderers, and
contributions to dependency extension points.

An extension module is an ECMAScript module [[ECMA-262](/spec/references#ecma-262)] whose default export is a
synchronous **registration** function called once with a `registry` object before instantiating components that use the
extension. Registration MUST NOT perform drawing and MUST finish synchronously.

Components point to a module inside their `extensions` payload:

```json
"extensionsUsed": ["ACME_GAUGES"],
"extensions": { "ACME_GAUGES": { "module": "extensions/acme-gauges.js" } }
```

`module` resolves like an [asset](/spec/host#assets). Runtimes with built-in native support for the extension MUST skip
loading `module` and MUST match the module's observable behavior (native implementations are optimizations of the
portable module). Runtimes MUST NOT load extension modules from origins other than the document's origin unless
explicitly permitted by the host.

### The registry

| Method | Purpose |
|---|---|
| `layer(kind, painter)` | Registers a custom layer kind (`layer.kind === kind`) rendered by `painter`. |
| `effect(type, painter)` | Registers a custom shape effect type rendered by `painter`. |
| `operation(name, apply)` | Registers a custom operation `apply(inputs, params)`. |
| `function(name, fn)` | Registers a pure, deterministic expression function callable as `name(...)`. |
| `renderer(name, renderer)` | Registers a whole-component renderer invoked when `widget.renderer === name`. |
| `point(name, schema)` | Declares an extension point owned by this extension. |
| `contribute(point, value)` | Contributes to another extension's extension point. |
| `peer(name)` | Queries the version of another supported extension, or `null` if unavailable. |

All newly registered names MUST belong to the registering extension's namespace ([Names](#names)); `contribute` targets
another extension's point.

A **painter** callback receives `(layerOrEffect, boxSize, deviceScale, context)` with expressions already evaluated,
where `context` is the restricted HTML Canvas 2D subset [[HTML](/spec/references#html) §4.12.5] (drawing only, no pixel
readback, no DOM). Painters MUST clip to their box and render deterministically.

A **renderer** object defines `draw(component, state, box, scale, context)` and an optional
`hit(component, state, point)` returning a [region](/spec/input#regions) name so custom-rendered components still
support hit-testing. A renderer MAY request a GPU context via `registry.context`, but MUST provide a Canvas 2D fallback
for hosts without GPU support.

### What a module may do

Extension modules execute under the same sandbox restrictions as component code ([Interaction](/spec/interaction)): no
network access, no local storage, no timers, and assets loaded solely through the host. Runtimes MUST prevent modules
from overwriting built-in primitives or another extension's registrations. Missing modules fall back via
[Fallbacks](#fallbacks).

## Registered extensions

All registered prefixes, extensions, versions, dependencies, and fallbacks are maintained in the
[extension registry](/spec/registry) (`registry/extensions.json` in `ooidget-spec`). Vendor extensions MAY be
registered without public specifications; nothing in the core spec depends on them, and documents using them declare
them in `extensionsUsed` alongside a [fallback](#fallbacks).

## Fallbacks

To keep documents forward-compatible across runtimes and profiles, a runtime MUST NOT fail on unknown constructs and
MUST handle them as follows:

| Unrecognized construct | Required behavior |
|---|---|
| Unknown property on a known object | Ignore the property. |
| Unknown layer kind | Render the layer's `fallback` in the same box if present, else skip the layer. |
| Unknown operation | Use its precomputed `fallback` if present, else pass through its input unchanged. |
| Unknown effect type | Skip the effect. |
| Unknown expression function | Evaluate the call to `null`. |
| Unrecognized host-drawn layer (`slot`, `primitive`, `paint`) | Render its `fallback` layer if present, else draw nothing. |
| Unknown event handler name | Never invoke it. |
| Unsupported extension in `extensionsUsed` only | Proceed without it. |
| Data requiring an inactive feature | Ignore as an unknown property. |

A `fallback` is a standard layer object rendered in the original layer's box.

## Conformance of extensions

- Extension conformance tests follow the standard [conformance suite](/spec/conformance#tests) formats and live
  alongside the extension's definition.
- Runtimes advertising extension support list them with versions after their profile, e.g.,
  `"Ooidget 0.1 Interactive + ACME_CHARTS 1.2 + ACME_THEMES 1.0"`.
- Generated `extensions` conformance cases cover every registered extension (including proprietary ones), checking that
  runtimes without an extension ignore it when optional and reject documents when required.
- Every conforming runtime MUST pass its profile's conformance suite with no extension modules or plugins loaded.
