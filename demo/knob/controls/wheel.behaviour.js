/**
 * A value turned by the mouse wheel (or a watch's crown, which falls back to the wheel): a mark per notch when its
 * marks snap, else a fiftieth of the range (see detents.js) - compose controls/snap with it to land on them. `reverse`:
 * true turns it the other way.
 */
import { detents } from "./detents.js?v=86fb0afe8a";

export default (o) => {
  const d = detents(o);
  return {
    wheel(s, notches) {
      const n = (o.reverse ? -1 : 1) * Math.sign(notches) * Math.max(1, Math.round(Math.abs(notches)));
      return { [d.key]: d.next(s[d.key] ?? 0, n, s) };   // (to the next mark it settles on, however far apart)
    },
  };
};
