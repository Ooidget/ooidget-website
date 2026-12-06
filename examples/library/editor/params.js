/** A widget's params as the properties panel shows them - its sections, one a group, a field each - the same on the
 * web (the site's examples, tools/props.js) and in other hosts of the panel (run by their script engines): one source, so all show the same
 * controls. No page, no runtime: plain data in, plain data out. scaleOf: controls/zones' (a param read through a
 * scale's zones), or none. */

export const words = (k) => k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

// (a param shown and set in other units: a factor - a volume of 0 to 1 as a whole 0 to 100 - a range, its ends numbers
// or state keys - 0 to 1 as 5 to 30 degrees - or a scale's zones - a position as the value it stands for, 21 at its
// middle: { show(v), back(x), lo, hi, step })
export function units(p, s, scaleOf) {
  const zs = p.zones && scaleOf && s[p.zones];
  if (Array.isArray(zs) && zs.length) {
    const sc = scaleOf({ zones: p.zones }, s);
    return { show: sc.value, back: sc.position, lo: zs[0].from, hi: zs[zs.length - 1].to, step: Math.min(...zs.map((z) => z.minor ?? 1)) };
  }
  let off = 0, f = p.factor ?? 1;
  if (p.range) { const end = (x) => (typeof x === "string" ? +(s[x] ?? 0) : +x); off = end(p.range[0]); f = end(p.range[1]) - off || 1; }
  return { show: (v) => off + v * f, back: (x) => (x - off) / f, lo: off + (p.min ?? 0) * f, hi: off + (p.max ?? 1) * f, step: (p.step ?? 0.01) * f };
}
const decimalsOf = (step) => (step >= 1 ? 0 : Math.max(0, -Math.floor(Math.log10(step || 0.01))));

// a field, as the panel's sections take them: a number, a choice, or a value (a colour, its swatch)
export function field(k, p, s, initial, scaleOf) {
  const v = s[k], changed = JSON.stringify(v) !== JSON.stringify(initial[k]), label = p.label ?? words(k);
  if (p.type === "color") return { kind: "value", label, ptr: k, text: v, swatch: v };
  if (p.choices) return { kind: "choice", label, ptr: k, n: p.choices.length, labels: p.choices, values: p.choices.map((_, i) => i), sel: Math.round(v ?? 0), changed };
  const u = units(p, s, scaleOf), d = decimalsOf(u.step), shown = u.show(+(v ?? 0));
  return { kind: "number", label, ptr: k, value: shown, lo: u.lo, hi: u.hi, decimals: d, step: u.step >= 1 ? u.step : 0,
    text: shown.toFixed(d) + (p.unit === "deg" ? "°" : p.unit ? " " + p.unit : ""), token: null, locked: false, changed };
}

// its groups: the params' "group"s, in the order they first come (none: "Properties")
export function groupsOf(params) {
  const groups = [];
  for (const [k, p] of Object.entries(params)) {
    const g = p.group ?? "Properties";
    (groups.find((x) => x.heading === g) ?? groups[groups.push({ heading: g, keys: [] }) - 1]).keys.push(k);
  }
  return groups;
}

// the panel's sections for state s: groups in the order given, shut the headings folded, dragging the one moving
export function sections(params, groups, s, initial, shut = [], dragging = null, scaleOf) {
  return groups.map((g) => {
    const fields = g.keys.map((k) => field(k, params[k] ?? {}, s, initial, scaleOf));
    return { heading: g.heading, note: "", nw: 0, shut: shut.includes(g.heading), changed: fields.some((f) => f.changed), item: false, drop: false, dropBelow: false,
      dragging: dragging === g.heading, fields };
  });
}

// a value set in the panel, back in the state's own units
export function back(p, s, value, scaleOf) { return typeof value === "number" ? units(p ?? {}, s, scaleOf).back(value) : value; }
