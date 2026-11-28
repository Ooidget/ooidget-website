// Live examples: each an Ooidget bundle run by the open web runtime, in a frame of its own under a strict
// Content-Security-Policy (no eval: its expressions and interactions are precompiled). Built by tools/examples.mjs.
export const data = {
  title: "Examples",
  description: "Live Ooidget examples: a knob, a chess game and a transport bar.",
};

const EXAMPLES = [
  { id: "knob", title: "A knob", height: 360, what: "A volume knob with a metal cap, a lit arc and a scale. Drag it, turn it from anywhere, or use the wheel.", files: "2 components · 35 functions" },
  { id: "transport", title: "A transport bar", height: 220, what: "Loop, play, stop and record, and an LCD tempo you drag.", files: "16 components · 25 functions" },
  { id: "chess", title: "Chess", height: 760, wide: true, what: "A glass and onyx Staunton set on a marble board, lit like a studio photograph. Play Stockfish at the level you choose, with hints if you want them. Pinch or scroll to zoom.", files: "1 component · 1 host module" },
];

export default function Examples() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 pt-12 pb-24 sm:px-6">
      <h1 className="font-display mb-4 text-[clamp(32px,4vw,48px)] leading-tight font-semibold tracking-tight">Examples</h1>
      <p className="mb-10 max-w-[44em] text-[17.5px] text-muted-foreground">
        Each example is built from Ooidget components and runs right here in your browser.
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
                <a href={`/examples/${ex.id}`}>The source</a>
                <a href={`/demo/${ex.id}.html`}>Open on its own</a>
              </p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
