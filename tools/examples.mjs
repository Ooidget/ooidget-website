// Builds the site's live examples into demo/: each one a page under a strict Content-Security-Policy (no eval: the core
// runs every expression and module, compiled to WebAssembly), its bundle, and the open web runtime. Run from the website folder:
//   node tools/examples.mjs
// Sources: the runtime from ../ooidget-web/src; each example a project folder under examples/ (name.json per component,
// name.behaviour.js per shared behaviour), packed here into the bundle the page loads.

import { copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { stamp } from "./stamp.mjs";

/** A project folder packed into a bundle: each name.json a component; each name.behaviour.js a shared behaviour (its
 * module, its leading doc comment as its about); each other name.js a code module, packed beside its component. */
function pack(folder, libraries = []) {
  const components = {};
  let styles;
  // the libraries' modules first, under their namespaced names: controls/drag, controls/detents
  for (const libName of libraries) {
    for (const m of libraryModules(libName)) {
      const text = readFileSync(m.path, "utf8");
      const doc = text.match(/^\/\*\*([\s\S]*?)\*\//);
      const about = doc ? doc[1].split("\n").map((l) => l.replace(/^\s*\* ?/, "").trim()).filter(Boolean).join(" ") : undefined;
      components[m.name.replace(/\.behaviour$/, "")] = { ...(about && m.name.endsWith(".behaviour") ? { about } : {}), module: text };
    }
    // (and its components, by namespaced names too: controls/menu from menu.json, beside its menu.js)
    const dir = join(process.cwd(), "examples", "library", libName);
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "tokens.json").sort()) {   // (tokens.json: the tokens its components read, not a component)
      const name = `${libName}/${basename(f, ".json")}`;
      components[name] = { ...components[name], ...JSON.parse(readFileSync(join(dir, f), "utf8")) };
    }
  }
  for (const f of readdirSync(folder).sort()) {
    const p = join(folder, f);
    if (f === "styles.json") styles = JSON.parse(readFileSync(p, "utf8"));
    else if (f.endsWith(".behaviour.js")) {
      const text = readFileSync(p, "utf8");
      const doc = text.match(/^\/\*\*([\s\S]*?)\*\//);
      const about = doc ? doc[1].split("\n").map((l) => l.replace(/^\s*\* ?/, "").trim()).filter(Boolean).join(" ") : undefined;
      // (packed as a module: it may import others, as drag and wheel import detents)
      components[basename(f, ".behaviour.js")] = { about, module: text };
    } else if (f.endsWith(".json")) components[basename(f, ".json")] = { ...components[basename(f, ".json")], ...JSON.parse(readFileSync(p, "utf8")) };
    else if (f.endsWith(".js")) components[basename(f, ".js")] = { ...components[basename(f, ".js")], module: readFileSync(p, "utf8") };   // (its own code module, packed)
  }
  return { spec: "0.1", components, ...(styles ? { styles } : {}) };
}

/** A project folder's code modules, by the names they are registered under: name.js as name, name.behaviour.js as
 * name.behaviour. */
const modulesOf = (folder) => readdirSync(folder).filter((f) => f.endsWith(".js")).sort().map((f) => ({ file: f, name: f.slice(0, -3) }));

/** A library's modules (examples/library/<name>), by their namespaced names: controls/drag.behaviour, controls/detents. */
const libraryModules = (libName) => {
  const dir = join(process.cwd(), "examples", "library", libName);
  return readdirSync(dir).filter((f) => f.endsWith(".js")).sort().map((f) => ({ file: `${libName}/${f}`, name: `${libName}/${f.slice(0, -3)}`, path: join(dir, f) }));
};

const here = process.cwd();
const out = join(here, "demo");
const web = join(here, "..", "ooidget-web");
mkdirSync(out, { recursive: true });
copyFileSync(join(web, "src", "ooidget.js"), join(out, "ooidget.js"));
cpSync(join(web, "src", "core"), join(out, "core"), { recursive: true });   // (the core it runs: its page modules and WebAssembly)
copyFileSync(join(web, "src", "trace.js"), join(out, "trace.js"));   // (and its GPU path tracer, for a host that draws with it)
copyFileSync(join(web, "src", "trace-shaders.js"), join(out, "trace-shaders.js"));   // (its shaders: the baker's, in WGSL)
copyFileSync(join(web, "src", "qoi.js"), join(out, "qoi.js"));   // (and QOI, the pictures the baker writes)
copyFileSync(join(web, "src", "layers.js"), join(out, "layers.js"));   // (and its compositor: layers the baker traced, put together)
// (procedural fields: the compiler (the baker's C++ as WebAssembly), WebGPU's side, and the playground the documentation embeds)
copyFileSync(join(web, "src", "fields.js"), join(out, "fields.js"));
copyFileSync(join(web, "src", "fields.wasm"), join(out, "fields.wasm"));
cpSync(join(here, "examples", "fields"), join(out, "fields"), { recursive: true });
copyFileSync(join(web, "src", "composite.wasm"), join(out, "composite.wasm"));   // (the baker's compositor, its C++ as WebAssembly)

/** id: the page; bundle: its source; root: the component shown; scale; background; script: what the page does; states: a selector
 * that pins the widget's interaction state (rest, hover, active, focus) on its own page. */
export const EXAMPLES = [
  { id: "knob", title: "A knob", source: "examples/knob", libraries: ["controls"], root: "temp_control", scale: 2, bg: "#2c2d2e",
    note: "Take it anywhere and turn it, drag from its centre, or use the wheel.", show: "s => Math.round(s.capStyle) === 2 ? '' : m0.knobLabel(s)", states: true },
  { id: "transport", title: "A transport bar", source: "examples/transport", root: "fl_transport", scale: 2, bg: "#7b858a", ink: "#1f2427",
    fonts: ["fonts/RobotoFlexLCD.ttf"], fontsFrom: "examples/transport", note: "Play, record, loop; the tempo drags.", show: "s => `${s.playing ? 'Playing' : 'Stopped'} · ${Number(s.tempo ?? 0).toFixed(3)} bpm`" },
  // (host: a folder of the page's own code - its start(widget, { geometry }) and the commands it answers; assets: the
  //  pictures its image layers name, served beside it)
  // (stage: the host draws the page - a full window of its own - and the component sits over it, at the foot)
  { id: "chess", title: "Chess", source: "examples/chess", root: "chess", scale: 1, credits: ["The pieces' symbols in the coach's hint: Colin M. L. Burnett's chess set, [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces), BSD licence.", "The plant: \"Potted Plant 04\", [Poly Haven](https://polyhaven.com/a/potted_plant_04), CC0.", "The newspaper's photo: \"Magnus Carlsen-2007.jpg\" by Rorkhete, Wikimedia Commons, public domain.", "The engine: [Stockfish](https://stockfishchess.org), GPL.", "The pieces' sounds: \"chess pieces.wav\" by simone_ds, [Freesound](https://freesound.org/s/366065/), CC0; the chimes: Kenney's \"Interface Sounds\", [kenney.nl](https://kenney.nl), CC0."], bg: "#c9c8c4", stage: true, fonts: ["fonts/IBMPlexSans.ttf", "fonts/IBMPlexMono-Medium.ttf"], fontsFrom: "examples/chess",
    host: "examples/chess/host", assets: "examples/chess/layers", detail: "examples/chess/layers4k" },
  { id: "acid", title: "The Ooidget Acid test", source: "../ooidget-spec/acid", root: "acid", scale: 1, bg: "#0b0d10", width: "560px" },
];

const DRIVE = `
let t0 = performance.now(), last = t0, speed = 0, trip = 0, odo = 17321, battery = 50, gap = 40
const target = t => { const k = (t / 1000) % 40; return k < 12 ? 50 : k < 18 ? 25 : k < 30 ? 95 : 60 }
function tick (now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  const want = target(now - t0), braking = want < speed - 3
  speed += (want - speed) * Math.min(1, dt * (braking ? 1.4 : 0.6))
  const ms = speed / 3.6; trip += ms * dt; odo += ms * dt / 1000; battery = Math.max(5, battery - ms * dt / 4000)
  gap = Math.max(8, Math.min(60, gap + (speed > want ? -6 : 3) * dt))
  const k = ((now - t0) / 1000) % 40
  w.setState({ speed, trip, odo, braking, gap, battery, range: battery * 3.3, limit: k < 24 ? 50 : 90, time: new Date().toTimeString().slice(0, 5),
    nav: { dist: \`\${Math.max(0.1, 1.5 - (trip % 1500) / 1000).toFixed(1)} km\`, street: 'Harbour Road', eta: '44 min', arrive: '12:44', left: \`\${Math.round(89 - trip / 1000)} km\` } }, { silent: true })
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
`;

// (the properties pane, shared by every example whose widget declares params: the editor's own panel - its components and
// tokens from examples/library/editor, copied there by tools/editor-kit.mjs - bundled once)
copyFileSync(join(here, "tools", "props.js"), join(out, "props.js"));
copyFileSync(join(here, "examples", "library", "editor", "params.js"), join(out, "params.js"));   // (the pane's sections and fields: the editor's own, copied by tools/editor-kit.mjs)
copyFileSync(join(here, "tools", "debug.js"), join(out, "debug.js"));   // (the debugger every example carries)
copyFileSync(join(here, "tools", "states.js"), join(out, "states.js"));   // (and the state selector, an example with `states` set)
{
  const kit = join(here, "examples", "library", "editor");
  // (in black, white and grays: its accent a light gray, not the editor's amber, and every other colour - the tokens', the
  // components' own - the gray of its lightness; but the colour picker's colours, which are what it is for)
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
  const grayOf = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
    const v = Math.round(gam(0.2126 * r + 0.7152 * g + 0.0722 * b) * 255).toString(16).padStart(2, "0");
    return `#${v}${v}${v}`;
  };
  const amber = (text) => text.replaceAll("#f4b43c", "#cbcbcb");
  const gray = (text) => amber(text).replace(/#[0-9a-fA-F]{6}\b/g, grayOf);
  const components = Object.fromEntries(readdirSync(kit).filter((f) => f.endsWith(".json") && f !== "tokens.json").sort()
    .map((f) => { const text = readFileSync(join(kit, f), "utf8"); return [basename(f, ".json"), JSON.parse(f === "color_panel.json" ? amber(text) : gray(text))]; }));
  const tokens = JSON.parse(gray(readFileSync(join(kit, "tokens.json"), "utf8")));
  tokens.color.accent.$value = "#cbcbcb";
  const src = join(out, "editor-panel.json");
  writeFileSync(src, JSON.stringify({ spec: "0.1", components, tokens }));
}
// (a page with a properties pane: two columns - the widget in the left one, scaled down to fit it, the pane down the right;
// on a phone one column, the widget over the pane, the page scrolling: beside it, the pane took most of the width)
const PANE_CSS = `
  body { grid-template-columns: minmax(0, 1fr) clamp(220px, 45vw, 320px); place-items: center stretch; height: 100vh; overflow: hidden; }
  main { justify-self: center; max-width: 100%; }
  #widget svg { max-width: 100%; height: auto; }
  #props { align-self: stretch; height: 100vh; overflow: hidden; }
  #props svg { display: block; }
  /* (the pane from its top, not its middle: centred, it slid by half of any change of its height - an edit ending, a section opened) */
  #props > svg { left: 0 !important; top: 0 !important; transform: none !important; }
  @media (max-width: 479px) {
    body { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; height: auto; min-height: 100vh; overflow: auto; }
    main { padding: 32px 16px; }
    #props { height: 70vh; }
  }`;
// (a page the host draws: its stage the whole window; the component over it at the foot)
const STAGE_CSS = `
  html, body { height: 100%; overflow: hidden; }
  body { display: block; transition: background-color .3s; }
  #stage { position: fixed; inset: 0; }
  body:not(.msg) main { display: none; }   /* (the line of text only when there is something to say: paused, over) */
  #stage canvas, #stage .marks { position: absolute; inset: 0; display: block; width: 100%; height: 100%; touch-action: none; }
  #stage .marks { pointer-events: none; }
  #stage .marks svg { display: block; overflow: visible; }
  .clock { position: fixed; top: 14px; right: 16px; width: min(288px, calc(100% - 32px)); }
  .controls { position: fixed; top: 14px; right: 384px; width: 326px; }   /* (undo, redo, pause, surrender, draw, again, tips: left of the clock) */
  @media (max-width: 580px) { .controls { top: 70px; right: 16px; } }   /* (narrow: under it) */
  .clock svg, .controls svg, .elo svg { display: block; width: 100% !important; height: auto !important; }
  .elo { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(300px, calc(100% - 32px)); }
  .elo[hidden] { display: none; }
  .promote { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(264px, calc(100% - 32px)); }
  .promote[hidden] { display: none; }
  .clock svg, .promote svg { display: block; width: 100% !important; height: auto !important; }
  main { position: fixed; left: 0; right: 0; bottom: 12px; padding: 0 16px; width: auto; pointer-events: none; }
  main #widget { width: min(480px, 100%); }
  main #widget svg { width: 100% !important; height: auto !important; }
  main output { display: none; }`;
// (a finer level of an example's layers, streamed as a map is: its board cut into QOI tiles, fetched one by one as the view shows
//  them - the bake itself kept whole. Cut by the baker's C++ (render/Tiles.cpp), the WebAssembly the page runs; again only when the
//  bake is newer)
async function cutDetail (from, to) {
  const TILE = 256, board = join(from, "board.qoi"), tiles = join(to, "tiles", "board"), mark = join(tiles, ".cut")
  mkdirSync(tiles, { recursive: true });
  for (const f of ["layers.json", "colour.qoi", "cover.qoi", "reflect.qoi"]) copyFileSync(join(from, f), join(to, f));
  if (existsSync(mark) && statSync(mark).mtimeMs >= statSync(board).mtimeMs) return;
  const wasi = new Proxy({}, { get: () => () => 0 });
  const { instance } = await WebAssembly.instantiate(readFileSync(join(web, "src", "composite.wasm")), { wasi_snapshot_preview1: wasi });
  const x = instance.exports; x._initialize?.();
  const data = readFileSync(board), p = x.tl_alloc(data.length); new Uint8Array(x.memory.buffer).set(data, p);
  const pic = x.tl_open(p, data.length); x.tl_free(p); if (!pic) throw new Error(`not QOI: ${board}`);
  const Wd = x.tl_width(pic), Hd = x.tl_height(pic), n = Math.ceil(Wd / TILE) * Math.ceil(Hd / TILE), len = x.tl_alloc(4);
  for (let k = 0; k < n; ++k) {
    const at = x.tl_cut(pic, TILE, k, len), size = new Int32Array(x.memory.buffer)[len / 4];
    writeFileSync(join(tiles, `${k}.qoi`), new Uint8Array(x.memory.buffer, at, size));
  }
  x.tl_close(pic); writeFileSync(mark, `${Wd} ${Hd} ${TILE}\n`);
  console.log(`  ${to}: ${n} tiles of ${TILE}`);
}
for (const ex of EXAMPLES) {
  const src = join(out, `${ex.id}.json`);
  const bundle = pack(join(here, ex.source), ex.libraries);
  writeFileSync(src, JSON.stringify(bundle));
  const params = Object.keys(bundle.components[ex.root]?.widget?.params ?? {}).length > 0;
  for (const f of ex.fonts ?? []) { mkdirSync(join(out, dirname(f)), { recursive: true }); copyFileSync(join(here, ex.fontsFrom, f), join(out, f)); }
  // its code modules, served beside the page for the page's own use (a readout's label); the core runs the bundle's copies
  const libs = (ex.libraries ?? []).flatMap(libraryModules);
  const mods = [...modulesOf(join(here, ex.source)), ...libs];
  mkdirSync(join(out, ex.id), { recursive: true });
  if (ex.host) cpSync(join(here, ex.host), join(out, ex.id, "host"), { recursive: true });
  if (ex.assets) cpSync(join(here, ex.assets), join(out, ex.id, "assets"), { recursive: true });
  if (ex.detail) await cutDetail(join(here, ex.detail), join(out, ex.id, "detail"));
  for (const m of mods) {
    mkdirSync(dirname(join(out, ex.id, m.file)), { recursive: true });
    copyFileSync(m.path ?? join(here, ex.source, m.file), join(out, ex.id, m.file));
  }
  writeFileSync(join(out, `${ex.id}.js`), `// The example "${ex.title}": the runtime mounts its bundle; its code modules for the page's own use.
import { mountWidget } from "./ooidget.js";
import { debugPane } from "./debug.js";
${ex.states ? `import { statePane } from "./states.js";\n` : ""}${mods.map((m, i) => `import * as m${i} from "./${ex.id}/${m.file}";`).join("\n")}
const modules = { ${mods.map((m, i) => `${JSON.stringify(m.name)}: m${i}`).join(", ")} };
const bundle = await (await fetch("./${ex.id}.json")).json();
const out = document.getElementById("out");
${ex.show ? `const show = ${ex.show};` : "const show = null;"}
${params ? `import { propsPane } from "./props.js";\nlet follow = null;\n` : ""}${ex.host ? `import { start } from "./${ex.id}/host/game.js";\nlet game = null;\n` : ""}const w = mountWidget(document.getElementById("widget"), bundle, ${JSON.stringify(ex.root)}, { scale: ${ex.scale}, fontBase: "./"${ex.host ? ", onCommand: c => { if (game) game.command(c) }" : ""}, onChange: s => { if (show) out.textContent = show(s)${params ? "; if (follow) follow(s)" : ""} } });
${ex.host ? `game = start(w, { assetBase: "./${ex.id}/assets/" });` : ""}
if (show) out.textContent = show(w.state);
${params ? `follow = await propsPane(document.getElementById("props"), w, bundle.components[${JSON.stringify(ex.root)}].widget.params, modules);` : ""}
window.example = w;   // (for trying it from the console)
if (window.top === window.self) {   // (on its own page only, not in the examples page's frames)
  debugPane(w, document.getElementById("widget"));${ex.states ? "\n  statePane(w);   // (its interaction state pinned, for looking at each state's design)" : ""}
}
${ex.drive ? DRIVE : ""}
`);
  writeFileSync(join(out, `${ex.id}.html`), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'nonce-{{csp-nonce}}' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data: blob:">
<title>${ex.title} · Ooidget example</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: ${ex.bg}; color: #c9d1d9; font: 13px/1.5 system-ui, sans-serif; }
  main { display: grid; justify-items: center; gap: 12px; padding: 16px; width: ${ex.width ? `min(${ex.width}, 100%)` : "auto"}; box-sizing: border-box; }
  #widget { ${ex.width ? "width: 100%;" : ""} }
  #widget svg { ${ex.width ? "width: 100% !important; height: auto !important;" : ""} display: block; overflow: visible; }   /* (a widget may draw past its box: a scale's labels) */
  output { font-variant-numeric: tabular-nums; color: ${ex.ink ?? "#8a96a3"}; min-height: 1.5em; }${params ? PANE_CSS : ""}${ex.stage ? STAGE_CSS : ""}
</style>
<script type="module" src="./${ex.id}.js"></script>
</head>
<body>
<main>
  <div id="widget"></div>
  <output id="out"></output>
</main>${params ? `\n<aside id="props" aria-label="Properties"></aside>` : ""}
</body>
</html>
`);
  console.log(`demo/${ex.id}.html`);
}
// Each example's source as a page of the site (/examples/<id>): every file of its project folder, highlighted by the
// server as Markdown fences are. Linked from the Examples page instead of the packed bundle.
mkdirSync(join(here, "routes", "examples"), { recursive: true });
for (const ex of EXAMPLES) {
  const folder = join(here, ex.source);
  // (the root first, then by name; a component's .js right after its .json)
  const stem = (f) => f.replace(/\.(json|js)$/, "");
  const files = readdirSync(folder).filter((f) => f.endsWith(".json") || f.endsWith(".js")).sort((a, b) => (stem(b) === ex.root) - (stem(a) === ex.root) || stem(a).localeCompare(stem(b)) || a.endsWith(".js") - b.endsWith(".js"));
  const fence = "```";
  const own = files.map((f) => `## ${f}\n\n${fence}${f.endsWith(".js") ? "js" : "json"}\n${readFileSync(join(folder, f), "utf8").trimEnd()}\n${fence}\n`);
  const shared = (ex.libraries ?? []).flatMap(libraryModules).map((m) => `## ${m.file}\n\nFrom the \`${m.file.split("/")[0]}\` library, shared by the examples.\n\n${fence}js\n${readFileSync(m.path, "utf8").trimEnd()}\n${fence}\n`);
  const body = [...own, ...shared].join("\n");
  writeFileSync(join(here, "routes", "examples", `${ex.id}.md`), `---
title: ${ex.title}, the source
description: The project folder of the ${ex.title.toLowerCase()} example: each component as JSON, each shared interaction as JavaScript.
---

<div class="doc mx-auto max-w-[900px] px-4 pt-12 pb-24 sm:px-6">

# ${ex.title}

The example's project folder, file by file: components as \`name.json\`, shared interactions as \`name.behaviour.js\`. [Run it](/demo/${ex.id}.html).

${body}${ex.credits ? `\n## Credits\n\n${ex.credits.map((c) => `- ${c}`).join("\n")}\n` : ""}
</div>
`);
}
writeFileSync(join(out, "examples.json"), JSON.stringify(EXAMPLES.map(({ id, title, note }) => ({ id, title, note })), null, 1));
console.log(`stamped ${stamp(out)} references`);   // (last: each reference with its file's hash - a rebuild never served from a cache)
