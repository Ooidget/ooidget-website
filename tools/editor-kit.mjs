// Copies the editor's properties panel - its components (and the menu its sections' options open), as the editor's kit
// writes them, and its dark theme's tokens -
// into examples/library/editor, where the examples' properties pane takes them from: the same components the editor shows,
// on the web. Run from the website folder when the editor's kit changes:
//   node tools/editor-kit.mjs <path to the editor's ui folder>

import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const from = process.argv[2];
if (!from) { console.error("usage: node tools/editor-kit.mjs <path to the editor's ui folder>"); process.exit(2); }
const out = join(process.cwd(), "examples", "library", "editor");
rmSync(out, { recursive: true, force: true });   // (afresh: nothing the editor no longer uses left behind)
mkdirSync(out, { recursive: true });

// (the panel and the colour picker's panel, and every component they use)
const need = new Set(["editor_panel", "color_panel", "menu"]);
for (const queue = [...need]; queue.length; ) {
  const text = readFileSync(join(from, "components", `${queue.pop()}.json`), "utf8");
  for (const [, n] of text.matchAll(/"use":\s*"([\w]+)"/g)) if (!need.has(n)) { need.add(n); queue.push(n); }
}
for (const n of need) copyFileSync(join(from, "components", `${n}.json`), join(out, `${n}.json`));
copyFileSync(join(from, "params.js"), join(out, "params.js"));   // (a widget's params as the panel's sections: the same code the editor runs)

// (its tokens: the primitives with the dark theme's meanings over them, one set)
const tokens = JSON.parse(readFileSync(join(from, "tokens.json"), "utf8"));
const merge = (a, b) => { for (const [k, v] of Object.entries(b)) a[k] = v && typeof v === "object" && !("$value" in v) && a[k] ? merge(a[k], v) : v; return a; };
writeFileSync(join(out, "tokens.json"), JSON.stringify(merge(structuredClone(tokens.primitive), tokens["semantic.dark"]), null, 1) + "\n");
console.log(`examples/library/editor: ${[...need].sort().join(", ")}, tokens`);
