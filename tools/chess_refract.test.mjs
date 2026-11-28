// host/refract.js: the marks seen through a piece land where its map says, as strong as the light through
//   node --test website/tools/chess_refract.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bounds, through } from '../examples/chess/host/refract.js'

test('refract: a pixel shows the mark its ray lands on, dimmed by what comes through', () => {
  const T = 8, map = new Uint8Array(T * T * 4), range = 64, i = (2 * T + 3) * 4
  map[i] = Math.round((2 / range / 2 + 0.5) * 255); map[i + 1] = Math.round((1 / range / 2 + 0.5) * 255); map[i + 3] = 128   // (3,2) sees 2 right, 1 down
  const seen = bounds(map, T, 0, 0, T, range); assert.equal(seen.length, 5); assert.deepEqual(seen.slice(0, 4), [3, 2, 2, 1])
  const src = new Uint8ClampedArray(T * T * 4); src.set([9, 8, 7, 255], (3 * T + 5) * 4)
  const dst = through(seen, src, T, new Uint8ClampedArray(T * T * 4))
  assert.deepEqual([...dst.subarray(i, i + 4)], [9, 8, 7, 128])
  assert.equal(dst.reduce((a, v) => a + v, 0), 9 + 8 + 7 + 128)
})
