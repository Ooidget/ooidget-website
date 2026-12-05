# ooidget.org

The Ooidget website: the specification, the developer docs and the licensing page. It is a Sluurp app: Markdown and
layout routes rendered on the server, no client framework.

```
routes/_layout.js        the page shell: header, footer, theme, copy buttons, "on this page" marking
routes/_docs.js          contents sidebar, "on this page" and previous / next, shared by spec and docs
routes/spec/             the specification: one Markdown file per section (frontmatter: title, section, order)
routes/spec/_layout.js   the spec's status block; SPEC holds its version, stage and date
routes/docs/             developer documentation
site.css                 the site's styles; colours are tokens, dark mode redefines them
```

Run it with Sluurp's dev server, from a Sluurp checkout:

```bash
node scripts/dev-server.mjs 8097 --public ../../ooidget-all/website
```

A new spec section is a new file in `routes/spec/`; the sidebar, numbering and pager follow its frontmatter.

## Licence

MIT (`LICENSE`), copyright (c) 2026 Ooidget Contributors. Third-party material keeps its own licence: `THIRD-PARTY.md`, `REUSE.toml`, `LICENSES/`. The chess example ships Stockfish (GPL-3.0); the Ooidget logo is not licensed for reuse.
