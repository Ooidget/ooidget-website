/** Around every page of the developer documentation: contents, the page, "On this page", previous / next. */

import { GRID, ARTICLE, sidebar, onThisPage, pager, crumbs } from "../_docs.js";

export function render(state, html) {
  const pages = state.pages ?? [];
  return html`<div class="${GRID}">
    ${sidebar(pages, state.url, html, { root: "/docs", rootTitle: "Overview" })}
    <article class="${ARTICLE}">
      ${crumbs(html, "/docs", "Docs")}
      ${state.content}
      ${pager(pages, state.url, html, "/docs")}
    </article>
    ${onThisPage(state.content, html)}
  </div>
  <script type="module" src="/assets/live.js"></script>`;
}
