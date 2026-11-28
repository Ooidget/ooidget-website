// The rules of chess, from chess.wasm - src/Rules.cpp, the same code the native app plays by (src/RulesWasm.cpp its C
// interface). The page's positions stay as they were: { b (64 squares, a1 = 0, h8 = 63; FEN letters, white upper case, or
// null), white (to move), castle, ep, half, full }; a move { from, to, promo, double, enPassant, castle }.
const FILES = 'abcdefgh'
export const sqName = (s) => FILES[s & 7] + ((s >> 3) + 1)
let X = null, heap = null
const enc = new TextEncoder(), dec = new TextDecoder()
// (its few WASI imports answered: nothing it does writes or seeks)
const wasi = { fd_close: () => 0, fd_seek: () => 0, fd_write: () => 0 }
export async function loadRules (url) {
  const { instance } = await WebAssembly.instantiateStreaming(fetch(url), { wasi_snapshot_preview1: wasi })
  X = instance.exports; if (X._initialize) X._initialize()
}
// (text into its buffer, its answer back out)
function call (fn, text, ...args) {
  heap = new Uint8Array(X.memory.buffer); const at = X.chess_buffer()
  if (text != null) { const b = enc.encode(text); heap.set(b, at); heap[at + b.length] = 0 }
  const n = fn(...args); heap = new Uint8Array(X.memory.buffer)
  return dec.decode(heap.subarray(at, at + n))
}
export function fen (g) {
  const rows = []
  for (let r = 7; r >= 0; r--) {
    let row = '', empty = 0
    for (let f = 0; f < 8; f++) { const p = g.b[r * 8 + f]; if (!p) { empty++; continue } if (empty) { row += empty; empty = 0 } row += p }
    rows.push(row + (empty || ''))
  }
  return `${rows.join('/')} ${g.white ? 'w' : 'b'} ${g.castle || '-'} ${g.ep >= 0 ? sqName(g.ep) : '-'} ${g.half} ${g.full}`
}
export function fromFen (f) {
  const [place, side, castle, ep, half, full] = f.split(' '), b = new Array(64).fill(null)
  place.split('/').forEach((row, i) => { let file = 0; for (const c of row) { if (c >= '1' && c <= '8') file += +c; else b[(7 - i) * 8 + file++] = c } })
  return { b, white: side === 'w', castle: castle === '-' ? '' : castle, ep: ep === '-' ? -1 : (ep.charCodeAt(1) - 49) * 8 + ep.charCodeAt(0) - 97, half: +half, full: +full }
}
export const startPosition = () => fromFen(call(X.chess_start, null))
// (every move the side to play may make, legal: its own king not left attacked)
export function legalMoves (g) {
  return JSON.parse(call(X.chess_legal, fen(g))).map(([from, to, promo, dbl, ep, castle]) =>
    Object.assign({ from, to }, promo && { promo }, dbl && { double: true }, ep && { enPassant: true }, castle && { castle }))
}
// (the position after a move)
export const play = (g, m) => fromFen(call(X.chess_play, `${fen(g)}|${sqName(m.from)}${sqName(m.to)}${m.promo || ''}`))
// (the squares of byWhite's pieces attacking s, on a board as it stands)
export const attackers = (b, s, byWhite) => JSON.parse(call(X.chess_attackers, fen({ b, white: true, castle: '', ep: -1, half: 0, full: 1 }), s, byWhite ? 1 : 0))
export const attacked = (b, s, byWhite) => attackers(b, s, byWhite).length > 0
export const kingOf = (b, white) => b.indexOf(white ? 'K' : 'k')
