/**
 * Around every page of the specification: the status block under the introduction's title (version, date, editors,
 * repository, licence), a numbered contents sidebar built from the pages beside this file (each one's `section` and
 * `order` frontmatter), the page, "On this page" from its headings, and previous / next. A new section is a new file.
 */

import { GRID, ARTICLE, sidebar, onThisPage, pager, crumbs } from "../_docs.js";

/** The specification's identity: change here when a version is published. */
export const SPEC = {
  name: "Ooidget Component Format",
  version: "0.1",
  stage: "Editor's Draft",
  date: "7 November 2026",
  editors: ["Ooidget Contributors"],
  repository: "https://github.com/Ooidget/ooidget-spec",
};

export function render(state, html) {
  const pages = state.pages ?? [];
  // Under the title, as W3C and WHATWG documents carry it: what this version is, and where it lives.
  const row = "grid grid-cols-1 gap-0.5 border-t border-border px-4 py-2.5 first:border-t-0 sm:grid-cols-[150px_1fr] sm:gap-4";
  const status = `<dl class="status mb-7 grid rounded-xl border border-border bg-card text-[14.5px]">
    <div class="${row}"><dt class="text-muted-foreground">This version</dt><dd class="m-0">${SPEC.version}, ${SPEC.stage}, ${SPEC.date}</dd></div>
    <div class="${row}"><dt class="text-muted-foreground">Latest published</dt><dd class="m-0">none yet</dd></div>
    <div class="${row}"><dt class="text-muted-foreground">Editors</dt><dd class="m-0">${SPEC.editors.join(", ")}</dd></div>
    <div class="${row}"><dt class="text-muted-foreground">Repository</dt><dd class="m-0"><a href="${SPEC.repository}">${SPEC.repository.replace("https://", "")}</a></dd></div>
    <div class="${row}"><dt class="text-muted-foreground">License</dt><dd class="m-0">MIT (specification text and conformance tests)</dd></div>
  </dl>`;
  const source = typeof state.content === "string" ? state.content : String(state.content?.__raw ?? state.content?.html ?? state.content ?? "");
  const content = state.url === "/spec" ? html.raw(source.replace("</h1>", `</h1>${status}`)) : state.content;
  return html`<div class="${GRID}">
    ${sidebar(pages, state.url, html, { numbered: true, root: "/spec", rootTitle: "Introduction" })}
    <article class="${ARTICLE}">
      ${crumbs(html, "/spec", `${SPEC.name} ${SPEC.version}`, SPEC.stage)}
      ${content}
      ${pager(pages, state.url, html, "/spec")}
    </article>
    ${onThisPage(state.content, html)}
  </div>`;
}
