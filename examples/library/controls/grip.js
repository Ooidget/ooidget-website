/**
 * A resize grip, for any Ooidget a host lets people resize: six dots in a corner triangle, each a small dimple (a
 * shadow under its lit face). Dragging it asks the host to resize - a command, resize, with how far the pointer has
 * moved since the press (dx, dy, in the widget's design units) and the phase: start, drag or end. The host decides
 * what a resize means (a window, a panel, a plug-in editor's size).
 *
 * Its colours are its state's (design tokens in the component), each with a plain default.
 */
export function grip(s, ui) {
  const lit = ui.hover || ui.down;
  const ink = lit ? (s.accent ?? "#a78bfa") : (s.ink ?? "#6f6878");
  const shade = s.shade ?? "#000000";
  const k = Math.min(ui.w, ui.h) / 22;
  const dots = [[17, 7], [17, 12], [12, 12], [17, 17], [12, 17], [7, 17]];
  const at = (x, y, dx = 0, dy = 0) => `<circle cx="${(x * k + dx).toFixed(2)}" cy="${(y * k + dy).toFixed(2)}" r="${(1.5 * k).toFixed(2)}"`;
  return `<g opacity="${lit ? 1 : 0.55}">` +
    dots.map(([x, y]) => `${at(x, y, 0.5 * k, 0.7 * k)} fill="${shade}" fill-opacity="0.35"/>`).join("") +
    dots.map(([x, y]) => `${at(x, y)} fill="${ink}"/>`).join("") + `</g>`;
}

export const behaviour = {
  press() { return { $cmd: "resize", $args: { phase: "start", dx: 0, dy: 0 } }; },
  drag(s0, dx, dy) { return { $cmd: "resize", $args: { phase: "drag", dx, dy } }; },
  release() { return { $cmd: "resize", $args: { phase: "end" } }; },
};
