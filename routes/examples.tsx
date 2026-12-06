// Live examples: each runs as an Ooidget bundle in the open web runtime inside an isolated iframe
// with a strict Content-Security-Policy (no eval; expressions and interactions are precompiled). Built by tools/examples.mjs.
export const data = {
  title: "Examples",
  description: "Live Ooidget examples: a volume knob, a transport bar, and a chess game.",
};

const EXAMPLES = [
  { id: "knob", title: "Volume knob", height: 360, what: "A rotary knob with a brushed metal cap, illuminated arc, and tick scale. Drag the cap or rim, or scroll with the mouse wheel.", files: "2 components · 35 functions" },
  { id: "transport", title: "Transport bar", height: 220, what: "Loop, play, stop, and record controls alongside a draggable LCD tempo display.", files: "16 components · 25 functions" },
  { id: "chess", title: "Chess", height: 760, wide: true, what: "A glass and onyx Staunton set on a marble board with studio lighting. Play against Stockfish at any difficulty with optional move hints. Pinch or scroll to zoom.", files: "1 component · 1 host module" },
];

export default function Examples() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-12 pb-24 sm:px-6">
      <h1 className="font-display mb-4 text-[clamp(32px,4vw,48px)] leading-tight font-semibold tracking-tight">Examples</h1>
      <p className="mb-10 max-w-[44em] text-[17.5px] text-muted-foreground">
        Interactive examples built from Ooidget components, running live in your browser.
      </p>
      <div className="grid gap-6 md:grid-cols-2">
        {EXAMPLES.map((ex) => (
          <section className={`overflow-hidden rounded-xl border border-border bg-card ${ex.wide ? "md:col-span-2" : ""}`}>
            <iframe src={`/demo/${ex.id}.html`} title={ex.title} loading="lazy" className="block w-full border-0" style={{ height: `${ex.height}px` }} />
            <div className="border-t border-border p-5">
              <h2 className="mb-1.5 text-[17px] font-semibold">{ex.title}</h2>
              <p className="m-0 text-[15px] text-muted-foreground">{ex.what}</p>
              <p className="mt-3 mb-0 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
                <span className="font-[family-name:var(--mono)]">{ex.files}</span>
                <a href={`/examples/${ex.id}`}>View source</a>
                <a href={`/demo/${ex.id}.html`}>Open standalone</a>
              </p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
