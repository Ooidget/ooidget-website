---
title: Extension registry
description: The registered extension prefixes and names - their owners, versions, dependencies and fallbacks.
section: Runtimes
order: 45
---

# Extension registry

The registry lists the prefixes and the [extensions](/spec/extensions) registered so far. It is kept as
`registry/extensions.json` in the specification's repository. The suite's `extensions` cases are written from it.

A registry entry exists so that names do not collide, and so that validators and runtimes know how extensions depend
on each other. An extension's definition is its owner's. Proprietary extensions are registered here with no public
definition: their name, owner, version, dependencies and fallback are enough.

## Registering

- **A prefix.** Open a pull request that adds the prefix, owner, contact and, if it has one, domain to `registry/extensions.json`.
  It is accepted when the prefix is free, and it belongs to its owner from then on.
- **An extension.** Under your own prefix, add its entry. The tool `tools/registry.mjs` checks it:
  - its name and version;
  - that its dependencies are registered;
  - that its features name only dependencies it has;
  - that it has no cycle of requires.

  Registering is recommended for every extension a document may carry outside its owner's own products.
- **Promotion.** An extension becomes `EXT_` with an open definition and conformance cases, and `OOIDGET_` when this
  specification adopts it, after two independent implementations.

## Prefixes

| Prefix | Owner | Kind |
|---|---|---|
| `OOIDGET` | The Ooidget project | Defined by this specification |
| `EXT` | The Ooidget project | Defined openly, by several vendors |
| `ACME` | Ooidget Contributors | Vendor |

## Extensions

| Name | Legacy spelling | Version | Status | Licence | Requires | Enhances | Without it |
|---|---|---|---|---|---|---|---|
| `OOIDGET_APP` | `OOIDGET_app` | 0.1 | draft | open | | | Windows, menus and chrome are left to the host. The component is drawn alone. |
| `OOIDGET_VARIANTS` | `OOIDGET_variants` | 0.1 | draft | open | | | The component's own widget is used at every size class. |
| `OOIDGET_EMBEDDED` | `OOIDGET_embedded` | 0.1 | draft | open | | | The bounds and text sizes for microcontrollers are ignored. Other runtimes draw the component as written. |
| `ACME_SOLID` | | 1.0 | vendor | proprietary | | | Solid parts are not drawn. Each layer draws its fallback, usually an image of the part. |
| `ACME_BAKE` | | 1.0 | vendor | proprietary | | `ACME_SOLID` 1.0 (feature `ACME_BAKE.SOLID`) | The bake is ignored and the component is rendered from its source. Where the source cannot be rendered, its layers' fallbacks are drawn. |
