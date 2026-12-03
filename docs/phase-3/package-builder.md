# Phase 3 — Camera package builder

## Implemented

- Camera package profiles for GR III, GR IIIx, GR IV, and GR IV Monochrome.
- Uses the official GRKit 1.7.2 runtime build manifests and all runtime files for each supported firmware target.
- Fetches the official installation guide and selected GRM modules from the public GRKit release data.
- Includes compatible locally compiled `.GRF` effects and the selected camera-family recipe library.
- The Rust `grkit-wasm` `Package` builder validates runtime file sizes and SHA-256 hashes against each build manifest and validates module/effect formats before assembling a ZIP.
- Downloads the generated ZIP; it does not write to a camera or SD card directly.

## Upstream data source

The current package builder fetches public release data from `https://grkit.app/v/1.7.2/`. This keeps official GRKit runtime and module binaries out of the GR Studio Git repository and avoids republishing them without a separate asset audit. The release data is controlled by upstream and may change or become unavailable; a future release process should mirror only assets whose license and provenance are verified.

## Safety and compatibility

- The builder includes every runtime target supported by the selected camera profile, in release order.
- The core builder verifies every runtime file against the manifest before packaging.
- GR IV Monochrome omits the color Film Look module and color effects.
- User LUT imports and firmware-derived effects are included only from the local browser library.
- Back up the SD card and follow the included installation guide. No direct write, firmware patching, or fastboot workflow is exposed by this phase.
