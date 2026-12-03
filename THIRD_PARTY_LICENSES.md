# Third-party notices and license register

This register is a Phase 1 inventory, not a legal opinion. The license attached to each file or dataset must be verified before redistribution. Do not infer that the root license overrides a separately licensed asset.

## GRKit upstream code

| Component | Source / location | License recorded upstream | GR Studio handling |
|---|---|---|---|
| GRKit 1.7.2 workspace code | Root `LICENSE`, `Cargo.toml`, `README.md` | AGPL-3.0-only | Preserve notices; modified network-served versions must meet AGPL source-offer obligations |
| Earlier GRKit contributions | Root `LICENSE-MIT` and upstream history | MIT for code released under MIT in GRKit 1.7.1 and earlier | Preserve MIT notice for covered portions; do not relabel as AGPL |
| GR3 film-mod fitting code | `crates/grkit-core/GR3_FILM_MODS_LICENSE.txt` | MIT | Preserve its notice |
| Roboto Condensed | `crates/grkit-core/assets/RobotoCondensed-LICENSE.txt` | SIL OFL 1.1 | Preserve font license and reserved-name conditions |
| IBM Plex Sans Condensed | `crates/grkit-core/assets/IBMPlexSansCondensed-LICENSE.txt` | SIL OFL 1.1 | Preserve font license |
| D-DIN assets | `app/assets/D-DIN-LICENSE.txt` | SIL OFL 1.1 | Preserve font license |
| Other fonts and documentation assets | `resources/LICENSES.md` | OFL 1.1, DejaVu Fonts License, CC BY 2.0 as identified there | Preserve attribution and license with redistributed assets |

## Film-look effect data in upstream

The current upstream `effects/NOTICE.md` and `resources/LICENSES.md` identify these groups:

| Effect source | Effects identified upstream | License |
|---|---|---|
| spektrafilm 0.3.4 | Portra 400, Gold 200, Ektar 100, Pro 400H, Superia 400, Vision3 250D/500T, Portra 800 +2, Kodachrome 64, Velvia 100, Ektachrome E100, Fujicolor C200, UltraMax 400, Provia 100F | CC BY-SA 4.0 |
| Spectral Film LUT | Tri-X 400, Tri-X 400 Red, Aerocolor IV, Eterna 500T, Instax, Double-X 5222 | MIT |
| t3mujinpack | HP5 Plus 400 | MIT |
| Film LUTs Collection (G'MIC) | Neopan Acros, T-Max 400, Delta 100, XP2 Super, Astia 100F, Precisa 100, Portra 160 VC, Fuji 160C, Vista 200 | MIT |

For details and required notices, see the source files under `effects/sources/`, `effects/NOTICE.md`, and `resources/LICENSES.md`. Do not assume these licenses apply to any new or independently sourced LUTs.

## Important audit discrepancy

At the inspected upstream commit, `Cargo.toml` and `README.md` say the current GRKit code is AGPL-3.0-only, while `effects/NOTICE.md` contains a sentence describing the project code as MIT. The latter conflicts with the root license and README. GR Studio preserves all upstream notices unchanged and treats the root workspace code as AGPL-3.0-only pending clarification from upstream maintainers. This discrepancy must not be silently edited or used to relicense files.

## GRKU exclusion

GRKU is not an upstream source for this repository. Its code, proprietary UI, bundled data, and assets are excluded. Public documentation may be consulted as a feature checklist only. Every new GR Studio effect must be original, user-contributed with documented rights, or sourced under a compatible license with complete attribution.

## New asset intake template

Before adding a new LUT, font, icon, image, or effect, add a row containing:

- Asset / dataset name and version
- Author / copyright holder
- Exact source URL and commit or release
- License and a copy of its license text where required
- Attribution text and modification description
- Whether commercial use, modification, and redistribution are allowed
- File paths that contain the asset
- Reviewer and review date

Assets with unclear provenance or incompatible redistribution terms must not be added to the public catalog.
