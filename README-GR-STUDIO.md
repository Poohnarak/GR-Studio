# GR Studio

GR Studio is a free and open-source project built as a GRKit-based fork. It is designed to grow into a camera workflow studio with film-look management, recipe editing, preview, and SD-card package preparation.

## Current status

### Phase 1 — Foundation

- [x] Inspect GRKit 1.7.2 and preserve upstream source/license notices
- [x] Create the independent React + TypeScript + Vite application in `studio/`
- [x] Publish GitHub repository and connect Netlify production deploys
- [x] Add CI, dependency audit, typecheck, unit tests, and production build

### Phase 2 — Real engine and local library

- [x] Compile the real `grkit-wasm` crate for the browser using the pinned Rust toolchain and wasm-bindgen version
- [x] Import `.cube`, HALD PNG/TIFF, and Lightroom `.xmp` files into actual `.GRF` effects
- [x] Extract supported native looks from user-supplied firmware files locally
- [x] Store compiled effects in IndexedDB and export `.GRF` files
- [x] Edit camera recipes and validate/encode/decode `RECIPES.BIN` with GRKit
- [x] Add camera-profile provenance and license boundaries

### Phase 3 — Camera package builder

- [x] Support GR III, GR IIIx, GR IV, and GR IV Monochrome package profiles
- [x] Fetch official runtime manifests, runtime files, installation guides, and GRM modules
- [x] Assemble camera ZIP packages with GRKit's manifest/hash verification
- [x] Include compatible local effects and recipe libraries
- [ ] Verify on physical cameras and supported firmware versions

### Remaining phases

- [ ] Phase 4: full photo preview pipeline, SD-card file-system workflow, compatibility/recovery checks
- [ ] Phase 5: public community catalog, moderation/provenance workflow, and optional cross-device sync

## Development

```sh
cd studio
npm ci
npm run dev
npm test
npm run typecheck
npm run build
```

The upstream GRKit web app remains under `web/`. GR Studio's independent interface is under `studio/`; generated WebAssembly bindings are built locally and not committed.

## Where film looks are stored

- Public metadata and license records: `catalog/film-looks/` (GitHub, after review).
- Public, redistributable LUT/effect assets: a future object-storage bucket or versioned release assets, only after license approval.
- Personal imported LUTs and compiled effects: browser IndexedDB on the user's device.
- Personal recipe and catalog metadata: browser localStorage.
- User-supplied original LUT/firmware files are not uploaded to GR Studio servers.

## Licensing

The current GRKit workspace is AGPL-3.0-only. Some legacy portions and third-party assets retain separate licenses. Read [UPSTREAM.md](UPSTREAM.md), [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md), and [the license audit](docs/licensing/license-audit.md) before adding assets or distributing builds.

The package builder currently fetches the public GRKit 1.7.2 runtime/module release data from `grkit.app`; it does not mirror those binary files into this repository. See [Phase 3 package builder notes](docs/phase-3/package-builder.md).

For a manual end-to-end package smoke test (requires network access to the public GRKit 1.7.2 release), run `npm run wasm` from `studio/`, then `node scripts/smoke-package.mjs` from the repository root. It compiles a synthetic identity LUT, packages it with a recipe library, and verifies the GR IV ZIP contents using GRKit.
