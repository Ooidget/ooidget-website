// The examples' properties pane: the editor's own properties panel (editor_panel, its sections, fields, choices and
// colour rows) and its colour picker (color_panel), mounted with the web runtime and driven as the editor drives them - a
// section for each group of a widget's params, a field for each, setting the widget's state as it is changed and
// following the widget when it changes itself. Copied beside the examples by tools/examples.mjs; any example whose
// widget declares params gets it.

import { mountWidget } from "./ooidget.js?v=c78d128748";
// (the params as sections and fields: the editor's own, one source - the editor runs the same to show the same controls)
import { back, groupsOf, sections as sectionsOf } from "./params.js?v=aed5145cde";

// colours as the editor's picker keeps them: h (0..360), s, v, a (0..1); r, g, b (0..255); hex - #rrggbb, or #rrggbbaa
// when it is not opaque (CSS Color 4's hex)
const hexRgb = (h) => {
  h = String(h).replace("#", "");
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) return null;
  return [0, 2, 4, 6].map((i) => (i < h.length ? parseInt(h.slice(i, i + 2), 16) : 255)).map((v, i) => (i === 3 ? v / 255 : v));
};
const byte = (v) => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, "0");
const rgbHex = (r, g, b, a = 1) => "#" + [r, g, b].map(byte).join("") + (a < 1 ? byte(a * 255) : "");
const hsvRgb = (h, s, v) => {
  h = (((h % 360) + 360) % 360) / 60;
  const i = Math.floor(h), f = h - i, P = v * (1 - s), Q = v * (1 - s * f), T = v * (1 - s * (1 - f));
  return [[v, T, P], [Q, v, P], [P, v, T], [P, Q, v], [T, P, v], [v, P, Q]][i % 6].map((c) => Math.round(c * 255));
};
const rgbHsv = (r, g, b) => {
  const [R, G, B] = [r, g, b].map((c) => c / 255), mx = Math.max(R, G, B), d = mx - Math.min(R, G, B);
  const h = d === 0 ? 0 : mx === R ? 60 * (((G - B) / d + 6) % 6) : mx === G ? 60 * ((B - R) / d + 2) : 60 * ((R - G) / d + 4);
  return [h, mx > 0 ? d / mx : 0, mx];
};

/** Fills el with the panel for params; resolves to update(state), which brings it in line with the widget's state.
 * modules: the page's code modules by name - a param read through a scale's zones uses controls/zones. */
export async function propsPane(el, w, params, modules = {}) {
  const kit = await (await fetch(new URL("./editor-panel.json?v=e3d11bd7b1", import.meta.url))).json();
  const initial = structuredClone(w.state);
  const shut = new Set();
  const scaleOf = modules["controls/zones"]?.scaleOf;
  // its sections: the params' groups, in the order they first come
  const groups = groupsOf(params);
  for (const g of groups) shut.add(g.heading);   // (all folded at first: their headings a contents to open from)
  // a section being moved by its grip: which, and where it would go (the index it would take). While it moves the panel
  // shows the sections in the order they would have - the others already shifted, gliding - so where it lands is plain;
  // Escape puts them back
  let moving = null, cancelled = false;
  const order = () => {
    if (!moving || moving.to === moving.from) return groups;
    const o = groups.slice(); const [g] = o.splice(moving.from, 1); o.splice(moving.to, 0, g); return o;
  };
  const sections = (s) => sectionsOf(params, order(), s, initial, [...shut], moving ? moving.heading : null, scaleOf);
  // (a section's height in the panel, as the panel lays it out)
  const height = (g) => 24 + (shut.has(g.heading) ? 1 : 16 + 22 * g.keys.length);
  // where a section dragged by dy would go: past each neighbour once it is over that neighbour's middle
  const target = (from, dy) => {
    let to = from;
    if (dy > 0) for (let i = from + 1, y = height(groups[from]); i < groups.length && dy > y - height(groups[from]) + height(groups[i]) / 2; y += height(groups[i++])) to = i;
    else for (let i = from - 1, y = 0; i >= 0 && -dy > y + height(groups[i]) / 2; y += height(groups[i--])) to = i;
    return to;
  };

  // the colour picker: the editor's panel, by the pointer, over the page; a press elsewhere, or Escape, closes it
  const pop = document.createElement("div");
  pop.style.cssText = "position: fixed; z-index: 10; display: none;";
  document.body.append(pop);
  let picking = null, pointer = [0, 0], copiedTimer = 0;
  el.addEventListener("pointerdown", (e) => { pointer = [e.clientX, e.clientY]; }, true);
  const close = () => { picking = null; pop.style.display = "none"; };
  // (heard on the window, first of all: a widget pressed - the knob, the panel - must not keep it from closing)
  addEventListener("pointerdown", (e) => { if (picking && !pop.contains(e.target)) close(); }, true);
  addEventListener("keydown", (e) => { if (picking && e.key === "Escape") close(); }, true);
  const show = (r, g, b, a, hsv) => {
    let [h, s, v] = hsv ?? rgbHsv(r, g, b);
    const was = picker.state;
    if (!hsv) { if (s === 0) h = was.h; if (v === 0) s = was.s; }
    picker.setState({ h, s, v, a, ap: Math.round(a * 100), r, g, b, hex: rgbHex(r, g, b, a), rgbHex: rgbHex(r, g, b), hueHex: rgbHex(...hsvRgb(h, 1, 1)) });
    return rgbHex(r, g, b, a);
  };
  const picker = mountWidget(pop, kit, "color_panel", {
    onCommand: ({ method, params: a }) => {
      // (copy: the hex to the clipboard, the button a check for a moment)
      if (method === "color_copy") { navigator.clipboard?.writeText(picker.state.hex); picker.setState({ copied: true }); clearTimeout(copiedTimer); copiedTimer = setTimeout(() => picker.setState({ copied: false }), 1400); return; }
      if (method !== "color_set" || !picking) return;
      const st = picker.state;
      const cl = (x, hi) => Math.min(hi, Math.max(0, x));
      let rgb = [st.r, st.g, st.b], al = st.a ?? 1, hsv = null;
      if ("h" in a || "s" in a || "v" in a) {
        hsv = [cl(a.h ?? st.h, 360), cl(a.s ?? st.s, 1), cl(a.v ?? st.v, 1)]; rgb = hsvRgb(...hsv);
      } else if ("hex" in a) { const c = hexRgb(a.hex); if (!c) return; rgb = c.slice(0, 3); al = c[3]; }
      else for (const [i, c] of ["r", "g", "b"].entries()) if (typeof a[c] === "number") rgb[i] = a[c];
      if (typeof a.a === "number") { al = cl(a.a, 1); hsv = hsv ?? [st.h, st.s, st.v]; }   // (its alpha alone: the rest as it is)
      set(picking, show(...rgb, al, hsv));
    },
  });
  const open = (k) => {
    const c = hexRgb(w.state[k]); if (!c) return;
    picking = k;
    picker.setState({ old: rgbHex(...c), accent: panel.state.accent });
    show(...c);
    pop.style.left = `${Math.max(8, Math.min(innerWidth - 240, pointer[0] - 244))}px`;
    pop.style.top = `${Math.max(8, Math.min(innerHeight - 280, pointer[1] - 20))}px`;
    pop.style.display = "block";
  };

  // a section's options: the editor's menu, by the pointer, with the items the editor's has for a section; a press elsewhere,
  // or Escape, closes it
  const menuEl = document.createElement("div");
  const itemsFor = (heading) => {
    const a = { heading }, sep = { sep: true, label: "", icon: "", cmd: "", args: {} };
    const item = (icon, label, cmd, args = {}) => ({ icon, label, cmd, args, sep: false, check: false });
    return [item("icon_rotate_ccw", "Reset to defaults", "section_reset", a), sep,
      item("", "Collapse the others", "section_solo", a), item("", "Collapse all", "section_collapse_all"), item("", "Expand all", "section_expand_all"), sep,
      item("", "Copy as JSON", "section_copy", a)];
  };
  // (laid out once, at its size, while hidden: opened, it is there at once - only what its items act on changes)
  const menuH = 8 + itemsFor("").reduce((t, i) => t + (i.sep ? 9 : 24), 0);
  // (as wide as its longest item needs: the icon's room, the label measured at the items' 11, and a little either side)
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.font = "11px Inter, system-ui, sans-serif";
  const menuW = Math.ceil(8 + 34 + Math.max(...itemsFor("").map((i) => ctx.measureText(i.label).width)) + 18);
  menuEl.style.cssText = `position: fixed; z-index: 11; visibility: hidden; width: ${menuW}px; height: ${menuH}px;`;
  document.body.append(menuEl);
  const menu = mountWidget(menuEl, kit, "menu", { fit: true, state: { items: itemsFor("") }, onCommand: ({ method, params: a }) => { closeMenu(); command(method, a); } });
  const closeMenu = () => { menuEl.style.visibility = "hidden"; };
  addEventListener("pointerdown", (e) => { if (menuEl.style.visibility !== "hidden" && !menuEl.contains(e.target)) closeMenu(); }, true);
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); }, true);
  const openMenu = (heading) => {
    menu.setState({ items: itemsFor(heading), accent: panel.state.accent });
    menuEl.style.left = `${Math.max(8, Math.min(innerWidth - menuW - 8, pointer[0] - menuW + 20))}px`;
    menuEl.style.top = `${Math.max(8, Math.min(innerHeight - menuH - 8, pointer[1] + 12))}px`;
    menuEl.style.visibility = "visible";
  };

  // what the panel and its menu ask for, as the editor does it
  const set = (k, v) => { w.setState({ [k]: v }); update(w.state); };
  const fold = (heads, glide = true) => { shut.clear(); heads.forEach((h) => shut.add(h)); update(w.state, glide); };
  const command = (method, a = {}) => {
    const g = groups.find((x) => x.heading === a.heading);
    if (method === "param_set") set(a.path, back(params[a.path], w.state, a.value, scaleOf));
    // (folded or opened: everything below glides to its place, eased, as the twistie turns)
    else if (method === "section_toggle") { shut.has(a.heading) ? shut.delete(a.heading) : shut.add(a.heading); update(w.state, true); }
    else if (method === "section_reset" && g) { w.setState(Object.fromEntries(g.keys.map((k) => [k, initial[k]]))); update(w.state); }
    else if (method === "section_solo") fold(groups.filter((x) => x.heading !== a.heading).map((x) => x.heading));
    else if (method === "section_collapse_all") fold(groups.map((x) => x.heading));
    else if (method === "section_expand_all") fold([]);
    else if (method === "section_copy" && g) navigator.clipboard?.writeText(JSON.stringify(Object.fromEntries(g.keys.map((k) => [k, w.state[k]])), null, 2));
    else if (method === "context_open" && a.kind === "section") openMenu(a.heading);
    else if (method === "color_open") open(a.ptr);
    else if (method === "section_drag" && !cancelled) {
      // (its place measured against the order as it was when the drag began; the panel glides to each new one)
      const from = moving?.heading === a.heading ? moving.from : groups.findIndex((x) => x.heading === a.heading);
      if (from < 0) return;
      const to = target(from, a.dy), was = moving?.to;
      moving = { heading: a.heading, from, to };
      update(w.state, was !== undefined && was !== to);
    } else if (method === "section_drop") drop();
  };
  const panel = mountWidget(el, kit, "editor_panel", { fit: true, onCommand: ({ method, params: a }) => command(method, a) });
  el.panel = panel;   // (for trying it from the console, as window.example is the widget)
  // (a section's move ends where the pointer is let go - over its grip or not - in the order already shown; Escape
  // first puts everything back, and the rest of that drag is ignored)
  const drop = () => {
    cancelled = false;
    if (!moving) return;
    groups.splice(0, groups.length, ...order());
    moving = null; update(w.state);
  };
  addEventListener("pointerup", drop, true);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && moving) { moving = null; cancelled = true; update(w.state, true); } }, true);
  const update = (s, glide = false) => panel.setState({ sections: sections(s) }, { glide });
  update(w.state);
  return update;
}
