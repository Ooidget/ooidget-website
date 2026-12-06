// The example "The Ooidget Acid test": the runtime mounts its bundle; its code modules for the page's own use.
import { mountWidget } from "./ooidget.js?v=1a5699384a";
import { debugPane } from "./debug.js?v=7e6a30be13";
import * as m0 from "./acid/acid.js?v=80a1456d1a";
const modules = { "acid": m0 };
const bundle = await (await fetch("./acid.json?v=91cb649def")).json();
const out = document.getElementById("out");
const show = null;
const w = mountWidget(document.getElementById("widget"), bundle, "acid", { scale: 1, fontBase: "./", onChange: s => { if (show) out.textContent = show(s) } });

if (show) out.textContent = show(w.state);

window.example = w;   // (for trying it from the console)
if (window.top === window.self) {   // (on its own page only, not in the examples page's frames)
  debugPane(w, document.getElementById("widget"));
}

