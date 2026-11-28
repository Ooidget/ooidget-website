---
title: A knob, the source
description: The project folder of the a knob example: each component as JSON, each shared interaction as JavaScript.
---

<div class="doc mx-auto max-w-[900px] px-4 pt-12 pb-24 sm:px-6">

# A knob

The example's project folder, file by file: components as `name.json`, shared interactions as `name.behaviour.js`. [Run it](/demo/knob.html).

## temp_control.json

```json
{
 "widget": {
  "role": "slider",
  "label": {
   "fn": "knobLabel"
  },
  "behaviour": [
   {
    "use": "controls/drag",
    "axis": "dragAxis",
    "travel": 100,
    "travelY": 130,
    "centre": 0.23,
    "value": "volume"
   },
   {
    "use": "controls/wheel",
    "value": "volume",
    "steps": "ticks",
    "subdivisions": "subdivisions",
    "snap": "snap",
    "zones": "zones"
   },
   {
    "use": "controls/snap",
    "value": "volume",
    "steps": "ticks",
    "subdivisions": "subdivisions",
    "snap": "snap",
    "strength": [
     "snapMajor",
     "snapMinor"
    ],
    "microSnap": "microSnap",
    "zones": "zones",
    "longEvery": "longEvery"
   }
  ],
  "layers": [
   {
    "box": [
     25,
     25,
     74,
     74
    ],
    "edge": {
     "fn": "knurledEdge"
    },
    "edgeSamples": 180,
    "effects": [
     {
      "blur": 3,
      "color": "#000000",
      "distance": 1.5,
      "opacity": 0.5,
      "type": "dropShadow"
     },
     {
      "color": "$ringColor",
      "type": "fill"
     },
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#ffffff",
         0.55
        ],
        [
         0.45,
         "#ffffff",
         0
        ],
        [
         0.55,
         "#000000",
         0
        ],
        [
         1,
         "#000000",
         0.55
        ]
       ]
      },
      "type": "fill"
     },
     {
      "color": "#161d21",
      "opacity": 0.8,
      "position": "inside",
      "type": "stroke",
      "width": 1
     }
    ],
    "shape": "circle",
    "when": "s.ringStyle < 0.5",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "box": [
     25,
     25,
     74,
     74
    ],
    "edge": {
     "fn": "knurledEdge"
    },
    "edgeSamples": 180,
    "effects": [
     {
      "blur": 4,
      "color": "#000000",
      "distance": 1.5,
      "opacity": 0.25,
      "type": "dropShadow"
     },
     {
      "color": "$ringColor",
      "type": "fill"
     },
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#000000",
         0
        ],
        [
         0.6,
         "#000000",
         0
        ],
        [
         1,
         "#000000",
         0.3
        ]
       ]
      },
      "type": "fill"
     },
     {
      "color": "#000000",
      "opacity": 0.45,
      "position": "outside",
      "type": "stroke",
      "width": 0.6
     }
    ],
    "opacityExpr": "s.ringOpacity",
    "shape": "circle",
    "when": "s.ringStyle >= 0.5",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "box": [
     25,
     25,
     74,
     74
    ],
    "edge": {
     "fn": "knurledEdge"
    },
    "edgeSamples": 180,
    "effects": [
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#ffffff",
         0.42
        ],
        [
         0.22,
         "#ffffff",
         0.16
        ],
        [
         0.4,
         "#ffffff",
         0.02
        ],
        [
         0.5,
         "#ffffff",
         0
        ],
        [
         1,
         "#ffffff",
         0
        ]
       ]
      },
      "type": "fill"
     },
     {
      "blur": 3,
      "color": "#ffffff",
      "opacity": 0.18,
      "type": "innerGlow"
     },
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#ffffff",
         0.85
        ],
        [
         0.4,
         "#ffffff",
         0.1
        ],
        [
         1,
         "#ffffff",
         0.25
        ]
       ]
      },
      "position": "inside",
      "type": "stroke",
      "width": 0.8
     }
    ],
    "opacityExpr": "s.gloss",
    "shape": "circle",
    "when": "s.ringStyle >= 0.5",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "svgExpr": {
     "fn": "heatDefs"
    }
   },
   {
    "svgExpr": {
     "fn": "arcGlow"
    }
   },
   {
    "effects": [
     {
      "color": "#e8edf0",
      "opacity": 0.85,
      "type": "fill"
     }
    ],
    "pathExpr": {
     "fn": "scaleMarks"
    },
    "shape": "path"
   },
   {
    "svgExpr": {
     "fn": "subdivisionsStaggered"
    }
   },
   {
    "effects": [
     {
      "blur": 3,
      "color": "$accentGlow",
      "opacity": 0.7,
      "type": "outerGlow"
     },
     {
      "color": "$accent",
      "type": "fill"
     }
    ],
    "pathExpr": {
     "fn": "markUnderValue"
    },
    "shape": "path",
    "when": {
     "fn": "onAMark"
    }
   },
   {
    "svgExpr": {
     "fn": "scaleLabels"
    }
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "blur": 2,
      "color": "#0b1114",
      "distance": 1,
      "opacity": 0.9,
      "type": "dropShadow"
     },
     {
      "color": "#20292e",
      "type": "fill"
     },
     {
      "color": "#20292e",
      "position": "outside",
      "type": "stroke",
      "width": 1
     }
    ],
    "shape": "circle"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "conic": {
       "colors": [
        "#3a4148",
        "#ffffff"
       ],
       "fn": "0.5 + 0.5 * Math.cos(4 * Math.PI * (u - 0.83))",
       "relative": true
      },
      "type": "fill"
     },
     {
      "radial": {
       "colors": [
        [
         "#000000",
         0.14
        ],
        [
         "#ffffff",
         0.12
        ]
       ],
       "fn": "0.5 + 0.5 * Math.sin(2 * Math.PI * u)",
       "repeat": 39,
       "rx": 0.5,
       "ry": 0.5
      },
      "type": "fill"
     }
    ],
    "shape": "circle",
    "when": "s.capStyle < 0.5"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "color": "$capTint",
      "type": "fill"
     }
    ],
    "opacityExpr": "s.capTintAmount",
    "shape": "circle",
    "when": "s.capStyle < 0.5"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "color": "$capColor",
      "type": "fill"
     }
    ],
    "shape": "circle",
    "when": "Math.round(s.capStyle) === 1"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#000000",
         0
        ],
        [
         0.5,
         "#000000",
         0.1
        ],
        [
         1,
         "#000000",
         0.5
        ]
       ]
      },
      "type": "fill"
     }
    ],
    "shape": "circle",
    "when": "Math.round(s.capStyle) === 1 && Math.round(s.capProfile) === 1"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "radial": {
       "cx": 0.5,
       "cy": 0.5,
       "offset": 0.3,
       "relative": true,
       "rx": 0.7,
       "ry": 0.7,
       "stops": [
        [
         0,
         "#ffffff",
         0.22
        ],
        [
         0.5,
         "#ffffff",
         0.05
        ],
        [
         1,
         "#ffffff",
         0
        ]
       ]
      },
      "type": "fill"
     },
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#ffffff",
         0.38
        ],
        [
         0.18,
         "#ffffff",
         0.22
        ],
        [
         0.36,
         "#ffffff",
         0.03
        ],
        [
         0.42,
         "#ffffff",
         0
        ],
        [
         1,
         "#ffffff",
         0
        ]
       ]
      },
      "type": "fill"
     },
     {
      "radial": {
       "cx": 0.5,
       "cy": 0.5,
       "offset": 0.3,
       "relative": true,
       "rx": 0.16,
       "ry": 0.11,
       "stops": [
        [
         0,
         "#ffffff",
         0.9
        ],
        [
         0.35,
         "#ffffff",
         0.55
        ],
        [
         1,
         "#ffffff",
         0
        ]
       ]
      },
      "type": "fill"
     }
    ],
    "opacityExpr": "s.gloss",
    "shape": "circle",
    "when": "Math.round(s.capStyle) === 1 && Math.round(s.capProfile) === 1"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "shape": "circle",
    "opacityExpr": "s.gloss",
    "when": "Math.round(s.capStyle) === 1 && Math.round(s.capProfile) === 0",
    "effects": [
     {
      "type": "fill",
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#ffffff",
         0.07
        ],
        [
         1,
         "#ffffff",
         0.02
        ]
       ]
      }
     }
    ]
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "radial": {
       "cx": 0.5,
       "cy": 0.5,
       "offset": 0.22,
       "relative": true,
       "rx": 0.62,
       "ry": 0.62,
       "stops": [
        [
         0,
         "#ffffff",
         0.3
        ],
        [
         0.55,
         "#ffffff",
         0.06
        ],
        [
         1,
         "#ffffff",
         0
        ]
       ]
      },
      "type": "fill"
     },
     {
      "radial": {
       "cx": 0.5,
       "cy": 0.5,
       "rx": 0.5,
       "ry": 0.5,
       "stops": [
        [
         0,
         "#000000",
         0
        ],
        [
         0.62,
         "#000000",
         0
        ],
        [
         0.88,
         "#000000",
         0.22
        ],
        [
         1,
         "#000000",
         0.5
        ]
       ]
      },
      "type": "fill"
     }
    ],
    "shape": "circle",
    "when": "Math.round(s.capProfile) === 1"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#000000",
         0.42
        ],
        [
         0.35,
         "#000000",
         0.08
        ],
        [
         0.55,
         "#000000",
         0
        ],
        [
         1,
         "#000000",
         0
        ]
       ]
      },
      "type": "fill"
     },
     {
      "radial": {
       "cx": 0.5,
       "cy": 0.5,
       "offset": -0.26,
       "relative": true,
       "rx": 0.6,
       "ry": 0.6,
       "stops": [
        [
         0,
         "#ffffff",
         0.26
        ],
        [
         0.5,
         "#ffffff",
         0.06
        ],
        [
         1,
         "#ffffff",
         0
        ]
       ]
      },
      "type": "fill"
     },
     {
      "blur": 3,
      "color": "#000000",
      "distance": 1.8,
      "opacity": 0.55,
      "type": "innerShadow"
     }
    ],
    "shape": "circle",
    "when": "Math.round(s.capProfile) === 2"
   },
   {
    "svgExpr": {
     "fn": "lcdFace"
    },
    "when": "Math.round(s.capStyle) === 2"
   },
   {
    "box": [
     34.5,
     34.5,
     55,
     55
    ],
    "effects": [
     {
      "blur": 0.8,
      "color": "#000000",
      "opacity": 0.45,
      "spread": 0.3,
      "type": "innerShadow"
     },
     {
      "blur": 0.6,
      "color": "#000000",
      "distance": 0.6,
      "opacity": 0.35,
      "type": "innerShadow"
     },
     {
      "linear": {
       "angle": 180,
       "relative": true,
       "stops": [
        [
         0,
         "#c6ccd0",
         1
        ],
        [
         0.35,
         "#c6ccd0",
         0
        ],
        [
         1,
         "#c6ccd0",
         0
        ]
       ]
      },
      "position": "inside",
      "type": "stroke",
      "width": 1
     }
    ],
    "shape": "circle"
   },
   {
    "effects": [
     {
      "color": "$accentGlow",
      "type": "fill"
     },
     {
      "blur": 0.15,
      "color": "#001018",
      "distance": 0.7,
      "opacity": 0.85,
      "type": "innerShadow"
     }
    ],
    "pathExpr": {
     "fn": "pointerDotStill"
    },
    "shape": "path",
    "when": "Math.round(s.markStyle) === 0",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "effects": [
     {
      "color": "$accent",
      "type": "fill"
     },
     {
      "blur": 0.15,
      "color": "#001018",
      "distance": 0.7,
      "opacity": 0.85,
      "type": "innerShadow"
     },
     {
      "blur": 0.1,
      "color": "#d8fdff",
      "distance": -0.45,
      "opacity": 0.8,
      "type": "innerShadow"
     }
    ],
    "opacityExpr": {
     "fn": "pointerShine"
    },
    "pathExpr": {
     "fn": "pointerDotStill"
    },
    "shape": "path",
    "when": "Math.round(s.markStyle) === 0",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "effects": [
     {
      "color": "$accentGlow",
      "type": "fill"
     },
     {
      "blur": 0.15,
      "color": "#001018",
      "distance": 0.7,
      "opacity": 0.85,
      "type": "innerShadow"
     }
    ],
    "pathExpr": {
     "fn": "pointerLineStill"
    },
    "shape": "path",
    "when": "Math.round(s.markStyle) === 1",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "effects": [
     {
      "color": "$accent",
      "type": "fill"
     },
     {
      "blur": 0.15,
      "color": "#001018",
      "distance": 0.7,
      "opacity": 0.85,
      "type": "innerShadow"
     },
     {
      "blur": 0.1,
      "color": "#d8fdff",
      "distance": -0.45,
      "opacity": 0.8,
      "type": "innerShadow"
     }
    ],
    "opacityExpr": {
     "fn": "pointerShine"
    },
    "pathExpr": {
     "fn": "pointerLineStill"
    },
    "shape": "path",
    "when": "Math.round(s.markStyle) === 1",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "effects": [
     {
      "color": "$accentGlow",
      "type": "fill"
     },
     {
      "blur": 0.15,
      "color": "#001018",
      "distance": 0.7,
      "opacity": 0.85,
      "type": "innerShadow"
     }
    ],
    "pathExpr": {
     "fn": "pointerTipStill"
    },
    "shape": "path",
    "when": "Math.round(s.markStyle) === 2",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "effects": [
     {
      "color": "$accent",
      "type": "fill"
     },
     {
      "blur": 0.15,
      "color": "#001018",
      "distance": 0.7,
      "opacity": 0.85,
      "type": "innerShadow"
     },
     {
      "blur": 0.1,
      "color": "#d8fdff",
      "distance": -0.45,
      "opacity": 0.8,
      "type": "innerShadow"
     }
    ],
    "opacityExpr": {
     "fn": "pointerShine"
    },
    "pathExpr": {
     "fn": "pointerTipStill"
    },
    "shape": "path",
    "when": "Math.round(s.markStyle) === 2",
    "rotate": "300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))"
   },
   {
    "effects": [
     {
      "type": "fill",
      "conic": {
       "colors": [
        [
         "#000000",
         0.3
        ],
        [
         "#ffffff",
         0.55
        ]
       ],
       "fn": "0.5 + 0.5 * Math.cos(4 * Math.PI * (u - 0.83))",
       "relative": true,
       "from": 180
      }
     }
    ],
    "pathExpr": {
     "fn": "markShape"
    },
    "shape": "path",
    "box": [
     0,
     0,
     4,
     4
    ],
    "boxExpr": {
     "fn": "markBox"
    }
   }
  ],
  "light": "s.light",
  "params": {
   "volume": {
    "label": "Temperature",
    "max": 1,
    "min": 0,
    "step": 0.001,
    "group": "Value",
    "unit": "°C",
    "zones": "zones"
   },
   "minValue": {
    "label": "Lowest",
    "max": 100,
    "min": -100,
    "step": 1,
    "group": "Value"
   },
   "maxValue": {
    "label": "Highest",
    "max": 1000,
    "min": 0,
    "step": 1,
    "group": "Value"
   },
   "snap": {
    "choices": [
     "Off",
     "On"
    ],
    "group": "Value",
    "label": "Snap to marks"
   },
   "snapMajor": {
    "label": "Pull to major marks",
    "max": 8,
    "min": 0,
    "step": 0.05,
    "group": "Value"
   },
   "snapMinor": {
    "label": "Pull to subdivisions",
    "max": 8,
    "min": 0,
    "step": 0.05,
    "group": "Value"
   },
   "microSnap": {
    "min": 0,
    "max": 0.45,
    "group": "Value",
    "label": "Catch on marks (snap off)"
   },
   "capStyle": {
    "choices": [
     "Brushed",
     "Plain",
     "LCD"
    ],
    "group": "Cap"
   },
   "capProfile": {
    "choices": [
     "Flat",
     "Domed",
     "Dished"
    ],
    "group": "Cap"
   },
   "capColor": {
    "label": "Cap colour (plastic)",
    "type": "color",
    "group": "Cap"
   },
   "capTint": {
    "label": "Cap tint (metal)",
    "type": "color",
    "group": "Cap"
   },
   "capTintAmount": {
    "label": "Cap tint amount",
    "max": 0.8,
    "min": 0,
    "step": 0.01,
    "group": "Cap"
   },
   "gloss": {
    "label": "Glossiness",
    "max": 1,
    "min": 0,
    "step": 0.01,
    "group": "Cap"
   },
   "light": {
    "label": "Light angle",
    "max": 359,
    "min": 0,
    "step": 1,
    "unit": "deg",
    "group": "Cap"
   },
   "knurls": {
    "label": "Knurls",
    "max": 12,
    "min": 0,
    "step": 1,
    "group": "Knurls"
   },
   "knurlDepth": {
    "label": "Knurl depth",
    "max": 10,
    "min": 0,
    "step": 0.1,
    "group": "Knurls"
   },
   "knurlRound": {
    "label": "Knurl roundness",
    "max": 1,
    "min": 0,
    "step": 0.05,
    "group": "Knurls"
   },
   "ringStyle": {
    "choices": [
     "Solid",
     "Glass"
    ],
    "group": "Ring"
   },
   "ringColor": {
    "label": "Ring colour",
    "type": "color",
    "group": "Ring"
   },
   "ringOpacity": {
    "label": "Glass opacity",
    "max": 1,
    "min": 0.1,
    "step": 0.01,
    "group": "Ring"
   },
   "arcColor": {
    "label": "Arc colour",
    "type": "color",
    "group": "Arc"
   },
   "arcColorEnd": {
    "label": "Arc fades to",
    "type": "color",
    "group": "Arc"
   },
   "arcFill": {
    "choices": [
     "Fading",
     "Solid"
    ],
    "group": "Arc"
   },
   "arcWidth": {
    "label": "Arc thickness",
    "max": 10,
    "min": 0.5,
    "step": 0.1,
    "group": "Arc"
   },
   "arcRound": {
    "label": "Arc end roundness",
    "max": 1,
    "min": 0,
    "step": 0.05,
    "group": "Arc"
   },
   "fadeStart": {
    "label": "Fade start",
    "max": 0.9,
    "min": 0,
    "step": 0.01,
    "group": "Arc"
   },
   "fadePower": {
    "label": "Fade softness",
    "max": 4,
    "min": 0.5,
    "step": 0.05,
    "group": "Arc"
   },
   "ticks": {
    "label": "Major marks",
    "max": 40,
    "min": 2,
    "step": 1,
    "group": "Marks"
   },
   "subdivisions": {
    "label": "Subdivisions",
    "max": 4,
    "min": 0,
    "step": 1,
    "group": "Marks"
   },
   "longEvery": {
    "label": "Long mark every",
    "max": 10,
    "min": 1,
    "step": 1,
    "group": "Marks"
   },
   "markRadius": {
    "label": "Marks distance",
    "max": 56,
    "min": 38,
    "step": 0.1,
    "group": "Marks"
   },
   "markStyle": {
    "choices": [
     "Dot",
     "Line",
     "Triangle"
    ],
    "group": "Marks"
   },
   "markLit": {
    "min": 0,
    "max": 0.5,
    "group": "Marks"
   },
   "accent": {
    "label": "Accent",
    "type": "color",
    "group": "Marks"
   },
   "accentGlow": {
    "label": "Accent glow",
    "type": "color",
    "group": "Marks"
   },
   "lcdUnit": {
    "label": "LCD unit",
    "choices": [
     "°C",
     "°F"
    ],
    "group": "Cap"
   },
   "lcdColor": {
    "label": "LCD colour",
    "type": "color",
    "group": "Cap"
   },
   "lcdInk": {
    "label": "LCD digits",
    "type": "color",
    "group": "Cap"
   },
   "lcdInkOpacity": {
    "label": "LCD digit opacity",
    "min": 0.1,
    "max": 1,
    "step": 0.01,
    "group": "Cap"
   },
   "lcdShadow": {
    "label": "LCD digit shadow",
    "min": 0,
    "max": 1,
    "step": 0.01,
    "group": "Cap"
   },
   "arcHue": {
    "label": "Arc colour by value",
    "choices": [
     "Single colour",
     "Cold to hot"
    ],
    "group": "Arc"
   }
  },
  "size": [
   124,
   124
  ],
  "state": {
   "accent": "#67f2ff",
   "accentGlow": "#1ec8ff",
   "arcColor": "#67f2ff",
   "arcColorEnd": "#1ec8ff",
   "arcFill": 0,
   "arcRound": 1,
   "arcWidth": 5,
   "capColor": "#2a2e33",
   "capProfile": 0,
   "capStyle": 2,
   "capTint": "#3a7bd5",
   "capTintAmount": 0,
   "fadePower": 1,
   "fadeStart": 0.45,
   "gloss": 1,
   "knurlDepth": 3,
   "knurlRound": 0.7,
   "knurls": 5,
   "light": 290,
   "longEvery": 1,
   "markRadius": 42.5,
   "markStyle": 0,
   "maxValue": 30,
   "minValue": 5,
   "ringColor": "#050505",
   "ringOpacity": 0.55,
   "ringStyle": 1,
   "snap": 1,
   "snapMajor": 1.5,
   "snapMinor": 1.3,
   "subdivisions": 3,
   "ticks": 6,
   "volume": 0.5,
   "microSnap": 0.15,
   "markLit": 0.25,
   "dragAxis": "auto",
   "lcdUnit": 0,
   "arcHue": 1,
   "lcdColor": "#d4ecff",
   "lcdInk": "#1c2a6a",
   "lcdInkOpacity": 0.75,
   "lcdShadow": 0.35,
   "zones": [
    {
     "from": 5,
     "to": 21,
     "curve": "linear"
    },
    {
     "from": 21,
     "to": 30,
     "curve": "linear"
    }
   ]
  },
  "motions": {
   "k": {
    "follow": "ui.hover ? 1 : 0",
    "duration": 450,
    "easing": "cubic-bezier(0.33, 1, 0.68, 1)"
   },
   "v": {
    "follow": "s.volume",
    "spring": {
     "stiffness": 3000,
     "damping": 62
    }
   },
   "ve": {
    "follow": "s.volume",
    "duration": 50,
    "easing": "cubic-bezier(0.33, 1, 0.68, 1)"
   }
  }
 }
}
```

## temp_control.js

```js
/** temp_control's code: the functions temp_control.json refers to by name, and its behaviour. */
import { scaleOf } from "./controls/zones.js";
import { detents } from "./controls/detents.js";

// How deep the edge dips at f (0 to 1 across one knurl, its tip at 0.5): 0 at the tip, 1 in the valley. A cosine
// squared toward a square wave by tanh - round 1 a plain cosine, less flattening tips and valleys alike
// (r = R + (L/2) tanh(k cos Nθ) / tanh k, k = 10 (1 - round))
const knurlDip = (f, round) => {
  const k = 10 * (1 - Math.min(1, Math.max(0, round))), c = Math.cos(2 * Math.PI * (f - 0.5));
  return (1 - (k < 1e-3 ? c : Math.tanh(k * c) / Math.tanh(k))) / 2;
};

export function knurledEdge(t, a, x, y, s, m) {
  return !m.k || !s.knurlDepth || !s.knurls
    ? 0
    : -m.k *
        s.knurlDepth *
        ((f) => knurlDip(f, s.knurlRound))(
          (((((a -
            ((120 + 90) * Math.PI) /   // (drawn as at the scale's start: its layers turned by the value - rotate)
              180) *
            s.knurls) /
            (2 * Math.PI) +
            0.5) %
            1) +
            1) %
            1,
        );
}

// The value arc's shape: a band round the cap from the start to the value, its ends rounded, its edges following the
// knurls while they show; null when there is nothing to draw
function arcGeometry(s, m) {
  const c = 62,
    r0 = 37.4,
    r1 = 37.4 + s.arcWidth,
    rm = (r0 + r1) / 2,
    h = (r1 - r0) / 2,
    rnd = Math.min(1, Math.max(0, s.arcRound)),
    dc = (((rnd * h) / rm) * 180) / Math.PI;
  // (from the scale's first mark to the value's, its rounded ends inside them, hovered or not)
  const a0 = 120 + dc,
    a1 = 120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)) - dc;
  if (a1 <= a0) return null;
  const K = (th) => {
    if (!m.k || !s.knurlDepth || !s.knurls) return 0;
    const u =
        ((th - (120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)))) * s.knurls) / 360 +
        0.5,
      f = ((u % 1) + 1) % 1;
    return (
      m.k *
      s.knurlDepth *
      ((f) => knurlDip(f, s.knurlRound))(f)
    );
  };
  const f = (v) => v.toFixed(2);
  // (an angle's knurl offset and its direction, worked out once: every band reads the same angles)
  const at = new Map();
  const dir = (a) => { let e = at.get(a); if (!e) { const t = (a * Math.PI) / 180; e = [K(a), Math.cos(t), Math.sin(t)]; at.set(a, e); } return e; };
  const P = (r, a) => {
    const [k, ca, sa] = dir(a), q = r - k;
    return f(c + q * ca) + " " + f(c + q * sa);
  };
  const cap = (a, s) => {
    const t = (a * Math.PI) / 180,
      R = [Math.cos(t), Math.sin(t)],
      T = [-Math.sin(t), Math.cos(t)];
    const k = K(a),
      cx = c + (rm - k) * R[0],
      cy = c + (rm - k) * R[1];
    let o = "";
    for (let k = 1; k < 12; ++k) {
      const q = (Math.PI * k) / 12,
        u = s * Math.cos(q),
        v = s * Math.sin(q) * rnd;
      o += "L" + f(cx + h * (R[0] * u + T[0] * v)) + " " + f(cy + h * (R[1] * u + T[1] * v));
    }
    return o;
  };
  // a band from radius ra to rb, between angles b0 and b1, each edge following the knurls under it
  const band = (ra, rb, b0, b1, ends) => {
    const n = Math.max(2, Math.ceil((b1 - b0) / 3));
    let d = "M" + P(rb, b0);
    for (let i = 1; i <= n; ++i) d += "L" + P(rb, b0 + ((b1 - b0) * i) / n);
    if (ends) d += cap(b1, 1);
    for (let i = n; i >= 0; --i) d += "L" + P(ra, b0 + ((b1 - b0) * i) / n);
    if (ends) d += cap(b0, -1);
    return d + "Z";
  };
  // a line at radius r, between angles b0 and b1, following the knurls under it (to be stroked)
  const line = (r, b0, b1) => {
    const n = Math.max(2, Math.ceil((b1 - b0) / 3));
    let d = "M" + P(r, b0);
    for (let i = 1; i <= n; ++i) d += "L" + P(r, b0 + ((b1 - b0) * i) / n);
    return d;
  };
  return { arc: band(r0, r1, a0, a1, true), band, line, r0, r1, a0, a1, dc };
}

// The arc's colour and fade. Its colour is one fill (a radial gradient from its colour to its end colour, or the heat
// round the scale); how much of it shows is a mask, as light as the arc is opaque that far across it (solid to
// fadeStart, then fading by fadePower to its outer edge), clipped by the arc's outline - its rounded ends, its knurled
// edges - so its edges are smoothed once, as a single path's would be. At rest the arc's edges are circles and the mask
// one radial gradient; while the knurls show, grey bands following them (a circle's gradient would cut across them).
const BANDS = 6;
// Cold to hot round the scale - a CSS conic gradient from the scale's start (120 degrees, clockwise from the right;
// a conic one counts from the top) over its 300 degrees: blue, green, yellow, red
const HEAT = ["#2c7bff", "#21c97a", "#f2d02b", "#ff4a2e"];
const heat = () => `conic-gradient(from 210deg at 50% 50%, ${HEAT.map((c, i) => `${c} ${(i * 100).toFixed(0)}deg`).join(", ")}, ${HEAT[3]} 300deg, ${HEAT[0]} 360deg)`;

// (the gradient painted once on a canvas, kept as an image; none without a canvas)
let heatPng;
const heatImage = () => {
  if (heatPng !== undefined) return heatPng;
  heatPng = null;
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = 248;
    const g = cv.getContext("2d"), cg = g.createConicGradient(((210 - 90) * Math.PI) / 180, 124, 124);
    HEAT.forEach((c, i) => cg.addColorStop((i * 100) / 360, c)); cg.addColorStop(300 / 360, HEAT[3]); cg.addColorStop(1, HEAT[0]);
    g.fillStyle = cg; g.fillRect(0, 0, 248, 248); heatPng = cv.toDataURL("image/png");
  } catch (e) {}
  return heatPng;
};
export function heatDefs() {
  const png = heatImage();
  return png ? `<defs><pattern id="knobheat" patternUnits="userSpaceOnUse" width="124" height="124"><image href="${png}" width="124" height="124"/></pattern></defs>` : "";
}

export function arcGlow(s, ui, m) {
  const g = arcGeometry(s, m);
  if (!g) return "";
  const id = "arc" + (arcGlow.n = (arcGlow.n || 0) % 1e6 + 1);
  // (where the fade starts across the arc; solid throughout, none)
  const t0 = s.arcFill >= 0.5 ? 1 : Math.min(1, Math.max(0, s.fadeStart));
  // (the arc's box, whole units and two more each side: the mask and the colour drawn there only - outside its outline the
  // mask is empty, so nothing outside it shows; inside, the same pixels, a smaller area to fill each frame)
  const ns = g.arc.match(/-?\d+(\.\d+)?/g).map(Number), xs = ns.filter((_, i) => i % 2 === 0), ys = ns.filter((_, i) => i % 2 === 1);
  const lo = (v) => Math.max(0, Math.floor((v - 2) / 8) * 8), hi = (v) => Math.min(124, Math.ceil((v + 2) / 8) * 8);
  const bx = lo(Math.min(...xs)), by = lo(Math.min(...ys));
  const box = `x="${bx}" y="${by}" width="${hi(Math.max(...xs)) - bx}" height="${hi(Math.max(...ys)) - by}"`;
  // (the fade's steps across the arc: solid to t0, then one every sixth of a unit - finer than a pixel even zoomed in -
  // at least BANDS; each as grey as the arc is opaque at its middle)
  const nb = Math.max(BANDS, Math.ceil((1 - t0) * (g.r1 - g.r0) * 6));
  const ends = t0 >= 1 ? [1] : [t0, ...Array.from({ length: nb }, (_, i) => t0 + ((1 - t0) * (i + 1)) / nb)];
  const grey = (i) => { const v = Math.round(255 * (1 - (i === 0 ? 0 : fade((ends[i - 1] + ends[i]) / 2, s)))).toString(16).padStart(2, "0"); return `#${v}${v}${v}`; };
  let fill;
  if (!m.k || !s.knurlDepth || !s.knurls) {
    // (the knurls flat - at rest -: the arc's edges circles, so the fade is a circle's - one radial gradient round the
    // knob's centre, its steps where the bands' would be, the arc's outline clipping it)
    const at = (t) => ((g.r0 + t * (g.r1 - g.r0)) / (g.r1 + 1)).toFixed(5);
    let stops = `<stop offset="0" stop-color="${grey(0)}"/>`;
    for (let i = 0; i < ends.length; ++i) stops += `<stop offset="${at(ends[i])}" stop-color="${grey(i)}"/>` + (i + 1 < ends.length ? `<stop offset="${at(ends[i])}" stop-color="${grey(i + 1)}"/>` : "");
    // (the arc's outline filled with it: its edges smoothed once - the bands, each clipped, add up at the edge pixels)
    fill = `<radialGradient id="${id}f" gradientUnits="userSpaceOnUse" cx="62" cy="62" r="${g.r1 + 1}">${stops}</radialGradient>` +
      `<mask id="${id}m" maskUnits="userSpaceOnUse" ${box}><path d="${g.arc}" fill="url(#${id}f)"/></mask>`;
  } else {
    // (the knurls showing: the edges are not circles, so the fade follows them - grey bands, one line along the arc's
    // inner edge (its knurls) stroked once a band, as wide as twice the band's reach, widest first, opaque so none adds
    // to another; the arc's outline clips them once)
    let bands = "";
    for (let i = ends.length - 1; i >= 0; --i) {
      const rb = i === ends.length - 1 ? g.r1 + 1 : g.r0 + ends[i] * (g.r1 - g.r0);
      bands += `<use href="#${id}l" stroke="${grey(i)}" stroke-width="${(2 * (rb - g.r0)).toFixed(2)}"/>`;
    }
    fill = `<path id="${id}l" d="${g.line(g.r0, g.a0 - g.dc - 2, g.a1 + g.dc + 2)}" fill="none"/>` +
      `<mask id="${id}m" maskUnits="userSpaceOnUse" ${box}><g clip-path="url(#${id}c)">${bands}</g></mask>`;
  }
  return (
    `<defs><clipPath id="${id}c"><path d="${g.arc}"/></clipPath>` + fill +
    `<radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="62" cy="62" r="${g.r1}">` +
    `<stop offset="${(g.r0 / g.r1).toFixed(4)}" stop-color="${s.arcColor}"/><stop offset="1" stop-color="${s.arcColorEnd}"/></radialGradient></defs>` +
    (Math.round(s.arcHue ?? 0) === 1
      ? (heatImage() ? `<rect ${box} fill="url(#knobheat)" mask="url(#${id}m)"/>` : `<g mask="url(#${id}m)"><foreignObject x="0" y="0" width="124" height="124"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;background:${heat()}"></div></foreignObject></g>`)
      : `<rect ${box} fill="url(#${id}g)" mask="url(#${id}m)"/>`)
  );
}

// how far the arc has faded at t across it (0 its inner edge, 1 its outer): none until fadeStart, then out by fadePower
const fade = (t, s) => (t < s.fadeStart ? 0 : 1 - Math.pow(1 - (t - s.fadeStart) / (1 - s.fadeStart), s.fadePower));

// The scale: its marks from controls/zones.js - even (ticks, subdivisions, longEvery) or in zones - as bars outward from
// markRadius, each at its own place along the sweep. While hovered (m.k, eased) every bar grows a quarter longer, and
// the subdivisions fade in (their own layer).
const SCALE = { zones: "zones", steps: "ticks", subdivisions: "subdivisions", longEvery: "longEvery" };
const SNAP = { ...SCALE, value: "volume", snap: "snap", strength: ["snapMajor", "snapMinor"], microSnap: "microSnap" };
const settle = detents(SNAP);
function scale(s, mo) {
  const c = 62,
    { marks, value, position } = scaleOf(SCALE, s),
    count = marks.length - 1,
    r0 = s.markRadius,
    grow = 1 + 0.25 * (mo.k || 0),
    kind = (i) => (marks[i].long ? 2 : marks[i].level === 0 ? 1 : 0),
    len = (k) => (k === 2 ? 7.5 : k === 1 ? 5 : 2.5) * grow,
    wid = (k) => (k === 0 ? 0.7 : 1.6),
    bar = (i, part = 1) => {
      const k = kind(i),
        a = ((120 + 300 * marks[i].p) * Math.PI) / 180,
        ca = Math.cos(a),
        sa = Math.sin(a),
        h = wid(k) / 2,
        R1 = r0 + len(k) * part;
      const p = (r, o) => (c + r * ca - o * sa).toFixed(3) + " " + (c + r * sa + o * ca).toFixed(3);
      return "M" + p(r0, -h) + "L" + p(R1, -h) + "L" + p(R1, h) + "L" + p(r0, h) + "Z";
    };
  // (the value as shown, as marks counted: 2.5, half way from the third to the fourth)
  const v = Math.min(1, Math.max(0, (s.snap ? mo.v : mo.ve) ?? s.volume));
  let at = 0;
  for (let i = 0; i < count; i++) if (v >= marks[i].p) at = i + Math.min(1, (v - marks[i].p) / (marks[i + 1].p - marks[i].p || 1));
  return { marks, count, kind, bar, at, value, position };
}

const bars = (s, mo, which) => {
  const sc = scale(s, mo);
  let d = "";
  for (let i = 0; i <= sc.count; ++i) if (which(sc.kind(i))) d += sc.bar(i);
  return d;
};

export function scaleMarks(s, ui, m) {
  return bars(s, m, (k) => k !== 0);
}

export function subdivisionMarks(s, ui, m) {
  return bars(s, m, (k) => k === 0);
}

// The subdivisions on hover: one by one, from the lowest value to the highest - each in its own slice of the hover's
// motion (m.k, eased), growing out from the scale as it fades in, eased out; leaving, the motion runs back, and they go
// highest first. Each mark is its own path, its fill and opacity its own.
const STAGGER = 0.3;   // (each mark's share of the motion: the rest spreads their starts)
export function subdivisionsStaggered(s, ui, m) {
  const k = m.k || 0;
  if (k <= 0) return "";
  const sc = scale(s, m), idx = [];
  for (let i = 0; i <= sc.count; i++) if (sc.kind(i) === 0) idx.push(i);
  const n = idx.length;
  let out = "";
  idx.forEach((i, j) => {
    const u = Math.min(1, Math.max(0, (k - (n > 1 ? (j / (n - 1)) * (1 - STAGGER) : 0)) / STAGGER));
    // (every one drawn while any shows - those not yet in at nothing - so their count holds and each is updated in place)
    const e = 1 - (1 - u) ** 3;
    out += `<path d="${sc.bar(i, e)}" fill="#e8edf0" fill-opacity="${(0.85 * e).toFixed(3)}"/>`;
  });
  return out;
}

// The mark lit: snapping, the one it settles on when let go - as the knob's snap settles it - wherever between marks it
// is; free, the one it is on, within markLit
const litMark = (s, m) => {
  const sc = scale(s, m);
  if (!s.snap) { const i = Math.round(sc.at); return Math.abs(sc.at - i) < (s.markLit ?? 0.25) ? i : -1; }
  const p = settle.nearest(Math.min(1, Math.max(0, s.volume)), s);
  const i = sc.marks.findIndex((mk) => Math.abs(mk.p - p) < 1e-9);
  return i;
};

// What it reads: the value the position stands for - in zones, through them; else from minValue to maxValue
export function reading(s, p = s.volume) {
  const sc = scaleOf(SCALE, s);
  return Array.isArray(s.zones) && s.zones.length ? sc.value(p) : (s.minValue ?? 0) + p * ((s.maxValue ?? 1) - (s.minValue ?? 0));
}
export function knobLabel(s) {
  return `Temperature ${Math.round(reading(s))} °C`;
}
// the scale's labels: its ends, and its middle - a zone's edge, where zones meet
const ends = (s) => {
  const z = Array.isArray(s.zones) && s.zones.length ? s.zones : null;
  return z ? [z[0].from, z[0].to, z[z.length - 1].to] : [s.minValue, +((s.minValue + s.maxValue) / 2).toFixed(2), s.maxValue];
};
// The scale's labels - its ends and its middle - drawn here so they can grow as the marks do: while hovered (m.k, eased)
// a little bigger, and further out as the marks grow, the same gap kept
export function scaleLabels(s, ui, m) {
  const k = m.k || 0, size = 7 * (1 + 0.15 * k), sc = scaleOf(SCALE, s), e = ends(s);
  // (a set gap beyond the long marks' tips, those growing a quarter: the labels moving out as they grow)
  const r = s.markRadius + 7.5 * (1 + 0.25 * k) + 9.5;
  const at = [0, Array.isArray(s.zones) && s.zones.length ? sc.position(+e[1]) : 0.5, 1];
  return e.map((v, i) => {
    const a = ((120 + 300 * at[i]) * Math.PI) / 180;
    return `<text x="${(62 + r * Math.cos(a)).toFixed(2)}" y="${(62 + r * Math.sin(a)).toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="Bahnschrift, system-ui, sans-serif" font-size="${size.toFixed(2)}" fill="#c9d1d6">${v}</text>`;
  }).join("");
}
export function labelMin(s) { return String(ends(s)[0]); }
export function labelMid(s) { return String(ends(s)[1]); }
export function labelMax(s) { return String(ends(s)[2]); }

export function onAMark(s, ui, m) {
  const i = litMark(s, m);
  return i >= 0 && (scale(s, m).kind(i) !== 0 || (m.k || 0) > 0.5);   // (a subdivision only while it shows)
}

export function markUnderValue(s, ui, m) {
  return scale(s, m).bar(Math.max(0, litMark(s, m)));
}


export function minLabelBox(s, ui, m) {
  const a = ((120 + 300 * 0) * Math.PI) / 180,
    r = s.markRadius + 14;
  return [62 + r * Math.cos(a) - 12, 62 + r * Math.sin(a) - 5, 24, 10];
}

export function midLabelBox(s, ui, m) {
  const a = ((120 + 300 * scaleOf(SCALE, s).position(+ends(s)[1])) * Math.PI) / 180,
    r = s.markRadius + 14;
  return [62 + r * Math.cos(a) - 12, 62 + r * Math.sin(a) - 5, 24, 10];
}

export function maxLabelBox(s, ui, m) {
  const a = ((120 + 300 * 1) * Math.PI) / 180,
    r = s.markRadius + 14;
  return [62 + r * Math.cos(a) - 12, 62 + r * Math.sin(a) - 5, 24, 10];
}

// A seven-segment digit at (x, y), w by h: each segment a slanted bar with pointed ends; on, dark; off, a ghost of it -
// as a reflective liquid-crystal display shows them
const SEGS = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", C: "adef", F: "aefg" };
function segments(ch, x, y, w, h, t) {
  const sl = 0.12, X = (px, py) => (x + px + (h - py) * sl).toFixed(2), Y = (py) => (y + py).toFixed(2);
  const bar = (x0, y0, x1, y1) => {   // (a bar from (x0, y0) to (x1, y1), t thick, its ends pointed)
    const hz = y0 === y1, q = t / 2;
    const pts = hz ? [[x0, y0], [x0 + q, y0 - q], [x1 - q, y1 - q], [x1, y1], [x1 - q, y1 + q], [x0 + q, y0 + q]]
                   : [[x0, y0], [x0 + q, y0 + q], [x1 + q, y1 - q], [x1, y1], [x1 - q, y1 - q], [x0 - q, y0 + q]];
    return "M" + pts.map(([a, b]) => X(a, b) + " " + Y(b)).join("L") + "Z";
  };
  const m = h / 2, g = 0.6;
  const all = { a: bar(g, 0, w - g, 0), b: bar(w, g, w, m - g), c: bar(w, m + g, w, h - g), d: bar(g, h, w - g, h), e: bar(0, m + g, 0, h - g), f: bar(0, g, 0, m - g), g: bar(g, m, w - g, m) };
  const on = SEGS[ch] ?? "";
  let lit = "", ghost = "";
  for (const k of "abcdefg") (on.includes(k) ? (lit += all[k]) : (ghost += all[k]));
  return { lit, ghost };
}

export function lcdFace(s, ui, m) {
  const t0 = reading(s, Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)));
  const f = Math.round(s.lcdUnit ?? 0) === 1, v = Math.round(f ? (t0 * 9) / 5 + 32 : t0);
  const text = String(Math.min(99, Math.max(-9, v))).padStart(2, " ");
  // (the glass: a reflective grey-green, a shade at its top edge; the digits 12 wide and 20 high, the unit smaller)
  const w = 9, h = 17, th = 2.2, x0 = 41, y0 = 52;
  let lit = "", ghost = "";
  [...text].forEach((c, i) => { const d = segments(c, x0 + i * (w + 4), y0, w, h, th); lit += d.lit; ghost += d.ghost; });
  const u = segments(f ? "F" : "C", x0 + 2 * (w + 4) + 6, y0 + 6, 6, 11, 1.6);
  lit += u.lit; ghost += u.ghost;
  // (its colours the state's: the glass lcdColor, lighter at the top left; the digits lcdInk at lcdInkOpacity, their
  // ghosts faint; under them a soft shadow, lcdShadow strong, as the crystal casts on the backplate)
  const ink = s.lcdInk ?? "#1c2a6a", glass = s.lcdColor ?? "#d4ecff", op = s.lcdInkOpacity ?? 0.75, sh = s.lcdShadow ?? 0.35;
  const deg = `<circle cx="${x0 + 2 * (w + 4) + 3.2}" cy="${y0 + 2.2}" r="1.5" fill="none" stroke="${ink}" stroke-width="1.1"/>`;
  return `<defs><radialGradient id="lcdg" cx="0.42" cy="0.3" r="0.85"><stop offset="0" stop-color="${glass}"/><stop offset="1" stop-color="${glass}" stop-opacity="0.82"/></radialGradient>` +
    `<filter id="lcds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0.7" dy="0.9" stdDeviation="0.6" flood-color="#000000" flood-opacity="${sh}"/></filter></defs>` +
    `<circle cx="62" cy="62" r="27.5" fill="#0b1d2a"/><circle cx="62" cy="62" r="27.5" fill="url(#lcdg)"/>` +
    `<path d="${ghost}" fill="${ink}" opacity="0.07"/>` +
    `<g filter="url(#lcds)" opacity="${op}"><path d="${lit}" fill="${ink}"/>${deg}</g>`;
}

// The pointer's outlines, as points: a dot, a line, a tip, at the value's angle round the knob's centre (62, 62)
const markAngle = (s, m) => ((120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))) * Math.PI) / 180;
const atAngle = (t) => (r, o) => [62 + r * Math.cos(t) - o * Math.sin(t), 62 + r * Math.sin(t) + o * Math.cos(t)];
const dotPoints = (s, ui, m) => {
  const p = atAngle(markAngle(s, m));
  return Array.from({ length: 24 }, (_, i) => {
    const u = (i / 24) * 2 * Math.PI;
    return p(32.3 + 1.9 * Math.cos(u), 1.9 * Math.sin(u));
  });
};
const linePoints = (s, ui, m) => {
  const p = atAngle(markAngle(s, m)), h = 1.5 / 2;
  return [p(29, -h), p(35.5, -h), p(35.5, h), p(29, h)];
};
const tipPoints = (s, ui, m) => {
  const p = atAngle(markAngle(s, m)), q = 2.3, r = 32.3;
  return [p(r + q, 0), p(r - q * 0.8, -q * 0.95), p(r - q * 0.8, q * 0.95)];
};
const markPoints = (s, ui, m) => [dotPoints, linePoints, tipPoints][Math.min(2, Math.max(0, Math.round(s.markStyle)))](s, ui, m);

// a closed outline's path data, moved by (-x0, -y0): into the coordinates of a box at (x0, y0)
const outline = (pts, x0 = 0, y0 = 0) => pts.map(([x, y], i) => (i ? "L" : "M") + (x - x0).toFixed(3) + " " + (y - y0).toFixed(3)).join("") + "Z";

export const pointerDot = (s, ui, m) => outline(dotPoints(s, ui, m));
export const pointerLine = (s, ui, m) => outline(linePoints(s, ui, m));
export const pointerTip = (s, ui, m) => outline(tipPoints(s, ui, m));

// The pointer drawn at the scale's start, for its layers to turn it to the value (rotate): the same outline at every
// value, never drawn again as the value moves
const atStart = (f) => (s, ui, m) => f({ ...s, volume: 0 }, ui, { ...m, v: 0, ve: 0 });
export const pointerDotStill = atStart(pointerDot), pointerLineStill = atStart(pointerLine), pointerTipStill = atStart(pointerTip);

export function pointerShine(s, ui, m) {
  return 0.5 + 0.5 * Math.cos(((120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)) - m.light) * Math.PI) / 180);
}

// The box round the mark at its value, so the sheen's gradient turns about the mark's own centre, not the knob's (the
// sheen does not rotate: its light stays put while the mark moves under it)
export function markBox(s, ui, m) {
  const pts = markPoints(s, ui, m), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0];
}

// the mark's outline, whichever style it is, for the sheen laid over it: in its box's coordinates (a path's d is in
// its layer's box, so the outline moves to the box's origin)
export function markShape(s, ui, m) {
  const [x0, y0] = markBox(s, ui, m);
  return outline(markPoints(s, ui, m), x0, y0);
}
```

## controls/color.js

From the `controls` library, shared by the examples.

```js
/**
 * Colour functions, for themes and drawings: colours made from others, mixed in OKLab so a step looks as large at any
 * lightness. Colours are hex strings (#rgb, #rrggbb); the results are #rrggbb.
 *
 *   mix("#1d1730", "#ffffff", 0.1)   // a tenth of the way to white
 *   lighten(c, 0.1), darken(c, 0.1)  // toward white, toward black
 *   toward(c, ink, 0.05)             // a step toward another colour (an ink, an accent)
 */

const hex = (c) => {
  let h = c.replace("#", "");
  if (h.length === 3) h = [...h].map((x) => x + x).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** sRGB hex to OKLab [L, a, b]. */
export function oklab(c) {
  const [r, g, b] = hex(c).map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** OKLab [L, a, b] to sRGB hex (held within the gamut). */
export function fromOklab([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return "#" + rgb.map((v) => Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, "0")).join("");
}

/** `t` of the way from a to b (0: a, 1: b), in OKLab. */
export function mix(a, b, t) {
  const p = oklab(a), q = oklab(b);
  return fromOklab(p.map((v, i) => v + (q[i] - v) * t));
}

export const lighten = (c, t) => mix(c, "#ffffff", t);
export const darken = (c, t) => mix(c, "#000000", t);
export const toward = (c, other, t) => mix(c, other, t);
```

## controls/detents.js

From the `controls` library, shared by the examples.

```js
/**
 * Marks a value (0 to 1) can rest on, shared by the snap and wheel behaviours: the scale's marks (zones.js - even, or in
 * zones), majors and subdivisions, each level pulling with its own `strength` (0 to 1: a pull; above 1, up to 8: the
 * value also held on the mark, the more the stronger - never all the way to the next, so it can always be moved on);
 * `snap` off leaves the value free, held on a mark only across `microSnap`. Each setting is a number, or the name of a
 * state key that holds it. Pulls and holds are measured in marks - between one mark and the next a step - so a scale
 * whose marks are spaced unevenly feels the same at every mark.
 */
import { scaleOf } from "./zones.js";

export function detents(o) {
  // a setting: its number, or the state's value under the name it gives
  const at = (s, k, d) => {
    const v = o[k];
    return v == null ? d : typeof v === "string" ? (s[v] ?? d) : v;
  };
  const key = o.value || "value";
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const pull = (s, level) => {
    const v = (o.strength || [1, 1])[level];
    return Math.min(8, Math.max(0, typeof v === "string" ? (s[v] ?? 0) : (v ?? 0)));
  };
  const snaps = (s) => !!at(s, "snap", 1);
  const marksOf = (s) => scaleOf(o, s).marks;
  // (a position as marks counted - 2.5: half way from the third mark to the fourth - and back)
  const toIdx = (ms, v) => {
    if (v <= ms[0].p) return 0;
    for (let i = 0; i < ms.length - 1; i++) if (v <= ms[i + 1].p) return i + (v - ms[i].p) / (ms[i + 1].p - ms[i].p || 1);
    return ms.length - 1;
  };
  const fromIdx = (ms, x) => {
    const i = Math.min(ms.length - 2, Math.max(0, Math.floor(x)));
    return ms[i].p + (x - i) * (ms[i + 1].p - ms[i].p);
  };

  /** The value as felt while it moves: pulled toward the nearest mark (continuous, never backwards). */
  const detent = (v, s) => {
    const ms = marksOf(s);
    if (ms.length < 2) return v;
    const X = toIdx(ms, v);
    const h = Math.round(X);
    const d = X - h;
    if (!snaps(s)) {
      // snap off: no pull; a mark held only across a hair, that much taken out of the travel, so there is no jump
      const z = Math.min(0.45, Math.max(0, at(s, "microSnap", 0)));
      if (!z) return v;
      const a = Math.abs(d);
      return fromIdx(ms, h + (a <= z ? 0 : ((Math.sign(d) * (a - z)) / (0.5 - z)) * 0.5));
    }
    // (a strength above 1 holds the value on its mark across hold(k) of the way to the next mark of its level each side -
    // 0.45 (1 - 1/k): 0.225 at 2, 0.34 at 4, 0.39 at 8, never all of it - the rest of the travel spread over what is left;
    // still continuous, and never backwards)
    const hold = (k) => (k > 1 ? 0.45 * (1 - 1 / k) : 0);
    // first the majors' hold, measured between majors - a strong one holds across its subdivisions' gaps too - then the
    // marks' own: each held by its level's strength, and pulled toward
    const majors = ms.map((m, i) => (m.level === 0 ? i : -1)).filter((i) => i >= 0);
    let x = X;
    const zm = hold(pull(s, 0));
    if (zm > 0 && majors.length > 1) {
      let j = 0; while (j < majors.length - 2 && X > majors[j + 1]) j++;
      const a = majors[j], b = majors[j + 1], step = b - a, u = X - a, r = zm * step;
      x = a + (u <= r ? 0 : u >= step - r ? step : ((u - r) / (step - 2 * r)) * step);
    }
    const h2 = Math.round(x), major = ms[h2].level === 0, k = major ? pull(s, 0) : pull(s, 1);
    const d2 = x - h2, z = major ? 0 : hold(k), a = Math.abs(d2);   // (a major held once, by the first)
    const e = a <= z ? 0 : (Math.sign(d2) * (a - z)) / (0.5 - z) * 0.5;
    const p = Math.min(1, k);
    return fromIdx(ms, h2 + e - (p * Math.sin(2 * Math.PI * e)) / (2 * Math.PI));
  };

  // the marks it settles on: subdivisions too when they pull, else the majors; none, snap off
  const settling = (s) => {
    if (!snaps(s)) return [];
    const ms = marksOf(s);
    if (pull(s, 1) > 0 && ms.some((m) => m.level === 1)) return ms;
    return pull(s, 0) > 0 ? ms.filter((m) => m.level === 0) : [];
  };

  /** Where it settles: the closest mark of a level that snaps, else where it is. */
  const nearest = (v, s) => {
    const ms = settling(s);
    if (!ms.length) return v;
    return ms.reduce((b, m) => (Math.abs(m.p - v) < Math.abs(b - v) ? m.p : b), ms[0].p);
  };

  /** The next mark it settles on from v, dir steps along (a wheel's notch); snap off, a fiftieth of the range a step. */
  const next = (v, dir, s) => {
    const ms = settling(s);
    if (!ms.length || !dir) return clamp(v + dir / 50);
    const here = ms.reduce((b, m, i) => (Math.abs(m.p - v) < Math.abs(ms[b].p - v) ? i : b), 0);
    return ms[Math.min(ms.length - 1, Math.max(0, here + dir))].p;
  };

  /** One step between marks that snap, else a fiftieth of the range (an even scale's; next() for any). */
  const step = (s) => { const ms = settling(s); return ms.length > 1 ? 1 / (ms.length - 1) : 1 / 50; };

  return { at, key, clamp, detent, nearest, next, step, marks: marksOf };
}
```

## controls/drag.behaviour.js

From the `controls` library, shared by the examples.

```js
/**
 * A value dragged by the pointer, from anywhere on the widget - freely: compose controls/snap with it for marks. `axis`:
 * - "y": up is more; "x": right is more; "both": up and right both count;
 * - "angle": the value follows the pointer around the widget's centre, clockwise is more, `sweep` degrees (300) for
 *   the whole range: for those who take a knob by its mark and turn it;
 * - "auto": the knob follows the pointer ("angle") wherever it is taken - the knurl, the disk, the arc, the marks -
 *   as a real knob would; a press near its centre (within `centre`, a share of the width: 0.15 - a knob's cap, say),
 *   where an angle means little, drags straight ("both");
 * - or the name of a state key holding one of those.
 * `travel` (for the straight axes): the pixels for the whole range, a state key's, or "width" / "height" (its own,
 * less `inset`); `travelY`, the same for up and down alone (absent: `travel`). Let go, it reports the value as it is, for
 * what is composed with it to settle (controls/snap: on the nearest mark).
 */
import { detents } from "./detents.js";

const AXES = ["x", "y", "both", "angle", "auto"];

export default (o) => {
  const d = detents(o);
  const axisOf = (s) => {
    const a = o.axis ?? "y";
    return AXES.includes(a) ? a : AXES.includes(s[a]) ? s[a] : "y";
  };
  const travel = (s, ui) =>
    o.travel === "width" ? (ui?.w ?? 300) - (o.inset ?? 0)
    : o.travel === "height" ? (ui?.h ?? 300) - (o.inset ?? 0)
    : d.at(s, "travel", 300);
  const travelY = (s, ui) => (o.travelY == null ? travel(s, ui) : d.at(s, "travelY", 300));

  // The turn so far, as a share of the range, added up move by move: each move's angle around the centre against the
  // last one's, so a turn past half a circle never wraps back. Kept in state while the drag lasts (_turn, _turnAt,
  // _turnFrom: the press's angle, which tells a new drag from the one going on), and held within the range, so turning
  // back from a stop moves at once.
  const turned = (s0, dx, dy, ui, s) => {
    if (ui?.x == null || ui?.y == null) return {};
    const cx = ui.w / 2, cy = ui.h / 2;
    const from = Math.atan2(ui.y - dy - cy, ui.x - dx - cx);
    const now = Math.atan2(ui.y - cy, ui.x - cx);
    const same = s && s._turnFrom === from;
    let step = now - (same ? s._turnAt : from);
    if (step > Math.PI) step -= 2 * Math.PI;
    if (step < -Math.PI) step += 2 * Math.PI;
    const sweep = ((o.sweep ?? 300) * Math.PI) / 180;
    const v0 = d.clamp(s0[d.key] ?? 0);
    const turn = Math.min((1 - v0) * sweep, Math.max(-v0 * sweep, (same ? s._turn : 0) + step));
    return { share: turn / sweep, keep: { _turn: turn, _turnAt: now, _turnFrom: from } };
  };
  // auto: taken anywhere but its very centre, it follows the pointer round
  const offCentre = (dx, dy, ui) => ui?.x != null && Math.hypot(ui.x - dx - ui.w / 2, ui.y - dy - ui.h / 2) > (o.centre ?? 0.15) * ui.w;
  // how far the pointer moved along the axes this drag reads (up and right are more), and what to keep meanwhile
  const along = (s0, dx, dy, ui, s, axis) => {
    if (axis === "auto") axis = offCentre(dx, dy, ui) ? "angle" : "both";
    if (axis === "angle") return turned(s0, dx, dy, ui, s);
    const x = dx / Math.max(1, travel(s0, ui)), y = -dy / Math.max(1, travelY(s0, ui));
    return { share: axis === "x" ? x : axis === "both" ? x + y : y };
  };

  return {
    drag(s0, dx, dy, ui, s) {
      const { share = 0, keep = {} } = along(s0, dx, dy, ui, s, axisOf(s0));
      const v = d.clamp(s0[d.key] ?? 0) + share;
      return { [d.key]: d.clamp(v), ...keep };
    },
    release(s) {
      return { [d.key]: d.clamp(s[d.key] ?? 0) };
    },
  };
};
```

## controls/grip.js

From the `controls` library, shared by the examples.

```js
/**
 * A resize grip, for any Ooidget a host lets people resize: six dots in a corner triangle, each a small dimple (a
 * shadow under its lit face). Dragging it asks the host to resize - a command, resize, with how far the pointer has
 * moved since the press (dx, dy, in the widget's design units) and the phase: start, drag or end. The host decides
 * what a resize means (a window, a panel, a plug-in editor's size).
 *
 * Its colours are its state's (design tokens in the component), each with a plain default.
 */
export function grip(s, ui) {
  const lit = ui.hover || ui.down;
  const ink = lit ? (s.accent ?? "#a78bfa") : (s.ink ?? "#6f6878");
  const shade = s.shade ?? "#000000";
  const k = Math.min(ui.w, ui.h) / 22;
  const dots = [[17, 7], [17, 12], [12, 12], [17, 17], [12, 17], [7, 17]];
  const at = (x, y, dx = 0, dy = 0) => `<circle cx="${(x * k + dx).toFixed(2)}" cy="${(y * k + dy).toFixed(2)}" r="${(1.5 * k).toFixed(2)}"`;
  return `<g opacity="${lit ? 1 : 0.55}">` +
    dots.map(([x, y]) => `${at(x, y, 0.5 * k, 0.7 * k)} fill="${shade}" fill-opacity="0.35"/>`).join("") +
    dots.map(([x, y]) => `${at(x, y)} fill="${ink}"/>`).join("") + `</g>`;
}

export const behaviour = {
  press() { return { $cmd: "resize", $args: { phase: "start", dx: 0, dy: 0 } }; },
  drag(s0, dx, dy) { return { $cmd: "resize", $args: { phase: "drag", dx, dy } }; },
  release() { return { $cmd: "resize", $args: { phase: "end" } }; },
};
```

## controls/menu.js

From the `controls` library, shared by the examples.

```js
/**
 * A context menu's picture, for any Ooidget: a behaviour returns { $menu: [items] } (from its context handler, say) and
 * the runtime shows this component at the pointer with { items, hover, row, separator, pad }; choosing an item calls the
 * opener's menu(s, id, ui). An item is { id, label, shortcut?, checked?, disabled? }, or { separator: true }.
 *
 * Its colours and font are its state's (the component gives them as design tokens, so a theme recolours it); each has
 * a plain default for a bundle without those tokens.
 */
export function menu(s, ui) {
  const bg = s.bg ?? "#1d1a26", ink = s.ink ?? "#ece6f2", muted = s.muted ?? "#9a93a8";
  const accent = s.accent ?? "#a78bfa", onAccent = s.onAccent ?? "#1c1233", edge = s.edge ?? "#ffffff1a";
  const font = `${s.font ?? "Inter"}, Inter, system-ui, sans-serif`;
  const { row, separator, pad } = s;
  const w = ui.w;
  let out = `<rect x="0.5" y="0.5" width="${w - 1}" height="${ui.h - 1}" rx="6" fill="${bg}" stroke="${edge}"/>`;
  let y = pad;
  (s.items ?? []).forEach((it, i) => {
    if (it.separator) {
      out += `<line x1="${pad + 4}" y1="${y + separator / 2}" x2="${w - pad - 4}" y2="${y + separator / 2}" stroke="${edge}"/>`;
      y += separator;
      return;
    }
    const on = i === s.hover && !it.disabled;
    if (on) out += `<rect x="${pad}" y="${y}" width="${w - 2 * pad}" height="${row}" rx="4" fill="${accent}"/>`;
    const fg = on ? onAccent : ink;
    const op = it.disabled ? 0.4 : 1;
    const base = y + row / 2 + 4.5;
    if (it.checked) out += `<path d="M${pad + 8},${y + row / 2}l3,3l6,-7" fill="none" stroke="${fg}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/>`;
    out += `<text x="${pad + 24}" y="${base}" font-family="${font}" font-size="13" font-weight="500" fill="${fg}" opacity="${op}">${esc(it.label ?? "")}</text>`;
    if (it.shortcut) out += `<text x="${w - pad - 10}" y="${base}" font-family="${font}" font-size="12" text-anchor="end" fill="${on ? onAccent : muted}" opacity="${op}">${esc(it.shortcut)}</text>`;
    y += row;
  });
  return out;
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
```

## controls/scale.js

From the `controls` library, shared by the examples.

```js
/**
 * A scale for any Ooidget that draws an axis: values placed along 0..1, linear or logarithmic, and its marks.
 *
 *   const sc = scale({ min: 20, max: 20000, log: true });
 *   sc.place(1000)    // 0.566: where 1 kHz is along the axis
 *   sc.value(0.5)     // 632: the value halfway
 *   sc.marks({ minors: 1 })   // [{ value, at, major }]: majors on 1-2-5 (and the ends), `minors` between each two,
 *                             // equally spaced on the axis - for a logarithmic scale, at the geometric means
 *
 * Its marks are the ones a value snaps to (snapTo), majors more strongly than minors.
 */
export function scale({ min, max, log = false }) {
  const lo = log ? Math.log(min) : min, hi = log ? Math.log(max) : max;
  const place = (v) => ((log ? Math.log(v) : v) - lo) / (hi - lo);
  const value = (u) => { const x = lo + u * (hi - lo); return log ? Math.exp(x) : x; };

  /** The majors: the ends, and every 1, 2 and 5 times a power of ten between them. */
  const majors = () => {
    const out = new Set([min, max]);
    const span = Math.abs(max - min);
    const step = log ? null : 10 ** Math.floor(Math.log10(span / 5));
    if (log) {
      for (let d = 10 ** Math.floor(Math.log10(min)); d <= max; d *= 10) for (const k of [1, 2, 5]) { const v = k * d; if (v > min && v < max) out.add(v); }
    } else {
      for (const k of [1, 2, 5]) if (span / (k * step) <= 10) { for (let v = Math.ceil(min / (k * step)) * k * step; v < max; v += k * step) out.add(+v.toPrecision(12)); break; }
    }
    return [...out].sort((a, b) => a - b);
  };

  /** Majors and the minors between them: `minors` between each two, equally spaced along the axis; or, with
   * `minors: "decade"` on a logarithmic scale, the usual ones - every whole multiple of each decade (30, 40, 60 ... 90). */
  const marks = ({ minors = 1 } = {}) => {
    const ms = majors();
    const out = [];
    if (minors === "decade") {
      for (const v of ms) out.push({ value: v, at: place(v), major: true });
      for (let d = 10 ** Math.floor(Math.log10(min)); d <= max; d *= 10) for (let k = 2; k <= 9; k++) {
        const v = k * d;
        if (v > min && v < max && !ms.includes(v)) out.push({ value: v, at: place(v), major: false });
      }
      return out.sort((a, b) => a.at - b.at);
    }
    ms.forEach((v, i) => {
      out.push({ value: v, at: place(v), major: true });
      if (i === ms.length - 1) return;
      for (let k = 1; k <= minors; k++) {
        const at = place(v) + ((place(ms[i + 1]) - place(v)) * k) / (minors + 1);
        out.push({ value: value(at), at, major: false });
      }
    });
    return out;
  };

  /** A place (0..1) drawn to the nearest mark within reach (in the same units as `length`, the axis's): majors
   * within `major`, minors within `minor`; otherwise as it is. */
  const snapTo = (u, length, { major = 6, minor = 3, minors = 1 } = {}) => {
    let best = null;
    for (const m of marks({ minors })) {
      const d = Math.abs(m.at - u) * length;
      if (d < (m.major ? major : minor) && (best == null || d < best.d || (m.major && !best.major && d <= best.d))) best = { d, at: m.at, major: m.major };
    }
    return best ? best.at : u;
  };

  return { place, value, majors, marks, snapTo };
}
```

## controls/snap.behaviour.js

From the `controls` library, shared by the examples.

```js
/**
 * Snapping, for any control that sets a value - a knob's drag, a slider, a wheel, a field's arrows - composed with it:
 * `"behaviour": [{ "use": "controls/drag", "value": "volume" }, { "use": "controls/snap", "value": "volume", "steps": 11 }]`.
 * It moves nothing itself: it constrains what the others make of an event. While the value moves it is pulled toward
 * the marks (each level by its `strength`; `snap` off, held only across `microSnap`); let go, it settles on the nearest
 * mark that snaps (see detents.js for the settings).
 */
import { detents } from "./detents.js";

export default (o) => {
  const d = detents(o);
  return {
    constrain(change, event, s) {
      if (!(d.key in change) || typeof change[d.key] !== "number") return;
      const v = d.clamp(change[d.key]);
      // (let go, or a step at a time: on a mark; moving: pulled toward the marks, as felt)
      const settled = event === "release" || event === "wheel" || event === "key";
      return { ...change, [d.key]: d.clamp(settled ? d.nearest(v, s) : d.detent(v, s)) };
    },
  };
};
```

## controls/wheel.behaviour.js

From the `controls` library, shared by the examples.

```js
/**
 * A value turned by the mouse wheel (or a watch's crown, which falls back to the wheel): a mark per notch when its
 * marks snap, else a fiftieth of the range (see detents.js) - compose controls/snap with it to land on them. `reverse`:
 * true turns it the other way.
 */
import { detents } from "./detents.js";

export default (o) => {
  const d = detents(o);
  return {
    wheel(s, notches) {
      const n = (o.reverse ? -1 : 1) * Math.sign(notches) * Math.max(1, Math.round(Math.abs(notches)));
      return { [d.key]: d.next(s[d.key] ?? 0, n, s) };   // (to the next mark it settles on, however far apart)
    },
  };
};
```

## controls/zones.js

From the `controls` library, shared by the examples.

```js
/**
 * A scale's marks, and the values along it. A control's value is a position, 0 to 1, along its travel; its scale says
 * what each position stands for and where the marks are:
 * - even: `steps` majors with `subdivisions` between, every `longEvery`th major long;
 * - zoned: `zones`, each `{ from, to, curve, share, round }` - a stretch of values over a `share` of the travel
 *   (absent: equal shares), `"linear"` or `"log"` (absent: linear) - its marks its range halved: a major half way,
 *   the half rounded to `round` (absent: 1) - 5 + round((21 - 5) / 2) = 13 - then each gap between its marks halved
 *   so again, `subdivisions` times over; a long one at each zone's ends. 5 to 21 over half a thermostat's sweep and 21
 *   to 30 over the other: 13; 9, 17; 7, 11, 15, 19 - and 26; 24, 28; 23, 25, 27, 29. A zone may give `major` and
 *   `minor` instead: a mark every `minor` of value, a major every `major`.
 * Each setting is a number (or list), or the name of a state key that holds it.
 *
 *   scaleOf(o, s)   { marks: [{ p, v, level, long }] in order - level 0 a major, 1 a subdivision - value(p), position(v) }
 */

const at = (o, s, k, d) => { const v = o[k]; return v == null ? d : typeof v === "string" ? (s[v] ?? d) : v; };

export function scaleOf(o, s) {
  const zones = at(o, s, "zones", null);
  if (Array.isArray(zones) && zones.length) return zoned(zones, Math.max(0, Math.round(at(o, s, "subdivisions", 1))));
  const per = Math.max(0, Math.round(at(o, s, "subdivisions", 0))) + 1;
  const n = (Math.max(2, Math.round(at(o, s, "steps", 11))) - 1) * per;
  const le = Math.max(1, Math.round(at(o, s, "longEvery", 1)));
  const marks = [];
  for (let i = 0; i <= n; i++) marks.push({ p: i / n, v: i / n, level: i % per === 0 ? 0 : 1, long: i % per === 0 && (i / per) % le === 0 });
  return { marks, value: (p) => p, position: (v) => v };
}

function zoned(zones, depth) {
  const total = zones.reduce((t, z) => t + (z.share ?? 1), 0);
  let start = 0;
  const zs = zones.map((z) => { const share = (z.share ?? 1) / total, r = { ...z, start, share }; start += share; return r; });
  const log = (z) => z.curve === "log" && z.from > 0 && z.to > 0;
  // (within a zone: its share of the travel, straight or by the logarithm of the value)
  const tOf = (z, v) => (log(z) ? Math.log(v / z.from) / Math.log(z.to / z.from) : (v - z.from) / (z.to - z.from));
  const vOf = (z, t) => (log(z) ? z.from * (z.to / z.from) ** t : z.from + t * (z.to - z.from));
  const position = (v) => {
    const z = zs.find((z) => v <= z.to) ?? zs[zs.length - 1];
    return Math.min(1, Math.max(0, z.start + Math.min(1, Math.max(0, tOf(z, v))) * z.share));
  };
  const value = (p) => {
    const z = zs.find((z) => p <= z.start + z.share + 1e-9) ?? zs[zs.length - 1];
    return vOf(z, Math.min(1, Math.max(0, (p - z.start) / z.share)));
  };
  const marks = [];
  const round = (x) => +x.toFixed(6);
  zs.forEach((z, i) => {
    if (z.minor == null && z.major == null) {
      // (halved: half way a major - the half rounded - then each gap between the marks there are halved again, depth
      // times over; a gap too small to halve left as it is. In a logarithmic zone, half way by the logarithm)
      const q = z.round ?? 1, rnd = (v) => round(Math.round(v / q) * q);
      const half = (a, b) => (log(z) ? rnd(Math.sqrt(a * b)) : round(a + rnd((b - a) / 2)));
      if (i === 0) marks.push({ p: position(z.from), v: z.from, level: 0, long: true });
      let edges = [z.from, z.to];
      const own = [];
      for (let L = 1; L <= depth + 1; L++) {
        const next = [edges[0]];
        for (let k = 1; k < edges.length; k++) {
          const a = edges[k - 1], b = edges[k], m = half(a, b);
          if (m > a && m < b) { next.push(m); own.push({ p: position(m), v: m, level: L === 1 ? 0 : 1, long: false }); }
          next.push(b);
        }
        edges = next;
      }
      marks.push(...own.sort((a, b) => a.p - b.p), { p: position(z.to), v: z.to, level: 0, long: true });
      return;
    }
    const minor = z.minor ?? z.major ?? (z.to - z.from), major = z.major ?? minor;
    const first = Math.ceil(round(z.from / minor)) * minor;
    for (let v = first; v <= z.to + 1e-9; v = round(v + minor)) {
      if (i > 0 && Math.abs(v - z.from) < 1e-9) continue;   // (a zone's start is the last one's end)
      const edge = Math.abs(v - z.from) < 1e-9 || Math.abs(v - z.to) < 1e-9;
      const isMajor = edge || Math.abs(v / major - Math.round(v / major)) < 1e-9;
      marks.push({ p: position(v), v: round(v), level: isMajor ? 0 : 1, long: edge });
    }
    if (marks.length === 0 || Math.abs(marks[marks.length - 1].v - z.to) > 1e-9) marks.push({ p: position(z.to), v: z.to, level: 0, long: true });
  });
  if (!marks.length || marks[0].p > 1e-9) marks.unshift({ p: 0, v: zs[0].from, level: 0, long: true });
  return { marks, value, position };
}
```

</div>
