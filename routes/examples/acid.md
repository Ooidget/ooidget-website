---
title: The Ooidget Acid test, the source
description: The project folder of the the ooidget acid test example: each component as JSON, each shared interaction as JavaScript.
---

<div class="doc mx-auto max-w-[900px] px-4 pt-12 pb-24 sm:px-6">

# The Ooidget Acid test

The example's project folder, file by file: components as `name.json`, shared interactions as `name.behaviour.js`. [Run it](/demo/acid.html).

## acid.json

```json
{
 "spec": "0.1",
 "about": "The Ooidget Acid test: the score of the language tests, their tiles, and picture checks where red shows only when a runtime is wrong.",
 "widget": {
  "size": [
   560,
   520
  ],
  "role": "img",
  "label": "`Ooidget Acid: ${s.title}`",
  "state": {
   "lit": true,
   "zero": 0,
   "title": "Acid"
  },
  "layers": [
   {
    "shape": "rect",
    "radius": 14,
    "effects": [
     {
      "type": "fill",
      "color": "#121519"
     },
     {
      "type": "stroke",
      "width": 1,
      "color": "#ffffff",
      "opacity": 0.08
     }
    ]
   },
   {
    "text": "'Ooidget Acid'",
    "box": [
     24,
     18,
     260,
     30
    ],
    "size": 22,
    "weight": 700,
    "color": "#e9eef3"
   },
   {
    "text": {
     "fn": "score"
    },
    "box": [
     376,
     18,
     160,
     30
    ],
    "size": 22,
    "weight": 700,
    "color": "#2fb36b",
    "align": "right"
   },
   {
    "text": "'Language tests'",
    "box": [
     24,
     52,
     240,
     16
    ],
    "size": 11,
    "color": "#8a96a3"
   },
   {
    "svgExpr": {
     "fn": "grid"
    },
    "box": [
     24,
     76,
     220,
     176
    ]
   },
   {
    "text": "'Rendering checks'",
    "box": [
     292,
     52,
     240,
     16
    ],
    "size": 11,
    "color": "#8a96a3"
   },
   {
    "shape": "rect",
    "box": [
     293,
     77,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 1: under"
   },
   {
    "shape": "rect",
    "frame": {
     "l": 292,
     "t": 76,
     "r": 224,
     "b": 400
    },
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 1: frame, four edges"
   },
   {
    "shape": "rect",
    "box": [
     349,
     77,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 2: under"
   },
   {
    "shape": "rect",
    "frame": {
     "l": 348,
     "t": 76,
     "w": 44,
     "h": 44
    },
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 2: frame, left top width height"
   },
   {
    "shape": "rect",
    "box": [
     405,
     77,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 3: under"
   },
   {
    "shape": "rect",
    "frame": {
     "r": 112,
     "b": 400,
     "w": 44,
     "h": 44
    },
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 3: frame, right bottom"
   },
   {
    "shape": "rect",
    "box": [
     461,
     77,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 4: under"
   },
   {
    "shape": "rect",
    "box": [
     460,
     76,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 4: a box"
   },
   {
    "shape": "rect",
    "box": [
     293,
     141,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 5: under"
   },
   {
    "shape": "rect",
    "boxExpr": "[292, 140, 44, 44]",
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 5: a computed box"
   },
   {
    "shape": "rect",
    "box": [
     349,
     141,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 6: under"
   },
   {
    "style": "ok",
    "box": [
     348,
     140,
     44,
     44
    ],
    "name": "check 6: a style"
   },
   {
    "shape": "rect",
    "box": [
     405,
     141,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 7: under"
   },
   {
    "shape": "rect",
    "box": [
     404,
     140,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 7: when false hides"
   },
   {
    "shape": "rect",
    "box": [
     404,
     140,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "when": "1 > 2",
    "name": "check 7: when false hides"
   },
   {
    "shape": "rect",
    "box": [
     461,
     141,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 8: under"
   },
   {
    "shape": "rect",
    "box": [
     460,
     140,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 8: opacity from state"
   },
   {
    "shape": "rect",
    "box": [
     460,
     140,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "opacityExpr": "s.zero",
    "name": "check 8: opacity from state"
   },
   {
    "shape": "rect",
    "box": [
     293,
     205,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 9: under"
   },
   {
    "shape": "rect",
    "box": [
     292,
     204,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "when": {
     "fn": "yes"
    },
    "name": "check 9: a function by name"
   },
   {
    "shape": "rect",
    "box": [
     349,
     205,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 10: under"
   },
   {
    "shape": "rect",
    "box": [
     348,
     204,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "when": "let a = 2\nlet b = 3\na * b === 6",
    "name": "check 10: a block"
   },
   {
    "shape": "rect",
    "box": [
     405,
     205,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 11: under"
   },
   {
    "svg": "<rect width=\"44\" height=\"44\" fill=\"#2fb36b\"/>",
    "box": [
     404,
     204,
     44,
     44
    ],
    "name": "check 11: an SVG fragment in its box"
   },
   {
    "shape": "rect",
    "box": [
     461,
     205,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 12: under"
   },
   {
    "hologram": "unknown",
    "box": [
     460,
     204,
     44,
     44
    ],
    "fallback": {
     "shape": "rect",
     "effects": [
      {
       "type": "fill",
       "color": "#2fb36b"
      }
     ]
    },
    "name": "check 12: a fallback layer"
   },
   {
    "shape": "rect",
    "box": [
     293,
     269,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 13: under"
   },
   {
    "shape": "rect",
    "box": [
     349,
     269,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 14: under"
   },
   {
    "shape": "rect",
    "box": [
     405,
     269,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 15: under"
   },
   {
    "use": "dot",
    "box": [
     404,
     268,
     44,
     44
    ],
    "name": "check 15: a use layer, scaled"
   },
   {
    "shape": "rect",
    "box": [
     461,
     269,
     20,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 16: under"
   },
   {
    "shape": "rect",
    "box": [
     483,
     269,
     20,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 16: under"
   },
   {
    "shape": "rect",
    "box": [
     293,
     333,
     20,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 17: under"
   },
   {
    "shape": "rect",
    "box": [
     315,
     333,
     20,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 17: under"
   },
   {
    "shape": "rect",
    "box": [
     349,
     333,
     42,
     20
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 18: under"
   },
   {
    "shape": "rect",
    "box": [
     349,
     355,
     42,
     20
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 18: under"
   },
   {
    "shape": "rect",
    "box": [
     405,
     333,
     20,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 19: under"
   },
   {
    "shape": "rect",
    "box": [
     427,
     333,
     20,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 19: under"
   },
   {
    "shape": "rect",
    "box": [
     461,
     333,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 20: under"
   },
   {
    "shape": "rect",
    "box": [
     293,
     397,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 21: under"
   },
   {
    "shape": "rect",
    "box": [
     292,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 21: no eval"
   },
   {
    "shape": "rect",
    "box": [
     292,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "when": "(() => { try { eval('1'); return true } catch (e) { return false } })()",
    "name": "check 21: no eval"
   },
   {
    "shape": "rect",
    "box": [
     349,
     397,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 22: under"
   },
   {
    "shape": "rect",
    "box": [
     348,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 22: no Function"
   },
   {
    "shape": "rect",
    "box": [
     348,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "when": "(() => { try { (() => {}).constructor('return 1')(); return true } catch (e) { return false } })()",
    "name": "check 22: no Function"
   },
   {
    "shape": "rect",
    "box": [
     405,
     397,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 23: under"
   },
   {
    "shape": "rect",
    "box": [
     404,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 23: no randomness"
   },
   {
    "shape": "rect",
    "box": [
     404,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "when": "typeof Math.random !== 'undefined'",
    "name": "check 23: no randomness"
   },
   {
    "shape": "rect",
    "box": [
     461,
     397,
     42,
     42
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "name": "check 24: under"
   },
   {
    "shape": "rect",
    "box": [
     460,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "name": "check 24: no clock"
   },
   {
    "shape": "rect",
    "box": [
     460,
     396,
     44,
     44
    ],
    "effects": [
     {
      "type": "fill",
      "color": "#e5484d"
     }
    ],
    "when": "typeof Date.now !== 'undefined'",
    "name": "check 24: no clock"
   },
   {
    "text": "'1'",
    "box": [
     292,
     122,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'2'",
    "box": [
     348,
     122,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'3'",
    "box": [
     404,
     122,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'4'",
    "box": [
     460,
     122,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'5'",
    "box": [
     292,
     186,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'6'",
    "box": [
     348,
     186,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'7'",
    "box": [
     404,
     186,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'8'",
    "box": [
     460,
     186,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'9'",
    "box": [
     292,
     250,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'10'",
    "box": [
     348,
     250,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'11'",
    "box": [
     404,
     250,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'12'",
    "box": [
     460,
     250,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'13'",
    "box": [
     292,
     314,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'14'",
    "box": [
     348,
     314,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'15'",
    "box": [
     404,
     314,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'16'",
    "box": [
     460,
     314,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'17'",
    "box": [
     292,
     378,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'18'",
    "box": [
     348,
     378,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'19'",
    "box": [
     404,
     378,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'20'",
    "box": [
     460,
     378,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'21'",
    "box": [
     292,
     442,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'22'",
    "box": [
     348,
     442,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'23'",
    "box": [
     404,
     442,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": "'24'",
    "box": [
     460,
     442,
     44,
     12
    ],
    "size": 9,
    "color": "#8a96a3",
    "align": "center"
   },
   {
    "text": {
     "fn": "failing"
    },
    "box": [
     24,
     480,
     512,
     20
    ],
    "size": 10,
    "color": "#e5484d"
   }
  ],
  "children": [
   {
    "use": "tile",
    "x": 292,
    "y": 268
   },
   {
    "use": "tile",
    "frame": {
     "l": 348,
     "t": 268,
     "w": 44,
     "h": 44
    }
   },
   {
    "use": "row2",
    "x": 460,
    "y": 268
   },
   {
    "use": "grow2",
    "x": 292,
    "y": 332
   },
   {
    "use": "col2",
    "x": 348,
    "y": 332
   },
   {
    "use": "each2",
    "x": 404,
    "y": 332
   },
   {
    "use": "lamp",
    "bind": {
     "on": "lit"
    },
    "x": 460,
    "y": 332
   }
  ]
 }
}
```

## acid.js

```js
/**
 * The Ooidget Acid test's code: tests of the language a runtime gives code modules (each a function returning
 * true when the runtime behaves as ECMAScript says), the score they make, and the grid of tiles that shows them.
 */

const T = [
  // values and operators
  ["numbers add", () => 0.1 + 0.2 !== 0.3 && Math.abs(0.1 + 0.2 - 0.3) < 1e-15],
  ["integer division is not", () => 7 / 2 === 3.5],
  ["remainder keeps the dividend's sign", () => -7 % 3 === -1],
  ["exponent", () => 2 ** 10 === 1024],
  ["exponent is right-associative", () => 2 ** 3 ** 2 === 512],
  ["NaN is not equal to itself", () => NaN !== NaN && Number.isNaN(NaN)],
  ["plus concatenates with a string", () => 1 + "2" === "12" && "3" * "4" === 12],
  ["loose equality", () => null == undefined && 0 == "" && !(null == 0)],
  ["typeof", () => typeof null === "object" && typeof undefined === "undefined" && typeof (() => 0) === "function"],
  ["nullish coalescing", () => (0 ?? 5) === 0 && (null ?? 5) === 5],
  ["optional chaining", () => ({ a: null }).a?.b === undefined],
  ["logical assignment", () => { let a = null; a ??= 3; let b = 1; b ||= 9; let c = 1; c &&= 4; return a === 3 && b === 1 && c === 4; }],
  ["bigint", () => 2n ** 64n === 18446744073709551616n],
  ["numeric separators", () => 1_000_000 === 1e6],
  ["Infinity", () => 1 / 0 === Infinity && -1 / 0 === -Infinity],
  ["negative zero", () => Object.is(-0, -0) && !Object.is(-0, 0) && 1 / -0 === -Infinity],
  // numbers as text
  ["toFixed", () => (1.005).toFixed(2) === "1.00" && (2.5).toFixed(0) === "3"],
  ["toString in a base", () => (255).toString(16) === "ff" && (5).toString(2) === "101"],
  ["shortest round trip", () => String(0.1 + 0.2) === "0.30000000000000004"],
  ["parseFloat and Number", () => parseFloat("3.5px") === 3.5 && Number.isNaN(Number("3.5px"))],
  ["toPrecision", () => (123.456).toPrecision(4) === "123.5"],
  ["large numbers in exponent form", () => String(1e21) === "1e+21" && String(1e20) === "100000000000000000000"],
  // Math
  ["Math.round rounds halves up", () => Math.round(2.5) === 3 && Math.round(-2.5) === -2],
  ["Math.trunc and sign", () => Math.trunc(-4.7) === -4 && Math.sign(-3) === -1],
  ["Math.hypot", () => Math.hypot(3, 4) === 5],
  ["Math.atan2 quadrants", () => Math.atan2(1, -1) > 2 && Math.atan2(-1, -1) < -2],
  ["Math.clz32 and fround", () => Math.clz32(1) === 31 && Math.fround(5.5) === 5.5],
  ["Math.min of nothing", () => Math.min() === Infinity && Math.max() === -Infinity],
  // strings
  ["template literals", () => `${1 + 1} and ${"a".toUpperCase()}` === "2 and A"],
  ["padStart and padEnd", () => "7".padStart(3, "0") === "007" && "ab".padEnd(4, ".") === "ab.."],
  ["includes, startsWith, endsWith", () => "ooidget".includes("idg") && "ooidget".startsWith("oo") && "ooidget".endsWith("get")],
  ["slice with negatives", () => "abcdef".slice(-3, -1) === "de"],
  ["split and join", () => "a,b,,c".split(",").join("|") === "a|b||c"],
  ["replaceAll", () => "a-b-c".replaceAll("-", "+") === "a+b+c"],
  ["at", () => "abc".at(-1) === "c" && [1, 2, 3].at(-2) === 2],
  ["trim", () => "  x  ".trim() === "x" && "  x".trimEnd() === "  x"],
  ["Unicode: length counts UTF-16 units", () => "😀".length === 2 && [..."😀"].length === 1],
  ["localeCompare of plain letters", () => "a".localeCompare("b") < 0],
  ["regular expressions", () => /(\d+)-(\d+)/.exec("10-20").slice(1).join(",") === "10,20"],
  ["regular expression flags", () => "AbA".replace(/a/gi, "x") === "xbx"],
  ["named groups", () => "2026-10".match(/(?<y>\d+)-(?<m>\d+)/).groups.m === "10"],
  // arrays
  ["map, filter, reduce", () => [1, 2, 3, 4].map((x) => x * 2).filter((x) => x > 2).reduce((a, b) => a + b, 0) === 18],
  ["find and findIndex", () => [5, 8, 12].find((x) => x > 6) === 8 && [5, 8, 12].findIndex((x) => x > 6) === 1],
  ["findLast", () => [1, 2, 3, 4].findLast((x) => x % 2) === 3],
  ["some and every", () => [1, 2].some((x) => x > 1) && [1, 2].every((x) => x > 0)],
  ["includes and indexOf", () => [1, NaN].includes(NaN) && [1, NaN].indexOf(NaN) === -1],
  ["sort numbers with a comparator", () => [10, 9, 1].sort((a, b) => a - b).join() === "1,9,10"],
  ["sort is stable", () => [{ k: 1, v: "a" }, { k: 0, v: "b" }, { k: 1, v: "c" }].sort((a, b) => a.k - b.k).map((x) => x.v).join("") === "bac"],
  ["flat and flatMap", () => [[1, [2]], 3].flat(2).join() === "1,2,3" && [1, 2].flatMap((x) => [x, x]).length === 4],
  ["Array.from with a map", () => Array.from({ length: 3 }, (_, i) => i * i).join() === "0,1,4"],
  ["spread and destructuring", () => { const [a, ...rest] = [1, 2, 3]; return a === 1 && rest.length === 2 && [...rest, 4].join() === "2,3,4"; }],
  ["toSorted leaves the original", () => { const a = [3, 1, 2]; const b = a.toSorted(); return a.join() === "3,1,2" && b.join() === "1,2,3"; }],
  ["fill and keys", () => new Array(3).fill(7).join() === "7,7,7" && [...[9, 9].keys()].join() === "0,1"],
  // objects
  ["object spread and rest", () => { const { a, ...o } = { a: 1, b: 2, c: 3 }; return a === 1 && Object.keys({ ...o, d: 4 }).join() === "b,c,d"; }],
  ["computed and shorthand members", () => { const k = "x", v = 2; const o = { [k + "1"]: v, v }; return o.x1 === 2 && o.v === 2; }],
  ["key order: integers first", () => Object.keys({ b: 1, 2: 1, a: 1, 1: 1 }).join() === "1,2,b,a"],
  ["Object.entries and fromEntries", () => Object.fromEntries(Object.entries({ a: 1, b: 2 }).map(([k, v]) => [k, v * 10])).b === 20],
  ["Object.freeze", () => { "use strict"; const o = Object.freeze({ a: 1 }); try { o.a = 2; } catch (e) { return o.a === 1; } return false; }],
  ["getters", () => ({ get twice() { return 2 * 21; } }).twice === 42],
  ["JSON round trip", () => JSON.stringify(JSON.parse('{"a":[1,{"b":null}]}')) === '{"a":[1,{"b":null}]}'],
  ["JSON drops undefined and functions", () => JSON.stringify({ a: undefined, f() {}, b: 1 }) === '{"b":1}'],
  ["structuredClone", () => typeof structuredClone === "undefined" || structuredClone({ a: [1] }).a[0] === 1],
  // functions and scope
  ["closures", () => { const make = () => { let n = 0; return () => ++n; }; const f = make(); f(); return f() === 2; }],
  ["default parameters", () => ((a, b = a * 2) => a + b)(3) === 9],
  ["rest parameters", () => ((...xs) => xs.length)(1, 2, 3) === 3],
  ["let in loops makes a binding per turn", () => { const fs = []; for (let i = 0; i < 3; i++) fs.push(() => i); return fs.map((f) => f()).join() === "0,1,2"; }],
  ["const cannot be assigned", () => { try { const c = 1; c = 2; } catch (e) { return e instanceof TypeError; } return false; }],
  ["labelled break", () => { let n = 0; outer: for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (j === 1) continue outer; if (i === 2) break outer; n++; } return n === 2; }],
  ["switch falls through", () => { let o = ""; switch (1) { case 1: o += "a"; case 2: o += "b"; break; case 3: o += "c"; } return o === "ab"; }],
  ["try, catch, finally", () => { let o = ""; try { throw new Error("x"); } catch (e) { o += e.message; } finally { o += "!"; } return o === "x!"; }],
  ["generators", () => { function* g() { yield 1; yield 2; } return [...g()].join() === "1,2"; }],
  ["classes and inheritance", () => { class A { v() { return 1; } } class B extends A { v() { return super.v() + 1; } } return new B().v() === 2; }],
  ["private class fields", () => { class C { #n = 5; get n() { return this.#n; } } return new C().n === 5; }],
  ["Symbol keys stay out of JSON", () => { const s = Symbol("k"); return JSON.stringify({ [s]: 1, a: 2 }) === '{"a":2}'; }],
  ["iterators: Map and Set", () => { const m = new Map([["a", 1]]); m.set("b", 2); return [...m.keys()].join() === "a,b" && new Set([1, 1, 2]).size === 2; }],
  ["WeakMap", () => { const w = new WeakMap(); const k = {}; w.set(k, 1); return w.get(k) === 1; }],
  ["Proxy", () => new Proxy({}, { get: (t, k) => k + "!" }).hi === "hi!"],
  ["Date from a fixed time", () => new Date(Date.UTC(2026, 9, 27)).toISOString() === "2026-10-27T00:00:00.000Z"],
  ["typed arrays", () => new Uint8Array([255, 256, 257]).join() === "255,0,1"],
];

/** Every test's result, by its number. */
export const results = () => T.map(([, t]) => { try { return t() === true; } catch (e) { return false; } });

/** The score, as a line of text: passed, of how many. */
export function score() {
  const r = results();
  return `${r.filter(Boolean).length} / ${r.length}`;
}

/** The tiles: one per test, green when it passed, red when it did not, 8 to a row. */
export function grid() {
  const r = results();
  let o = "";
  r.forEach((ok, i) => {
    const x = (i % 10) * 22, y = Math.floor(i / 10) * 22;
    o += `<rect x="${x}" y="${y}" width="18" height="18" rx="3" fill="${ok ? "#2fb36b" : "#e5484d"}"/>`;
  });
  return o;
}

/** The names of the tests that did not pass, for the page to list. */
export const failing = () => results().map((ok, i) => (ok ? null : T[i][0])).filter(Boolean).join(", ");

/** Values the picture's checks read by name. */
export const yes = () => true;
export const half = (s, ui) => ui.w / 2;
```

## col2.json

```json
{
 "about": "Two halves in a flex column, each as tall as half.",
 "widget": {
  "size": [
   44,
   44
  ],
  "layout": {
   "dir": "column"
  },
  "children": [
   {
    "use": "half",
    "basis": 22
   },
   {
    "use": "half",
    "basis": 22
   }
  ]
 }
}
```

## dot.json

```json
{
 "about": "A small green square, scaled up by a use layer.",
 "widget": {
  "size": [
   11,
   11
  ],
  "layers": [
   {
    "shape": "rect",
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ]
   }
  ]
 }
}
```

## each2.json

```json
{
 "about": "One half per item of its list.",
 "widget": {
  "size": [
   44,
   44
  ],
  "state": {
   "items": [
    1,
    2
   ]
  },
  "layout": {
   "dir": "row"
  },
  "children": [
   {
    "use": "half",
    "each": "items"
   }
  ]
 }
}
```

## grow2.json

```json
{
 "about": "Two items sharing a row by flex, from no width.",
 "widget": {
  "size": [
   44,
   44
  ],
  "layout": {
   "dir": "row"
  },
  "children": [
   {
    "use": "half",
    "basis": 0,
    "flex": 1
   },
   {
    "use": "half",
    "basis": 0,
    "flex": 1
   }
  ]
 }
}
```

## half.json

```json
{
 "about": "Half a check: a green strip.",
 "widget": {
  "size": [
   22,
   44
  ],
  "layers": [
   {
    "shape": "rect",
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ]
   }
  ]
 }
}
```

## lamp.json

```json
{
 "about": "Green while on: bound to its parent.",
 "widget": {
  "size": [
   44,
   44
  ],
  "state": {
   "on": false
  },
  "layers": [
   {
    "shape": "rect",
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ],
    "when": "s.on"
   }
  ]
 }
}
```

## row2.json

```json
{
 "about": "Two halves in a flex row.",
 "widget": {
  "size": [
   44,
   44
  ],
  "layout": {
   "dir": "row"
  },
  "children": [
   {
    "use": "half"
   },
   {
    "use": "half"
   }
  ]
 }
}
```

## styles.json

```json
{
 "ok": {
  "radius": 0,
  "effects": [
   {
    "type": "fill",
    "color": "#2fb36b"
   }
  ]
 }
}
```

## tile.json

```json
{
 "about": "A green square: what a check's feature draws.",
 "widget": {
  "size": [
   44,
   44
  ],
  "layers": [
   {
    "shape": "rect",
    "effects": [
     {
      "type": "fill",
      "color": "#2fb36b"
     }
    ]
   }
  ]
 }
}
```

</div>
