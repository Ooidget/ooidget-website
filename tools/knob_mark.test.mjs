// The knob's mark sheen: drawn on the pointer, in its box's coordinates, for every mark style and value
//   node --test website/tools/knob_mark.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

// the component's module, its library imports (./controls/x.js in the bundle) pointed at examples/library
const lib = new URL('../examples/library/controls/', import.meta.url).href
const src = fs.readFileSync(new URL('../examples/knob/temp_control.js', import.meta.url), 'utf8').replace(/"\.\/controls\//g, `"${lib}`)
const { markBox, markShape, pointerDot, pointerLine, pointerTip } = await import('data:text/javascript,' + encodeURIComponent(src))

const nums = (d) => d.match(/-?\d+(\.\d+)?/g).map(Number)
const points = (d) => { const n = nums(d); return n.filter((_, i) => i % 2 === 0).map((x, i) => [x, n[2 * i + 1]]) }
const shapes = [pointerDot, pointerLine, pointerTip]

for (const markStyle of [0, 1, 2]) for (const v of [0, 0.25, 0.5, 0.9, 1]) {
  test(`sheen over the pointer: style ${markStyle}, value ${v}`, () => {
    const s = { markStyle, volume: v }, m = { v, ve: v }
    const [x0, y0, w, h] = markBox(s, {}, m)
    const sheen = points(markShape(s, {}, m)), pointer = points(shapes[markStyle](s, {}, m))
    assert.equal(sheen.length, pointer.length)
    // the sheen's outline, moved back from its box, is the pointer's outline
    sheen.forEach(([x, y], i) => {
      assert.ok(Math.abs(x + x0 - pointer[i][0]) < 0.002 && Math.abs(y + y0 - pointer[i][1]) < 0.002, `point ${i}`)
      assert.ok(x >= -0.001 && y >= -0.001 && x <= w + 0.001 && y <= h + 0.001, `point ${i} inside the box`)
    })
    // and the box sits on the ring, where the pointer is, never beside the knob
    const cx = x0 + w / 2 - 62, cy = y0 + h / 2 - 62, r = Math.hypot(cx, cy)
    assert.ok(r > 29 && r < 36 && w < 8 && h < 8, `box ${[x0, y0, w, h]}`)
  })
}
