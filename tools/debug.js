// The examples' debugger: a small pane, folded to a chip by default (` toggles it), that says what a widget costs while you
// use it - frames a second and their spread, how often the runtime drew and for how long, how many of its layers changed,
// what the browser's DOM did as a result, the heaviest layers, and the state. It reads once every half second and
// writes text only, so watching costs next to nothing; the profile (time per layer) runs only while the pane is open.

const CSS = `
.dbg { position: fixed; left: 12px; bottom: 12px; z-index: 50; font: 11px/1.45 ui-monospace, "Cascadia Mono", Consolas, monospace;
  color: #9a9a9a; font-variant-numeric: tabular-nums; }
.dbg button { all: unset; cursor: pointer; }
.dbg .chip { display: inline-flex; gap: 8px; align-items: baseline; padding: 4px 9px; border-radius: 6px; background: #161616e6;
  box-shadow: 0 0 0 1px #2a2a2a, 0 6px 18px #0007; color: #bdbdbd; }
.dbg .chip b { font-weight: 600; color: #e8e8e8; }
.dbg .chip:focus-visible { outline: 1px solid #cbcbcb; outline-offset: 2px; }
.dbg:not(.open) .chip span + span { display: none; }   /* (folded: the frame rate alone) */
.dbg .body { display: none; width: 236px; margin-bottom: 6px; padding: 10px 10px 8px; border-radius: 8px; background: #121212f0;
  box-shadow: 0 0 0 1px #262626, 0 10px 30px #000a; }
.dbg.open { top: 0; left: 0; bottom: 0; width: 256px; display: flex; flex-direction: column; justify-content: space-between; padding: 12px; box-sizing: border-box; background: #121212; box-shadow: 1px 0 0 #262626; }
.dbg.open .body { display: block; flex: 1; min-height: 0; overflow: auto; scrollbar-width: thin; scrollbar-gutter: stable; width: auto; padding: 0 8px 0 0; margin: 0; background: none; box-shadow: none; }
.dbg.open .chip { align-self: flex-start; margin-top: 10px; }
/* (open, it takes a column of its own: the page moves over, never under it) */
body.dbg-open { padding-left: 256px; box-sizing: border-box; }
@media (max-width: 640px) { .dbg.open { top: auto; right: 0; width: auto; height: 42vh; box-shadow: 0 -1px 0 #262626; } body.dbg-open { padding-left: 0; padding-bottom: 42vh; } }
.dbg h3 { all: unset; display: block; margin: 8px 0 3px; color: #5f5f5f; font-size: 10px; letter-spacing: .08em; text-transform: uppercase; }
.dbg h3:first-child { margin-top: 0; }
.dbg dl { display: grid; grid-template-columns: 1fr auto; gap: 0 10px; margin: 0; }
.dbg dt { color: #777; } .dbg dd { margin: 0; color: #d6d6d6; text-align: right; }
.dbg dd.warn { color: #fff; text-decoration: underline 1px #fff8; text-underline-offset: 2px; }
.dbg canvas { display: block; width: 232px; height: 128px; border-radius: 4px; background: #0c0c0c; margin: 2px 0 2px; }
.dbg ol { margin: 0; padding: 0; list-style: none; }
.dbg li { display: grid; grid-template-columns: 1fr auto; gap: 10px; } .dbg li span:first-child { color: #777; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dbg pre { margin: 0; overflow: auto; color: #8d8d8d; white-space: pre-wrap; word-break: break-all; scrollbar-width: thin; }
@media (prefers-reduced-motion: no-preference) { .dbg .body { transform-origin: 0 100%; } }`;

export function debugPane (w, widgetEl) {
  const style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
  const root = document.createElement("div"); root.className = "dbg";
  root.innerHTML = `<div class="body" id="dbg-body" role="region" aria-label="Debugger">
  <h3>Frames</h3><canvas width="464" height="256" aria-hidden="true"></canvas>
  <dl><dt>fps</dt><dd data-k="fps"></dd><dt>frame p95</dt><dd data-k="p95"></dd><dt>long tasks</dt><dd data-k="long"></dd></dl>
  <h3>Runtime</h3>
  <dl><dt>renders / s</dt><dd data-k="rps"></dd><dt>ms / render</dt><dd data-k="avg"></dd><dt>slowest render</dt><dd data-k="max"></dd>
  <dt>main thread</dt><dd data-k="cpu"></dd><dt>layers changed</dt><dd data-k="chg"></dd><dt>rebuilds</dt><dd data-k="reb"></dd></dl>
  <h3>DOM</h3>
  <dl><dt>elements</dt><dd data-k="els"></dd><dt>attributes set / s</dt><dd data-k="attr"></dd><dt>nodes made / s</dt><dd data-k="add"></dd>
  <dt>heap</dt><dd data-k="heap"></dd></dl>
  <h3>Heaviest layers, ms a second</h3><ol data-k="top"></ol>
  <h3>State</h3><pre data-k="state"></pre>
</div><button class="chip" aria-expanded="false" aria-controls="dbg-body" title="Debugger (\`)"><span><span data-k="clabel">fps</span> <b data-k="cfps">–</b></span><span>render <b data-k="cms">–</b></span></button>`;
  document.body.append(root);
  const $ = (k) => root.querySelector(`[data-k="${k}"]`);
  const chip = root.querySelector(".chip"), canvas = root.querySelector("canvas"), g = canvas.getContext("2d");

  let open = false;
  try { open = localStorage.getItem("ooidget.debug") === "1"; } catch {}
  const setOpen = (o) => {
    open = o; root.classList.toggle("open", o); document.body.classList.toggle("dbg-open", o); chip.setAttribute("aria-expanded", String(o));
    try { localStorage.setItem("ooidget.debug", o ? "1" : "0"); } catch {}
    w.profile(o);   // (per-layer timing only while someone looks)
  };
  chip.addEventListener("click", () => setOpen(!open));
  addEventListener("keydown", (e) => {
    if (e.key === "`" && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) setOpen(!open);
  });
  setOpen(open);

  // frames: every animation frame's gap, the last 120 kept for the strip
  //  - only while the debugger is open: counting frames asks for every one, and so keeps the page drawing at the display's rate
  const gaps = []; let last = performance.now(), frames = 0, ticking = false;
  const tick = (t) => { gaps.push(t - last); if (gaps.length > 120) gaps.shift(); last = t; frames++; if (open) requestAnimationFrame(tick); else ticking = false; };
  const startTicking = () => { if (open && !ticking) { ticking = true; last = performance.now(); requestAnimationFrame(tick); } };
  chip.addEventListener("click", startTicking); addEventListener("keydown", startTicking); startTicking();
  // long tasks (Chromium) and what the widget's DOM went through
  let long = 0;
  try { new PerformanceObserver((l) => { long += l.getEntries().length; }).observe({ type: "longtask", buffered: false }); } catch {}
  let attrs = 0, added = 0;
  new MutationObserver((rs) => { for (const r of rs) { if (r.type === "attributes") attrs++; else added += r.addedNodes.length; } })
    .observe(widgetEl, { subtree: true, childList: true, attributes: true, characterData: true });

  let t0 = performance.now();
  const ms = (v) => v < 10 ? v.toFixed(2) + " ms" : v.toFixed(1) + " ms";
  const set = (k, v, warn = false) => { const el = $(k); el.textContent = v; el.classList.toggle("warn", warn); };
  setInterval(() => {
    const now = performance.now(), secs = (now - t0) / 1000; t0 = now;
    const s = w.stats(), fps = frames / secs; frames = 0;
    const sorted = [...gaps].sort((a, b) => a - b), p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
    const avg = s.renders ? s.ms / s.renders : 0;
    const rps = Math.round(s.renders / secs); $("clabel").textContent = open ? "fps" : "redraws/s"; $("cfps").textContent = open ? Math.round(fps) : rps || "idle"; $("cms").textContent   // (closed: the widget's own renders a second, no frames counted) = s.renders ? ms(avg) : "idle";
    if (!open) { attrs = added = 0; long = 0; return; }
    set("fps", Math.round(fps)); set("p95", ms(p95), p95 > 20); set("long", long, long > 0);
    set("rps", (s.renders / secs).toFixed(0)); set("avg", s.renders ? ms(avg) : "–", avg > 4); set("max", s.renders ? ms(s.max) : "–", s.max > 8);
    set("cpu", (s.ms / secs / 10).toFixed(1) + " %");
    set("chg", s.renders ? `${(s.changed / s.renders).toFixed(1)} of ${Math.round(s.layers / s.renders)}` : "–");
    set("reb", s.rebuilt, s.rebuilt > 0 && s.renders > 1);
    set("els", widgetEl.getElementsByTagName("*").length);
    set("attr", Math.round(attrs / secs)); set("add", Math.round(added / secs), added > 0 && s.renders > 2);
    const mem = performance.memory; set("heap", mem ? (mem.usedJSHeapSize / 1048576).toFixed(1) + " MB" : "n/a");
    attrs = added = 0; long = 0;
    // the heaviest layers over the last half second
    const prof = w.profile(true) || {};
    const top = Object.entries(prof).sort((a, b) => b[1] - a[1]).slice(0, 5);
    $("top").replaceChildren(...(top.length ? top : [["nothing drawn", 0]]).map(([k, v]) => {
      const li = document.createElement("li"); const a = document.createElement("span"), b = document.createElement("span");
      a.textContent = k; b.textContent = v ? (v / secs).toFixed(2) : ""; li.append(a, b); return li;
    }));
    const st = w.state; $("state").textContent = JSON.stringify(st, (k, v) => typeof v === "number" ? +v.toFixed(3) : v);
    // the strip: each frame's gap, the 60 Hz line drawn across it
    const W = canvas.width, H = canvas.height; g.clearRect(0, 0, W, H);
    // (scaled to what the frames take, so a fast display's 2 ms gaps still show their shape; the 60 Hz line when in range)
    const top2 = Math.max(4, Math.max(...gaps) * 1.25);
    g.fillStyle = "#3a3a3a"; if (16.7 < top2) g.fillRect(0, H - (16.7 / top2) * H, W, 2);
    g.fillStyle = "#5f5f5f"; g.font = "20px ui-monospace, monospace"; g.fillText(top2.toFixed(1) + " ms", 4, 20);
    const bw = W / 120;
    gaps.forEach((d, i) => { const h = Math.min(H, (d / top2) * H); g.fillStyle = d > 20 ? "#f2f2f2" : "#7a7a7a"; g.fillRect(i * bw, H - h, Math.max(1, bw - 1), h); });
  }, 500);
}
