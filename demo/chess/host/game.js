// The chess example's host: the rules of chess, the board drawn by the baker's hybrid renderer, and Stockfish (in a worker)
// playing black. The Ooidget component is the game's line of text.

// ---- the rules: chess.wasm - src/Rules.cpp, the native app's own (rules.js); a1 = 0, h8 = 63
import { bounds, through } from './refract.js?v=e803a979f4'
import { loadRules, startPosition, legalMoves, play, fen, attackers, attacked, kingOf, sqName } from './rules.js?v=6960231766'
export { startPosition, legalMoves, play, fen }
await loadRules(new URL('./chess.wasm?v=e6b68c3b19', import.meta.url))
const isWhite = (p) => p && p === p.toUpperCase()

const uciOf = (m) => sqName(m.from) + sqName(m.to) + (m.promo || '')

// ---- the board: the baker's hybrid renderer - the empty board and each piece's layers (its picture, its shadow, its
// reflection) path traced by the baker from one orthographic camera (tools/chess/web_layers.py), put together here on the GPU by
// The baker's own compositor (its C++ as WebAssembly, its shader in WGSL). Moving a piece moves its layers; nothing is traced.
import { PIECES } from './pieces.js?v=0721640f20'
import { createLayers, loadComposite } from '../../layers.js?v=060360105c'
import { mountWidget } from '../../ooidget.js?v=c78d128748'
import { decodeQoi } from '../../qoi.js?v=a7632a31a0'

const LIFT = 18                                         // (a held piece's lift, mm)
const KINDS = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' }

async function loadLayers (base) {
  const S = await (await fetch(base + 'layers.json', { cache: 'no-cache' })).json()   // (its bake as it is now: asked again each time)
  const v = (f) => base + f + (S.baked ? '?v=' + S.baked : '')   // (each picture by its bake: never an earlier bake's, kept by a cache)
  const get = (f) => fetch(v(f)).then((r) => r.arrayBuffer()).then(decodeQoi)
  const [board, colour, cover, reflect] = await Promise.all([get('board.qoi'), get('colour.qoi'), get('cover.qoi'), get('reflect.qoi')])
  const refract = S.refract ? await get('refract.qoi').catch(() => null) : null   // (where a held glass piece's rays land)
  // (the pieces' shadows cast live, where they stand - when the bake has them: the set's receivers and each kind's shape)
  const bytes = (f) => fetch(v(f)).then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b))
  let live = null
  if (S.live && new URLSearchParams(location.search).has('live')) {   // (live shadows only asked for: ?live - a move costs 22 ms of the GPU's yet, the baked ones 6)
    const kinds = Object.entries(S.live.meshes), [archive, ...shapes] = await Promise.all([bytes(S.live.receivers), ...kinds.map(([, f]) => bytes(f))])
    live = { archive, scale: S.live.scale, x0: S.live.x0, y0: S.live.y0, meshes: Object.fromEntries(kinds.map(([k], i) => [k, shapes[i]])) }
  }
  // (RGBE, each pixel's light, kept as decoded - the GPU reads it so)
  return {
    S, live, refract, set: { rgbe: board.data, width: board.width, height: board.height },
    atlas: { colour: colour.data, cover: cover.data, reflect: reflect.data, width: colour.width, height: colour.height, tile: S.tiles.size },
    camera: { yaw: S.view.yaw, tilt: S.view.tilt, target: S.target, upp: S.upp }
  }
}

// (Stockfish's worker, its wasm named in the hash - by default it takes its own path's, which would drop the build's stamp)
const stockfishUrl = () => new URL('./stockfish/stockfish-19-lite-single.js?v=f768cbed19', import.meta.url) + '#' + encodeURIComponent(new URL('./stockfish/stockfish-19-lite-single.wasm?v=ee4f115bdb', import.meta.url))

// (the 4K level: its atlas whole, its board in tiles - fetched by the compositor as the view shows them)
async function loadDetail (base, L) {
  const S = await (await fetch(base + 'layers.json', { cache: 'no-cache' })).json()
  const v = (f) => base + f + (S.baked ? '?v=' + S.baked : '')   // (its tiles by its bake, as the base level's pictures)
  const get = (f) => fetch(v(f)).then((r) => { if (!r.ok) throw new Error(f + ': ' + r.status); return r.arrayBuffer() }).then(decodeQoi)
  const [colour, cover, reflect] = await Promise.all([get('colour.qoi'), get('cover.qoi'), get('reflect.qoi')])
  return {
    factor: S.size / L.S.size, set: { width: S.size, height: S.size }, tileSize: 256, at: S.tiles.at,
    atlas: { colour: colour.data, cover: cover.data, reflect: reflect.data, width: colour.width, height: colour.height, tile: S.tiles.size },
    tile: (k) => get(`tiles/board/${k}.qoi`).then((q) => q.data)
  }
}

export function start (w, { assetBase }) {
  // (the stage: the board's canvas, the marks - an Ooidget component - over it, the pieces' canvas over both)
  const stage = document.createElement('div'); stage.id = 'stage'
  const canvas = document.createElement('canvas'), overlay = document.createElement('div'), top = document.createElement('canvas')
  const bent = document.createElement('canvas'); bent.style.cssText = 'position:absolute;pointer-events:none;left:0;top:0'   // (the marks, as a held glass piece bends them)
  const above = document.createElement('div')   // (over the pieces: the outlines of what is threatened - the same component)
  overlay.className = 'marks'; above.className = 'marks'; top.className = 'pieces'; stage.append(canvas, overlay, top, bent, above); document.body.prepend(stage)
  let marksWidget = null, clockWidget = null, ringsWidget = null, controlsWidget = null
  let tips = true, elo = 0   // (the hints - where it may go, what it could take, who guards it; at Beginner the best move: on at Beginner and Casual, a toggle)   // (where it may go, what it could take, who guards it: shown to Beginner and Casual)
  // (your rating, kept in this browser: Elo's, from 1200, K 32 - ? until a game of yours is rated; each finished game rated once)
  const RATING = 'ooidget-chess-rating'
  let rating = (() => { try { const r = JSON.parse(localStorage.getItem(RATING)); if (r && Number.isFinite(r.elo)) return r } catch { } return { elo: 1200, games: 0 } })()
  let gameNo = 0, ratedNo = 0, ratedNote = ''
  function rate () {
    if (!over || !elo || ratedNo === gameNo) return
    ratedNo = gameNo
    const score = / you win| you won/i.test(over) ? 1 : /Stockfish wins/.test(over) ? 0 : .5, expect = 1 / (1 + 10 ** ((elo - rating.elo) / 400))
    const d = Math.round(32 * (score - expect)); rating = { elo: rating.elo + d, games: rating.games + 1 }
    try { localStorage.setItem(RATING, JSON.stringify(rating)) } catch { }
    ratedNote = ` · your rating ${rating.elo} (${d >= 0 ? '+' : '−'}${Math.abs(d)})`; showClock()
  }
  const clockEl = document.createElement('div'), promoEl = document.createElement('div'), controlsEl = document.createElement('div'), eloEl = document.createElement('div')
  clockEl.className = 'clock'; promoEl.className = 'promote'; controlsEl.className = 'controls'; eloEl.className = 'elo'; promoEl.hidden = true
  document.body.append(controlsEl, clockEl, promoEl, eloEl)
  fetch(new URL('../../chess.json?v=e971f21406', import.meta.url)).then((r) => r.json()).then((bundle) => {
    marksWidget = mountWidget(overlay, bundle, 'chess_marks', { fit: true }); ringsWidget = mountWidget(above, bundle, 'chess_marks', { fit: true }); showMarks()
    clockWidget = mountWidget(clockEl, bundle, 'chess_clock', { fontBase: './' }); showClock()
    const act = { undo: () => undo(), redo: () => redo(), pause: () => pause(!paused), resign: () => resign(), draw: () => agreeDraw(), restart: () => newGame(), tips: () => { tips = !tips; showHistory(); draw() } }
    controlsWidget = mountWidget(controlsEl, bundle, 'chess_controls', { fontBase: './', onCommand: (c) => act[c.method]?.() }); showHistory()
    mountWidget(eloEl, bundle, 'chess_elo', { fontBase: './', onCommand: (c) => { if (c.method === 'elo') begin(ELO[c.params.k]) } })
    mountWidget(promoEl, bundle, 'chess_promote', { fontBase: './', onCommand: (c) => { if (c.method === 'promote') promote('qrbn'[c.params.k]) } })
  })
  let playing = false, paused = false, pausedClock = false, pendingBest = null   // (a game: chosen, under way, paused)
  const note = (t) => w.setState({ status: t })
  note('Loading the board…')
  let hover = null   // (one of ours the pointer is over, nothing held)
  // (the legal moves of the position: worked out once a position - g is a new object with every move, undo or game)
  let legalFor = null, legalMovesNow = null
  const legal = () => legalFor === g ? legalMovesNow : (legalFor = g, legalMovesNow = legalMoves(g))
  let g = startPosition(), held = null, heldAt = null, thinking = false, over = '', last = null, layers = null, L = null
  const ids = new Array(64).fill(null); let nextId = 0
  const resetIds = () => { nextId = 0; ids.fill(null); for (let s = 0; s < 64; s++) if (g.b[s]) ids[s] = nextId++ }
  resetIds()

  // ---- the sounds (CC0: sounds/LICENSE.txt): a stone piece set down on stone - glass and onyx alike - a harder one taking; a
  //      chime at check and at the end; a tick a second through your last ten. Decoded once; the browser lets them play from
  //      the first touch on
  const SOUNDS = { piece: ['piece-1', 'piece-2', 'piece-3', 'piece-4', 'piece-5', 'piece-6'], take: ['take-1', 'take-2', 'take-3'], check: ['check'], end: ['end'], tick: ['tick'] }
  const LOUD = { piece: .5, take: .6, check: .3, end: .35, tick: .15 }
  const audio = window.AudioContext ? new AudioContext() : null, buffers = new Map()
  if (audio) for (const name of new Set(Object.values(SOUNDS).flat())) {
    fetch(new URL(`./sounds/${name}.mp3`, import.meta.url)).then((r) => r.arrayBuffer()).then((b) => audio.decodeAudioData(b)).then((d) => buffers.set(name, d)).catch(() => { })
  }
  addEventListener('pointerdown', () => { if (audio && audio.state === 'suspended') audio.resume() }, { capture: true })
  function sound (kind, delay = 0, gain = 1) {
    if (!audio || audio.state !== 'running') return
    const all = SOUNDS[kind], buf = buffers.get(all[Math.floor(Math.random() * all.length)]); if (!buf) return
    const src = audio.createBufferSource(), g0 = audio.createGain()
    src.buffer = buf; src.playbackRate.value = .96 + Math.random() * .08; g0.gain.value = LOUD[kind] * gain   // (each knock a little different)
    src.connect(g0).connect(audio.destination); src.start(audio.currentTime + delay / 1000)
  }
  let ended = ''   // (the end's chime: once a game)
  const endSound = () => { if (over && over !== ended) { ended = over; sound('end', 120) } }

  // (the whole window the board's view: the board traced once, its field twice the board's; zoom and pan only show it otherwise.
  //  Home: the board as large as the window lets it be - its corners as the camera shows them, with its frame - so that the
  //  table's things round it show only at the window's edges)
  const homeView = () => {
    const S = L.S, sq = S.squares, step = Math.hypot(sq.b1[0] - sq.a1[0], sq.b1[1] - sq.a1[1]), out = step * 0.89   // (from a corner square's centre to the frame's edge: 50.5 of 57 mm)
    const at = (p) => { const d = [p[0] - S.target[0], p[1] - S.target[1], p[2] - S.target[2]], dot = (v) => d[0] * v[0] + d[1] * v[1] + d[2] * v[2]
      return [S.size / 2 + dot(S.right) / S.upp, S.size / 2 - dot(S.up) / S.upp] }
    const u = [(sq.h1[0] - sq.a1[0]) / 7, (sq.h1[1] - sq.a1[1]) / 7], v = [(sq.a8[0] - sq.a1[0]) / 7, (sq.a8[1] - sq.a1[1]) / 7], k = out / step
    const corners = [[sq.a1, -1, -1], [sq.h1, 1, -1], [sq.a8, -1, 1], [sq.h8, 1, 1]].flatMap(([c, a, b]) => [18, 0].map((z) => at([c[0] + k * (a * u[0] + b * v[0]), c[1] + k * (a * u[1] + b * v[1]), z])))   // (its top and its foot: the side the camera sees)
    const xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys)
    return { cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, scale: Math.max(w / Math.max(1, canvas.width), h / Math.max(1, canvas.height)) * 1.02 }
  }
  let atHome = true
  // (the marks too - the ghost, the rings: drawn in the window's pixels, so the canvas's new size moves them, view or not; again
  //  a frame later, once the canvas has its new size)
  function fit () { if (!layers) return; layers.resize(); if (atHome) layers.setView(homeView()); showMarks(); requestAnimationFrame(() => showMarks()) }
  new ResizeObserver(fit).observe(stage)

  const sqXY = (s) => L.S.squares[sqName(s)]
  // ---- the engine's moves, shown moving: each piece from its square to the next, eased in and out; a knight over the rest, in an
  //      arc; a castling rook with its king. Taken pieces set out on the table beside the board, each side's on its own side
  let anim = null, taken = { w: [], b: [] }
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)
  function animate (m, done) {
    const moving = [[m.from, m.to]]
    if (m.castle) { const row = g.white ? 0 : 56; moving.push(m.castle === 'k' ? [row + 7, row + 5] : [row, row + 3]) }
    const far = Math.hypot((m.to & 7) - (m.from & 7), (m.to >> 3) - (m.from >> 3))
    const me = anim = { moving, jump: g.b[m.from].toLowerCase() === 'n', t0: performance.now(), dur: 320 + 110 * far, u: 0 }
    const step = (now) => {
      if (anim !== me) return   // (taken back meanwhile)
      anim.u = Math.min(1, (now - anim.t0) / anim.dur); draw()
      if (anim.u < 1) requestAnimationFrame(step); else { anim = null; done() }
    }
    requestAnimationFrame(step)
  }
  // ---- the clock: ten minutes a side, the side to move's running from the first move; out of time, the game is over
  const CLOCK = 10 * 60 * 1000
  let clock = { w: CLOCK, b: CLOCK, since: 0 }, choosing = null
  const left = (side) => clock[side] - (clock.since && !over && (g.white ? 'w' : 'b') === side ? performance.now() - clock.since : 0)
  const fmt = (ms) => { ms = Math.max(0, ms); const s = ms / 1000; return s < 20 ? s.toFixed(1) : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` }
  function switchClock () {   // (a move made: its side's time kept, the other's running)
    const now = performance.now(), was = g.white ? 'b' : 'w'   // (after the move: the side that moved)
    if (clock.since) clock[was] -= now - clock.since
    clock.since = now; showClock()
  }
  let ticked = -1, clockFace = ''   // (your last ten seconds: the second last ticked; the clock as last drawn)
  function showClock () {
    const mine = left('w'), sec = Math.ceil(mine / 1000)
    if (g.white && clock.since && !over && !paused && mine > 0 && sec <= 10 && sec !== ticked) { ticked = sec; sound('tick') }
    const face = { w: fmt(left('w')), b: fmt(left('b')), turn: g.white ? 'w' : 'b', we: rating.games ? String(rating.elo) : '?', be: elo ? String(elo) : '?' }, key = JSON.stringify(face)
    if (clockWidget && key !== clockFace) { clockFace = key; clockWidget.setState(face) }   // (drawn only when it reads differently)
    if (!over && clock.since && left(g.white ? 'w' : 'b') <= 0) {
      over = g.white ? 'Out of time: Stockfish wins' : 'Stockfish ran out of time: you win'
      clock[g.white ? 'w' : 'b'] = 0; clock.since = 0; draw()
    }
  }
  // (the clock looked at ten times a second while a side is under 20 s - tenths shown - else four; never while the page is hidden)
  let clockTimer = 0
  const clockRate = () => (clock.since && !over && Math.min(left('w'), left('b')) < 21000 ? 100 : 250)
  const runClock = () => { clockTimer = 0; if (document.hidden) return; showClock(); clockTimer = setTimeout(runClock, clockRate()) }
  runClock()
  // (hidden: the clock stops being looked at, the overlays' animations pause; shown again, both go on)
  document.addEventListener('visibilitychange', () => {
    for (const svg of document.querySelectorAll('.marks svg')) document.hidden ? svg.pauseAnimations?.() : svg.unpauseAnimations?.()
    if (!document.hidden && !clockTimer) runClock()
  })
  function promote (p) {
    if (!choosing) return
    const m = legal().find((q) => q.from === choosing.from && q.to === choosing.to && q.promo === p)
    choosing = null; promoEl.hidden = true; if (m) apply(m); else draw()
  }
  const TABLE_X = 4 * 57 + 22 + 44, TABLE_DY = 41, TABLE_DX = 44   // (mm: the taken pieces' rows beside the board, their spacing)
  const FADE = 700   // (ms: a taken piece appearing on the table)
  let fading = 0
  function fadeIn () {   // (frames until the last taken piece is whole)
    if (fading) return
    const step = () => { draw(); const last = Math.max(0, ...[...taken.w, ...taken.b].map((k) => k.t0)); fading = performance.now() - last < FADE ? requestAnimationFrame(step) : 0; if (!fading) draw() }
    fading = requestAnimationFrame(step)
  }
  // (a piece raised as it is picked up, set down as it is dropped - on its square, or back on its own: its place and lift eased)
  let settle = null
  function settleTo (s, xy0, xy1, l0, l1, dur, done) {
    const me = settle = { s, xy0, xy1, l0, l1, t0: performance.now(), dur, done, u: 0 }
    const step = (now) => {
      if (settle !== me) return
      me.u = Math.min(1, (now - me.t0) / me.dur); draw()
      if (me.u < 1) requestAnimationFrame(step); else { settle = null; if (done) done(); else draw() }
    }
    requestAnimationFrame(step)
  }
  // (a piece's body for its live shadow: its kind's shape, turned as it was baked - the knights facing across - in its side's
  //  material; none when the bake has no live shadows)
  const body = (p) => {
    if (!L.live) return undefined
    const side = isWhite(p) ? 'w' : 'b', kind = KINDS[p.toLowerCase()]
    return { mesh: kind, turn: kind === 'knight' ? (side === 'w' ? -Math.PI / 2 : Math.PI / 2) : 0, ...L.S.live.sides[side] }
  }
  // (the share of a base of radius r at (x, y) that is over light squares - 0 all dark, 1 all light: points over the disc,
  //  each square's colour by the checker (a1 dark); past the board's edge the nearest square)
  const lightUnder = (x, y, r) => {
    let light = 0, n = 0
    for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) {   // (a fine grid over it: the share moves smoothly, no steps)
      if (i * i + j * j > 100) continue
      const px = x + i * r / 10, py = y + j * r / 10
      const f = Math.max(0, Math.min(7, Math.floor(px / 57 + 4))), rk = Math.max(0, Math.min(7, Math.floor(4 - py / 57)))
      light += (f + rk) % 2 === 1 ? 1 : 0; n++
    }
    return light / n
  }
  // (each piece's layers: its kind and colour, on the colour of the squares under it)
  // (the marks through the piece held: drawn over its tile's square of board, in the tile's pixels; each frame bent by its map)
  const seenOf = new Map(); let bentLoop = 0
  const bendMarks = (now) => {
    bentLoop = 0; const ctx = bent.getContext('2d'), R = L && L.refract && L.S.refract
    if (held == null || !heldAt || !layers || !R || !tips || !isWhite(g.b[held])) { ctx.clearRect(0, 0, bent.width, bent.height); bent.width = 0; return }
    bentLoop = requestAnimationFrame(bendMarks)
    const key = KINDS[g.b[held].toLowerCase()] + '_w', at = R.at[key]; if (!at || !areaD) return
    const T = R.size, S = L.S, upp = S.upp * S.size / R.picture * (R.picture / S.size), z = TOP(), [fx, fy] = heldAt
    if (!seenOf.has(key)) seenOf.set(key, bounds(L.refract.data, L.refract.width, at[0], at[1], T, R.range))
    const src = bendMarks.src || (bendMarks.src = new OffscreenCanvas(T, T)), c = src.getContext('2d', { willReadFrequently: true })
    const r = S.right, u = S.up, tile = S.upp * S.size / R.picture * (L.S.tiles.size / T)
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, T, T)
    const k = T / (L.S.tiles.size * S.upp); c.setTransform(r[0] * k, -u[0] * k, r[1] * k, -u[1] * k, T / 2 - (fx * r[0] + fy * r[1]) * k, T / 2 + (fx * u[0] + fy * u[1]) * k)
    const area = bendMarks.key === areaD ? bendMarks.path : (bendMarks.key = areaD, bendMarks.path = new Path2D(areaD))
    c.lineWidth = 2.5; c.lineCap = 'round'; c.setLineDash([5.4, 7]); c.lineDashOffset = -((now / 3000) % 1) * 24.8
    c.strokeStyle = '#141414'; c.stroke(area)
    c.save(); c.beginPath(); for (let s = 0; s < 64; s++) { if (((s & 7) + (s >> 3)) % 2) continue; const q = sqXY(s); c.rect(q[0] - SQ / 2, q[1] - SQ / 2, SQ, SQ) } c.clip(); c.strokeStyle = '#ffffff'; c.stroke(area); c.restore()   // (white over the dark squares, as the marks are)
    const im = c.getImageData(0, 0, T, T), out = bendMarks.out || (bendMarks.out = new ImageData(T, T))
    through(seenOf.get(key), im.data, T, out.data)
    const v = layers.view, css = canvas.clientWidth / Math.max(1, canvas.width), size = (L.S.tiles.size / v.scale) * css, [px, py] = layers.project([fx, fy, z])
    if (bent.width !== stage.clientWidth || bent.height !== stage.clientHeight) { bent.width = stage.clientWidth; bent.height = stage.clientHeight }
    const pic = bendMarks.pic || (bendMarks.pic = new OffscreenCanvas(T, T)); pic.getContext('2d').putImageData(out, 0, 0)
    ctx.clearRect(0, 0, bent.width, bent.height); ctx.drawImage(pic, px - size / 2, py - size / 2, size, size)
  }
  const sprites = () => {
    const out = []
    for (let s = 0; s < 64; s++) {
      const p = g.b[s]; if (!p) continue
      let [x, y, z] = sqXY(s), lift = 0, on = s
      if (s === held && heldAt) { [x, y] = heldAt; lift = LIFT; on = squareAt(heldAt); if (on < 0) on = s }
      if (settle && settle.s === s) {
        const e = ease(settle.u); lift = settle.l0 + (settle.l1 - settle.l0) * e
        if (settle.xy0) { x = settle.xy0[0] + (settle.xy1[0] - settle.xy0[0]) * e; y = settle.xy0[1] + (settle.xy1[1] - settle.xy0[1]) * e; on = squareAt([x, y]); if (on < 0) on = s }
      }
      const mv = anim && anim.moving.find(([from]) => from === s)
      if (mv) {   // (on its way: eased; a knight lifted in an arc over what stands between)
        const [tx, ty] = sqXY(mv[1]), e = ease(anim.u); x += (tx - x) * e; y += (ty - y) * e
        if (anim.jump && mv[0] === anim.moving[0][0]) lift = Math.sin(Math.PI * e) * 46
        on = e < 0.5 ? s : mv[1]
      }
      // (its picture as traced on a dark and on a light square, mixed by how much of its base is over each - crossing an edge it
      //  fades from one to the other, its shadow and reflection with it, never a jump; on one square, that square's alone)
      const kind = KINDS[p.toLowerCase()], side = isWhite(p) ? 'w' : 'b', w = lightUnder(x, y, (L.S.pieces[kind] || {}).radius || 15)
      //  (the square it is most over drawn whole, the other laid over it at its share: inside the piece the two mix by it, and
      //  it stays solid - two half-faded copies would let the board through, a ghost. The one over a hair nearer the camera:
      //  drawn after)
      const [base, over] = w < 0.5 ? ['dark', 'light'] : ['light', 'dark'], share = w < 0.5 ? w : 1 - w
      //  (held up: its tile traced LIFT mm up - its shadow parted from it, its underside, the felt, in the polished board - laid
      //  over as it rises, at the same height as the picture it replaces; past half way its ground the one shown)
      const upKey = `${kind}_${side}_up`, up = lift > 0 && L.S.tiles.at[upKey] ? Math.min(1, lift / LIFT) : 0
      for (const [par, op, dz] of [[base, 1, 0], [over, share, 0.001]]) {
        if (op <= 0.002 || up >= 1) continue   // (fully held: its leaning tile alone)
        const key = `${kind}_${side}_${par}`
        out.push({ id: ids[s] + (par === 'light' ? 'L' : ''), key, tile: L.S.tiles.at[key], foot: [x, y, z + dz], lift, opacity: op, ground: par === base && up < 0.5, body: par === base ? body(p) : undefined })   // (its shadow and reflection once: the base's)
      }
      if (up > 0) out.push({ id: ids[s] + 'U', key: upKey, tile: L.S.tiles.at[upKey], foot: [x, y, z + 0.002], lift: lift - LIFT, opacity: up, ground: up >= 0.5, body: up >= 1 ? body(p) : undefined })
    }
    // (the taken: white's beside its right, black's beside its left - rows of eight up the table from each player's side, their
    //  pictures alone: their baked shadows and reflections were traced on squares, not on the table - a live shadow cast there)
    for (const side of ['w', 'b']) taken[side].forEach(({ p, t0 }, k) => {
      const sx = side === 'w' ? 1 : -1, row = k & 7, col = k >> 3
      const x = sx * (TABLE_X + col * TABLE_DX), y = (side === 'w' ? 1 : -1) * (3.5 - row) * TABLE_DY
      out.push({ id: 'taken-' + side + k, key: `${KINDS[p.toLowerCase()]}_${isWhite(p) ? 'w' : 'b'}_light`, tile: L.S.tiles.at[`${KINDS[p.toLowerCase()]}_${isWhite(p) ? 'w' : 'b'}_light`], foot: [x, y, 0], lift: 0, ground: false, opacity: ease(Math.min(1, (performance.now() - t0) / FADE)), body: body(p) })
    })
    return out
  }
  const status = () => over ? over + ratedNote : offered && drawable && g.white && !held ? 'Stockfish offers a draw: press = to accept, or play on' : (paused ? 'Paused' : !playing ? 'Choose how strong Stockfish plays' : choosing ? 'Choose what your pawn becomes' : anim ? 'Stockfish moves…' : thinking ? 'Stockfish is thinking…' : held != null ? 'Put it on a square' : last ? `Your move · Stockfish played ${last}` : 'Your move: pick up a glass piece and put it down')
  // ---- the marks: a held piece's squares to go to, merged into one area (or a few) - its outline traced round the squares on the
  //      board's grid, its corners rounded - drawn in the board's millimetres, the camera's projection its transform (orthographic:
  //      exactly a matrix), its border dashed and marching
  const SQ = 57, ROUND = 10, PAD = 4.5   // (mm: a square's corners' rounding; the area set in from the squares' edges)
  // (the area as a signed distance - its outline the zero, traced by marching squares on a grid of STEP mm, the loops chained into
  //  one path, holes too, the fill even-odd. Each square a rounded square set in from its edges, stretched over into the squares
  //  it shares a side with - their union exact, its sides straight; an inside corner (two of them round an empty third) filled
  //  round; two meeting only at a corner joined by a smooth minimum of the two - a curved neck)
  const STEP = 1.25, WAIST = 9, NECK = 8   // (mm: the grid; two squares meeting at a corner joined by a disk that wide on it, blended over NECK - their other corners left straight and rounded)
  // (the squares by colour, as clip paths - the marquee's dashes white over the dark, black over the light; made once)
  let clipsSvg = ''
  function squareClips () {
    if (clipsSvg) return clipsSvg
    const rects = (dark) => { let o = ''; for (let s = 0; s < 64; s++) { if ((((s & 7) + (s >> 3)) % 2 === 0) !== dark) continue; const [x, y] = sqXY(s); o += `<rect x="${(x - SQ / 2).toFixed(2)}" y="${(y - SQ / 2).toFixed(2)}" width="${SQ}" height="${SQ}"/>` } return o }
    return (clipsSvg = `<defs><clipPath id="sq-dark">${rects(true)}</clipPath><clipPath id="sq-light">${rects(false)}</clipPath></defs>`)
  }
  function areaPath (cells) {
    const fr = [...cells].map((c) => c.split(',').map(Number)), has = (f, r) => cells.has(f + ',' + r), cs = fr.map(([f, r]) => sqXY(r * 8 + f))
    const half = SQ / 2 - PAD, reach = half + WAIST + NECK
    // (a rounded box's signed distance - its sides x0..x1, y0..y1, its corners' radius ROUND)
    const box = (x, y, x0, x1, y0, y1) => {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, qx = Math.abs(x - cx) - ((x1 - x0) / 2 - ROUND), qy = Math.abs(y - cy) - ((y1 - y0) / 2 - ROUND)
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - ROUND
    }
    // (in millimetres, a file's step along x, a rank's along y - as the squares lie)
    const fx = sqXY(1)[0] - sqXY(0)[0], ry = sqXY(8)[1] - sqXY(0)[1]
    const plain = cs.map(([x, y]) => [x - half, x + half, y - half, y + half])
    // (the squares, and between two sharing a side a bar from centre to centre as wide as they are: the join exact, its sides straight)
    const boxes = [...plain]
    fr.forEach(([f, r], k) => {
      const [x, y] = cs[k]
      if (has(f + 1, r)) { const [x2] = sqXY(r * 8 + f + 1); boxes.push([Math.min(x, x2), Math.max(x, x2), y - half, y + half]) }
      if (has(f, r + 1)) { const [, y2] = sqXY((r + 1) * 8 + f); boxes.push([x - half, x + half, Math.min(y, y2), Math.max(y, y2)]) }
    })
    const fillets = [], necks = []
    fr.forEach(([f, r], k) => {
      for (const df of [-1, 1]) for (const dr of [-1, 1]) {
        const sx = Math.sign(fx * df), sy = Math.sign(ry * dr), [x, y] = cs[k]
        if (has(f + df, r) && has(f, r + dr) && !has(f + df, r + dr)) fillets.push([x + sx * (SQ / 2 - PAD), y + sy * (SQ / 2 - PAD), sx, sy])   // (the inside corner: its point, toward the empty square)
        if (has(f + df, r + dr) && !has(f + df, r) && !has(f, r + dr) && (df > 0)) necks.push([k, fr.findIndex(([g, s]) => g === f + df && s === r + dr)])
      }
    })
    const x0 = Math.min(...cs.map((c) => c[0])) - reach, y0 = Math.min(...cs.map((c) => c[1])) - reach
    const nx = Math.ceil((Math.max(...cs.map((c) => c[0])) + reach - x0) / STEP) + 1, ny = Math.ceil((Math.max(...cs.map((c) => c[1])) + reach - y0) / STEP) + 1
    const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
    const v = new Float32Array(nx * ny)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * STEP, y = y0 + j * STEP; let d = Infinity
      for (const b of boxes) d = Math.min(d, box(x, y, ...b))
      for (const [px, py, sx, sy] of fillets) {   // (a square of ROUND at the corner, less the circle round its far corner)
        const ux = (x - px) * sx, uy = (y - py) * sy, inBox = Math.max(-ux, -uy, ux - ROUND, uy - ROUND)
        d = Math.min(d, Math.max(inBox, ROUND - Math.hypot(ux - ROUND, uy - ROUND)))
      }
      for (const [a, b] of necks) {   // (two squares meeting at a corner: a waist there - a disk on the corner, blended into each locally, their other corners kept)
        const cx = (cs[a][0] + cs[b][0]) / 2, cy = (cs[a][1] + cs[b][1]) / 2, disk = Math.hypot(x - cx, y - cy) - WAIST
        d = Math.min(d, smin(smin(box(x, y, ...plain[a]), disk, NECK), box(x, y, ...plain[b]), NECK))
      }
      v[j * nx + i] = d
    }
    const at = (i, j) => v[j * nx + i]
    // (an edge's crossing: 'h' from (i, j) to (i + 1, j), 'v' from (i, j) to (i, j + 1))
    const point = (key) => {
      const [k, i, j] = [key[0], ...key.slice(1).split(',').map(Number)], a = at(i, j), b = k === 'h' ? at(i + 1, j) : at(i, j + 1), s = a / (a - b)
      return k === 'h' ? [x0 + (i + s) * STEP, y0 + j * STEP] : [x0 + i * STEP, y0 + (j + s) * STEP]
    }
    const segs = [], by = new Map(), link = (e, k) => { if (!by.has(e)) by.set(e, []); by.get(e).push(k) }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const c = (at(i, j) < 0 ? 1 : 0) | (at(i + 1, j) < 0 ? 2 : 0) | (at(i + 1, j + 1) < 0 ? 4 : 0) | (at(i, j + 1) < 0 ? 8 : 0)
      if (c === 0 || c === 15) continue
      const B = `h${i},${j}`, R = `v${i + 1},${j}`, T = `h${i},${j + 1}`, Lf = `v${i},${j}`
      const mid = (at(i, j) + at(i + 1, j) + at(i + 1, j + 1) + at(i, j + 1)) / 4 < 0
      const pairs = { 1: [[Lf, B]], 2: [[B, R]], 3: [[Lf, R]], 4: [[R, T]], 5: mid ? [[Lf, T], [B, R]] : [[Lf, B], [R, T]], 6: [[B, T]], 7: [[Lf, T]],
        8: [[T, Lf]], 9: [[T, B]], 10: mid ? [[B, Lf], [T, R]] : [[B, R], [T, Lf]], 11: [[T, R]], 12: [[R, Lf]], 13: [[R, B]], 14: [[B, Lf]] }[c]
      for (const [p, q] of pairs) { const k = segs.length; segs.push([p, q]); link(p, k); link(q, k) }
    }
    const used = new Uint8Array(segs.length), f = (n) => n.toFixed(2), loops = []
    for (let s0 = 0; s0 < segs.length; s0++) {
      if (used[s0]) continue
      used[s0] = 1; const first = segs[s0][0]; let e = segs[s0][1], pts = [point(first)]
      for (let guard = 0; guard < 100000 && e !== first; guard++) {
        pts.push(point(e)); const nxt = by.get(e).find((k) => !used[k]); if (nxt == null) break
        used[nxt] = 1; e = segs[nxt][0] === e ? segs[nxt][1] : segs[nxt][0]
      }
      if (pts.length > 2) loops.push(pts)
    }
    // (only the outer outlines: a loop inside another - a square left out, closed round - neither drawn nor cut out)
    const inside = ([x, y], poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c }
    return loops.filter((l, k) => !loops.some((o, m) => m !== k && inside(l[0], o))).map((l) => 'M' + l.map((p) => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z').join('')
  }
  let areaFor = null, areaD = ''   // (worked out once a piece is held, not every frame of its drag)
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches
  // (an overlay's SVG set only when it changes: each new one is drawn again whole)
  const shown = new Map()
  const setSvg = (wd, svg) => { if (wd && shown.get(wd) !== svg) { shown.set(wd, svg); wd.setState({ svg }) } }
  function showMarks (spr) {   // (spr: the sprites, when the caller has them)
    if (!marksWidget) return
    const at = held ?? hover   // (the piece held - or, nothing held, the one of ours the pointer is over)
    if (!layers || !L) return
    const sp = new Map((spr || sprites()).map((q) => [q.id, q])), outline = (s) => { const q = sp.get(ids[s] + '') || sp.get(ids[s] + 'L') || sp.get(ids[s] + 'U'); return q ? layers.outline(q) : ''   /* (the dark square's picture, or the light's alone) */ }
    const ring = (d, c) => d ? `<path d="${d}" fill="none" stroke="${c}" stroke-opacity=".28" stroke-width="9" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/>` : ''
    // (a king in check, whoever's: in red, always - not while pieces move)
    const k0 = kingOf(g.b, g.white), inCheck = !anim && !settle && k0 >= 0 && attacked(g.b, k0, !g.white) ? ring(outline(k0), '#ff4a5c') : ''
    const z = TOP(), o = layers.project([0, 0, z]), ex = layers.project([1, 0, z]), ey = layers.project([0, 1, z])
    const m = [ex[0] - o[0], ex[1] - o[1], ey[0] - o[0], ey[1] - o[1], o[0], o[1]].map((v) => v.toFixed(4)).join(' ')
    const tip = '', ghost = inStep(coachGhost()), coachRing = inStep(ghost ? (still ? ring(outline(coachMove.from), '#3fae72') : `<g opacity="0"><animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.005;.025;.05;.08;1" dur="5.5s" repeatCount="indefinite"/>${ring(outline(coachMove.from), '#3fae72')}</g>`) : '')   // (the piece the coach would move: outlined green, briefly - just before its square sets off, in step with it)
    const clear = () => { setSvg(marksWidget, ghost); setSvg(ringsWidget, inCheck + coachRing) }
    if (at == null || anim || settle || !tips) { clear(); return }   // (the hints: when tips are on)
    // (where it may go - and where it stands: putting it back is a move too)
    const mine = legal().filter((m) => m.from === at)
    const cells = new Set(mine.map((m) => (m.to & 7) + ',' + (m.to >> 3)))
    if (cells.size) cells.add((at & 7) + ',' + (at >> 3))
    if (!cells.size) { clear(); return }
    // (what it could take: their outlines in yellow - and who guards each, able to take back there once it has: in blue; held
    //  over a square that checks the king: his in red)
    const takes = mine.filter((m) => m.enPassant || g.b[m.to])
    const prey = [...new Set(takes.map((m) => m.enPassant ? m.to - 8 : m.to))]
    const guards = [...new Set(takes.flatMap((m) => attackers(play(g, m).b, m.to, !g.white)))]
    let check = ''
    if (held != null && heldAt) { const to = squareAt(heldAt), m = mine.find((q) => q.to === to); if (m) { const after = play(g, m); const k = kingOf(after.b, false); if (attacked(after.b, k, true)) check = outline(k) } }
    const rings = inCheck + prey.map((s) => ring(outline(s), '#ffd84a')).join('') + guards.map((s) => ring(outline(s), '#4aa8ff')).join('') + ring(check, '#ff4a5c')
    const [hx, hy] = sqXY(at)
    const key = at + ':' + [...cells].join(';'); if (areaFor !== key) { areaFor = key; areaD = areaPath(cells) }
    const d = areaD
    // (the border drawn on the board, in its millimetres: it scales with the zoom, as the board does)
    const pen = { width: '2.5', dash: '5.4 7' }
    const march = still ? '' : '<animate attributeName="stroke-dashoffset" from="0" to="-24.8" dur="3s" repeatCount="indefinite"/>'
    // (the piece the coach would move: the outline's dashes round where it would go in green, over the others - its square's own)
    const best = tips && coachFor && coachMove && coachMove.from === at && mine.some((q) => q.to === coachMove.to) ? coachMove.to : -1
    const [bx, by] = best >= 0 ? sqXY(best) : [0, 0]
    const bestDash = best < 0 ? '' : `<clipPath id="sq-best"><rect x="${(bx - SQ / 2).toFixed(2)}" y="${(by - SQ / 2).toFixed(2)}" width="${SQ}" height="${SQ}"/></clipPath>` +
      `<path d="${d}" clip-path="url(#sq-best)" fill="none" stroke="#3fae72" stroke-width="${pen.width}" stroke-dasharray="${pen.dash}" stroke-linecap="round" stroke-linejoin="round">${march}</path>`
    setSvg(marksWidget, `` +
      `<g transform="matrix(${m})">${tip}${squareClips()}` + ['dark', 'light'].map((k) => `<path d="${d}" clip-path="url(#sq-${k})" fill="none" stroke="${k === 'dark' ? '#ffffff' : '#141414'}" stroke-opacity=".9" stroke-width="${pen.width}" stroke-dasharray="${pen.dash}" stroke-linecap="round" stroke-linejoin="round">${march}</path>`).join('') + bestDash + `</g>${ghost}`)
    setSvg(ringsWidget, rings + coachRing)
  }
  // ---- the coach, at Beginner: Stockfish at full strength, apart from the opponent, asked on each of your turns - its best move
  //  an arrow on the board, under the pieces
  const coach = new Worker(stockfishUrl())
  let coachFor = '', coachAsked = 0, coachGot = 0, coachMove = null, coachScore = 0, coachSince = 0
  // (the coach's loop, one clock for both layers it is drawn in: each drawing begins already as far into the 5.5 s loop as the time
  //  since the move was found - a layer drawn again (a hover, a ring) picks up where the other is, never a fresh start)
  const inStep = (svg) => svg ? svg.replaceAll('dur="5.5s"', `dur="5.5s" begin="-${(((performance.now() - coachSince) / 1000) % 5.5).toFixed(3)}s"`) : svg
  // ---- a draw: Stockfish (at full strength, the coach) would agree to one once the game is 15 moves in and the position level -
  //  within .3 of a pawn; level three of your turns running, it offers one itself. Agreed, the game is drawn
  let drawable = false, offered = false, levelRun = 0
  function judgeDraw () {
    drawable = at >= 15 && Math.abs(coachScore) <= 30
    levelRun = drawable ? levelRun + 1 : 0; offered = levelRun >= 3
    showHistory(); draw()
  }
  function agreeDraw () {
    if (!playing || over || !drawable || !g.white) return
    if (thinking) { engine.postMessage('stop'); stale++; thinking = false }
    paused = false; pendingBest = null; if (clock.since) { clock.w = left('w'); clock.since = 0 }
    over = offered ? 'Draw agreed: Stockfish offered, you accepted' : 'Draw agreed'; showClock(); showHistory(); draw()
  }
  coach.onmessage = (e) => {
    const line = String(e.data ?? ''), sc = line.match(/ score (cp|mate) (-?\d+)/)
    if (sc && coachGot + 1 === coachAsked) coachScore = sc[1] === 'mate' ? (+sc[2] > 0 ? 1e5 : -1e5) : +sc[2]   // (yours, to move: centipawns)
    const bm = line.match(/^bestmove ([a-h])([1-8])([a-h])([1-8])/); if (!bm) return
    if (++coachGot !== coachAsked) return   // (an answer to a position since left)
    judgeDraw()
    const sq = (f, r) => f.charCodeAt(0) - 97 + (r - 1) * 8; coachMove = { from: sq(bm[1], bm[2]), to: sq(bm[3], bm[4]) }; coachSince = performance.now(); showMarks()
  }
  coach.postMessage('uci'); coach.postMessage('isready')
  function askCoach () {
    const want = playing && !over && !paused && g.white && !anim ? fen(g) : ''
    if (want === coachFor) return
    coachFor = want; coachMove = null
    if (!want) return
    coachAsked++; coach.postMessage('stop'); coach.postMessage(`position fen ${want}`); coach.postMessage('go movetime 800')
  }
  // (the coach's move: a ghost of the piece - a box filling its square, and the piece's symbol flat on the board in it - lifting off the piece and gliding to where it should go, fading as it lands; the piece itself stays.
  //  1.5 s, then 4 s still, again)
  function coachGhost () {
    if (!coachMove || held != null || !coachFor || !layers || !tips) return ''   // (the bulb on: shown at any level)
    const kind = (g.b[coachMove.from] || '').toLowerCase(), m = L.S.pieces[KINDS[kind]]; if (!m) return ''
    const z = TOP(), [fx, fy] = sqXY(coachMove.from), [tx, ty] = sqXY(coachMove.to), rad = m.radius * 0.92
    const a = layers.project([fx, fy, z]), b = layers.project([tx, ty, z]), dx = (b[0] - a[0]).toFixed(1), dy = (b[1] - a[1]).toFixed(1)
    const o0 = layers.project([0, 0, z]), ox = layers.project([1, 0, z]), oy = layers.project([0, 1, z])
    const plane = [ox[0] - o0[0], ox[1] - o0[1], oy[0] - o0[0], oy[1] - o0[1], o0[0], o0[1]].map((v) => v.toFixed(4)).join(' ')   // (the board's plane as seen: its top toward Black, -y)
    // (its box: the square it leaves, 3 mm in, its corners rounded as the move area's - flat on the board; two-toned by the square
    //  - a radial green, 66 % at its middle to nothing at its edge, no border)
    const hs = SQ / 2 - 3   // (3 mm in from the square's edges)
    // (the symbol (Colin M. L. Burnett's, BSD) cut out of the box: a mask the box's own size - white, the piece's silhouette black
    //  in it, its strokes too - the board showing through)
    const sym = SQ * .78   // (mm: the symbol's box, flat on the board, centred on the square - padded well inside its box)
    const box = `x="${(fx - hs).toFixed(2)}" y="${(fy - hs).toFixed(2)}" width="${2 * hs}" height="${2 * hs}"`
    const glow = `<radialGradient id="ghostGlow" gradientUnits="userSpaceOnUse" cx="${fx.toFixed(2)}" cy="${fy.toFixed(2)}" r="${(hs * .9).toFixed(2)}"><stop offset="0" stop-color="#3fae72" stop-opacity=".66"/><stop offset=".45" stop-color="#3fae72" stop-opacity=".3"/><stop offset="1" stop-color="#3fae72" stop-opacity="0"/></radialGradient>`   // (green at its middle, 66 %, falling off fast: clear before its edges)
    const cut = `<mask id="ghostCut" maskUnits="userSpaceOnUse" ${box}><rect ${box} fill="#ffffff"/><g transform="translate(${(fx - sym / 2).toFixed(2)} ${(fy - sym / 2).toFixed(2)}) scale(${(sym / 45).toFixed(4)})">${PIECES[kind].replace(/#ffffff|#000000/gi, '#000000')}</g></mask>`
    const edge = PIECES[kind].replace(/fill:\s*#(?:ffffff|000000)/gi, 'fill:none').replace(/stroke:\s*#(?:ffffff|000000)/gi, 'stroke:#3fae72')   // (the cut-out's border: the piece's own lines, green)
    const tone = (dark) => `<g transform="matrix(${plane})"><rect ${box} rx="${ROUND}" mask="url(#ghostCut)" fill="url(#ghostGlow)"/><g transform="translate(${(fx - sym / 2).toFixed(2)} ${(fy - sym / 2).toFixed(2)}) scale(${(sym / 45).toFixed(4)})">${edge}</g></g>`
    const clips = screenSquareClips(z)
    // (each tone clipped by the squares where they lie - the clip outside the motion, the ghost moving under it: two copies, in step)
    // (the piece first - its outline green, steady (showMarks) - then its square: faded in under it, held a moment, gliding to
    //  where it should go (eased), faded out as it lands; 5.5 s a loop)
    // (it starts a square along its way - the piece itself outlined first, not covered)
    const far = Math.hypot(tx - fx, ty - fy) || 1, one = Math.min(SQ, far), s1 = layers.project([fx + (tx - fx) / far * one, fy + (ty - fy) / far * one, z]), sx = (s1[0] - a[0]).toFixed(1), sy = (s1[1] - a[1]).toFixed(1)
    const fade = `values="0;0;.9;.9;0;0" keyTimes="0;.05;.08;.26;.29;1"`
    const motion = still ? '' : `<animateTransform attributeName="transform" type="translate" values="${sx} ${sy};${sx} ${sy};${dx} ${dy};${dx} ${dy}" keyTimes="0;.06;.29;1" calcMode="spline" keySplines="0 0 1 1;.45 0 .2 1;0 0 1 1" dur="5.5s" repeatCount="indefinite"/>` +
      `<animate attributeName="opacity" ${fade} calcMode="spline" keySplines="0 0 1 1;.2 .7 .3 1;0 0 1 1;.4 0 .6 1;0 0 1 1" dur="5.5s" repeatCount="indefinite"/>`
    const moving = (dark) => still ? `<g transform="translate(${dx} ${dy})" opacity=".85">${tone(dark)}</g>` : `<g opacity="0">${motion}${tone(dark)}</g>`
    return clips + `<defs>${glow}${cut}</defs><g clip-path="url(#ssq-dark)">${moving(true)}</g><g clip-path="url(#ssq-light)">${moving(false)}</g>`
  }
  let screenClips = '', screenClipsFor = ''
  function screenSquareClips (z) {
    const o = layers.project([0, 0, z]), e = layers.project([1, 1, z]), key = o.join() + e.join()
    if (key === screenClipsFor) return screenClips
    const poly = (s) => { const [x, y] = sqXY(s), h = SQ / 2; return [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]].map(([a, b]) => layers.project([a, b, z]).map((v) => v.toFixed(1)).join(' ')).join(' ') }
    const set = (dark) => { let out = ''; for (let s = 0; s < 64; s++) if ((((s & 7) + (s >> 3)) % 2 === 0) === dark) out += `<polygon points="${poly(s)}"/>`; return out }
    screenClipsFor = key
    return (screenClips = `<defs><clipPath id="ssq-dark">${set(true)}</clipPath><clipPath id="ssq-light">${set(false)}</clipPath></defs>`)
  }
  function coachArrow () {
    if (!coachMove || held != null || !coachFor) return ''
    const [x0, y0] = sqXY(coachMove.from), [x1, y1] = sqXY(coachMove.to), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1
    const ux = dx / l, uy = dy / l, w = SQ * 0.07, wt = SQ * 0.16, hl = SQ * 0.16, hw = SQ * 0.18, ax = x0 + ux * SQ * 0.3, ay = y0 + uy * SQ * 0.3, bx = x1 - ux * hl, by = y1 - uy * hl
    const P = (x, y) => x.toFixed(2) + ' ' + y.toFixed(2)
    const d = `M${P(ax - uy * w, ay + ux * w)}L${P(bx - uy * w, by + ux * w)}L${P(bx - uy * hw, by + ux * hw)}L${P(x1, y1)}L${P(bx + uy * hw, by - ux * hw)}L${P(bx + uy * w, by - ux * w)}L${P(ax + uy * w, ay - ux * w)}`   // (open at its tail: no line across it)
    // (an outline only; in a loop: born small at its own place, it grows and moves on as it fades - eased out)
    const line = `<path d="${d}" fill="none" stroke="#4aa8ff" stroke-width="2.4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`
    if (still) return line
    const ox = ax.toFixed(2), oy = ay.toFixed(2), mx = (ux * SQ * 0.35).toFixed(2), my = (uy * SQ * 0.35).toFixed(2)
    const ease = 'calcMode="spline" keyTimes="0;.43;1" keySplines=".22 .8 .3 1;0 0 1 1" dur="3.5s" repeatCount="indefinite"'   // (1.5 s of motion, then 2 s unseen)
    return `<g><animateTransform attributeName="transform" type="translate" values="0 0;${mx} ${my};${mx} ${my}" ${ease}/>` +
      `<animate attributeName="opacity" values="0;1;0;0" keyTimes="0;.08;.43;1" calcMode="spline" keySplines=".2 .7 .3 1;.4 0 .6 1;0 0 1 1" dur="3.5s" repeatCount="indefinite"/>` +
      `<g transform="translate(${ox} ${oy})"><g><animateTransform attributeName="transform" type="scale" values=".35;1;1" ${ease}/>` +
      `<g transform="translate(${-ax} ${-ay})">${line}</g></g></g></g>`
  }
  function draw () { askCoach(); endSound();const spr = layers && L ? sprites() : null; if (layers) layers.setSprites(spr); showMarks(spr); rate(); note(status()); document.body.classList.toggle('msg', !!(over || paused || (offered && drawable && g.white && !held))) }   // (the line of text: only paused, or over)

  // ---- the engine
  const engine = new Worker(stockfishUrl())
  engine.onmessage = (e) => {
    const bm = String(e.data ?? '').match(/^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?/)
    if (!bm) return
    if (stale > 0) { stale--; return }   // (the answer to a search an undo stopped)
    if (paused) { pendingBest = e.data; return }   // (kept till the game goes on)
    thinking = false
    const sq = (n) => 'abcdefgh'.indexOf(n[0]) + (n[1] - 1) * 8   // (a square's name - "e7" - as its number, sqName's inverse)
    const from = sq(bm[1]), to = sq(bm[2])
    const m = legal().find((q) => q.from === from && q.to === to && (q.promo || '') === (bm[3] || '')); if (m) animate(m, () => apply(m))
  }
  engine.postMessage('uci'); engine.postMessage('isready')
  // ---- a game: its strength chosen first (Stockfish's limited strength, by Elo), then played - paused, given up, started again
  const ELO = [1350, 1600, 1900, 2300, 2800]
  function begin (e) {
    tips = e <= ELO[1]; elo = e; gameNo++; ratedNote = ''; levelRun = 0; drawable = false; offered = false; showClock()
    engine.postMessage('setoption name UCI_LimitStrength value true'); engine.postMessage(`setoption name UCI_Elo value ${e}`)
    playing = true; eloEl.hidden = true; showHistory(); draw()
  }
  function pause (on) {
    if (!playing || over || on === paused) return
    paused = on; const side = g.white ? 'w' : 'b'
    if (on) { pausedClock = !!clock.since; if (clock.since) { clock[side] = left(side); clock.since = 0 } held = null; heldAt = null; hover = null }
    else { if (pausedClock) clock.since = performance.now(); if (pendingBest) { const d = pendingBest; pendingBest = null; engine.onmessage({ data: d }) } }
    showClock(); showHistory(); draw()
  }
  function resign () {
    if (!playing || over) return
    if (thinking) { engine.postMessage('stop'); stale++; thinking = false }
    paused = false; pendingBest = null; const side = g.white ? 'w' : 'b'; if (clock.since) { clock[side] = left(side); clock.since = 0 }
    over = 'You surrendered: Stockfish wins'; showClock(); showHistory(); draw()
  }
  function newGame () {
    if (thinking) { engine.postMessage('stop'); stale++; thinking = false }
    anim = null; settle = null; held = null; heldAt = null; hover = null; choosing = null; promoEl.hidden = true
    g = startPosition(); over = ''; ended = ''; ratedNote = ''; levelRun = 0; drawable = false; offered = false; last = null; taken = { w: [], b: [] }; clock = { w: CLOCK, b: CLOCK, since: 0 }; resetIds()
    hist = [snapshot()]; at = 0; playing = false; paused = false; pendingBest = null; eloEl.hidden = false
    showHistory(); showClock(); draw()
  }
  // ---- undo and redo: the game as it was at the start of each of your turns - an undo goes back one (your move and Stockfish's
  //      answer), or cancels a move Stockfish is still answering; a redo goes forward again until a new move is made
  let stale = 0, hist = [], at = 0
  queueMicrotask(() => hist.push(snapshot()))   // (the game's start)
  const snapshot = () => ({ g: structuredClone(g), ids: ids.slice(), nextId, last, over, clock: { w: left('w'), b: left('b'), started: !!clock.since },
    taken: { w: taken.w.map((k) => ({ ...k, t0: 0 })), b: taken.b.map((k) => ({ ...k, t0: 0 })) } })
  function restore (s) {
    if (thinking) { engine.postMessage('stop'); stale++; thinking = false }
    anim = null; settle = null; held = null; heldAt = null; hover = null; choosing = null; promoEl.hidden = true
    g = structuredClone(s.g); ids.splice(0, 64, ...s.ids); nextId = s.nextId; last = s.last; over = s.over
    taken = { w: s.taken.w.map((k) => ({ ...k })), b: s.taken.b.map((k) => ({ ...k })) }
    clock = { w: s.clock.w, b: s.clock.b, since: s.clock.started ? performance.now() : 0 }
    showClock(); showHistory(); draw()
  }
  const busy = () => thinking || anim || !g.white   // (Stockfish to move: an undo cancels your move)
  function undo () { if (!playing || paused || over) return; if (busy()) restore(hist[at]); else if (at > 0) restore(hist[--at]) }
  function redo () { if (!playing || paused || over) return; if (!busy() && at < hist.length - 1) restore(hist[++at]) }
  function showHistory () {
    const live = playing && !paused && !over
    if (controlsWidget) controlsWidget.setState({ undo: live && (at > 0 || busy()), redo: live && !busy() && at < hist.length - 1, paused, playing: playing && !over, tips, draw: drawable && playing && !over && !paused && g.white && !thinking && !anim, offer: offered })
  }
  addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return
    const k = e.key.toLowerCase()
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo() } else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); redo() }
  })
  function apply (m) {
    const moved = ids[m.from], was = g.white
    if (was) hist.length = at + 1   // (a new move of yours: what could be redone is gone)
    const gone = m.enPassant ? g.b[m.to + (was ? -8 : 8)] : g.b[m.to]   // (a piece taken: to its taker's side of the table)
    if (gone) { taken[was ? 'w' : 'b'].push({ p: gone, t0: performance.now() }); fadeIn() }
    switchClock()
    if (m.castle) { const row = was ? 0 : 56; if (m.castle === 'k') { ids[row + 5] = ids[row + 7]; ids[row + 7] = null } else { ids[row + 3] = ids[row]; ids[row] = null } }
    if (m.enPassant) ids[m.to + (was ? -8 : 8)] = null
    ids[m.to] = moved; ids[m.from] = null
    g = play(g, m); if (!was) last = uciOf(m)
    const moves = legal(), check = attacked(g.b, kingOf(g.b, g.white), !g.white)
    sound(gone ? 'take' : 'piece'); if (m.castle) sound('piece', 140, .8); if (check) sound('check', 90)   // (castling: its rook set down after the king)
    if (!moves.length) over = check ? (g.white ? 'Checkmate: Stockfish wins' : 'Checkmate: you win') : 'Stalemate: a draw'
    else if (g.half >= 100) over = 'A draw by the fifty-move rule'
    if (!over && !g.white) { thinking = true; engine.postMessage(`position fen ${fen(g)}`); engine.postMessage('go movetime 600') }
    if (g.white) { hist.push(snapshot()); at = hist.length - 1 }   // (your turn again: kept, to come back to)
    showHistory(); draw()
  }

  // ---- the pointer: a ray into the scene - the piece it meets first (each a cylinder round it), the board's point
  const TOP = () => L.S.top
  const onBoard = (x, y, z = TOP()) => {
    const { origin: o, dir: d } = layers.ray(x, y); if (d[2] >= 0) return null
    const t = (z - o[2]) / d[2]; return [o[0] + d[0] * t, o[1] + d[1] * t]
  }
  function pieceAt (x, y) {
    const { origin: o, dir: d } = layers.ray(x, y); let best = -1, bt = Infinity
    for (let s = 0; s < 64; s++) {
      const p = g.b[s]; if (!p) continue
      const m = L.S.pieces[KINDS[p.toLowerCase()]], [cx, cy, cz] = sqXY(s), r = m.radius * 0.9, h = m.height
      const ox = o[0] - cx, oy = o[1] - cy, a = d[0] * d[0] + d[1] * d[1], b = ox * d[0] + oy * d[1], c = ox * ox + oy * oy - r * r
      const disc = b * b - a * c
      if (disc >= 0 && a > 1e-9) { const t = (-b - Math.sqrt(disc)) / a, z = o[2] + d[2] * t; if (t > 0 && t < bt && z >= cz && z <= cz + h) { bt = t; best = s } }
      const tt = (cz + h - o[2]) / d[2], hx = ox + d[0] * tt, hy = oy + d[1] * tt   // (or its top, seen from above)
      if (tt > 0 && tt < bt && hx * hx + hy * hy < r * r) { bt = tt; best = s }
    }
    return best
  }
  const squareAt = (p) => {
    if (!p) return -1; let best = -1, bd = 1e9
    for (let s = 0; s < 64; s++) { const [x, y] = sqXY(s), e = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (e < bd) { bd = e; best = s } }
    return bd < 32 * 32 ? best : -1
  }

  // ---- zoom and pan: the wheel or a pinch zooms, the middle button or two fingers drag; a double tap goes back
  const pointers = new Map(); let pinch = null, grab = null
  const local = (e) => { const r = top.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const dpr = () => canvas.width / Math.max(1, canvas.clientWidth)
  const MIN_SCALE = 1 / 2   // (the board's pixels a screen pixel at the closest: the 4K bake's - twice the 2K's - one to one)
  function zoomAt (x, y, k, from) {
    const v = from || layers.view, home = homeView(), s = Math.min(home.scale * 2.2, Math.max(MIN_SCALE, v.scale * k))   // (no closer than the finest bake's pixel to a screen pixel)
    const bx = x * dpr() - canvas.width / 2, by = y * dpr() - canvas.height / 2
    layers.setView({ cx: v.cx + bx * (v.scale - s), cy: v.cy + by * (v.scale - s), scale: s }); atHome = false
  }
  const panBy = (v, a, b) => { layers.setView({ ...v, cx: v.cx - (b[0] - a[0]) * dpr() * v.scale, cy: v.cy - (b[1] - a[1]) * dpr() * v.scale }); atHome = false }
  const capture = (e) => { try { top.setPointerCapture(e.pointerId) } catch { } }   // (a pointer already gone: nothing to hold)
  top.addEventListener('wheel', (e) => { if (!layers) return; e.preventDefault(); const [x, y] = local(e); zoomAt(x, y, Math.exp(e.deltaY * 0.0012)) }, { passive: false })
  top.addEventListener('dblclick', () => { if (layers) { atHome = true; layers.setView(homeView()) } })
  top.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault() })   // (no autoscroll)
  top.addEventListener('pointerdown', (e) => {
    if (!layers) return
    if (e.button === 1) { capture(e); grab = { id: e.pointerId, at: local(e), view: layers.view }; e.preventDefault(); return }
    capture(e); pointers.set(e.pointerId, local(e))
    if (pointers.size === 2) {   // (a second finger: a pinch, not a move - the held piece goes back)
      if (held != null) { const s = held, at = heldAt; held = null; heldAt = null; if (at) settleTo(s, [at[0], at[1]], sqXY(s), LIFT, 0, 240); else draw() }
      const [a, b] = [...pointers.values()]
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], view: layers.view }
      return
    }
    if (pointers.size > 2) return
    if (over) { newGame(); return }
    if (choosing || (settle && settle.done)) return   // (a piece being set down: its move first)
    if (thinking || !g.white) return
    const s = pieceAt(...local(e))
    if (s >= 0 && isWhite(g.b[s])) { held = s; heldAt = onBoard(...local(e), TOP() + LIFT); if (!bentLoop) bentLoop = requestAnimationFrame(bendMarks); settleTo(s, null, null, 0, LIFT, 170) }
  })
  top.addEventListener('pointermove', (e) => {
    if (grab && e.pointerId === grab.id) { panBy(grab.view, grab.at, local(e)); return }
    if (!pointers.size && e.pointerType !== 'touch') {   // (hovering: one of ours under it, our move - where it may go shown)
      const s = layers && L ? pieceAt(...local(e)) : -1, h = s >= 0 && isWhite(g.b[s]) && g.white && !thinking && !over && !choosing && playing && !paused ? s : null
      if (h !== hover) { hover = h; showMarks() }
    }
    if (!pointers.has(e.pointerId)) return
    pointers.set(e.pointerId, local(e))
    if (pinch && pointers.size === 2) {
      const [a, b] = [...pointers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      zoomAt(pinch.mid[0], pinch.mid[1], pinch.d / Math.max(d, 1), pinch.view); panBy(layers.view, pinch.mid, mid); return
    }
    if (held != null) { const p = onBoard(...local(e), TOP() + LIFT); if (p) { heldAt = p; draw() } }
  })
  const up = (e) => {
    if (grab && e.pointerId === grab.id) { grab = null; return }
    if (!pointers.has(e.pointerId)) return
    pointers.delete(e.pointerId)
    if (pinch) { if (!pointers.size) pinch = null; return }
    if (held == null) return
    const from = held, at = heldAt, to = squareAt(heldAt); held = null; heldAt = null
    const ms = legal().filter((q) => q.from === from && q.to === to)
    // (set down on its square - or, not a move, back on its own - then played)
    settleTo(from, [at[0], at[1]], sqXY(ms.length ? to : from), LIFT, 0, ms.length ? 200 : 260, () => {
      if (ms.length > 1) { choosing = { from, to }; promoEl.hidden = false; draw(); return }   // (a pawn on the last rank: what it becomes, chosen)
      if (ms.length) apply(ms[0]); else { sound('piece', 0, .5); draw() }   // (put back: set down, softly)
    })
  }
  top.addEventListener('pointerup', up); top.addEventListener('pointercancel', up)
  top.addEventListener('pointerleave', () => { if (hover != null) { hover = null; showMarks() } })

  // ---- the layers, once they are here; the page's background the table's colour
  ;(async () => {
    const [lay, wasm] = await Promise.all([loadLayers(assetBase), loadComposite(new URL('../../composite.wasm?v=52d2646562', import.meta.url))]); L = lay
    layers = await createLayers(canvas, { top, set: L.set, atlas: L.atlas, camera: L.camera, exposure: L.S.exposure, live: L.live, wasm, sprites: sprites(), detail: () => loadDetail(assetBase.replace(/assets\/$/, 'detail/'), L) }).catch((e) => { console.error(e); return null })
    if (layers) layers.onView = showMarks   // (the marks follow the view: zoomed, moved)
    if (layers) { const e = 4 * 57, z = TOP(); layers.setMirror([[-e, -e, z], [e, -e, z], [e, e, z], [-e, e, z]]) }   // (the squares reflect; the frame does not)
    window.chessLayers = layers; window.chessState = () => ({ hover, held, white: g.white, thinking, pointers: pointers.size, at, hist: hist.map((s) => s.g.white), anim: !!anim })   // (for trying it from the console)
    if (!layers) {
      note(!window.isSecureContext ? 'The board is drawn on your GPU, which browsers allow only on https:// (or localhost) pages.'
        : !navigator.gpu ? 'The board is drawn on your GPU, which this browser does not let pages use.' : 'The board is drawn on your GPU, but this page was given none.')
      return
    }
    fit(); note(status())
    document.body.style.background = await layers.colourAt(1, 1)   // (the table's colour, as shown)
    L.set = L.atlas = null   // (on the GPU now: the page keeps none of it)
  })()
  return { command () {} }
}
