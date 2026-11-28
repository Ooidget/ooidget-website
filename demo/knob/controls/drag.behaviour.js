/**
 * A value dragged by the pointer, from anywhere on the widget - freely: compose controls/snap with it for marks. `axis`:
 * - "y": up is more; "x": right is more; "both": up and right both count;
 * - "angle": the value follows the pointer around the widget's centre, clockwise is more, `sweep` degrees (300) for
 *   the whole range: for those who take a knob by its mark and turn it;
 * - "auto": the knob follows the pointer ("angle") wherever it is taken - the knurl, the disk, the arc, the marks -
 *   as a real knob would; a press near its centre (within `centre`, a share of the width: 0.15 - a knob's cap, say),
 *   where an angle means little, drags straight ("both");
 * - or the name of a state key holding one of those.
 * `travel` (for the straight axes): the pixels for the whole range, a state key's, or "width" / "height" (its own,
 * less `inset`); `travelY`, the same for up and down alone (absent: `travel`). Let go, it reports the value as it is, for
 * what is composed with it to settle (controls/snap: on the nearest mark).
 */
import { detents } from "./detents.js?v=e2063876d7";

const AXES = ["x", "y", "both", "angle", "auto"];

export default (o) => {
  const d = detents(o);
  const axisOf = (s) => {
    const a = o.axis ?? "y";
    return AXES.includes(a) ? a : AXES.includes(s[a]) ? s[a] : "y";
  };
  const travel = (s, ui) =>
    o.travel === "width" ? (ui?.w ?? 300) - (o.inset ?? 0)
    : o.travel === "height" ? (ui?.h ?? 300) - (o.inset ?? 0)
    : d.at(s, "travel", 300);
  const travelY = (s, ui) => (o.travelY == null ? travel(s, ui) : d.at(s, "travelY", 300));

  // The turn so far, as a share of the range, added up move by move: each move's angle around the centre against the
  // last one's, so a turn past half a circle never wraps back. Kept in state while the drag lasts (_turn, _turnAt,
  // _turnFrom: the press's angle, which tells a new drag from the one going on), and held within the range, so turning
  // back from a stop moves at once.
  const turned = (s0, dx, dy, ui, s) => {
    if (ui?.x == null || ui?.y == null) return {};
    const cx = ui.w / 2, cy = ui.h / 2;
    const from = Math.atan2(ui.y - dy - cy, ui.x - dx - cx);
    const now = Math.atan2(ui.y - cy, ui.x - cx);
    const same = s && s._turnFrom === from;
    let step = now - (same ? s._turnAt : from);
    if (step > Math.PI) step -= 2 * Math.PI;
    if (step < -Math.PI) step += 2 * Math.PI;
    const sweep = ((o.sweep ?? 300) * Math.PI) / 180;
    const v0 = d.clamp(s0[d.key] ?? 0);
    const turn = Math.min((1 - v0) * sweep, Math.max(-v0 * sweep, (same ? s._turn : 0) + step));
    return { share: turn / sweep, keep: { _turn: turn, _turnAt: now, _turnFrom: from } };
  };
  // auto: taken anywhere but its very centre, it follows the pointer round
  const offCentre = (dx, dy, ui) => ui?.x != null && Math.hypot(ui.x - dx - ui.w / 2, ui.y - dy - ui.h / 2) > (o.centre ?? 0.15) * ui.w;
  // how far the pointer moved along the axes this drag reads (up and right are more), and what to keep meanwhile
  const along = (s0, dx, dy, ui, s, axis) => {
    if (axis === "auto") axis = offCentre(dx, dy, ui) ? "angle" : "both";
    if (axis === "angle") return turned(s0, dx, dy, ui, s);
    const x = dx / Math.max(1, travel(s0, ui)), y = -dy / Math.max(1, travelY(s0, ui));
    return { share: axis === "x" ? x : axis === "both" ? x + y : y };
  };

  return {
    drag(s0, dx, dy, ui, s) {
      const { share = 0, keep = {} } = along(s0, dx, dy, ui, s, axisOf(s0));
      const v = d.clamp(s0[d.key] ?? 0) + share;
      return { [d.key]: d.clamp(v), ...keep };
    },
    release(s) {
      return { [d.key]: d.clamp(s[d.key] ?? 0) };
    },
  };
};
