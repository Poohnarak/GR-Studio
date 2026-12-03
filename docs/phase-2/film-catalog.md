# Phase 2 — Film Catalog and local engine imports

## Public catalog

The public catalog is metadata-first. Each entry must include its provenance, exact source, author, version, and SPDX license. A public asset is hosted only after its redistribution terms and attribution requirements are verified. GR Studio does not mirror all upstream GRKit or GRKU film assets by default.

## Private user library

- Film Look metadata imported by the user is stored in browser `localStorage` for now.
- Compiled `.GRF` effect files, RAW preview tables, icon data, and optional tone curves are stored in browser IndexedDB.
- User-supplied `.cube`, HALD PNG/TIFF, and Lightroom `.xmp` files are processed in a Web Worker using the real GRKit WASM engine. Users can optionally keep the original LUT in IndexedDB (up to 64 MB) for later export; it is never uploaded.
- Native-look extraction accepts a user-selected firmware archive/file, processes it locally, and stores only the extracted effect data in IndexedDB. The original firmware file is not retained.
- The browser library is device/browser-local. It does not sync between devices. Exported `.GRF` files can be saved by the user.

## Camera profiles

The six bundled `base_gamma` profiles are extracted from the public GRKit 1.7.2 effect catalogs and retain the upstream source URL and version. These are technical camera profiles, not film-look LUT assets. Refresh them with `node scripts/sync-camera-profiles.mjs`; do not remove attribution.

## Licensing boundary

Imported LUTs and firmware-derived effects are marked user-supplied and rights-unverified. They are not uploaded or included in public catalog releases. A user must independently verify permission before sharing or redistributing a derived effect. Official firmware binaries are never bundled or hosted by GR Studio.

## Engine build

`scripts/build-wasm.sh` builds `grkit-wasm` for `wasm32-unknown-unknown` using the Rust toolchain pinned by `rust-toolchain.toml` and `wasm-bindgen` 0.2.128, exactly matching the upstream workspace. Generated WASM bindings are build artifacts and are not committed.
