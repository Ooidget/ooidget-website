---
title: Extensions and fallbacks
description: How anyone extends the format - names, versions, dependencies between extensions and their features - and what a runtime does with what it does not understand.
section: Runtimes
order: 42
---

# Extensions and fallbacks

## Extensions

An **extension** adds members, layer kinds, operations, effect types, expression functions, events or renderers.
Anyone MAY define one. An extension is defined by its owner, and the definition need not be public. It is named in the
public [registry](/spec/registry).

### Names

An extension is named `PREFIX_NAME`:

- `PREFIX` is 2 to 16 uppercase ASCII letters and digits, beginning with a letter.
- `NAME` is uppercase ASCII letters, digits and `_`, beginning with a letter.

The suffixes of the names an extension adds are written the same way (`ACME_GAUGES.NEEDLE`).

**Legacy spellings.** Some extensions were first named with a lowercase `NAME` (`OOIDGET_variants`), and the
[registry](/spec/registry) lists those spellings with each extension.

- A runtime MUST accept a legacy spelling wherever the name appears, as the same extension: in `extensionsUsed`, in
  `extensionsRequired`, and as a key of `extensions`.
- A tool that writes the document MUST write the current spelling.
- If a document carries data under both spellings, the current one's data is used.
- New names MUST NOT be lowercase.

There are three kinds of prefix:

| Prefix | Extensions |
|---|---|
| `OOIDGET` | Defined by this specification, openly, with conformance cases in its suite |
| `EXT` | Defined openly and implemented by more than one vendor. A candidate for `OOIDGET`. |
| A vendor's prefix | Its owner's, registered in the [registry](/spec/registry). The owner names and defines every extension under it. |

Every name an extension adds is the extension's name, or the extension's name followed by `.` and a suffix:

- a layer kind;
- an operation;
- an effect type;
- an expression function;
- an event;
- a renderer;
- a feature (see [dependencies](#dependencies)).

For example, `ACME_GAUGES` adds the layer kind `ACME_GAUGES.NEEDLE`.

Extension data is stored in `extensions.PREFIX_NAME` on the component, or on the object it extends.

### Versions

An extension has a version `MAJOR.MINOR`:

- A new minor version only adds to the extension.
- A new major version MAY change what an earlier version means.

A version `p` **satisfies** a minimum `m` when the two have the same major version and the minor version of `p` is at
least that of `m`.

### Declaring extensions

A component file lists every extension it uses in `extensionsUsed`. It lists in `extensionsRequired` the extensions
without which it cannot be rendered meaningfully.

Each entry is one of:

- a name, which means any version;
- an object `{ "name", "version"?, "features"? }`:
  - `version` is the minimum version the file needs;
  - `features` lists the extension's [features](#dependencies) the file needs, and is meaningful in
    `extensionsRequired` only.

```json
"extensionsUsed": [{ "name": "ACME_SOLID", "version": "1.2" }, { "name": "ACME_BAKE", "version": "1.0" }],
"extensionsRequired": [{ "name": "ACME_BAKE", "version": "1.0" }]
```

An extension listed in `extensionsRequired` is used, whether or not it is listed in `extensionsUsed`.

### Dependencies

An extension's definition MAY name other extensions it depends on, each with a minimum version, in two ways:

- **requires**: it cannot work without the other extension.
- **enhances**: it works alone, and gains **features** when the other extension is present.

Each feature is named and lists the dependencies it needs. Each of those MUST be one the extension requires or
enhances. For example, `ACME_BAKE` pre-renders any component, and enhances `ACME_SOLID`. Its feature
`ACME_BAKE.SOLID` bakes solid parts, and is active only where `ACME_SOLID` is supported.

Two extensions MAY enhance each other. A cycle of requires is invalid.

An extension's definition MAY open **extension points** of its own. These are named places, such as
`ACME_SOLID.TARGET`, where an extension that requires or enhances it may register what it adds. One extension adds
capabilities to another only through the other's extension points, and only while both are supported. An extension
point's owner defines what is registered there. A runtime MUST NOT let an extension register into the points of one it
neither requires nor enhances.

### Resolving a document's extensions

A runtime resolves a document's extensions as follows, before it builds an instance:

1. **Used.** Take the extensions the document uses. Add each one's requirements, with the minimums its definition
   gives them, and the requirements of those, until no more are added.
2. **Required.** Take the extensions the document requires, and add their requirements in the same way. Requirements
   propagate through *requires* only. An extension that is required does not make the extensions it enhances
   required.
3. **Supported.** An extension is supported when both of these hold:
   - the runtime provides it at a version that satisfies the document's minimum;
   - every extension it requires is supported at the minimum its definition gives.
4. **Features.** A feature of a supported extension is active when every dependency the feature lists is supported,
   at the minimum the extension's definition gives it.
5. **Refusal.** If an extension that is required is not supported, the runtime MUST NOT render the component, and
   reports this to the host. The same applies if a feature listed in `extensionsRequired` is not active. Otherwise it
   renders the component. Each unsupported extension falls back as the [fallbacks](#fallbacks) say, and so does data
   that needs an inactive feature.

Fallbacks apply at each link of a chain of dependencies, independently. When one object carries data for several
extensions, a runtime uses the data of the most capable extension it supports, and treats the rest as unknown members.

A runtime that has extension modules or plugins initialises extensions in dependency order: what an extension
requires comes first. Of two extensions where one enhances the other, the enhanced one comes first, so its extension
points exist when the other registers into them. If two extensions enhance each other, each registers into the other's
points only after both have initialised.

### Example

`ACME_BAKE` enhances `ACME_SOLID`. A knob is made of solid parts and baked at 64 angles, so its file uses both:

| The runtime supports | It shows |
|---|---|
| both | the baked frames. It MAY instead render the parts live, and an authoring tool can bake them again. |
| `ACME_BAKE` only | the baked frames. `ACME_BAKE.SOLID` is inactive, so the parts cannot be baked again, and their solid data is ignored. |
| `ACME_SOLID` only | the parts, rendered live. The bake is ignored. |
| neither | the layer's `fallback` |

A component drawn only with layers, which is baked, uses `ACME_BAKE` alone. A runtime without it draws the layers.

## Extension modules

An extension MAY come with an **extension module**: the program that implements it. A runtime that has never seen the
extension can then support it by loading the module. A module adds what a component's own [painters](/spec/host#painters)
add, and does so once for every component that uses the extension:

- new layer kinds;
- new effect types;
- new operations;
- new expression functions;
- renderers for whole components;
- contributions to the extension points of the extensions it requires or enhances.

A module is an ECMAScript module [[ECMA-262](/spec/references#ecma-262)] whose default export is a function, its
**registration**. A runtime that loads a module calls the registration once, with a **registry** object, before it
builds any instance that uses the extension. The registration MUST NOT draw, and MUST return before the runtime
continues.

The document names the module in the extension's data on the component:

```json
"extensionsUsed": ["ACME_GAUGES"],
"extensions": { "ACME_GAUGES": { "module": "extensions/acme-gauges.js" } }
```

`module` is a URL, resolved as an [asset](/spec/host#assets) is. A runtime MAY provide an extension natively instead of
loading its module, and then MUST NOT load the module. Either way it MUST produce the same result: the module is the
extension's definition, and a native implementation is an optimisation of it.

A runtime MUST NOT load a module from an origin other than the document's, unless its host allows that origin.

### The registry

| Method | Registers |
|---|---|
| `layer(kind, painter)` | A layer kind: layers whose `kind` member is `kind` are drawn by `painter` |
| `effect(type, painter)` | An effect type, painted by `painter` over the shape it is listed on |
| `operation(name, apply)` | An operation: `apply(inputs, params)` returns its result, as the extension's definition says |
| `function(name, fn)` | An expression function, called as `name(...)` in expressions. It MUST be pure: the same arguments give the same value. |
| `renderer(name, renderer)` | A renderer for whole components: a component whose `renderer` member is `name` is drawn by it instead of by its layers |
| `point(name, schema)` | An extension point of its own |
| `contribute(point, value)` | A contribution to another extension's point |
| `peer(name)` | The version of another extension the runtime supports, or `null` |

Each name MUST be the extension's own (see [Names](#names)). `contribute` names another extension's point instead.

A **painter** is a function called with:

- the layer (or effect) as written, after its [expressions](/spec/expressions) are evaluated;
- the size of its box in design units;
- the device scale;
- a drawing context.

The context is the HTML Canvas 2D context [[HTML](/spec/references#html) §4.12.5], restricted as a component's
painters are: drawing only, no image data readback, no DOM. A painter MUST draw only inside its box, and the same
inputs MUST draw the same pixels.

A **renderer** is an object with two functions:

- `draw(component, state, box, scale, context)` draws the whole component into `context`, as a painter does.
- `hit(component, state, point)`, which is optional, returns the region at a point ([Input](/spec/input#regions)).
  With it, a component the renderer draws still takes input as one drawn by layers does.

A renderer MAY ask the host for a GPU context instead of the Canvas 2D one through `registry.context`, when the host
provides one. A renderer that does MUST also draw through Canvas 2D, for hosts that do not.

### What a module may do

A module runs with what a component's code runs with ([Interaction](/spec/interaction)) and nothing more:

- no network;
- no storage;
- no timers of its own;
- its assets are fetched through the host.

A runtime MUST NOT let a module change another extension's registrations, nor the built-in layer kinds, operations,
effect types and functions.

A layer kind or renderer that the runtime has no module for falls back as an unknown one does ([Fallbacks](#fallbacks)).

## Registered extensions

The registered prefixes and extensions, with their versions, dependencies and fallbacks, are listed in one place: the
[extension registry](/spec/registry) (`registry/extensions.json` in the specification's repository). Vendor
extensions such as `ACME_SOLID` and `ACME_BAKE` are registered there with no public definition; nothing in
this specification depends on them, and a document that uses one names it in `extensionsUsed` and carries a
[fallback](#fallbacks) for runtimes without it.

## Fallbacks

To keep documents usable across runtimes of different ages and profiles, a runtime MUST treat what it does not
understand as follows, and MUST NOT fail:

| It does not understand | It MUST |
|---|---|
| a member of a known object | ignore the member |
| a layer kind | skip the layer, or draw its `fallback` layer if it has one |
| an operation | skip the operation, and use its input as its result. If the operation has a `fallback` (a result computed ahead of time), use that. |
| an effect type | skip the effect |
| an expression function | evaluate the call to `null` |
| a host-drawn name (slot, primitive, painter) the host does not know | draw the layer's `fallback`, or nothing if there is none |
| an event handler name | never call it |
| an extension in `extensionsUsed` only | proceed without it |
| data that needs a feature that is not active | treat it as an unknown member |

A layer's `fallback` is a layer that is drawn in its place, with its box.

## Conformance of extensions

- An extension's conformance cases use the suite's formats ([Conformance](/spec/conformance#tests)), and are kept with
  its definition.
- A runtime that supports extensions states them with their versions, after its profile, for example
  "Ooidget 0.1 Interactive + ACME_SOLID 1.2 + ACME_BAKE 1.0".
- The suite's `extensions` cases test the resolution above. They are written from the registry, so they cover every
  registered extension, including those whose definition is not public: a runtime without the extension proceeds
  without it when it is only used, and refuses the document when it is required.
- A runtime MUST pass the suite for its profile with no extension modules or plugins at all.
