// The example "A knob": the runtime mounts its bundle; its code modules for the page's own use.
import { mountWidget } from "./ooidget.js?v=1a5699384a";
import { debugPane } from "./debug.js?v=7e6a30be13";
import { statePane } from "./states.js?v=fb2a3bc699";
import * as m0 from "./knob/temp_control.js?v=61ed2fc343";
import * as m1 from "./knob/controls/color.js?v=879b4f46b6";
import * as m2 from "./knob/controls/detents.js?v=86fb0afe8a";
import * as m3 from "./knob/controls/drag.behaviour.js?v=90b7e4fa90";
import * as m4 from "./knob/controls/grip.js?v=abb9f7caa8";
import * as m5 from "./knob/controls/menu.js?v=c4143a6dae";
import * as m6 from "./knob/controls/scale.js?v=adbbab2f21";
import * as m7 from "./knob/controls/snap.behaviour.js?v=527120864e";
import * as m8 from "./knob/controls/wheel.behaviour.js?v=07e3132bc2";
import * as m9 from "./knob/controls/zones.js?v=3985b97583";
const modules = { "temp_control": m0, "controls/color": m1, "controls/detents": m2, "controls/drag.behaviour": m3, "controls/grip": m4, "controls/menu": m5, "controls/scale": m6, "controls/snap.behaviour": m7, "controls/wheel.behaviour": m8, "controls/zones": m9 };
const bundle = await (await fetch("./knob.json?v=883871e7e5")).json();
const out = document.getElementById("out");
const show = s => Math.round(s.capStyle) === 2 ? '' : m0.knobLabel(s);
import { propsPane } from "./props.js?v=a4b03e7f73";
let follow = null;
const w = mountWidget(document.getElementById("widget"), bundle, "temp_control", { scale: 2, fontBase: "./", onChange: s => { if (show) out.textContent = show(s); if (follow) follow(s) } });

if (show) out.textContent = show(w.state);
follow = await propsPane(document.getElementById("props"), w, bundle.components["temp_control"].widget.params, modules);
window.example = w;   // (for trying it from the console)
if (window.top === window.self) {   // (on its own page only, not in the examples page's frames)
  debugPane(w, document.getElementById("widget"));
  statePane(w);   // (its interaction state pinned, for looking at each state's design)
}

