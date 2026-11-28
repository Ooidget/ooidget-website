// The chess example's baked layers: each piece's reflection only where its mirror image is - not the squares' seams or two
// traces' grain over the whole tile (a milky film over the board, a grid on the table round the frame)
//   node --test tools/chess_layers.test.mjs   [CHESS_LAYERS=<a layers folder>; examples/chess/layers and layers4k by default]

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// (QOI, its four channels as stored)
const qoi = (b) => {
  const w = b.readUInt32BE(4), h = b.readUInt32BE(8), px = new Uint8Array(w * h * 4), idx = new Uint8Array(256)
  let r = 0, g = 0, bl = 0, a = 255, p = 14, run = 0
  for (let o = 0; o < px.length; o += 4) {
    if (run) run--
    else {
      const c = b[p++]
      if (c === 0xfe) { r = b[p++]; g = b[p++]; bl = b[p++] }
      else if (c === 0xff) { r = b[p++]; g = b[p++]; bl = b[p++]; a = b[p++] }
      else if (c >> 6 === 0) { r = idx[c * 4]; g = idx[c * 4 + 1]; bl = idx[c * 4 + 2]; a = idx[c * 4 + 3] }
      else if (c >> 6 === 1) { r = (r + ((c >> 4) & 3) - 2) & 255; g = (g + ((c >> 2) & 3) - 2) & 255; bl = (bl + (c & 3) - 2) & 255 }
      else if (c >> 6 === 2) { const dg = (c & 63) - 32, d = b[p++]; g = (g + dg) & 255; r = (r + dg - 8 + (d >> 4)) & 255; bl = (bl + dg - 8 + (d & 15)) & 255 }
      else run = c & 63
      const k = ((r * 3 + g * 5 + bl * 7 + a * 11) % 64) * 4; idx[k] = r; idx[k + 1] = g; idx[k + 2] = bl; idx[k + 3] = a
    }
    px[o] = r; px[o + 1] = g; px[o + 2] = bl; px[o + 3] = a
  }
  return { w, h, px }
}

const folders = process.env.CHESS_LAYERS ? [process.env.CHESS_LAYERS] : ['layers', 'layers4k'].map((f) => join(ROOT, 'examples/chess', f))
for (const dir of folders.filter((d) => existsSync(join(d, 'layers.json')))) {
  const rimOf = (x, y, T) => Math.min(x, y, T - 1 - x, T - 1 - y) < T / 8   // (a tile's outer eighth: the squares round the piece's, past its reach)
  test(`${dir}: each reflection kept to the piece's mirror image`, () => {
    const L = JSON.parse(readFileSync(join(dir, 'layers.json'), 'utf8')), T = L.tiles.size
    const R = qoi(readFileSync(join(dir, 'reflect.qoi')))
    for (const [name, [x0, y0]] of Object.entries(L.tiles.at)) {
      let lit = 0, rim = 0
      for (let y = 0; y < T; ++y) for (let x = 0; x < T; ++x) {
        const o = ((y0 + y) * R.w + x0 + x) * 4; if (!(R.px[o] | R.px[o + 1] | R.px[o + 2])) continue
        lit++; if (rimOf(x, y, T)) rim++
      }
      assert.equal(rim, 0, `${name}: ${rim} reflection pixels at the tile's rim`)
      assert.ok(lit < T * T * 0.2, `${name}: reflection over ${(100 * lit / (T * T)).toFixed(1)}% of the tile`)
    }
  })
  test(`${dir}: each shadow kept to the piece's reach - no squares' seams round it`, () => {
    const L = JSON.parse(readFileSync(join(dir, 'layers.json'), 'utf8')), T = L.tiles.size
    const C = qoi(readFileSync(join(dir, 'cover.qoi')))   // (green: the light the board keeps)
    for (const [name, [x0, y0]] of Object.entries(L.tiles.at)) {
      let rim = 0, all = 0
      for (let y = 0; y < T; ++y) for (let x = 0; x < T; ++x) if (rimOf(x, y, T)) { all++; if (C.px[((y0 + y) * C.w + x0 + x) * 4 + 1] < 250) rim++ }   // (darker by 2% or more: grain aside)
      assert.ok(rim < all * 0.01, `${name}: ${rim} of ${all} pixels at the tile's rim shadowed`)   // (a tall or wide piece's own shadow may just reach it; seams cover it)
    }
  })
}
