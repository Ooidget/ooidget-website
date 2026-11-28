// The example "Chess": the runtime mounts its bundle; its code modules for the page's own use.
import { mountWidget } from "./ooidget.js?v=c78d128748";
import { debugPane } from "./debug.js?v=a91eff416f";

const modules = {  };
const bundle = await (await fetch("./chess.json?v=e971f21406")).json();
const out = document.getElementById("out");
const show = null;
import { start } from "./chess/host/game.js?v=fe44d63c3b";
let game = null;
const w = mountWidget(document.getElementById("widget"), bundle, "chess", { scale: 1, fontBase: "./", onCommand: c => { if (game) game.command(c) }, onChange: s => { if (show) out.textContent = show(s) } });
game = start(w, { assetBase: "./chess/assets/" });
if (show) out.textContent = show(w.state);

window.example = w;   // (for trying it from the console)
if (window.top === window.self) {   // (on its own page only, not in the examples page's frames)
  debugPane(w, document.getElementById("widget"));
}

