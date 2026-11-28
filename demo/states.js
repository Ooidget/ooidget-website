// The examples' state selector: a row of buttons that pins the widget's interaction state, as a browser's dev tools pin
// :hover, :active and :focus, for looking at each state's design. It goes through the runtime's forceState ({ "*": { hover,
// down, focus } }, every node of the widget); "Auto" lifts it, and the pointer and keyboard drive the widget again.

const CSS = `
.states { position: fixed; left: 12px; top: 12px; z-index: 50; display: flex; gap: 2px; padding: 3px; border-radius: 8px;
  background: #161616e6; box-shadow: 0 0 0 1px #2a2a2a, 0 6px 18px #0007; font: 12px/1 system-ui, sans-serif; }
.states button { appearance: none; border: 0; margin: 0; padding: 6px 10px; border-radius: 5px; background: none; color: #9a9a9a;
  font: inherit; cursor: pointer; }
.states button:hover { color: #e8e8e8; background: #222; }
.states button[aria-pressed="true"] { color: #f2f2f2; background: #333; }
.states button:focus-visible { outline: 1px solid #cbcbcb; outline-offset: 1px; }
/* (narrow: the page moves down under it, never under the widget) */
@media (max-width: 640px) { body.has-states { padding-top: 52px; box-sizing: border-box; } }`;

/** The states offered, each the forced state it pins (null: none, the real input). */
export const STATES = [
  { label: "Auto", force: null },
  { label: "Rest", force: { hover: false, down: false, focus: false } },
  { label: "Hover", force: { hover: true, down: false, focus: false } },
  { label: "Active", force: { hover: true, down: true, focus: false } },
  { label: "Focus", force: { hover: false, down: false, focus: true } },
];

/** The argument forceState takes for a state: every node of the widget pinned, or nothing pinned. */
export const forced = (state) => (state.force ? { "*": state.force } : null);

export function statePane (w) {
  const style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
  const root = document.createElement("div"); root.className = "states"; root.setAttribute("role", "group"); root.setAttribute("aria-label", "Widget state");
  const buttons = STATES.map((state) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = state.label;
    b.setAttribute("aria-pressed", String(state.force === null));
    b.addEventListener("click", () => {
      w.forceState(forced(state));
      for (const o of buttons) o.setAttribute("aria-pressed", String(o === b));
    });
    return b;
  });
  root.append(...buttons);
  document.body.append(root); document.body.classList.add("has-states");
  return root;
}
