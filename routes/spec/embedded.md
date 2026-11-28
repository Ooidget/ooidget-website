---
title: Embedded devices
description: The Embedded profile, which sets what a document and a runtime must observe to run on microcontrollers with no operating system, a few hundred kilobytes of RAM and a display without a GPU.
section: Runtimes
order: 44
---

# Embedded devices

Ooidget documents MAY target microcontrollers. These are devices with no general-purpose operating system, from about
256 KiB of RAM and 1 MiB of flash, with a display driven over a parallel or SPI bus and no GPU. Typical devices are
appliances, instrument clusters, medical devices, industrial panels and wearables. This section defines the
**Embedded** profile for runtimes and the constraints a document meets to run under it.

## Compiled bundles

An embedded runtime does not read JSON or compile source at run time. Instead, a conforming **compiler** turns a
[bundle](/spec/document#bundles) into a **compiled bundle** ahead of time, on the developer's machine, by running
these steps:

<ol class="algo">
<li>Resolve every component, style and token reference, and drop what no shown component reaches.</li>
<li>Check the bundle against the <a href="#document-constraints">document constraints</a>, reporting every violation.</li>
<li>Compile every expression and interaction to bytecode for the profile's script engine, or to native code.</li>
<li>Rasterise every font the bundle uses, at the sizes it uses, to glyph atlases in the target's pixel format, and decode images to that format.</li>
<li>Lay out what does not depend on state, so that the runtime computes only what can change.</li>
<li>Emit a binary image to be placed in flash, and a C header that names its components.</li>
</ol>

The format of a compiled bundle is specific to a compiler and a runtime, and is not specified here. A runtime MUST
produce the same frames from it as a [Full](/spec/conformance#profiles) runtime produces from the source bundle.

## Document constraints

A document that targets the Embedded profile declares `"profiles": ["embedded"]` and MUST meet these constraints:

| Area | Constraint |
|---|---|
| Expressions and interactions | Only the features of ECMAScript 5.1 [[ECMA-262](/spec/references#ecma-262)] are used, plus arrow functions, `let`, `const` and template literals, which a compiler lowers. Regular expressions are not used, and a frame makes no `JSON` round trips. |
| Computed SVG | `svgExpr` and `pathExpr` MUST NOT be used. Drawings that change are layers whose `when`, frames and opacity change. |
| Text | Fonts are named in the bundle and rasterised by the compiler. Text MUST NOT use a size that is not listed in `extensions.OOIDGET_EMBEDDED.textSizes`. |
| State | The state's members and the lengths of arrays used with `each` are bounded. A document declares the bounds in `extensions.OOIDGET_EMBEDDED.limits`. |
| Effects | Blur and shadows are drawn from pre-rendered images. Gradients are limited to linear and radial gradients with up to four stops. |

## Runtime requirements

An Embedded runtime implements the [Interactive](/spec/conformance#profiles) profile over compiled bundles. In
addition, it:

- MUST render without a full-frame buffer, one line or band at a time, when the device has too little RAM for one;
- MUST NOT allocate memory after start-up, except from pools sized by the bundle's declared limits;
- MUST run expressions and interactions under a time budget, as other profiles do;
- MUST support RGB565 output, and SHOULD support RGB888 and 8-bit greyscale output;
- MAY omit accessibility output on devices with no assistive technology, and if it does, says so in its conformance statement.

<p class="note">Note: The reference embedded runtime is planned to run scripts as ECMAScript close to 5.1 in about 10 kB of RAM, with bytecode stored in flash. It is also planned to lay out by CSS flexbox and grid without a standard library, and to render line by line in software.</p>
