/**
 * A scale for any Ooidget that draws an axis: values placed along 0..1, linear or logarithmic, and its marks.
 *
 *   const sc = scale({ min: 20, max: 20000, log: true });
 *   sc.place(1000)    // 0.566: where 1 kHz is along the axis
 *   sc.value(0.5)     // 632: the value halfway
 *   sc.marks({ minors: 1 })   // [{ value, at, major }]: majors on 1-2-5 (and the ends), `minors` between each two,
 *                             // equally spaced on the axis - for a logarithmic scale, at the geometric means
 *
 * Its marks are the ones a value snaps to (snapTo), majors more strongly than minors.
 */
export function scale({ min, max, log = false }) {
  const lo = log ? Math.log(min) : min, hi = log ? Math.log(max) : max;
  const place = (v) => ((log ? Math.log(v) : v) - lo) / (hi - lo);
  const value = (u) => { const x = lo + u * (hi - lo); return log ? Math.exp(x) : x; };

  /** The majors: the ends, and every 1, 2 and 5 times a power of ten between them. */
  const majors = () => {
    const out = new Set([min, max]);
    const span = Math.abs(max - min);
    const step = log ? null : 10 ** Math.floor(Math.log10(span / 5));
    if (log) {
      for (let d = 10 ** Math.floor(Math.log10(min)); d <= max; d *= 10) for (const k of [1, 2, 5]) { const v = k * d; if (v > min && v < max) out.add(v); }
    } else {
      for (const k of [1, 2, 5]) if (span / (k * step) <= 10) { for (let v = Math.ceil(min / (k * step)) * k * step; v < max; v += k * step) out.add(+v.toPrecision(12)); break; }
    }
    return [...out].sort((a, b) => a - b);
  };

  /** Majors and the minors between them: `minors` between each two, equally spaced along the axis; or, with
   * `minors: "decade"` on a logarithmic scale, the usual ones - every whole multiple of each decade (30, 40, 60 ... 90). */
  const marks = ({ minors = 1 } = {}) => {
    const ms = majors();
    const out = [];
    if (minors === "decade") {
      for (const v of ms) out.push({ value: v, at: place(v), major: true });
      for (let d = 10 ** Math.floor(Math.log10(min)); d <= max; d *= 10) for (let k = 2; k <= 9; k++) {
        const v = k * d;
        if (v > min && v < max && !ms.includes(v)) out.push({ value: v, at: place(v), major: false });
      }
      return out.sort((a, b) => a.at - b.at);
    }
    ms.forEach((v, i) => {
      out.push({ value: v, at: place(v), major: true });
      if (i === ms.length - 1) return;
      for (let k = 1; k <= minors; k++) {
        const at = place(v) + ((place(ms[i + 1]) - place(v)) * k) / (minors + 1);
        out.push({ value: value(at), at, major: false });
      }
    });
    return out;
  };

  /** A place (0..1) drawn to the nearest mark within reach (in the same units as `length`, the axis's): majors
   * within `major`, minors within `minor`; otherwise as it is. */
  const snapTo = (u, length, { major = 6, minor = 3, minors = 1 } = {}) => {
    let best = null;
    for (const m of marks({ minors })) {
      const d = Math.abs(m.at - u) * length;
      if (d < (m.major ? major : minor) && (best == null || d < best.d || (m.major && !best.major && d <= best.d))) best = { d, at: m.at, major: m.major };
    }
    return best ? best.at : u;
  };

  return { place, value, majors, marks, snapTo };
}
