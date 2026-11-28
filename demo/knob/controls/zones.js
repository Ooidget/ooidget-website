/**
 * A scale's marks, and the values along it. A control's value is a position, 0 to 1, along its travel; its scale says
 * what each position stands for and where the marks are:
 * - even: `steps` majors with `subdivisions` between, every `longEvery`th major long;
 * - zoned: `zones`, each `{ from, to, curve, share, round }` - a stretch of values over a `share` of the travel
 *   (absent: equal shares), `"linear"` or `"log"` (absent: linear) - its marks its range halved: a major half way,
 *   the half rounded to `round` (absent: 1) - 5 + round((21 - 5) / 2) = 13 - then each gap between its marks halved
 *   so again, `subdivisions` times over; a long one at each zone's ends. 5 to 21 over half a thermostat's sweep and 21
 *   to 30 over the other: 13; 9, 17; 7, 11, 15, 19 - and 26; 24, 28; 23, 25, 27, 29. A zone may give `major` and
 *   `minor` instead: a mark every `minor` of value, a major every `major`.
 * Each setting is a number (or list), or the name of a state key that holds it.
 *
 *   scaleOf(o, s)   { marks: [{ p, v, level, long }] in order - level 0 a major, 1 a subdivision - value(p), position(v) }
 */

const at = (o, s, k, d) => { const v = o[k]; return v == null ? d : typeof v === "string" ? (s[v] ?? d) : v; };

export function scaleOf(o, s) {
  const zones = at(o, s, "zones", null);
  if (Array.isArray(zones) && zones.length) return zoned(zones, Math.max(0, Math.round(at(o, s, "subdivisions", 1))));
  const per = Math.max(0, Math.round(at(o, s, "subdivisions", 0))) + 1;
  const n = (Math.max(2, Math.round(at(o, s, "steps", 11))) - 1) * per;
  const le = Math.max(1, Math.round(at(o, s, "longEvery", 1)));
  const marks = [];
  for (let i = 0; i <= n; i++) marks.push({ p: i / n, v: i / n, level: i % per === 0 ? 0 : 1, long: i % per === 0 && (i / per) % le === 0 });
  return { marks, value: (p) => p, position: (v) => v };
}

function zoned(zones, depth) {
  const total = zones.reduce((t, z) => t + (z.share ?? 1), 0);
  let start = 0;
  const zs = zones.map((z) => { const share = (z.share ?? 1) / total, r = { ...z, start, share }; start += share; return r; });
  const log = (z) => z.curve === "log" && z.from > 0 && z.to > 0;
  // (within a zone: its share of the travel, straight or by the logarithm of the value)
  const tOf = (z, v) => (log(z) ? Math.log(v / z.from) / Math.log(z.to / z.from) : (v - z.from) / (z.to - z.from));
  const vOf = (z, t) => (log(z) ? z.from * (z.to / z.from) ** t : z.from + t * (z.to - z.from));
  const position = (v) => {
    const z = zs.find((z) => v <= z.to) ?? zs[zs.length - 1];
    return Math.min(1, Math.max(0, z.start + Math.min(1, Math.max(0, tOf(z, v))) * z.share));
  };
  const value = (p) => {
    const z = zs.find((z) => p <= z.start + z.share + 1e-9) ?? zs[zs.length - 1];
    return vOf(z, Math.min(1, Math.max(0, (p - z.start) / z.share)));
  };
  const marks = [];
  const round = (x) => +x.toFixed(6);
  zs.forEach((z, i) => {
    if (z.minor == null && z.major == null) {
      // (halved: half way a major - the half rounded - then each gap between the marks there are halved again, depth
      // times over; a gap too small to halve left as it is. In a logarithmic zone, half way by the logarithm)
      const q = z.round ?? 1, rnd = (v) => round(Math.round(v / q) * q);
      const half = (a, b) => (log(z) ? rnd(Math.sqrt(a * b)) : round(a + rnd((b - a) / 2)));
      if (i === 0) marks.push({ p: position(z.from), v: z.from, level: 0, long: true });
      let edges = [z.from, z.to];
      const own = [];
      for (let L = 1; L <= depth + 1; L++) {
        const next = [edges[0]];
        for (let k = 1; k < edges.length; k++) {
          const a = edges[k - 1], b = edges[k], m = half(a, b);
          if (m > a && m < b) { next.push(m); own.push({ p: position(m), v: m, level: L === 1 ? 0 : 1, long: false }); }
          next.push(b);
        }
        edges = next;
      }
      marks.push(...own.sort((a, b) => a.p - b.p), { p: position(z.to), v: z.to, level: 0, long: true });
      return;
    }
    const minor = z.minor ?? z.major ?? (z.to - z.from), major = z.major ?? minor;
    const first = Math.ceil(round(z.from / minor)) * minor;
    for (let v = first; v <= z.to + 1e-9; v = round(v + minor)) {
      if (i > 0 && Math.abs(v - z.from) < 1e-9) continue;   // (a zone's start is the last one's end)
      const edge = Math.abs(v - z.from) < 1e-9 || Math.abs(v - z.to) < 1e-9;
      const isMajor = edge || Math.abs(v / major - Math.round(v / major)) < 1e-9;
      marks.push({ p: position(v), v: round(v), level: isMajor ? 0 : 1, long: edge });
    }
    if (marks.length === 0 || Math.abs(marks[marks.length - 1].v - z.to) > 1e-9) marks.push({ p: position(z.to), v: z.to, level: 0, long: true });
  });
  if (!marks.length || marks[0].p > 1e-9) marks.unshift({ p: 0, v: zs[0].from, level: 0, long: true });
  return { marks, value, position };
}
