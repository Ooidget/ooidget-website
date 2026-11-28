---
title: Chess, the source
description: The project folder of the chess example: each component as JSON, each shared interaction as JavaScript.
---

<div class="doc mx-auto max-w-[900px] px-4 pt-12 pb-24 sm:px-6">

# Chess

The example's project folder, file by file: components as `name.json`, shared interactions as `name.behaviour.js`. [Run it](/demo/chess.html).

## chess.json

```json
{
  "about": "The chess game's line of text: whose move it is, what the engine played, how it ended - over a dark pill, IBM Plex Sans (its light text on it about 10:1). The board is baked as layers: the empty board once, and each piece's picture, shadow and reflection, put together on the GPU as the pieces move.",
  "widget": {
    "size": [480, 40],
    "state": { "status": "" },
    "layers": [
      { "shape": "rect", "frame": { "l": 0, "t": 0, "w": 480, "h": 40 }, "radius": 20, "effects": [{ "type": "fill", "color": "#1c1b1a", "opacity": 0.88 }] },
      { "text": "s.status", "frame": { "l": 18, "t": 10, "r": 18, "h": 20 }, "size": 14.5, "weight": 600, "font": "IBM Plex Sans", "fontFile": "fonts/IBMPlexSans.ttf", "color": "#f4f1ea", "align": "center" }
    ]
  }
}
```

## chess_clock.json

```json
{
  "about": "The chess clock, mirrored: White's time then White and its rating, a divider, Black and its rating then Black's time - each side's time left, the side to move's running, its name underlined; a rating ? while it is not known. Ten minutes a side; tenths of a second shown under twenty seconds. Its names in IBM Plex Sans, its times and ratings in IBM Plex Mono (each digit as wide as the next: they do not jump as they count), light on a dark pill: the times 18 px in from each end, each name and rating centred between its time and the divider, everything on one centre line. Its state set by the page.",
  "widget": {
    "size": [
      360,
      48
    ],
    "state": {
      "w": "10:00",
      "b": "10:00",
      "turn": "w",
      "we": "?",
      "be": "?"
    },
    "layers": [
      {
        "shape": "rect",
        "frame": {
          "l": 0,
          "t": 0,
          "w": 360,
          "h": 48
        },
        "radius": 24,
        "effects": [
          {
            "type": "fill",
            "color": "#1c1b1a",
            "opacity": 0.88
          }
        ]
      },
      {
        "shape": "rect",
        "frame": {
          "l": 179.5,
          "t": 14,
          "w": 1,
          "h": 20
        },
        "effects": [
          {
            "type": "fill",
            "color": "#f4f1ea",
            "opacity": 0.22
          }
        ]
      },
      {
        "text": "s.w",
        "frame": {
          "l": 18,
          "t": 13,
          "w": 60,
          "h": 22
        },
        "size": 17,
        "font": "IBM Plex Mono",
        "fontFile": "fonts/IBMPlexMono-Medium.ttf",
        "color": "#f4f1ea"
      },
      {
        "text": "s.b",
        "frame": {
          "l": 282,
          "t": 13,
          "w": 60,
          "h": 22
        },
        "size": 17,
        "font": "IBM Plex Mono",
        "fontFile": "fonts/IBMPlexMono-Medium.ttf",
        "color": "#f4f1ea",
        "align": "right"
      },
      {
        "svgExpr": "(() => { const gap = [[69, 180], [180, 291]], names = ['White', 'Black'], nw = [41, 37], el = [s.we, s.be], side = ['w', 'b']; let o = ''; for (let k = 0; k < 2; k++) { const r = '(' + el[k] + ')', rw = r.length * 7.5, tw = nw[k] + 6 + rw, x = (gap[k][0] + gap[k][1]) / 2 - tw / 2; o += `<text x=\"${x}\" y=\"29\" font-family=\"IBM Plex Sans, system-ui, sans-serif\" font-size=\"15\" font-weight=\"600\" fill=\"#d8d3c9\">${names[k]}</text><text x=\"${x + nw[k] + 6}\" y=\"29\" font-family=\"IBM Plex Mono, ui-monospace, monospace\" font-size=\"12.5\" fill=\"#a9a49a\">${r}</text>`; if (s.turn === side[k]) o += `<rect x=\"${x}\" y=\"35\" width=\"${nw[k]}\" height=\"2\" rx=\"1\" fill=\"#f4f1ea\" opacity=\".9\"/>` } return o })()"
      }
    ]
  }
}
```

## chess_controls.json

```json
{
  "about": "The game's controls, as a transport's: undo and redo (your move with Stockfish's answer), then pause or resume, surrender, offer or accept a draw (on when Stockfish would agree to one - lit when it offers), and start again; then tips, on or off (a bulb, lit when on). Its icons drawn as strokes, light on the dark pill; the one under the pointer lit by a soft disc, pressed a little brighter; one that cannot be used now dimmed. Its state set by the page; pressing one sends its name to the page.",
  "widget": {
    "size": [326, 48],
    "state": { "undo": false, "redo": false, "paused": false, "playing": false, "tips": false, "draw": false, "offer": false },
    "regions": { "undo": [6, 4, 40, 40], "redo": [48, 4, 40, 40], "pause": [104, 4, 40, 40], "resign": [146, 4, 40, 40], "draw": [188, 4, 40, 40], "restart": [230, 4, 40, 40], "tips": [280, 4, 40, 40] },
    "layers": [
      { "shape": "rect", "frame": { "l": 0, "t": 0, "w": 326, "h": 48 }, "radius": 24, "effects": [{ "type": "fill", "color": "#1c1b1a", "opacity": 0.88 }] },
      { "shape": "rect", "frame": { "l": 95.5, "t": 14, "w": 1, "h": 20 }, "effects": [{ "type": "fill", "color": "#f4f1ea", "opacity": 0.22 }] },
      { "shape": "rect", "frame": { "l": 274.5, "t": 14, "w": 1, "h": 20 }, "effects": [{ "type": "fill", "color": "#f4f1ea", "opacity": 0.22 }] },
      { "svgExpr": "(() => { const on = { undo: s.undo, redo: s.redo, pause: s.playing, resign: s.playing, draw: s.draw, restart: true, tips: true }; const at = { undo: 26, redo: 68, pause: 124, resign: 166, draw: 208, restart: 250, tips: 300 }; const icon = { undo: 'M8.5 5.75 4.5 9.25 8.5 12.75M4.5 9.25H15a4.5 4.5 0 0 1 0 9h-3', redo: 'M15.5 5.75 19.5 9.25 15.5 12.75M19.5 9.25H9a4.5 4.5 0 0 0 0 9h3', pause: s.paused ? 'M9 6.5v11l9-5.5z' : 'M9 6.5v11M15 6.5v11', resign: 'M7 20V4.5M7 5h10l-2.6 3.6L17 12.2H7', draw: 'M6.5 9.5h11M6.5 14.5h11', restart: 'M18.4 12.8a6.4 6.4 0 1 1-1.9-4.6M17.5 4.8v3.8h-3.8', tips: 'M9.5 17.5h5M10.5 20.5h3M12 3.5a5.6 5.6 0 0 0-3.4 10.1c.6.5 1 1.1 1 1.9v.5h4.8v-.5c0-.8.4-1.4 1-1.9A5.6 5.6 0 0 0 12 3.5z' }; let o = ''; for (const k of Object.keys(at)) { const lit = on[k] && (ui.region === k); const a = !on[k] ? 0.3 : k === 'tips' && !s.tips ? 0.5 : 1; if (k === 'draw' && s.offer && s.draw) o += `<circle cx=\"${at[k]}\" cy=\"24\" r=\"17\" fill=\"none\" stroke=\"#f4f1ea\" stroke-width=\"1.4\" opacity=\".75\"/>`; if (lit) o += `<circle cx=\"${at[k]}\" cy=\"24\" r=\"17\" fill=\"#f4f1ea\" opacity=\"${ui.down ? 0.2 : 0.11}\"/>`; o += `<path transform=\"translate(${at[k] - 12} 12)\" d=\"${icon[k]}\" fill=\"${(k === 'pause' && s.paused) || (k === 'tips' && s.tips) ? '#f4f1ea' : 'none'}\" fill-opacity=\"${k === 'tips' ? 0.3 : 1}\" stroke=\"#f4f1ea\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" opacity=\"${a}\"/>` } return o })()" }
    ],
    "interaction": "({ press(s, ui) { const on = { undo: s.undo, redo: s.redo, pause: s.playing, resign: s.playing, draw: s.draw, restart: true, tips: true }; return ui.region && on[ui.region] ? { $cmd: ui.region } : null } })"
  }
}
```

## chess_elo.json

```json
{
  "about": "Stockfish's strength, chosen before a game: five levels by Elo rating (Stockfish's own limited strength, 1320 to 3190). The level under the pointer lit; pressing one starts the game at it.",
  "widget": {
    "size": [300, 292],
    "state": {},
    "regions": { "l0": [12, 56, 276, 42], "l1": [12, 100, 276, 42], "l2": [12, 144, 276, 42], "l3": [12, 188, 276, 42], "l4": [12, 232, 276, 42] },
    "layers": [
      { "shape": "rect", "frame": { "l": 0, "t": 0, "w": 300, "h": 292 }, "radius": 22, "effects": [{ "type": "fill", "color": "#1c1b1a", "opacity": 0.92 }] },
      { "text": "'Play Stockfish at'", "frame": { "l": 0, "t": 20, "w": 300, "h": 22 }, "size": 16, "weight": 600, "font": "IBM Plex Sans", "fontFile": "fonts/IBMPlexSans.ttf", "color": "#f4f1ea", "align": "center" },
      { "svgExpr": "(() => { const L = [['Beginner', 1350], ['Casual', 1600], ['Club', 1900], ['Expert', 2300], ['Master', 2800]]; let o = ''; L.forEach(([name, elo], k) => { const y = 56 + k * 44, lit = ui.region === 'l' + k; o += `<rect x=\"12\" y=\"${y}\" width=\"276\" height=\"40\" rx=\"12\" fill=\"#f4f1ea\" opacity=\"${lit ? (ui.down ? 0.2 : 0.12) : 0.05}\"/>`; o += `<text x=\"28\" y=\"${y + 25}\" font-family=\"IBM Plex Sans, system-ui, sans-serif\" font-size=\"14.5\" font-weight=\"600\" fill=\"#f4f1ea\">${name}</text>`; o += `<text x=\"272\" y=\"${y + 25}\" font-family=\"IBM Plex Mono, ui-monospace, monospace\" font-size=\"14\" fill=\"#cfcac0\" text-anchor=\"end\">${elo}</text>` }); return o })()" }
    ],
    "interaction": "({ press(s, ui) { return ui.region ? { $cmd: 'elo', $args: { k: +ui.region.slice(1) } } : null } })"
  }
}
```

## chess_marks.json

```json
{
  "about": "Over the board, under the pieces: where a held piece may go - the squares merged into one area (or a few), its corners rounded, its border dashed and marching slowly. Drawn in the board's own millimetres, the camera's projection its transform, so it lies on the board as the board is seen; the page sets it as the piece is held.",
  "widget": {
    "size": [600, 600],
    "state": { "svg": "" },
    "layers": [
      { "svgExpr": "s.svg" }
    ]
  }
}
```

## chess_promote.json

```json
{
  "about": "A pawn reaching the last rank: what it becomes - queen, rook, bishop or knight. Pressing one sends its choice to the page.",
  "widget": {
    "size": [
      264,
      76
    ],
    "state": {},
    "layers": [
      {
        "shape": "rect",
        "radius": 18,
        "frame": {
          "l": 0,
          "t": 0,
          "w": 264,
          "h": 76
        },
        "effects": [
          {
            "type": "fill",
            "color": "#1c1b1a",
            "opacity": 0.9
          }
        ]
      },
      {
        "shape": "rect",
        "frame": {
          "l": 8,
          "t": 8,
          "w": 56,
          "h": 60
        },
        "radius": 12,
        "effects": [
          {
            "type": "fill",
            "color": "#7d5cff",
            "opacity": 0.28
          }
        ]
      },
      {
        "shape": "rect",
        "frame": {
          "l": 72,
          "t": 8,
          "w": 56,
          "h": 60
        },
        "radius": 12,
        "effects": [
          {
            "type": "fill",
            "color": "#7d5cff",
            "opacity": 0.18
          }
        ]
      },
      {
        "shape": "rect",
        "frame": {
          "l": 136,
          "t": 8,
          "w": 56,
          "h": 60
        },
        "radius": 12,
        "effects": [
          {
            "type": "fill",
            "color": "#7d5cff",
            "opacity": 0.18
          }
        ]
      },
      {
        "shape": "rect",
        "frame": {
          "l": 200,
          "t": 8,
          "w": 56,
          "h": 60
        },
        "radius": 12,
        "effects": [
          {
            "type": "fill",
            "color": "#7d5cff",
            "opacity": 0.18
          }
        ]
      },
      {
        "text": "'♕'",
        "frame": {
          "l": 8,
          "t": 18,
          "w": 56,
          "h": 40
        },
        "size": 36,
        "color": "#f4f1ea",
        "align": "center"
      },
      {
        "text": "'♖'",
        "frame": {
          "l": 72,
          "t": 18,
          "w": 56,
          "h": 40
        },
        "size": 36,
        "color": "#f4f1ea",
        "align": "center"
      },
      {
        "text": "'♗'",
        "frame": {
          "l": 136,
          "t": 18,
          "w": 56,
          "h": 40
        },
        "size": 36,
        "color": "#f4f1ea",
        "align": "center"
      },
      {
        "text": "'♘'",
        "frame": {
          "l": 200,
          "t": 18,
          "w": 56,
          "h": 40
        },
        "size": 36,
        "color": "#f4f1ea",
        "align": "center"
      }
    ],
    "interaction": "({ press(s, ui) { return { $cmd: 'promote', $args: { k: Math.max(0, Math.min(3, Math.floor((ui.x - 4) / 64))) } } } })"
  }
}
```

## Credits

- The pieces' symbols in the coach's hint: Colin M. L. Burnett's chess set, [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces), BSD licence.
- The plant: "Potted Plant 04", [Poly Haven](https://polyhaven.com/a/potted_plant_04), CC0.
- The newspaper's photo: "Magnus Carlsen-2007.jpg" by Rorkhete, Wikimedia Commons, public domain.
- The engine: [Stockfish](https://stockfishchess.org), GPL.
- The pieces' sounds: "chess pieces.wav" by simone_ds, [Freesound](https://freesound.org/s/366065/), CC0; the chimes: Kenney's "Interface Sounds", [kenney.nl](https://kenney.nl), CC0.

</div>
