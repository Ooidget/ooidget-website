# Changelog

All notable changes to this repository are documented here following the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format. Changes to the specification itself are tracked in
`routes/spec/changes.md`.

## [Unreleased]

### Added
- `tools/c_names.test.mjs` to verify that every `oo_*` function named in the documentation exists in `ooidget-core/include/ooidget.h`.
- `tools/demo-assets.mjs`, `demo/SOURCE.json`, `CONTRIBUTING.md`, `SECURITY.md`, CI workflows, and formatter configs.

### Changed
- Clarified in `routes/spec/host.md` and `routes/docs/index.md` that `ooidget-core` is a practical reference
  implementation for the processing model and `ooidget-web` is the reference renderer, while the specification text and
  conformance suite remain normative (matching `ARCHITECTURE.md`).
- Deduplicated large chess assets so they live once under `examples/chess` and are copied into `demo/` by
  `tools/demo-assets.mjs`, removing ~100 MB of duplicate files from the working tree (git history unchanged).
- Removed 16 unused `@sluurp-plugins/*` dependencies from `package.json` and pinned `@sluurp/twist` to a commit.

### Fixed
- Replaced non-existent C function names in `routes/spec/interface.md` with `oo_widget_patch`, `oo_widget_method`, and
  `oo_widget_get`.
- Updated specification repository links to point to `ooidget-spec`.
- Corrected the local run command in `README.md`.

### Removed
- Removed private server deployment files (`deploy.sh`, `deploy/ooidget-website.service`); the site can be hosted with
  `sluurp serve --public .` or any static host serving `sluurp static` output.
- Removed outdated claims of a published JSON Schema for Ooidget documents.

## [0.1.0]

Initial site launch: Editor's Draft 0.1 of the specification, developer documentation, live examples, and licensing page.
