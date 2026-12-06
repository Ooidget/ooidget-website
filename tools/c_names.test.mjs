// Every C function the documentation names (oo_*) must exist in the core's public header, so the pages cannot drift from
// the API. The header is include/ooidget.h of ooidget-core, found beside this repository or at OOIDGET_CORE_DIR.
//   node --test tools/c_names.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const header = join(process.env.OOIDGET_CORE_DIR ?? join(ROOT, '..', 'ooidget-core'), 'include', 'ooidget.h')
const NAME = /\boo_[a-z0-9]+(?:_[a-z0-9]+)*/g

/** Every Markdown file under `dir`. */
function markdown(dir, list = []) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) markdown(path, list)
    else if (entry.endsWith('.md')) list.push(path)
  }
  return list
}

test('every oo_* name in the documentation exists in ooidget.h', (t) => {
  if (!existsSync(header)) {
    // Loud on purpose: a skipped check that nobody notices proves nothing.
    const why = `SKIPPED: ${header} not found; check out ooidget-core beside this repository or set OOIDGET_CORE_DIR`
    console.error(`\n*** ${why} ***\n`)
    t.skip(why)
    return
  }
  const known = new Set(readFileSync(header, 'utf8').match(NAME))
  const files = [...markdown(join(ROOT, 'routes')), join(ROOT, 'README.md')]
  const missing = []
  for (const file of files) {
    for (const name of new Set(readFileSync(file, 'utf8').match(NAME) ?? [])) {
      if (!known.has(name)) missing.push(`${file.slice(ROOT.length + 1)}: ${name}`)
    }
  }
  assert.deepEqual(missing, [], 'named in the documentation but not declared in ooidget.h')
})
