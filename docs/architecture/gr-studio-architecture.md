# GR Studio architecture (Phase 1)

## Product goals

GR Studio is a free, open-source companion for supported RICOH GR cameras. It will extend GRKit without importing GRKU proprietary code or assets. Camera-side changes are opt-in and must remain compatible with the tested camera/firmware matrix.

## Repository boundaries

- Upstream GRKit directories (`crates/`, `runtime/`, `modules/`, `effects/`, `resources/`, `web/`) remain intact unless a documented patch is necessary.
- `studio/` is the independent GR Studio web application.
- `catalog/` stores only original or license-cleared metadata and assets.
- `docs/` records architecture, compatibility, safety, and licensing decisions.
- `packages/` will contain build outputs only; generated camera packages are not committed.

## Web application

- React + TypeScript + Vite.
- Static-first application; no account or server required for core workflows.
- Browser storage for local favorites, imported user LUTs, and preferences.
- WebAssembly/Rust integration is added through explicit adapters after the upstream build interface is verified.
- SD-card writing is progressive enhancement for supported browsers and devices; ZIP download remains the fallback.
- Do not claim camera USB direct-write support without device verification.

## Core modules (planned)

1. Film catalog and metadata validation.
2. LUT import, parsing, and fitting using the GRKit engine where license and API allow.
3. Preview pipeline, with a clear notice that browser preview may differ from in-camera output.
4. Recipe editor and export.
5. SD-card package builder and compatibility validation.
6. Optional image effects (grain, halation, diffusion, light leak) only when camera runtime support is proven; otherwise provide browser-only preview/export and label it accurately.

## Camera safety

- Do not include fastboot or firmware-patching workflows in the default path.
- Never bundle official Ricoh firmware.
- Require a verified backup and explicit confirmation before SD-card writes.
- Validate model, firmware, package manifest, and required free space before writing.
- Provide a recovery guide and clearly label untested combinations as unsupported.
- Maintain a tested compatibility matrix; never infer support from a neighboring firmware version.

## Deployment

Netlify hosts the static `studio/` web app from the GitHub repository. No secrets are required for the static build. The upstream GRKit website remains separate until a later decision to integrate it.

## Phase sequence

- Phase 1: upstream inspection, license inventory, repo structure, deployable web shell.
- Phase 2: catalog schema, app shell, tests, and build pipeline.
- Phase 3: connect GRKit WASM/core APIs and implement film-look workflows.
- Phase 4: recipes, SD package generation, compatibility and recovery UX.
- Phase 5: original effect modules, community contribution process, release audits.
