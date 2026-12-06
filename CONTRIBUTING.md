# Contributing

Thank you for helping. The site is the home of the specification text, so changes to `routes/spec/` are changes to the
format: say in the pull request why, and add a line to `routes/spec/changes.md`.

## Set up

See the README: Bun for packages, the `sluurp` binary to serve, Node.js for the tests. Check out `ooidget-core` beside this
repository (or set `OOIDGET_CORE_DIR`) so the documentation is checked against the C API.

## Before you send a change

```bash
node --test tools/*.test.mjs
ruff check tools && ruff format --check tools
npx prettier --check tools/demo-assets.mjs tools/c_names.test.mjs
lizard -l javascript -l python -C 15 -L 150 -i 11 -x './demo/*' -x '*/stockfish/*' -x './node_modules/*' -w .
```

- **Formatting.** JavaScript is formatted with Prettier (`.prettierrc`: no semicolons, single quotes, 120 columns), Python
  with ruff (`ruff.toml`: 120 columns). Older files keep their style; format a file when you change most of it.
- **Complexity.** At most 15 cyclomatic complexity and 150 lines per function. Eleven functions predate the rule and are
  the baseline (`-i 11`); never raise it, lower it when you split one:
  `tools/props.js` (`onCommand`, `command`), `tools/debug.js` (one anonymous function), `examples/library/controls/zones.js`
  (one anonymous function) and `examples/chess/host/game.js` (`showClock`, `sprites`, `areaPath`, `showMarks`, `apply`, one
  anonymous function, and `start`, long but simple). The generated copies under `demo/` repeat them and four more
  functions copied from the web runtime (`schemaErrors`, `mount` and others, fixed in ooidget-web); the minified Stockfish
  is not ours.
- **Documentation claims.** Name only C functions that exist in `include/ooidget.h` of ooidget-core; the test checks it.
- **Generated files.** Change `examples/` or `tools/`, then run `node tools/examples.mjs` (needs `ooidget-web` and
  `ooidget-spec` beside this repository); do not edit `demo/` by hand. Do not commit a second copy of a large asset.
- **Licences.** New third-party files go in `THIRD-PARTY.md` and `REUSE.toml` with their licence text in `LICENSES/`.
- The Ooidget logo is not licensed for reuse; do not add copies of it to other projects.

## Commits and pull requests

Small commits with a message that says why. One logical change per pull request; describe how you checked it. Be kind and
assume good faith: the project follows the spirit of the [Contributor Covenant](https://www.contributor-covenant.org).

By contributing you agree that your work is licensed under the MIT licence (`LICENSE`).
