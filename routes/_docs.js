/**
 * What the specification's and the docs' layouts share: the page grid, the contents sidebar, "On this page" and
 * previous / next, all built from the Markdown pages' frontmatter (`title`, `section`, `order`). Not a route: its
 * name starts with _.
 */

/** The three columns: contents, the page, "on this page"; two below 1180px, one on a phone. */
export const GRID = "mx-auto grid max-w-[1240px] grid-cols-1 gap-5 px-4 pt-5 pb-24 sm:px-6 min-[861px]:grid-cols-[220px_minmax(0,1fr)] min-[861px]:gap-12 min-[861px]:pt-10 min-[1180px]:grid-cols-[236px_minmax(0,1fr)_200px]";
/** The article column. */
export const ARTICLE = "doc min-w-0 max-w-[780px]";

/** Pages in reading order: the folder's index first, then by `order`. */
export function ordered(pages, root) {
  const index = pages.filter((p) => p.url === root);
  const rest = pages.filter((p) => p.url !== root).sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99));
  return [...index, ...rest];
}

export function sidebar(pages, url, html, { numbered = false, root, rootTitle }) {
  const list = ordered(pages, root);
  const sections = [];
  for (const p of list) {
    const name = p.url === root ? "" : p.section ?? "";
    let s = sections.find((x) => x.name === name);
    if (!s) sections.push((s = { name, pages: [] }));
    s.pages.push(p);
  }
  let n = 0;
  return html`<nav aria-label="Contents" class="toc-side self-start rounded-xl border border-border bg-card px-3.5 py-1 text-sm min-[861px]:sticky min-[861px]:top-21 min-[861px]:max-h-[calc(100vh-104px)] min-[861px]:overflow-y-auto min-[861px]:border-0 min-[861px]:bg-transparent min-[861px]:p-0">
    <details class="side-fold"><summary class="cursor-pointer py-2.5 font-semibold">Contents</summary>
    ${sections.map((s) => html`<div class="mb-4">
      ${s.name ? html`<p class="mb-1.5 px-2.5 text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">${s.name}</p>` : ""}
      <ol class="m-0 flex list-none flex-col gap-1 p-0">${s.pages.map((p) => {
        const num = numbered && p.url !== root ? `${++n}.` : "";
        return html`<li><a href="${p.url}" class="flex gap-2 rounded-md px-2.5 py-1 leading-snug text-muted-foreground no-underline hover:bg-muted hover:text-foreground aria-[current=page]:bg-[color-mix(in_oklab,var(--amber)_18%,transparent)] aria-[current=page]:font-semibold aria-[current=page]:text-foreground" ${p.url === url ? html`aria-current="page"` : ""}>${num ? html`<span class="min-w-[22px] font-[family-name:var(--mono)] text-[12.5px] text-muted-foreground">${num}</span>` : ""}${p.url === root ? rootTitle ?? p.title : p.title}</a></li>`;
      })}</ol>
    </div>`)}
    </details>
  </nav>`;
}

export function onThisPage(content, html) {
  const source = typeof content === "string" ? content : String(content?.__raw ?? content?.html ?? content ?? "");
  const heads = [...source.matchAll(/<h([23])[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)]
    .map(([, level, id, inner]) => ({ level, id, text: inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim() }))
    .filter((h) => h.text);
  if (heads.length < 2) return html`<span></span>`;
  return html`<aside aria-label="On this page" class="toc sticky top-21 hidden self-start text-[13.5px] min-[1180px]:block">
    <p class="mb-2 text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">On this page</p>
    <ul class="m-0 list-none p-0">${heads.map((h) => html`<li><a href="${"#" + h.id}" data-toc="${h.id}" class="${`block border-l-2 border-border py-[3px] leading-snug text-muted-foreground no-underline hover:text-foreground aria-[current]:border-[var(--amber)] aria-[current]:text-foreground ${h.level === "3" ? "pl-[22px] text-[13px]" : "pl-2.5"}`}">${h.text}</a></li>`)}</ul>
  </aside>`;
}

export function pager(pages, url, html, root) {
  const list = ordered(pages, root);
  const at = list.findIndex((p) => p.url === url);
  const before = at > 0 ? list[at - 1] : null;
  const next = at >= 0 ? list[at + 1] : null;
  if (!before && !next) return "";
  const card = "grid gap-0.5 rounded-xl border border-border bg-card px-4.5 py-3.5 text-foreground no-underline hover:border-[var(--amber)]";
  return html`<nav aria-label="Previous and next" class="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2">
    ${before ? html`<a href="${before.url}" class="${card}"><small class="text-xs text-muted-foreground">Previous</small><span>${before.title}</span></a>` : html`<span></span>`}
    ${next ? html`<a href="${next.url}" class="${card + " sm:text-right"}"><small class="text-xs text-muted-foreground">Next</small><span>${next.title}</span></a>` : html`<span></span>`}
  </nav>`;
}

/** The trail above a page's title, with an optional badge (the spec's stage). */
export function crumbs(html, href, label, badge) {
  return html`<p class="mb-4 flex items-center gap-2.5 text-[13.5px] text-muted-foreground"><a href="${href}" class="text-muted-foreground no-underline">${label}</a>${badge ? html`<span class="rounded-full bg-[color-mix(in_oklab,var(--amber)_22%,transparent)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--brand)]">${badge}</span>` : ""}</p>`;
}
