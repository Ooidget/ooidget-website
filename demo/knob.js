// The example "A knob": the runtime mounts its bundle; its code modules for the page's own use.
import { mountWidget } from "./ooidget.js?v=c78d128748";
import { debugPane } from "./debug.js?v=a91eff416f";
import { statePane } from "./states.js?v=1ca3c493f4";
import * as m0 from "./knob/temp_control.js?v=1886976d0f";
import * as m1 from "./knob/controls/color.js?v=3db7f0648a";
import * as m2 from "./knob/controls/detents.js?v=e2063876d7";
import * as m3 from "./knob/controls/drag.behaviour.js?v=397c8ba3d2";
import * as m4 from "./knob/controls/grip.js?v=42ce563745";
import * as m5 from "./knob/controls/menu.js?v=80e3637cfc";
import * as m6 from "./knob/controls/scale.js?v=5ed1857dad";
import * as m7 from "./knob/controls/snap.behaviour.js?v=a54b1ecbda";
import * as m8 from "./knob/controls/wheel.behaviour.js?v=6906f355a4";
import * as m9 from "./knob/controls/zones.js?v=0ea34e5c52";
const modules = { "temp_control": m0, "controls/color": m1, "controls/detents": m2, "controls/drag.behaviour": m3, "controls/grip": m4, "controls/menu": m5, "controls/scale": m6, "controls/snap.behaviour": m7, "controls/wheel.behaviour": m8, "controls/zones": m9 };
const bundle = await (await fetch("./knob.json?v=883871e7e5")).json();
const out = document.getElementById("out");
const show = s => Math.round(s.capStyle) === 2 ? '' : m0.knobLabel(s);
import { propsPane } from "./props.js?v=55730dd9f4";
let follow = null;
const w = mountWidget(document.getElementById("widget"), bundle, "temp_control", { scale: 2, fontBase: "./", onChange: s => { if (show) out.textContent = show(s); if (follow) follow(s) } });

if (show) out.textContent = show(w.state);
follow = await propsPane(document.getElementById("props"), w, bundle.components["temp_control"].widget.params, modules);
window.example = w;   // (for trying it from the console)
if (window.top === window.self) {   // (on its own page only, not in the examples page's frames)
  debugPane(w, document.getElementById("widget"));
  statePane(w);   // (its interaction state pinned, for looking at each state's design)
}

