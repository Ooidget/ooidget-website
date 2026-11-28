/** A block of code, highlighted on the server by Sluurp's highlighter (the one Markdown's fences use): no script. */
declare const highlight: ((code: string, lang: string) => [string, string][]) | undefined;

export function Code({ children, lang = "json" }: { children: string; lang?: string }) {
  const code = String(children).replace(/^\n/, "").replace(/\s+$/, "");
  const runs: [string, string][] = typeof highlight === "function" ? highlight(code, lang) : [["", code]];
  return (
    <pre className="m-0 min-w-0">
      <code>{runs.map(([kind, text], i) => (kind ? <span key={i} className={kind}>{text}</span> : text))}</code>
    </pre>
  );
}
