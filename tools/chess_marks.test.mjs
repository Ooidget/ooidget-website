// The valid moves: the area's dashed border alone, no fill over the board
//   node --test website/tools/chess_marks.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('outlines: a piece on a dark square is found too - sprite ids are strings', () => {
  const s = fs.readFileSync(new URL('../examples/chess/host/game.js', import.meta.url), 'utf8')
  assert.ok(s.includes("sp.get(ids[s] + '')") && !s.includes('sp.get(ids[s]) '))
})

test('valid moves: a border, no background', () => {
  const s = fs.readFileSync(new URL('../examples/chess/host/game.js', import.meta.url), 'utf8')
  assert.ok(!s.includes('url(#glow)') && !s.includes('id="glow"'))
  assert.ok(s.includes('stroke-width="${pen.width}"') && !s.includes('(v / mm)'), 'its width in the board\'s millimetres: it scales with the zoom')
})
