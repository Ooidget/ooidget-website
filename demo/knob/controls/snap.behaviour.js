/**
 * Snapping, for any control that sets a value - a knob's drag, a slider, a wheel, a field's arrows - composed with it:
 * `"behaviour": [{ "use": "controls/drag", "value": "volume" }, { "use": "controls/snap", "value": "volume", "steps": 11 }]`.
 * It moves nothing itself: it constrains what the others make of an event. While the value moves it is pulled toward
 * the marks (each level by its `strength`; `snap` off, held only across `microSnap`); let go, it settles on the nearest
 * mark that snaps (see detents.js for the settings).
 */
import { detents } from "./detents.js?v=86fb0afe8a";

export default (o) => {
  const d = detents(o);
  return {
    constrain(change, event, s) {
      if (!(d.key in change) || typeof change[d.key] !== "number") return;
      const v = d.clamp(change[d.key]);
      // (let go, or a step at a time: on a mark; moving: pulled toward the marks, as felt)
      const settled = event === "release" || event === "wheel" || event === "key";
      return { ...change, [d.key]: d.clamp(settled ? d.nearest(v, s) : d.detent(v, s)) };
    },
  };
};
