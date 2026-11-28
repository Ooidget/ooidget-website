// The page's rules, as the page loads them: every piece guarding a square is told, not only the first
//   node --test website/tools/chess_guards.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { loadRules, startPosition, attackers, sqName } from '../examples/chess/host/rules.js'

test('attackers: d7 at the start is guarded by the king, queen, bishop and knight', async () => {
  const bytes = fs.readFileSync(new URL('../examples/chess/host/chess.wasm', import.meta.url))
  const f = globalThis.fetch; globalThis.fetch = async () => new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } })
  try { await loadRules('chess.wasm') } finally { globalThis.fetch = f }
  const g = startPosition(), d7 = 51
  const by = attackers(g.b, d7, false).map(sqName).sort()
  assert.deepEqual(by, ['b8', 'c8', 'd8', 'e8'])
})
