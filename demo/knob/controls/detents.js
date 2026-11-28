/**
 * Marks a value (0 to 1) can rest on, shared by the snap and wheel behaviours: the scale's marks (zones.js - even, or in
 * zones), majors and subdivisions, each level pulling with its own `strength` (0 to 1: a pull; above 1, up to 8: the
 * value also held on the mark, the more the stronger - never all the way to the next, so it can always be moved on);
 * `snap` off leaves the value free, held on a mark only across `microSnap`. Each setting is a number, or the name of a
 * state key that holds it. Pulls and holds are measured in marks - between one mark and the next a step - so a scale
 * whose marks are spaced unevenly feels the same at every mark.
 */
import { scaleOf } from "./zones.js?v=0ea34e5c52";

export function detents(o) {
  // a setting: its number, or the state's value under the name it gives
  const at = (s, k, d) => {
    const v = o[k];
    return v == null ? d : typeof v === "string" ? (s[v] ?? d) : v;
  };
  const key = o.value || "value";
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const pull = (s, level) => {
    const v = (o.strength || [1, 1])[level];
    return Math.min(8, Math.max(0, typeof v === "string" ? (s[v] ?? 0) : (v ?? 0)));
  };
  const snaps = (s) => !!at(s, "snap", 1);
  const marksOf = (s) => scaleOf(o, s).marks;
  // (a position as marks counted - 2.5: half way from the third mark to the fourth - and back)
  const toIdx = (ms, v) => {
    if (v <= ms[0].p) return 0;
    for (let i = 0; i < ms.length - 1; i++) if (v <= ms[i + 1].p) return i + (v - ms[i].p) / (ms[i + 1].p - ms[i].p || 1);
    return ms.length - 1;
  };
  const fromIdx = (ms, x) => {
    const i = Math.min(ms.length - 2, Math.max(0, Math.floor(x)));
    return ms[i].p + (x - i) * (ms[i + 1].p - ms[i].p);
  };

  /** The value as felt while it moves: pulled toward the nearest mark (continuous, never backwards). */
  const detent = (v, s) => {
    const ms = marksOf(s);
    if (ms.length < 2) return v;
    const X = toIdx(ms, v);
    const h = Math.round(X);
    const d = X - h;
    if (!snaps(s)) {
      // snap off: no pull; a mark held only across a hair, that much taken out of the travel, so there is no jump
      const z = Math.min(0.45, Math.max(0, at(s, "microSnap", 0)));
      if (!z) return v;
      const a = Math.abs(d);
      return fromIdx(ms, h + (a <= z ? 0 : ((Math.sign(d) * (a - z)) / (0.5 - z)) * 0.5));
    }
    // (a strength above 1 holds the value on its mark across hold(k) of the way to the next mark of its level each side -
    // 0.45 (1 - 1/k): 0.225 at 2, 0.34 at 4, 0.39 at 8, never all of it - the rest of the travel spread over what is left;
    // still continuous, and never backwards)
    const hold = (k) => (k > 1 ? 0.45 * (1 - 1 / k) : 0);
    // first the majors' hold, measured between majors - a strong one holds across its subdivisions' gaps too - then the
    // marks' own: each held by its level's strength, and pulled toward
    const majors = ms.map((m, i) => (m.level === 0 ? i : -1)).filter((i) => i >= 0);
    let x = X;
    const zm = hold(pull(s, 0));
    if (zm > 0 && majors.length > 1) {
      let j = 0; while (j < majors.length - 2 && X > majors[j + 1]) j++;
      const a = majors[j], b = majors[j + 1], step = b - a, u = X - a, r = zm * step;
      x = a + (u <= r ? 0 : u >= step - r ? step : ((u - r) / (step - 2 * r)) * step);
    }
    const h2 = Math.round(x), major = ms[h2].level === 0, k = major ? pull(s, 0) : pull(s, 1);
    const d2 = x - h2, z = major ? 0 : hold(k), a = Math.abs(d2);   // (a major held once, by the first)
    const e = a <= z ? 0 : (Math.sign(d2) * (a - z)) / (0.5 - z) * 0.5;
    const p = Math.min(1, k);
    return fromIdx(ms, h2 + e - (p * Math.sin(2 * Math.PI * e)) / (2 * Math.PI));
  };

  // the marks it settles on: subdivisions too when they pull, else the majors; none, snap off
  const settling = (s) => {
    if (!snaps(s)) return [];
    const ms = marksOf(s);
    if (pull(s, 1) > 0 && ms.some((m) => m.level === 1)) return ms;
    return pull(s, 0) > 0 ? ms.filter((m) => m.level === 0) : [];
  };

  /** Where it settles: the closest mark of a level that snaps, else where it is. */
  const nearest = (v, s) => {
    const ms = settling(s);
    if (!ms.length) return v;
    return ms.reduce((b, m) => (Math.abs(m.p - v) < Math.abs(b - v) ? m.p : b), ms[0].p);
  };

  /** The next mark it settles on from v, dir steps along (a wheel's notch); snap off, a fiftieth of the range a step. */
  const next = (v, dir, s) => {
    const ms = settling(s);
    if (!ms.length || !dir) return clamp(v + dir / 50);
    const here = ms.reduce((b, m, i) => (Math.abs(m.p - v) < Math.abs(ms[b].p - v) ? i : b), 0);
    return ms[Math.min(ms.length - 1, Math.max(0, here + dir))].p;
  };

  /** One step between marks that snap, else a fiftieth of the range (an even scale's; next() for any). */
  const step = (s) => { const ms = settling(s); return ms.length > 1 ? 1 / (ms.length - 1) : 1 / 50; };

  return { at, key, clamp, detent, nearest, next, step, marks: marksOf };
}
