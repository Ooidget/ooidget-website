# Changelog

All notable changes to this repository, in the format of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Changes
to the specification text itself are listed on the site, in `routes/spec/changes.md`.

## [Unreleased]

### Added
- `tools/c_names.test.mjs`: every `oo_*` function named in the documentation must exist in `ooidget.h` of ooidget-core.
- `tools/demo-assets.mjs`, `demo/SOURCE.json`, CONTRIBUTING, SECURITY, CI, formatter configuration.

### Changed
- `routes/spec/host.md`, `routes/docs/index.md`: the core is the reference only in the sense of the code the other runtimes reuse; the specification text is normative, as in ARCHITECTURE.md.
- The chess example's large assets are stored once, under `examples/chess`, and copied into `demo/` by `tools/demo-assets.mjs`;
  the duplicates in `demo/` and in `examples/chess/layers4k` are gone (about 100 MB less in the tree; history is unchanged).
- `package.json`: removed sixteen unused `@sluurp-plugins/*` packages; the Twist package is pinned to a commit.
- The documentation agrees about the reference implementation: the core for the processing model, the web runtime for the
  reference rendering; the specification and the conformance tests are the authority.

### Fixed
- `routes/spec/interface.md` named C functions that do not exist; it now lists `oo_widget_patch`, `oo_widget_method` and
  `oo_widget_get`.
- Links to the specification repository point at `ooidget-spec`.
- The README's run command.

### Removed
- `deploy.sh` and `deploy/ooidget-website.service`, which described one private server; any server that runs `sluurp serve
  --public .` (or serves `sluurp static` output) will do.
- The claim that a JSON Schema for documents is published; there is none.

## [0.1.0]

The site as first published: specification 0.1 (Editor's Draft), developer documentation, examples and licensing page.
