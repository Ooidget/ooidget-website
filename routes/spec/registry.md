---
title: Extension registry
description: Registered extension prefixes and extension names, including owners, versions, dependencies, and fallback behavior.
section: Runtimes
order: 45
---

# Extension registry

The extension registry tracks all registered prefixes and [extensions](/spec/extensions) in `registry/extensions.json`
in the specification repository, from which the conformance suite's `extensions` cases are generated.

Registration prevents naming collisions and declares dependency graphs for validators and runtimes. Extension owners
retain full control over their specifications—proprietary extensions only need to register their name, owner, version,
dependencies, and fallback behavior.

## Registering

- **Prefixes:** Open a pull request adding your prefix, owner name, contact, and optional domain to
  `registry/extensions.json`. Available prefixes are assigned first-come, first-served.
- **Extensions:** Add your extension entry under your prefix and validate it with `node tools/registry.mjs`, which
  verifies:
  - valid name format and version;
  - all referenced dependencies are registered;
  - every feature lists only dependencies declared in `requires` or `enhances`;
  - no cycles exist in `requires`.

  Registration is recommended for any extension expected to appear in documents shared outside a single product.
- **Promotion:** Open multi-vendor extensions with conformance cases use the `EXT_` prefix and may be adopted into
  `OOIDGET_` after two independent implementations exist.

## Prefixes

| Prefix | Owner | Scope |
|---|---|---|
| `OOIDGET` | Ooidget project | Official specification extensions |
| `EXT` | Ooidget project | Open multi-vendor extensions |

## Extensions

| Name | Legacy spelling | Version | Status | License | Requires | Enhances | Fallback without support |
|---|---|---|---|---|---|---|---|
| `OOIDGET_APP` | `OOIDGET_app` | 0.1 | draft | open | | | Windows, menus, and app chrome are handled by the host; the component renders standalone. |
| `OOIDGET_VARIANTS` | `OOIDGET_variants` | 0.1 | draft | open | | | The base widget renders across all size classes. |
| `OOIDGET_EMBEDDED` | `OOIDGET_embedded` | 0.1 | draft | open | | | Microcontroller limits and pre-rasterized text sizes are ignored; standard runtimes render normally. |
