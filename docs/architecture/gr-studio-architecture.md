# GR Studio architecture

## Product goals

GR Studio is a free and open-source companion for supported RICOH GR cameras. It extends GRKit without importing GRKU proprietary code or assets. Camera-side changes are opt-in and must remain compatible with the tested camera/firmware matrix.

## Repository boundaries

- Upstream GRKit directories (`crates/`, `runtime/`, `modules/`, `effects/`, `resources/`, `web/`) remain intact unless a documented patch is necessary.
- `studio/` is the independent React + TypeScript + Vite application.
- `catalog/` stores only original or license-cleared metadata and assets.
- `docs/` records architecture, compatibility, safety, and licensing decisions.
- Generated camera packages and build outputs are not committed.

## Web application

- Static-first; no account or server required for core workflows.
- Film-look metadata and favorites are stored locally in the browser. Import/export uses JSON.
- Compiled effects, previews, icons, and tone curves are stored in IndexedDB. Personal recipe libraries are stored locally and encoded by GRKit WASM.
- The real GRKit WebAssembly engine imports LUTs, extracts supported native looks from user-supplied firmware files, validates recipes, and assembles camera ZIP packages.
- The package builder fetches public GRKit 1.7.2 runtime manifests, runtime files, guides, and GRM modules from grkit.app; GRKit verifies the runtime file hashes before building.
- The UI must not present simulated results as engine output.
- ZIP download is implemented; direct SD-card writing and camera USB support are not yet implemented.
- Do not claim camera USB direct-write support without device verification.

## Core modules

1. Film catalog and metadata validation (Phase 2).
2. LUT import, parsing, and fitting using the GRKit engine.
3. Preview pipeline, with a clear notice that browser preview may differ from in-camera output.
4. Recipe editor and export.
5. SD-card package builder and compatibility validation.
6. Optional image effects only when camera runtime support is proven; otherwise label them as browser-only preview/export.

## Camera safety

- Do not include fastboot or firmware-patching workflows in the default path.
- Never bundle official Ricoh firmware.
- Require a verified backup and explicit confirmation before SD-card writes.
- Validate model, firmware, package manifest, and required free space before writing.
- Provide a recovery guide and clearly label untested combinations as unsupported.
- Maintain a tested compatibility matrix; never infer support from a neighboring firmware version.

## Deployment

Netlify hosts the static `studio/` web app from GitHub. No secrets are required for the static build. The upstream GRKit website remains separate.

## Phase sequence

- Phase 1: upstream inspection, license inventory, repository foundation, deployment.
- Phase 2: local-first film catalog, metadata validation, and CI tests.
- Phase 3: connect GRKit WebAssembly/core APIs and implement LUT/native-look workflows.
- Phase 4: recipes, SD package generation, compatibility, and recovery UX.
- Phase 5: original effect modules, community contribution process, and release audits.
