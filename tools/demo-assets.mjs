// The chess example's large assets live once, under examples/chess, and are copied into demo/ where the page serves them:
// they are not committed twice. tools/examples.mjs does this as part of building the examples; run this alone, from the
// website folder, to put them back in a fresh checkout (the committed demo/ holds everything else):
//   node tools/demo-assets.mjs
import { cpSync, copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

/** Where the chess example's host code, its base layers and its detail level come from (relative to the website folder). */
export const CHESS_ASSETS = {
  host: 'examples/chess/host',
  assets: 'examples/chess/layers',
  detail: 'examples/chess/layers4k',
}

/** The pictures of a detail level that are served as they are; its board is cut into tiles instead (tools/examples.mjs). */
export const DETAIL_FILES = ['layers.json', 'colour.qoi', 'cover.qoi', 'reflect.qoi']

/** Copies an example's host folder and base layers into demo/<id>/ (`root`: the website folder). */
export function copyExampleAssets(root, id, { host, assets }) {
  const out = join(root, 'demo', id)
  mkdirSync(out, { recursive: true })
  if (host) cpSync(join(root, host), join(out, 'host'), { recursive: true })
  if (assets) cpSync(join(root, assets), join(out, 'assets'), { recursive: true })
}

/** Copies the served pictures of a detail level (`from`: its folder) into `to`. */
export function copyDetailFiles(from, to) {
  mkdirSync(to, { recursive: true })
  for (const f of DETAIL_FILES) copyFileSync(join(from, f), join(to, f))
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.cwd()
  copyExampleAssets(root, 'chess', CHESS_ASSETS)
  copyDetailFiles(join(root, CHESS_ASSETS.detail), join(root, 'demo', 'chess', 'detail'))
  console.log('demo/chess: host, assets and detail pictures copied from examples/chess')
}
