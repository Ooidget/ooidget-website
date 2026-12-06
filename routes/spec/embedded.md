---
title: Embedded devices
description: The Embedded profile for microcontrollers without an OS or GPU, covering ahead-of-time compiled bundles, document constraints, and low-RAM rendering requirements.
section: Runtimes
order: 44
---

# Embedded devices

Ooidget documents MAY target microcontrollers without a general-purpose operating system—devices with roughly 256 KiB
of RAM, 1 MiB of flash, and a parallel or SPI display with no GPU, such as appliances, instrument clusters, medical
devices, industrial panels, and wearables. This chapter defines the **Embedded** runtime profile and the constraints a
document must satisfy to run under it.

## Compiled bundles

Embedded runtimes do not parse JSON or compile scripts on the device. Instead, a conforming ahead-of-time **compiler**
transforms a [bundle](/spec/document#bundles) into a **compiled bundle** on the host machine:

<ol class="algo">
<li>Resolve all component, style, and design token references, stripping unreachable components.</li>
<li>Validate the bundle against the <a href="#document-constraints">document constraints</a> and report every violation.</li>
<li>Compile all expressions and interactions to bytecode for the target script engine or to native machine code.</li>
<li>Pre-rasterize required fonts at their declared sizes into glyph atlases matching the display's pixel format, and decode images into that format.</li>
<li>Pre-compute static layout so the device only recalculates state-dependent geometry.</li>
<li>Emit a flash-ready binary image alongside a C header naming the exported components.</li>
</ol>

The binary layout of a compiled bundle is implementation-defined, but an Embedded runtime MUST render frames identical
to a [Full](/spec/conformance#profiles) runtime running the original source bundle.

## Document constraints

Documents targeting microcontrollers declare `"profiles": ["embedded"]` and MUST obey these restrictions:

| Area | Constraint |
|---|---|
| Expressions and interactions | Restricted to ECMAScript 5.1 [[ECMA-262](/spec/references#ecma-262)] plus arrow functions, `let`, `const`, and template literals lowered by the compiler. No regular expressions, and no per-frame `JSON` serialization round trips. |
| Computed SVG | `svgExpr` and `pathExpr` MUST NOT be used. Express dynamic visuals through layers controlled by `when`, frames, and opacity. |
| Text | All fonts must be bundled and pre-rasterized by the compiler. Text layers MUST only use sizes listed in `extensions.OOIDGET_EMBEDDED.textSizes`. |
| State | State schemas and `each` array lengths must be statically bounded in `extensions.OOIDGET_EMBEDDED.limits`. |
| Effects | Blurs and shadows must use pre-rendered image assets. Gradients are limited to linear and radial gradients with at most 4 stops. |

## Runtime requirements

An Embedded runtime implements the [Interactive](/spec/conformance#profiles) profile over compiled bundles, and in
addition:

- MUST support scanline or band-by-band rendering when available RAM cannot hold a full framebuffer;
- MUST NOT perform dynamic heap allocation after startup, except from fixed pools sized by the bundle's declared limits;
- MUST enforce an evaluation budget on expressions and interactions just like other profiles;
- MUST support RGB565 output, and SHOULD support RGB888 and 8-bit grayscale output;
- MAY omit accessibility output on devices lacking assistive technology, provided it discloses this in its conformance
  statement.

<p class="note">Note: The planned reference embedded runtime targets an ES5.1-compatible VM running bytecode directly from flash in ~10 KiB of RAM, with no-stdlib flexbox/grid layout and scanline software rendering.</p>
