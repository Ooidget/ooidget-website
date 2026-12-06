// The example "A transport bar": the runtime mounts its bundle; its code modules for the page's own use.
import { mountWidget } from "./ooidget.js?v=f19a26c258";
import { debugPane } from "./debug.js?v=7e6a30be13";
import * as m0 from "./transport/fl_loop.js?v=0e99ae5fbb";
import * as m1 from "./transport/fl_play.js?v=184292bf70";
import * as m2 from "./transport/fl_record.js?v=18ba2a5765";
import * as m3 from "./transport/fl_stop.js?v=06806ceb7e";
import * as m4 from "./transport/fl_tempo.js?v=95719aa2e7";
const modules = { "fl_loop": m0, "fl_play": m1, "fl_record": m2, "fl_stop": m3, "fl_tempo": m4 };
const bundle = await (await fetch("./transport.json?v=910f093e85")).json();
const out = document.getElementById("out");
const show = s => `${s.playing ? 'Playing' : 'Stopped'} · ${Number(s.tempo ?? 0).toFixed(3)} bpm`;
const w = mountWidget(document.getElementById("widget"), bundle, "fl_transport", { scale: 2, fontBase: "./", onChange: s => { if (show) out.textContent = show(s) } });

if (show) out.textContent = show(w.state);

window.example = w;   // (for trying it from the console)
if (window.top === window.self) {   // (on its own page only, not in the examples page's frames)
  debugPane(w, document.getElementById("widget"));
}

