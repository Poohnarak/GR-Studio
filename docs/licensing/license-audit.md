# Phase 1 license audit

**Audit date:** 2026-12-03  
**Upstream:** ahonn/GRKit, version 1.7.2  
**Status:** Initial source inventory; not legal advice.

## Files inspected

- `Cargo.toml`
- `README.md`
- `LICENSE`
- `LICENSE-MIT`
- `effects/NOTICE.md`
- `resources/LICENSES.md`
- `crates/grkit-core/GR3_FILM_MODS_LICENSE.txt`
- `crates/grkit-core/assets/RobotoCondensed-LICENSE.txt`
- `crates/grkit-core/assets/IBMPlexSansCondensed-LICENSE.txt`
- `app/assets/D-DIN-LICENSE.txt`
- `effects/sources/*_LICENSE.txt`

## Findings

1. The Cargo workspace declares `AGPL-3.0-only` and version `1.7.2`.
2. The README states current code is AGPL-3.0-only and GRKit 1.7.1 and earlier were MIT.
3. A root `LICENSE-MIT` exists and must remain for covered legacy portions.
4. Effect data has its own source-specific terms. The inventory is summarized in `/THIRD_PARTY_LICENSES.md`.
5. The effects notice includes a statement that project code is MIT, which conflicts with the root license and README. This is recorded as an upstream documentation inconsistency, not resolved by modifying upstream text.
6. Firmware-identification bytes embedded in upstream package files are identified by upstream as official Ricoh firmware material, not GRKit-licensed code. GR Studio must not redistribute official firmware blobs.
7. GRKit name, logo, and app icon are not licensed for reuse as GR Studio branding according to the upstream README.

## Release gates

- Keep the upstream license files and copyright notices.
- Review file-level licenses before changing or redistributing an asset.
- Generate a complete license/attribution bundle for every distributable package.
- Run license checks in CI and fail on unregistered catalog assets.
- Keep GR Studio's original code and assets clearly distinguishable from upstream files.
