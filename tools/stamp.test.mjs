// tools/stamp.mjs: references stamped with their files' hashes, a change deep in the imports reaching the page above
//   node --test website/tools/stamp.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { stamp } from "./stamp.mjs";

function site(leaf) {
  const d = mkdtempSync(join(tmpdir(), "stamp-"));
  mkdirSync(join(d, "ex", "host"), { recursive: true });
  writeFileSync(join(d, "page.html"), `<script type="module" src="./page.js"></script><a href="https://x.org/a.js">x</a>`);
  writeFileSync(join(d, "page.js"), `import { a } from "./ex/host/game.js"\nconst w = new URL('./data.wasm', import.meta.url)\nconst s = \`./sounds/\${n}.mp3\``);
  writeFileSync(join(d, "ex", "host", "game.js"), `export { b as a } from '../../leaf.js'\nconst j = import("../../missing.js")`);
  writeFileSync(join(d, "leaf.js"), leaf + '\n/** as `import "./page.js"` */');   // (a loop back up)
  writeFileSync(join(d, "data.wasm"), "wasm");
  return d;
}
const ref = (text, name) => text.match(new RegExp(name.replace(/\./g, "\\.") + "\\?v=([0-9a-f]{10})"))?.[1];

test("stamp: each reference gets its file's hash, a deep change reaches the page", () => {
  const a = site("export const b = 1"), b = site("export const b = 2");
  try {
    assert.equal(stamp(a), 5);
    const page = readFileSync(join(a, "page.html"), "utf8"), js = readFileSync(join(a, "page.js"), "utf8"), game = readFileSync(join(a, "ex", "host", "game.js"), "utf8");
    assert.ok(ref(page, "./page.js") && ref(js, "./ex/host/game.js") && ref(js, "./data.wasm") && ref(game, "../../leaf.js"));
    assert.match(page, /href="https:\/\/x\.org\/a\.js"/);   // (not ours: as it was)
    assert.match(js, /`\.\/sounds\/\$\{n\}\.mp3`/); assert.match(game, /"\.\.\/\.\.\/missing\.js"\)/);   // (a template, a missing file: as they were)
    stamp(b)
    const pb = readFileSync(join(b, "page.html"), "utf8"), jb = readFileSync(join(b, "page.js"), "utf8")
    assert.notEqual(ref(pb, "./page.js"), ref(page, "./page.js"));   // (the leaf changed: the page's module, two imports up, too)
    assert.equal(ref(jb, "./data.wasm"), ref(js, "./data.wasm"));   // (the wasm did not)
    assert.equal(stamp(a), 5); assert.equal(readFileSync(join(a, "page.html"), "utf8"), page);   // (stamped again: the same)
  } finally { rmSync(a, { recursive: true, force: true }); rmSync(b, { recursive: true, force: true }); }
});
