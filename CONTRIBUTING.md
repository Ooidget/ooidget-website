# Contributing

Thanks for contributing. Because this repository hosts the normative specification text, edits under `routes/spec/`
change the Ooidget format itself—explain the rationale in your pull request and add an entry to `routes/spec/changes.md`.

## Setup

See `README.md`: install Bun for packages, the `sluurp` binary to serve the site, and Node.js 22+ for running tests.
Check out `ooidget-core` next to this repository (or set `OOIDGET_CORE_DIR`) so the C API documentation check can run.

## Before sending a pull request

```bash
node --test tools/*.test.mjs
ruff check tools && ruff format --check tools
npx prettier --check tools/demo-assets.mjs tools/c_names.test.mjs
lizard -l javascript -l python -C 15 -L 150 -i 11 -x './demo/*' -x '*/stockfish/*' -x './node_modules/*' -w .
```

- **Formatting.** JavaScript uses Prettier (`.prettierrc`: no semicolons, single quotes, 120 columns) and Python uses
  ruff (`ruff.toml`, 120 columns). Legacy files keep their existing style unless you are rewriting most of the file.
- **Complexity.** Functions must stay at or below cyclomatic complexity 15 and 150 lines. Eleven legacy functions are
  grandfathered into the baseline (`-i 11`); never increase this count, and lower it whenever you refactor one of them:
  `tools/props.js` (`onCommand`, `command`), `tools/debug.js` (one anonymous function),
  `examples/library/controls/zones.js` (one anonymous function), and `examples/chess/host/game.js` (`showClock`,
  `sprites`, `areaPath`, `showMarks`, `apply`, one anonymous function, and `start`). Generated copies under `demo/`
  repeat these plus four older functions copied from `ooidget-web` (`schemaErrors`, `mount`, etc., already fixed
  upstream); minified Stockfish is excluded.
- **API accuracy.** Only reference `oo_*` C functions declared in `ooidget-core/include/ooidget.h`; `tools/c_names.test.mjs`
  enforces this.
- **Generated files.** Edit `examples/` or `tools/` and regenerate with `node tools/examples.mjs` (requires sibling
  checkouts of `ooidget-web` and `ooidget-spec`). Do not edit `demo/` by hand or commit duplicate copies of large
  assets.
- **Licenses.** Record any new third-party files in `THIRD-PARTY.md` and `REUSE.toml`, and place their license text in
  `LICENSES/`.
- The Ooidget logo is not licensed for reuse; do not copy it into other projects.

## Commits and pull requests

Keep commits small with messages that explain why the change was made. Limit each pull request to one logical change
and note how you verified it. Be respectful and assume good faith—this project follows the spirit of the
[Contributor Covenant](https://www.contributor-covenant.org).

By contributing, you agree that your contributions are licensed under the MIT license (`LICENSE`).
