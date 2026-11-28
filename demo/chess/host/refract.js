// What a held glass piece shows of the marks under it, as the baker's refraction map says: for each of its pixels, where its rays land
// on the board and how much comes through. No tracing: a lookup a pixel.
//   bounds(map, x0, y0, T): the map's tile's pixels that see through - kept, once a piece
//   through(seen, src, W, range, dst): src - the marks, RGBA, W wide, over the tile - drawn into dst as the piece bends them
export function bounds (map, width, x0, y0, T, range) {
  const out = []
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const i = ((y0 + y) * width + x0 + x) * 4, a = map[i + 3]; if (!a) continue
    out.push(x, y, Math.round((map[i] / 255 - 0.5) * 2 * range), Math.round((map[i + 1] / 255 - 0.5) * 2 * range), a)
  }
  return out
}
export function through (seen, src, W, dst) {
  dst.fill(0)
  for (let k = 0; k < seen.length; k += 5) {
    const x = seen[k], y = seen[k + 1], sx = x + seen[k + 2], sy = y + seen[k + 3]
    if (sx < 0 || sy < 0 || sx >= W || sy >= W) continue
    const s = (sy * W + sx) * 4, sa = src[s + 3]; if (!sa) continue
    const d = (y * W + x) * 4
    dst[d] = src[s]; dst[d + 1] = src[s + 1]; dst[d + 2] = src[s + 2]; dst[d + 3] = sa * seen[k + 4] / 255
  }
  return dst
}
