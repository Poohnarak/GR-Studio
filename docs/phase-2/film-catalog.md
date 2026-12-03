# Phase 2 — Film Catalog

## Current implementation

- Local-first catalog stored in the current browser (`localStorage`). No account or upload endpoint is used.
- Import one record or an array of records as JSON.
- Validate required fields and basic types against the project film-look schema contract.
- Search by name, ID, description, and license; filter by provenance; save favorites.
- Inspect source, license, attribution, files, and camera compatibility for each record.
- Export the current browser catalog as JSON.
- Duplicate IDs are rejected; invalid batches are not partially imported.

## Important boundary

A catalog record is metadata only. It is not a compiled GRF effect, LUT, camera recipe, or a claim of camera compatibility. Do not add third-party looks or effect assets until the exact source, license, attribution, and redistribution terms have been reviewed. Do not bundle official camera firmware.

## Record template

Replace every placeholder with accurate information before importing. The URL must point to the actual source and the license must match the source's terms.

```json
{
  "id": "my-film-look",
  "name": "My Film Look",
  "version": "1.0.0",
  "description": "Describe the look and its intended use.",
  "license": "SPDX-License-Identifier",
  "source": {
    "type": "original",
    "url": "https://your-real-source.example/",
    "author": "Your name or the actual author"
  },
  "files": [],
  "cameraCompatibility": [],
  "attribution": "Required attribution, if any.",
  "modifications": "Describe modifications, if any."
}
```

## Next engine milestone

The `grkit-wasm` API surface has been inspected. The Mac development host currently has no Rust toolchain, so this milestone does not claim that browser WASM execution is active. The next integration step is a reproducible Rust + `wasm32-unknown-unknown` build in CI using the exact `wasm-bindgen` version pinned by the upstream workspace, followed by an adapter around the public `import_lut_js`, `native_looks_js`, `effect_preview_js`, and recipe APIs.
