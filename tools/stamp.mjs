// Stamps a built folder's references with what they point at: every relative reference in its pages and modules - an
// import, a dynamic import, new URL(..., import.meta.url), a fetch, a page's src and href - gets ?v= the file's hash, so that a
// browser never serves a cached file a rebuild changed. A module's hash covers its own references' hashes too: a change
// deep in the imports reaches every page above it. Files that reach each other round a loop share one hash, of them all.
// References written as template literals are left as they are.
//   stamp(folder)   -> the number of references stamped
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, extname } from "node:path";

const CODE = new Set([".js", ".mjs", ".html"]);
const PATTERNS = [
  /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\bnew URL\(\s*|\bfetch\(\s*)(["'])(\.{1,2}\/[^"'?#\s]+)(\?v=[0-9a-f]+)?\2/g,   // (modules)
  /(\b(?:src|href)=)(["'])((?:\.{1,2}\/)?[\w./-]+)(\?v=[0-9a-f]+)?\2/g,   // (a page's own: relative only, no scheme)
];
const sha = (b) => createHash("sha256").update(b).digest("hex").slice(0, 10);

function files(dir, list = []) {
  for (const n of readdirSync(dir).sort()) { const p = join(dir, n); if (statSync(p).isDirectory()) files(p, list); else list.push(p); }
  return list;
}

export function stamp(root) {
  const top = resolve(root), text = new Map(), refs = new Map();
  const target = (from, ref) => {
    if (/^[a-z]+:/i.test(ref) || ref.startsWith("/")) return null;
    const p = resolve(dirname(from), ref); return p.startsWith(top) && existsSync(p) && statSync(p).isFile() ? p : null;
  };
  // (each page's and module's text, its stamps taken off, and the files it refers to)
  const code = files(top).filter((f) => CODE.has(extname(f)));
  for (const f of code) {
    const t = readFileSync(f, "utf8").replace(PATTERNS[0], (a, h, q, r) => `${h}${q}${r}${q}`).replace(PATTERNS[1], (a, h, q, r) => `${h}${q}${r}${q}`);
    text.set(f, t); const to = new Set();
    for (const re of PATTERNS) for (const m of t.matchAll(re)) { const p = target(f, m[3]); if (p) to.add(p); }
    refs.set(f, [...to]);
  }
  // (the loops: Tarjan's strongly connected components, each found after those it refers to)
  const hash = new Map(), index = new Map(), low = new Map(), stack = [], on = new Set(); let n = 0, count = 0;
  const write = (f) => {
    let c = 0;
    const out = PATTERNS.reduce((t, re) => t.replace(re, (a, h, q, r) => { const p = target(f, r); if (!p) return a; c++; return `${h}${q}${r}?v=${hash.get(p)}${q}`; }), text.get(f));
    count += c; return out;
  };
  const visit = (f) => {
    index.set(f, n); low.set(f, n); n++; stack.push(f); on.add(f);
    for (const g of refs.get(f) ?? []) {
      if (!refs.has(g)) { if (!hash.has(g)) hash.set(g, sha(readFileSync(g))); continue; }   // (a file that refers to none: its bytes)
      if (!index.has(g)) { visit(g); low.set(f, Math.min(low.get(f), low.get(g))); } else if (on.has(g)) low.set(f, Math.min(low.get(f), index.get(g)));
    }
    if (low.get(f) !== index.get(f)) return;
    const group = []; let g; do { g = stack.pop(); on.delete(g); group.push(g); } while (g !== f);
    group.sort();
    // (the group's hash: its texts with every reference out of it stamped, those within it bare)
    const inside = new Set(group), h = createHash("sha256");
    for (const m of group) h.update(PATTERNS.reduce((t, re) => t.replace(re, (a, hd, q, r) => { const p = target(m, r); return p && !inside.has(p) ? `${hd}${q}${r}?v=${hash.get(p)}${q}` : a; }), text.get(m)) + "\0");
    const v = h.digest("hex").slice(0, 10); for (const m of group) hash.set(m, v);
    for (const m of group) { const out = write(m); if (out !== readFileSync(m, "utf8")) writeFileSync(m, out); }
  };
  for (const f of code) if (!index.has(f)) visit(f);
  return count;
}
