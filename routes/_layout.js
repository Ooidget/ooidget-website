/**
 * The document every page is wrapped in: header, page, footer. The site is a Sluurp app (Markdown and .tsx routes
 * rendered on the server); it needs no client framework, so the little it does in the browser (theme, copy buttons,
 * the section being read) is the script below.
 */

const SITE = "https://ooidget.org";

export function render(state, html) {
  const title = state.data?.title && state.data.title !== "Ooidget" ?`${state.data.title} · Ooidget` : "Ooidget — interactive UI as data, on every platform";
  const description = state.data?.description ?? "An open specification for interactive user interface components and applications, written once as data and rendered alike on desktop, web, mobile and wearables.";
  const on = (prefix) => state.url === prefix || String(state.url ?? "").startsWith(`${prefix}/`);
  return html`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Ooidget">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${SITE + (state.url ?? "/")}">
<meta name="theme-color" content="#f6f1e7">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="/_/tw.css">
<link rel="stylesheet" href="/_/theme.css">
<link rel="stylesheet" href="/site.css">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<script>
  // Light or dark as the reader chose (the header's button), else as the system says; set before the first paint.
  try { const t = localStorage.getItem("ooidget.theme"); if (t) document.documentElement.dataset.theme = t; } catch {}
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.(".theme-toggle")) return;
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("ooidget.theme", root.dataset.theme); } catch {}
  });
  // "On this page": the section being read is marked as the page scrolls.
  const markToc = () => {
    const links = [...document.querySelectorAll(".toc a[data-toc]")];
    let on = null;
    for (const a of links) {
      const t = document.getElementById(a.dataset.toc);
      if (t && (!on || t.getBoundingClientRect().top < 140)) on = a;
    }
    for (const a of links) a.toggleAttribute("aria-current", a === on);
  };
  document.addEventListener("scroll", markToc, { passive: true, capture: true });
  // A copy button on every code block, and a link (§) on every heading with an id.
  const COPY = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
  const DONE = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  const decorate = () => {
    // The contents sidebar is always open beside the page, and folded above it on a phone.
    for (const d of document.querySelectorAll(".side-fold:not([data-set])")) {
      d.setAttribute("data-set", "");
      d.open = matchMedia("(min-width: 861px)").matches;
    }
    for (const pre of document.querySelectorAll(".doc pre:not([data-copy])")) {
      pre.setAttribute("data-copy", "");
      const b = document.createElement("button");
      b.type = "button"; b.className = "code-copy"; b.setAttribute("aria-label", "Copy code"); b.innerHTML = COPY;
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(pre.innerText.trimEnd()); } catch { return; }
        b.innerHTML = DONE; setTimeout(() => (b.innerHTML = COPY), 1500);
      };
      // The block scrolls inside a frame 20 lines tall, both ways; the copy button stays in the frame's corner.
      const box = document.createElement("div"); box.className = "code-box";
      const scroll = document.createElement("div"); scroll.className = "code-scroll";
      pre.replaceWith(box); scroll.append(pre); box.append(scroll, b);
      // Line numbers sit in a gutter beside the code, not in it: the gutter stays put while a long line scrolls
      // sideways, scrolls down with the code, and copying the code leaves the numbers out.
      const lines = pre.textContent.replace(/\\n$/, "").split("\\n").length;
      if (lines > 2) {
        const g = document.createElement("div");
        g.className = "code-lines"; g.setAttribute("aria-hidden", "true");
        g.textContent = Array.from({ length: lines }, (_, i) => i + 1).join("\\n");
        box.classList.add("numbered"); scroll.prepend(g);
      }
    }
    for (const h of document.querySelectorAll(".doc :is(h2,h3,h4)[id]:not([data-anchor])")) {
      h.setAttribute("data-anchor", "");
      const a = document.createElement("a");
      a.href = "#" + h.id; a.className = "anchor"; a.setAttribute("aria-label", "Link to this section"); a.textContent = "§";
      h.append(a);
    }
    markToc();
  };
  document.addEventListener("DOMContentLoaded", decorate);
  new MutationObserver(decorate).observe(document.documentElement, { childList: true, subtree: true });
</script>
</head>
<body sluurp-nav class="bg-background text-foreground text-base leading-relaxed">
  <a href="#main" class="fixed left-3 -top-12 z-50 rounded-md bg-primary px-3.5 py-2 text-primary-foreground no-underline focus:top-3">Skip to content</a>
  <header class="sticky top-0 z-10 border-b border-border bg-background/85 backdrop-blur">
    <div class="mx-auto flex h-15 max-w-[1240px] items-center gap-3 px-4 sm:gap-7 sm:px-6">
      <a href="/" class="font-display flex shrink-0 items-center gap-2 text-[20px] sm:gap-2.5 sm:text-[22px] font-semibold tracking-tight text-foreground no-underline"><img src="/assets/ooidget.svg" alt="" width="28" height="28">Ooidget</a>
      <nav aria-label="Site" class="top-nav ml-auto flex min-w-0 items-center gap-3.5 text-sm sm:gap-6 [&_a]:text-muted-foreground [&_a]:no-underline [&_a:hover]:text-foreground">
        <a href="/spec" ${on("/spec") ? html`aria-current="page"` : ""}><span class="sm:hidden">Spec</span><span class="hidden sm:inline">Specification</span></a>
        <a href="/docs" ${on("/docs") ? html`aria-current="page"` : ""}>Docs</a>
        <a href="/examples" ${on("/examples") ? html`aria-current="page"` : ""}>Examples</a>
        <a href="/licensing" class="hidden sm:inline" ${on("/licensing") ? html`aria-current="page"` : ""}>Licensing</a>
        <a href="https://github.com/Ooidget" class="hidden sm:inline">GitHub</a>
        <button type="button" class="theme-toggle grid size-9 place-items-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground" aria-label="Switch between light and dark">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
        </button>
      </nav>
    </div>
  </header>
  <main id="main" tabindex="-1" class="outline-none">${state.content}</main>
  <footer class="border-t border-border pt-8 pb-12 text-sm text-muted-foreground">
    <div class="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-4 px-4 sm:px-6 [&_a]:text-muted-foreground">
      <span class="inline-flex items-center gap-2"><img src="/assets/ooidget-mono.svg" alt="" width="18" height="18"> Ooidget is a project of Ooidget Contributors.</span>
      <span><a href="/spec">Specification</a> · <a href="/docs">Docs</a> · <a href="/examples">Examples</a> · <a href="/licensing">Licensing</a> · <a href="/llms.txt">llms.txt</a></span>
    </div>
  </footer>
</body>
</html>`;
}
