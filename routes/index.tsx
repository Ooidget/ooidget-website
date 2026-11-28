// The home page: what Ooidget is, a whole component, the standards under it, where it runs, and what is open.
import { Code } from "../components/code.tsx";

export const data = {
  title: "Ooidget",
  description: "An open specification for interactive user interface components and applications, written once as data and rendered alike on desktop, web, mobile and wearables.",
};

const EXAMPLE = `{
  "spec": "0.1",
  "widget": {
    "size": [96, 32],
    "state": { "on": false, "label": "Loop" },
    "role": "switch", "label": "s.label",
    "layers": [
      { "shape": "rect", "radius": 6,
        "effects": [{ "type": "fill", "colorExpr": "s.on ? '#4a78c0' : '#2a2b31'" }] },
      { "text": "s.label", "size": 13,
        "color": "#ececec", "align": "center" }
    ],
    "interaction": "({ click(s) { return { on: !s.on } } })"
  }
}`;

const STANDARDS = [
  ["ECMAScript", "Expressions and interactions", "Conditions, text and computed boxes are JavaScript expressions; interactions are handler objects that return new state. Sandboxed and deterministic."],
  ["CSS · SVG", "Layout and drawing", "Frames are CSS absolute positioning, rows and columns CSS flexbox; shapes paint as CSS backgrounds and borders; paths are SVG."],
  ["W3C", "Tokens, colour, access", "Design tokens in the DTCG format, CSS Color 4, and WAI-ARIA roles exposed to every platform's screen reader."],
];

const PLATFORMS = ["Windows", "macOS", "Linux", "Web", "iOS", "Android", "Wear OS", "watchOS", "Microcontrollers", "Spatial (planned)"];

const PARTS = [
  ["Open", "The specification", "CC BY 4.0, with an MIT JSON Schema and conformance suite. Implement it in any language.", "/spec", "Read it"],
  ["AGPL or commercial", "Reference runtime", "The web runtime: two-dimensional components, drawn in any browser. Native reference runtimes may follow.", "/licensing", "Licensing"],
  ["Commercial", "The editor", "The IDE for designing components and whole applications, with live collaboration and agent tooling. Coming with 1.0.", "", ""],
];

const wrap = "mx-auto max-w-[1240px] px-4 sm:px-6";
const band = "border-t border-border py-14 sm:py-18";
const card = "rounded-xl border border-border bg-card p-6";
const label = "mb-3.5 block font-[family-name:var(--mono)] text-[12.5px] text-[var(--brand)]";

export default function Home() {
  return (
    <>
      <div className={wrap}>
        <section className="grid items-center gap-7 py-12 sm:gap-14 sm:py-22 md:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="mb-4.5 text-[12.5px] font-semibold uppercase tracking-[1.4px] text-[var(--brand)]">Open specification · 0.1 Editor's Draft</p>
            <h1 className="font-display mb-5.5 text-[clamp(36px,5.2vw,60px)] leading-[1.05] font-semibold tracking-tight text-balance">Interactive UI as data. Rendered alike everywhere.</h1>
            <p className="mb-7.5 max-w-[34em] text-lg text-muted-foreground">
              Ooidget is an open format for user interface, from a single control to an application's whole window. A component is a JSON document:
              its state, layers drawn from that state, the components it contains and an ECMAScript interaction. The same file runs on Windows, macOS,
              Linux, the web, iOS, Android and watches.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="/spec" className="inline-flex h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground no-underline">Read the specification</a>
              <a href="/docs/first-component" className="inline-flex h-11 items-center rounded-lg border border-border bg-card px-5 font-semibold text-foreground no-underline">Your first component</a>
            </div>
          </div>
          <div className="order-first w-full max-w-[200px] md:order-none md:max-w-[400px] md:justify-self-center">
            {/* the mark, inline so it can look about: each layer moves toward where it looks, the further in the more (assets/eye.js) */}
            <svg data-eye viewBox="0 0 64 64" role="img" aria-label="The Ooidget mark: an ooid's cross-section, layers grown around a nucleus" className="w-full drop-shadow-[0_30px_40px_#a35f0024]">
              <path d="M32 5.5c15.6 0 29 11.2 28.5 26.8C60 47.6 47.4 58.5 31.3 58.5 15.4 58.5 3.6 47 3.5 31.7 3.4 16.6 16.6 5.5 32 5.5z" fill="#eea52a" />
              <g data-layer="0.25"><path d="M30.6 12.6c11.6-.2 22.2 8.2 21.9 19.9-.3 11.4-9.7 19.3-21.6 19.4-11.6.1-20.7-7.9-20.7-19.3 0-11.2 8.9-19.8 20.4-20z" fill="#f6c565" /></g>
              <g data-layer="0.5"><path d="M29.2 19.4c8-.1 15.3 5.6 15.1 13.5-.2 7.6-6.8 13-14.8 13-7.9 0-14-5.4-14-13.1 0-7.6 5.9-13.3 13.7-13.4z" fill="#fbdea0" /></g>
              <g data-layer="0.75"><path d="M27.9 26c4.3 0 7.9 3.2 7.8 7.5-.1 4.1-3.6 7-7.9 7-4.2 0-7.4-3-7.4-7.1 0-4.1 3.3-7.4 7.5-7.4z" fill="#fff4dc" /></g>
              <g data-layer="1"><circle cx="27" cy="33.6" r="3.6" fill="#2a2016" /></g>
            </svg>
            <script type="module" src="/assets/eye.js"></script>
          </div>
        </section>
      </div>

      <section className={band}>
        <div className={`${wrap} grid items-start gap-12 md:grid-cols-[1fr_1.1fr]`}>
          <div>
            <h2 className="font-display mb-3.5 text-[clamp(26px,3.2vw,36px)] leading-tight font-semibold">A component, in full</h2>
            <p className="mb-6 max-w-[42em] text-[17.5px] text-muted-foreground">
              State, layers that read it, and an interaction that changes it. No platform code and no build step: a runtime reads this file and draws a
              toggle that answers the pointer, the keyboard and a screen reader.
            </p>
            <p className="text-[15px] text-muted-foreground">An <em>ooid</em> is a grain that grows as layers around a nucleus. An ooidget is layers drawn around its state.</p>
          </div>
          <Code lang="json">{EXAMPLE}</Code>
        </div>
      </section>

      <section className={band}>
        <div className={wrap}>
          <h2 className="font-display mb-3.5 text-[clamp(26px,3.2vw,36px)] leading-tight font-semibold">What it specifies, and what it does not</h2>
          <p className="mb-8 max-w-[42em] text-[17.5px] text-muted-foreground">
            Ooidget defines its component model and nothing else. Everything under it is an existing open standard, so a web developer already knows
            most of the format, and every runtime leans on mature libraries.
          </p>
          <div className="grid gap-6 md:grid-cols-3">
            {STANDARDS.map(([tag, title, text]) => (
              <div className={card}>
                <span className={label}>{tag}</span>
                <h3 className="mb-2 text-[17px] font-semibold">{title}</h3>
                <p className="m-0 text-[15.5px] text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={band}>
        <div className={wrap}>
          <h2 className="font-display mb-3.5 text-[clamp(26px,3.2vw,36px)] leading-tight font-semibold">One file, every surface</h2>
          <p className="mb-8 max-w-[42em] text-[17.5px] text-muted-foreground">
            Size classes, an abstract input model, fallbacks and compiled bundles let one component serve a desktop window, a phone, a watch turned by its crown, an appliance's microcontroller and a
            panel in a headset.
          </p>
          <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
            {PLATFORMS.map((p) => (
              <li className="rounded-full border border-border bg-card px-4 py-1.5 text-[14.5px]">{p}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={band}>
        <div className={`${wrap} grid gap-6 md:grid-cols-3`}>
          {PARTS.map(([tag, title, text, href, link]) => (
            <div className={card}>
              <span className={label}>{tag}</span>
              <h3 className="mb-2 text-[17px] font-semibold">{title}</h3>
              <p className="m-0 text-[15.5px] text-muted-foreground">
                {text} {href ? <a href={href}>{link}</a> : null}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
