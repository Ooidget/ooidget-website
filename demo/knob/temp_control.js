/** temp_control's code: the functions temp_control.json refers to by name, and its behaviour. */
import { scaleOf } from "./controls/zones.js?v=3985b97583";
import { detents } from "./controls/detents.js?v=86fb0afe8a";

// How deep the edge dips at f (0 to 1 across one knurl, its tip at 0.5): 0 at the tip, 1 in the valley. A cosine
// squared toward a square wave by tanh - round 1 a plain cosine, less flattening tips and valleys alike
// (r = R + (L/2) tanh(k cos Nθ) / tanh k, k = 10 (1 - round))
const knurlDip = (f, round) => {
  const k = 10 * (1 - Math.min(1, Math.max(0, round))), c = Math.cos(2 * Math.PI * (f - 0.5));
  return (1 - (k < 1e-3 ? c : Math.tanh(k * c) / Math.tanh(k))) / 2;
};

export function knurledEdge(t, a, x, y, s, m) {
  return !m.k || !s.knurlDepth || !s.knurls
    ? 0
    : -m.k *
        s.knurlDepth *
        ((f) => knurlDip(f, s.knurlRound))(
          (((((a -
            ((120 + 90) * Math.PI) /   // (drawn as at the scale's start: its layers turned by the value - rotate)
              180) *
            s.knurls) /
            (2 * Math.PI) +
            0.5) %
            1) +
            1) %
            1,
        );
}

// The value arc's shape: a band round the cap from the start to the value, its ends rounded, its edges following the
// knurls while they show; null when there is nothing to draw
function arcGeometry(s, m) {
  const c = 62,
    r0 = 37.4,
    r1 = 37.4 + s.arcWidth,
    rm = (r0 + r1) / 2,
    h = (r1 - r0) / 2,
    rnd = Math.min(1, Math.max(0, s.arcRound)),
    dc = (((rnd * h) / rm) * 180) / Math.PI;
  // (from the scale's first mark to the value's, its rounded ends inside them, hovered or not)
  const a0 = 120 + dc,
    a1 = 120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)) - dc;
  if (a1 <= a0) return null;
  const K = (th) => {
    if (!m.k || !s.knurlDepth || !s.knurls) return 0;
    const u =
        ((th - (120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)))) * s.knurls) / 360 +
        0.5,
      f = ((u % 1) + 1) % 1;
    return (
      m.k *
      s.knurlDepth *
      ((f) => knurlDip(f, s.knurlRound))(f)
    );
  };
  const f = (v) => v.toFixed(2);
  // (an angle's knurl offset and its direction, worked out once: every band reads the same angles)
  const at = new Map();
  const dir = (a) => { let e = at.get(a); if (!e) { const t = (a * Math.PI) / 180; e = [K(a), Math.cos(t), Math.sin(t)]; at.set(a, e); } return e; };
  const P = (r, a) => {
    const [k, ca, sa] = dir(a), q = r - k;
    return f(c + q * ca) + " " + f(c + q * sa);
  };
  const cap = (a, s) => {
    const t = (a * Math.PI) / 180,
      R = [Math.cos(t), Math.sin(t)],
      T = [-Math.sin(t), Math.cos(t)];
    const k = K(a),
      cx = c + (rm - k) * R[0],
      cy = c + (rm - k) * R[1];
    let o = "";
    for (let k = 1; k < 12; ++k) {
      const q = (Math.PI * k) / 12,
        u = s * Math.cos(q),
        v = s * Math.sin(q) * rnd;
      o += "L" + f(cx + h * (R[0] * u + T[0] * v)) + " " + f(cy + h * (R[1] * u + T[1] * v));
    }
    return o;
  };
  // a band from radius ra to rb, between angles b0 and b1, each edge following the knurls under it
  const band = (ra, rb, b0, b1, ends) => {
    const n = Math.max(2, Math.ceil((b1 - b0) / 3));
    let d = "M" + P(rb, b0);
    for (let i = 1; i <= n; ++i) d += "L" + P(rb, b0 + ((b1 - b0) * i) / n);
    if (ends) d += cap(b1, 1);
    for (let i = n; i >= 0; --i) d += "L" + P(ra, b0 + ((b1 - b0) * i) / n);
    if (ends) d += cap(b0, -1);
    return d + "Z";
  };
  // a line at radius r, between angles b0 and b1, following the knurls under it (to be stroked)
  const line = (r, b0, b1) => {
    const n = Math.max(2, Math.ceil((b1 - b0) / 3));
    let d = "M" + P(r, b0);
    for (let i = 1; i <= n; ++i) d += "L" + P(r, b0 + ((b1 - b0) * i) / n);
    return d;
  };
  return { arc: band(r0, r1, a0, a1, true), band, line, r0, r1, a0, a1, dc };
}

// The arc's colour and fade. Its colour is one fill (a radial gradient from its colour to its end colour, or the heat
// round the scale); how much of it shows is a mask, as light as the arc is opaque that far across it (solid to
// fadeStart, then fading by fadePower to its outer edge), clipped by the arc's outline - its rounded ends, its knurled
// edges - so its edges are smoothed once, as a single path's would be. At rest the arc's edges are circles and the mask
// one radial gradient; while the knurls show, grey bands following them (a circle's gradient would cut across them).
const BANDS = 6;
// Cold to hot round the scale - a CSS conic gradient from the scale's start (120 degrees, clockwise from the right;
// a conic one counts from the top) over its 300 degrees: blue, green, yellow, red
const HEAT = ["#2c7bff", "#21c97a", "#f2d02b", "#ff4a2e"];
const heat = () => `conic-gradient(from 210deg at 50% 50%, ${HEAT.map((c, i) => `${c} ${(i * 100).toFixed(0)}deg`).join(", ")}, ${HEAT[3]} 300deg, ${HEAT[0]} 360deg)`;

// (the gradient painted once on a canvas, kept as an image; none without a canvas)
let heatPng;
const heatImage = () => {
  if (heatPng !== undefined) return heatPng;
  heatPng = null;
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = 248;
    const g = cv.getContext("2d"), cg = g.createConicGradient(((210 - 90) * Math.PI) / 180, 124, 124);
    HEAT.forEach((c, i) => cg.addColorStop((i * 100) / 360, c)); cg.addColorStop(300 / 360, HEAT[3]); cg.addColorStop(1, HEAT[0]);
    g.fillStyle = cg; g.fillRect(0, 0, 248, 248); heatPng = cv.toDataURL("image/png");
  } catch (e) {}
  return heatPng;
};
export function heatDefs() {
  const png = heatImage();
  return png ? `<defs><pattern id="knobheat" patternUnits="userSpaceOnUse" width="124" height="124"><image href="${png}" width="124" height="124"/></pattern></defs>` : "";
}

export function arcGlow(s, ui, m) {
  const g = arcGeometry(s, m);
  if (!g) return "";
  const id = "arc" + (arcGlow.n = (arcGlow.n || 0) % 1e6 + 1);
  // (where the fade starts across the arc; solid throughout, none)
  const t0 = s.arcFill >= 0.5 ? 1 : Math.min(1, Math.max(0, s.fadeStart));
  // (the arc's box, whole units and two more each side: the mask and the colour drawn there only - outside its outline the
  // mask is empty, so nothing outside it shows; inside, the same pixels, a smaller area to fill each frame)
  const ns = g.arc.match(/-?\d+(\.\d+)?/g).map(Number), xs = ns.filter((_, i) => i % 2 === 0), ys = ns.filter((_, i) => i % 2 === 1);
  const lo = (v) => Math.max(0, Math.floor((v - 2) / 8) * 8), hi = (v) => Math.min(124, Math.ceil((v + 2) / 8) * 8);
  const bx = lo(Math.min(...xs)), by = lo(Math.min(...ys));
  const box = `x="${bx}" y="${by}" width="${hi(Math.max(...xs)) - bx}" height="${hi(Math.max(...ys)) - by}"`;
  // (the fade's steps across the arc: solid to t0, then one every sixth of a unit - finer than a pixel even zoomed in -
  // at least BANDS; each as grey as the arc is opaque at its middle)
  const nb = Math.max(BANDS, Math.ceil((1 - t0) * (g.r1 - g.r0) * 6));
  const ends = t0 >= 1 ? [1] : [t0, ...Array.from({ length: nb }, (_, i) => t0 + ((1 - t0) * (i + 1)) / nb)];
  const grey = (i) => { const v = Math.round(255 * (1 - (i === 0 ? 0 : fade((ends[i - 1] + ends[i]) / 2, s)))).toString(16).padStart(2, "0"); return `#${v}${v}${v}`; };
  let fill;
  if (!m.k || !s.knurlDepth || !s.knurls) {
    // (the knurls flat - at rest -: the arc's edges circles, so the fade is a circle's - one radial gradient round the
    // knob's centre, its steps where the bands' would be, the arc's outline clipping it)
    const at = (t) => ((g.r0 + t * (g.r1 - g.r0)) / (g.r1 + 1)).toFixed(5);
    let stops = `<stop offset="0" stop-color="${grey(0)}"/>`;
    for (let i = 0; i < ends.length; ++i) stops += `<stop offset="${at(ends[i])}" stop-color="${grey(i)}"/>` + (i + 1 < ends.length ? `<stop offset="${at(ends[i])}" stop-color="${grey(i + 1)}"/>` : "");
    // (the arc's outline filled with it: its edges smoothed once - the bands, each clipped, add up at the edge pixels)
    fill = `<radialGradient id="${id}f" gradientUnits="userSpaceOnUse" cx="62" cy="62" r="${g.r1 + 1}">${stops}</radialGradient>` +
      `<mask id="${id}m" maskUnits="userSpaceOnUse" ${box}><path d="${g.arc}" fill="url(#${id}f)"/></mask>`;
  } else {
    // (the knurls showing: the edges are not circles, so the fade follows them - grey bands, one line along the arc's
    // inner edge (its knurls) stroked once a band, as wide as twice the band's reach, widest first, opaque so none adds
    // to another; the arc's outline clips them once)
    let bands = "";
    for (let i = ends.length - 1; i >= 0; --i) {
      const rb = i === ends.length - 1 ? g.r1 + 1 : g.r0 + ends[i] * (g.r1 - g.r0);
      bands += `<use href="#${id}l" stroke="${grey(i)}" stroke-width="${(2 * (rb - g.r0)).toFixed(2)}"/>`;
    }
    fill = `<path id="${id}l" d="${g.line(g.r0, g.a0 - g.dc - 2, g.a1 + g.dc + 2)}" fill="none"/>` +
      `<mask id="${id}m" maskUnits="userSpaceOnUse" ${box}><g clip-path="url(#${id}c)">${bands}</g></mask>`;
  }
  return (
    `<defs><clipPath id="${id}c"><path d="${g.arc}"/></clipPath>` + fill +
    `<radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="62" cy="62" r="${g.r1}">` +
    `<stop offset="${(g.r0 / g.r1).toFixed(4)}" stop-color="${s.arcColor}"/><stop offset="1" stop-color="${s.arcColorEnd}"/></radialGradient></defs>` +
    (Math.round(s.arcHue ?? 0) === 1
      ? (heatImage() ? `<rect ${box} fill="url(#knobheat)" mask="url(#${id}m)"/>` : `<g mask="url(#${id}m)"><foreignObject x="0" y="0" width="124" height="124"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;background:${heat()}"></div></foreignObject></g>`)
      : `<rect ${box} fill="url(#${id}g)" mask="url(#${id}m)"/>`)
  );
}

// how far the arc has faded at t across it (0 its inner edge, 1 its outer): none until fadeStart, then out by fadePower
const fade = (t, s) => (t < s.fadeStart ? 0 : 1 - Math.pow(1 - (t - s.fadeStart) / (1 - s.fadeStart), s.fadePower));

// The scale: its marks from controls/zones.js - even (ticks, subdivisions, longEvery) or in zones - as bars outward from
// markRadius, each at its own place along the sweep. While hovered (m.k, eased) every bar grows a quarter longer, and
// the subdivisions fade in (their own layer).
const SCALE = { zones: "zones", steps: "ticks", subdivisions: "subdivisions", longEvery: "longEvery" };
const SNAP = { ...SCALE, value: "volume", snap: "snap", strength: ["snapMajor", "snapMinor"], microSnap: "microSnap" };
const settle = detents(SNAP);
function scale(s, mo) {
  const c = 62,
    { marks, value, position } = scaleOf(SCALE, s),
    count = marks.length - 1,
    r0 = s.markRadius,
    grow = 1 + 0.25 * (mo.k || 0),
    kind = (i) => (marks[i].long ? 2 : marks[i].level === 0 ? 1 : 0),
    len = (k) => (k === 2 ? 7.5 : k === 1 ? 5 : 2.5) * grow,
    wid = (k) => (k === 0 ? 0.7 : 1.6),
    bar = (i, part = 1) => {
      const k = kind(i),
        a = ((120 + 300 * marks[i].p) * Math.PI) / 180,
        ca = Math.cos(a),
        sa = Math.sin(a),
        h = wid(k) / 2,
        R1 = r0 + len(k) * part;
      const p = (r, o) => (c + r * ca - o * sa).toFixed(3) + " " + (c + r * sa + o * ca).toFixed(3);
      return "M" + p(r0, -h) + "L" + p(R1, -h) + "L" + p(R1, h) + "L" + p(r0, h) + "Z";
    };
  // (the value as shown, as marks counted: 2.5, half way from the third to the fourth)
  const v = Math.min(1, Math.max(0, (s.snap ? mo.v : mo.ve) ?? s.volume));
  let at = 0;
  for (let i = 0; i < count; i++) if (v >= marks[i].p) at = i + Math.min(1, (v - marks[i].p) / (marks[i + 1].p - marks[i].p || 1));
  return { marks, count, kind, bar, at, value, position };
}

const bars = (s, mo, which) => {
  const sc = scale(s, mo);
  let d = "";
  for (let i = 0; i <= sc.count; ++i) if (which(sc.kind(i))) d += sc.bar(i);
  return d;
};

export function scaleMarks(s, ui, m) {
  return bars(s, m, (k) => k !== 0);
}

export function subdivisionMarks(s, ui, m) {
  return bars(s, m, (k) => k === 0);
}

// The subdivisions on hover: one by one, from the lowest value to the highest - each in its own slice of the hover's
// motion (m.k, eased), growing out from the scale as it fades in, eased out; leaving, the motion runs back, and they go
// highest first. Each mark is its own path, its fill and opacity its own.
const STAGGER = 0.3;   // (each mark's share of the motion: the rest spreads their starts)
export function subdivisionsStaggered(s, ui, m) {
  const k = m.k || 0;
  if (k <= 0) return "";
  const sc = scale(s, m), idx = [];
  for (let i = 0; i <= sc.count; i++) if (sc.kind(i) === 0) idx.push(i);
  const n = idx.length;
  let out = "";
  idx.forEach((i, j) => {
    const u = Math.min(1, Math.max(0, (k - (n > 1 ? (j / (n - 1)) * (1 - STAGGER) : 0)) / STAGGER));
    // (every one drawn while any shows - those not yet in at nothing - so their count holds and each is updated in place)
    const e = 1 - (1 - u) ** 3;
    out += `<path d="${sc.bar(i, e)}" fill="#e8edf0" fill-opacity="${(0.85 * e).toFixed(3)}"/>`;
  });
  return out;
}

// The mark lit: snapping, the one it settles on when let go - as the knob's snap settles it - wherever between marks it
// is; free, the one it is on, within markLit
const litMark = (s, m) => {
  const sc = scale(s, m);
  if (!s.snap) { const i = Math.round(sc.at); return Math.abs(sc.at - i) < (s.markLit ?? 0.25) ? i : -1; }
  const p = settle.nearest(Math.min(1, Math.max(0, s.volume)), s);
  const i = sc.marks.findIndex((mk) => Math.abs(mk.p - p) < 1e-9);
  return i;
};

// What it reads: the value the position stands for - in zones, through them; else from minValue to maxValue
export function reading(s, p = s.volume) {
  const sc = scaleOf(SCALE, s);
  return Array.isArray(s.zones) && s.zones.length ? sc.value(p) : (s.minValue ?? 0) + p * ((s.maxValue ?? 1) - (s.minValue ?? 0));
}
export function knobLabel(s) {
  return `Temperature ${Math.round(reading(s))} °C`;
}
// the scale's labels: its ends, and its middle - a zone's edge, where zones meet
const ends = (s) => {
  const z = Array.isArray(s.zones) && s.zones.length ? s.zones : null;
  return z ? [z[0].from, z[0].to, z[z.length - 1].to] : [s.minValue, +((s.minValue + s.maxValue) / 2).toFixed(2), s.maxValue];
};
// The scale's labels - its ends and its middle - drawn here so they can grow as the marks do: while hovered (m.k, eased)
// a little bigger, and further out as the marks grow, the same gap kept
export function scaleLabels(s, ui, m) {
  const k = m.k || 0, size = 7 * (1 + 0.15 * k), sc = scaleOf(SCALE, s), e = ends(s);
  // (a set gap beyond the long marks' tips, those growing a quarter: the labels moving out as they grow)
  const r = s.markRadius + 7.5 * (1 + 0.25 * k) + 9.5;
  const at = [0, Array.isArray(s.zones) && s.zones.length ? sc.position(+e[1]) : 0.5, 1];
  return e.map((v, i) => {
    const a = ((120 + 300 * at[i]) * Math.PI) / 180;
    return `<text x="${(62 + r * Math.cos(a)).toFixed(2)}" y="${(62 + r * Math.sin(a)).toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="Bahnschrift, system-ui, sans-serif" font-size="${size.toFixed(2)}" fill="#c9d1d6">${v}</text>`;
  }).join("");
}
export function labelMin(s) { return String(ends(s)[0]); }
export function labelMid(s) { return String(ends(s)[1]); }
export function labelMax(s) { return String(ends(s)[2]); }

export function onAMark(s, ui, m) {
  const i = litMark(s, m);
  return i >= 0 && (scale(s, m).kind(i) !== 0 || (m.k || 0) > 0.5);   // (a subdivision only while it shows)
}

export function markUnderValue(s, ui, m) {
  return scale(s, m).bar(Math.max(0, litMark(s, m)));
}


export function minLabelBox(s, ui, m) {
  const a = ((120 + 300 * 0) * Math.PI) / 180,
    r = s.markRadius + 14;
  return [62 + r * Math.cos(a) - 12, 62 + r * Math.sin(a) - 5, 24, 10];
}

export function midLabelBox(s, ui, m) {
  const a = ((120 + 300 * scaleOf(SCALE, s).position(+ends(s)[1])) * Math.PI) / 180,
    r = s.markRadius + 14;
  return [62 + r * Math.cos(a) - 12, 62 + r * Math.sin(a) - 5, 24, 10];
}

export function maxLabelBox(s, ui, m) {
  const a = ((120 + 300 * 1) * Math.PI) / 180,
    r = s.markRadius + 14;
  return [62 + r * Math.cos(a) - 12, 62 + r * Math.sin(a) - 5, 24, 10];
}

// A seven-segment digit at (x, y), w by h: each segment a slanted bar with pointed ends; on, dark; off, a ghost of it -
// as a reflective liquid-crystal display shows them
const SEGS = { 0: "abcdef", 1: "bc", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g", C: "adef", F: "aefg" };
function segments(ch, x, y, w, h, t) {
  const sl = 0.12, X = (px, py) => (x + px + (h - py) * sl).toFixed(2), Y = (py) => (y + py).toFixed(2);
  const bar = (x0, y0, x1, y1) => {   // (a bar from (x0, y0) to (x1, y1), t thick, its ends pointed)
    const hz = y0 === y1, q = t / 2;
    const pts = hz ? [[x0, y0], [x0 + q, y0 - q], [x1 - q, y1 - q], [x1, y1], [x1 - q, y1 + q], [x0 + q, y0 + q]]
                   : [[x0, y0], [x0 + q, y0 + q], [x1 + q, y1 - q], [x1, y1], [x1 - q, y1 - q], [x0 - q, y0 + q]];
    return "M" + pts.map(([a, b]) => X(a, b) + " " + Y(b)).join("L") + "Z";
  };
  const m = h / 2, g = 0.6;
  const all = { a: bar(g, 0, w - g, 0), b: bar(w, g, w, m - g), c: bar(w, m + g, w, h - g), d: bar(g, h, w - g, h), e: bar(0, m + g, 0, h - g), f: bar(0, g, 0, m - g), g: bar(g, m, w - g, m) };
  const on = SEGS[ch] ?? "";
  let lit = "", ghost = "";
  for (const k of "abcdefg") (on.includes(k) ? (lit += all[k]) : (ghost += all[k]));
  return { lit, ghost };
}

export function lcdFace(s, ui, m) {
  const t0 = reading(s, Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)));
  const f = Math.round(s.lcdUnit ?? 0) === 1, v = Math.round(f ? (t0 * 9) / 5 + 32 : t0);
  const text = String(Math.min(99, Math.max(-9, v))).padStart(2, " ");
  // (the glass: a reflective grey-green, a shade at its top edge; the digits 12 wide and 20 high, the unit smaller)
  const w = 9, h = 17, th = 2.2, x0 = 41, y0 = 52;
  let lit = "", ghost = "";
  [...text].forEach((c, i) => { const d = segments(c, x0 + i * (w + 4), y0, w, h, th); lit += d.lit; ghost += d.ghost; });
  const u = segments(f ? "F" : "C", x0 + 2 * (w + 4) + 6, y0 + 6, 6, 11, 1.6);
  lit += u.lit; ghost += u.ghost;
  // (its colours the state's: the glass lcdColor, lighter at the top left; the digits lcdInk at lcdInkOpacity, their
  // ghosts faint; under them a soft shadow, lcdShadow strong, as the crystal casts on the backplate)
  const ink = s.lcdInk ?? "#1c2a6a", glass = s.lcdColor ?? "#d4ecff", op = s.lcdInkOpacity ?? 0.75, sh = s.lcdShadow ?? 0.35;
  const deg = `<circle cx="${x0 + 2 * (w + 4) + 3.2}" cy="${y0 + 2.2}" r="1.5" fill="none" stroke="${ink}" stroke-width="1.1"/>`;
  return `<defs><radialGradient id="lcdg" cx="0.42" cy="0.3" r="0.85"><stop offset="0" stop-color="${glass}"/><stop offset="1" stop-color="${glass}" stop-opacity="0.82"/></radialGradient>` +
    `<filter id="lcds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0.7" dy="0.9" stdDeviation="0.6" flood-color="#000000" flood-opacity="${sh}"/></filter></defs>` +
    `<circle cx="62" cy="62" r="27.5" fill="#0b1d2a"/><circle cx="62" cy="62" r="27.5" fill="url(#lcdg)"/>` +
    `<path d="${ghost}" fill="${ink}" opacity="0.07"/>` +
    `<g filter="url(#lcds)" opacity="${op}"><path d="${lit}" fill="${ink}"/>${deg}</g>`;
}

// The pointer's outlines, as points: a dot, a line, a tip, at the value's angle round the knob's centre (62, 62)
const markAngle = (s, m) => ((120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume))) * Math.PI) / 180;
const atAngle = (t) => (r, o) => [62 + r * Math.cos(t) - o * Math.sin(t), 62 + r * Math.sin(t) + o * Math.cos(t)];
const dotPoints = (s, ui, m) => {
  const p = atAngle(markAngle(s, m));
  return Array.from({ length: 24 }, (_, i) => {
    const u = (i / 24) * 2 * Math.PI;
    return p(32.3 + 1.9 * Math.cos(u), 1.9 * Math.sin(u));
  });
};
const linePoints = (s, ui, m) => {
  const p = atAngle(markAngle(s, m)), h = 1.5 / 2;
  return [p(29, -h), p(35.5, -h), p(35.5, h), p(29, h)];
};
const tipPoints = (s, ui, m) => {
  const p = atAngle(markAngle(s, m)), q = 2.3, r = 32.3;
  return [p(r + q, 0), p(r - q * 0.8, -q * 0.95), p(r - q * 0.8, q * 0.95)];
};
const markPoints = (s, ui, m) => [dotPoints, linePoints, tipPoints][Math.min(2, Math.max(0, Math.round(s.markStyle)))](s, ui, m);

// a closed outline's path data, moved by (-x0, -y0): into the coordinates of a box at (x0, y0)
const outline = (pts, x0 = 0, y0 = 0) => pts.map(([x, y], i) => (i ? "L" : "M") + (x - x0).toFixed(3) + " " + (y - y0).toFixed(3)).join("") + "Z";

export const pointerDot = (s, ui, m) => outline(dotPoints(s, ui, m));
export const pointerLine = (s, ui, m) => outline(linePoints(s, ui, m));
export const pointerTip = (s, ui, m) => outline(tipPoints(s, ui, m));

// The pointer drawn at the scale's start, for its layers to turn it to the value (rotate): the same outline at every
// value, never drawn again as the value moves
const atStart = (f) => (s, ui, m) => f({ ...s, volume: 0 }, ui, { ...m, v: 0, ve: 0 });
export const pointerDotStill = atStart(pointerDot), pointerLineStill = atStart(pointerLine), pointerTipStill = atStart(pointerTip);

export function pointerShine(s, ui, m) {
  return 0.5 + 0.5 * Math.cos(((120 + 300 * Math.min(1, Math.max(0, (s.snap ? m.v : m.ve) ?? s.volume)) - m.light) * Math.PI) / 180);
}

// The box round the mark at its value, so the sheen's gradient turns about the mark's own centre, not the knob's (the
// sheen does not rotate: its light stays put while the mark moves under it)
export function markBox(s, ui, m) {
  const pts = markPoints(s, ui, m), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return [x0, y0, Math.max(...xs) - x0, Math.max(...ys) - y0];
}

// the mark's outline, whichever style it is, for the sheen laid over it: in its box's coordinates (a path's d is in
// its layer's box, so the outline moves to the box's origin)
export function markShape(s, ui, m) {
  const [x0, y0] = markBox(s, ui, m);
  return outline(markPoints(s, ui, m), x0, y0);
}
