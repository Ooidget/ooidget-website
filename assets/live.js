// Live examples in the docs: a <div class="live"> right before a JSON code block turns that block into a playground - the
// component's source, editable, beside it drawn by the web runtime and live (hover it, click it, drag it), its state
// below. The source is a component file ({ "widget": ... }); a change redraws it once typing pauses. Without script the
// page keeps the code block as it is.
//   <div class="live" data-scale="2"></div>
//   ```json
//   { "widget": { ... } }
//   ```
import { mountWidget } from "/demo/ooidget.js";

const style = document.createElement("style");
style.textContent = `
.live-box { border: 1px solid var(--border); border-radius: 10px; overflow: hidden; margin: 1.25rem 0; background: var(--card); }
.live-head { display: flex; align-items: center; gap: .5rem; padding: .4rem .75rem; border-bottom: 1px solid var(--border);
  font: 500 .8rem/1.4 var(--sans); color: var(--muted-foreground); }
.live-head span { flex: 1; }
.live-head button { font: inherit; color: var(--foreground); background: none; border: 1px solid var(--border); border-radius: 6px;
  padding: .15rem .6rem; cursor: pointer; }
.live-head button:hover { background: var(--muted); }
.live-head button:focus-visible { outline: 2px solid var(--ring); outline-offset: 1px; }
.live-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
@media (max-width: 900px) { .live-body { grid-template-columns: 1fr; } }
.live-src { box-sizing: border-box; width: 100%; min-height: 14rem; margin: 0; border: 0; resize: vertical; padding: .75rem;
  font: .8rem/1.5 var(--mono); color: var(--code-ink); background: var(--code-bg); tab-size: 2; white-space: pre; }
.live-src:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.live-out { display: flex; flex-direction: column; min-width: 0; border-left: 1px solid var(--border); }
@media (max-width: 900px) { .live-out { border-left: 0; border-top: 1px solid var(--border); } }
.live-stage { flex: 1; display: grid; place-items: center; padding: 1.5rem; min-height: 9rem;
  background: repeating-conic-gradient(var(--muted) 0 25%, transparent 0 50%) 50% / 16px 16px; }
.live-state, .live-error { margin: 0; padding: .5rem .75rem; border-top: 1px solid var(--border);
  font: .75rem/1.5 var(--mono); overflow-wrap: anywhere; }
.live-state { color: var(--muted-foreground); }
.live-error { color: #d0433a; }
.live-error:empty { display: none; }`;
document.head.appendChild(style);

let n = 0;
for (const mark of document.querySelectorAll("div.live")) {
  const host = mark.nextElementSibling, pre = host?.matches("pre") ? host : host?.querySelector("pre");   // (the block: its frame and gutter go with it)
  if (!pre) continue;
  const original = pre.textContent.trim(), scale = +(mark.dataset.scale || 2), name = `live${++n}`;
  const box = document.createElement("section"); box.className = "live-box"; box.setAttribute("aria-label", "Live example");
  box.innerHTML = `<div class="live-head"><span>Live example: edit the source, use the widget</span><button type="button">Reset</button></div>
    <div class="live-body"><textarea class="live-src" spellcheck="false" aria-label="Component source (JSON)"></textarea>
    <div class="live-out"><div class="live-stage"></div><p class="live-state" role="status"></p><p class="live-error" role="alert"></p></div></div>`;
  const src = box.querySelector(".live-src"), stage = box.querySelector(".live-stage"), stateEl = box.querySelector(".live-state"), errEl = box.querySelector(".live-error");
  src.value = original;
  host.replaceWith(box); mark.remove();
  let widget = null, timer = 0;
  const showState = (s) => { stateEl.textContent = "state: " + JSON.stringify(s) };
  const run = () => {
    let def;
    try { def = JSON.parse(src.value) } catch (e) { errEl.textContent = "Not valid JSON: " + e.message; return }
    if (!def || typeof def !== "object" || !def.widget) { errEl.textContent = 'A component file needs a "widget" member.'; return }
    try {
      const next = document.createElement("div");
      const w = mountWidget(next, { components: { [name]: def } }, name, { scale, onChange: showState });
      if (widget) widget.destroy();
      stage.replaceChildren(next); widget = w; errEl.textContent = ""; showState(w.state);
    } catch (e) { errEl.textContent = e.message || String(e) }   // (the last good drawing stays)
  };
  src.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 300) });
  src.addEventListener("keydown", (e) => {   // (Tab indents, as an editor does; Escape leaves the field)
    if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); src.setRangeText("  ", src.selectionStart, src.selectionEnd, "end"); src.dispatchEvent(new Event("input")) }
    if (e.key === "Escape") src.blur();
  });
  box.querySelector("button").addEventListener("click", () => { src.value = original; run() });
  run();
}
