# Upstream and fork policy

GR Studio is developed as a fork of [GRKit](https://github.com/ahonn/GRKit).

- Upstream repository: https://github.com/ahonn/GRKit
- Upstream remote name: `origin`
- Upstream version inspected for Phase 1: `1.7.2`
- Local working branch: `gr-studio/phase-1`

## Inspected upstream revision

The Phase 1 source snapshot is recorded in the local Git history. Run `git rev-parse origin/main` to identify the exact upstream commit used for a future audit/rebase.

## Required practices

1. Preserve upstream copyright notices, LICENSE files, source headers, and history.
2. Keep upstream changes identifiable; prefer additive GR Studio directories and focused patches.
3. Do not copy GRKU source code, UI assets, LUTs, effect data, branding, or other proprietary materials.
4. Before importing any third-party data, record its exact source, version/commit, license, modifications, attribution, and redistribution conditions.
5. Do not redistribute Ricoh firmware or firmware-derived binary blobs. Firmware supplied by a user must remain local and be processed only where legally and technically appropriate.
6. Do not use GRKit name, logo, or app icon as GR Studio branding. GR Studio is an independent community project and is not affiliated with Ricoh.

## Upstream sync

Fetch upstream changes and review them before merging:

```sh
git fetch origin
git log --oneline HEAD..origin/main
```

Never force-push to upstream. The eventual GR Studio GitHub repository should have its own remote (for example `grstudio`) while `origin` remains the upstream GRKit repository until the fork has been published and remotes are deliberately renamed.
