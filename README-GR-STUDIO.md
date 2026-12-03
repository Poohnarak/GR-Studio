# GR Studio

GR Studio is a free and open-source project built as a GRKit-based fork. It is designed to grow into a camera workflow studio with film-look management, recipes, preview, and SD-card package preparation.

## Current status

### Phase 1 — Foundation

- [x] Clone and inspect GRKit 1.7.2 upstream source
- [x] Preserve upstream license files and directory layout
- [x] Record third-party effect and font notices
- [x] Create a separate React + TypeScript + Vite web application in `studio/`
- [x] Publish the GitHub repository and connect Netlify production deploys
- [x] Add CI, typecheck, tests, dependency audit, and production build

### Phase 2 — Film Catalog

- [x] Add typed film-look metadata model and import validation
- [x] Add browser-local catalog import, search, filters, favorites, detail view, and JSON export
- [x] Reject invalid records and duplicate IDs without partial imports
- [x] Document provenance, license, and firmware boundaries
- [ ] Build and integrate the GRKit WebAssembly adapter (next milestone)

## Development

```sh
cd studio
npm ci
npm run dev
npm test
npm run typecheck
npm run build
```

The upstream GRKit web application remains under `web/`. GR Studio's independent interface is under `studio/`; it does not overwrite the upstream app.

## Licensing

The current GRKit workspace is AGPL-3.0-only. Some legacy portions and third-party assets retain separate licenses. Read [UPSTREAM.md](UPSTREAM.md), [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md), and [the license audit](docs/licensing/license-audit.md) before adding assets or distributing builds.

## Phase 2 catalog notes

See [Film Catalog implementation notes](docs/phase-2/film-catalog.md). Catalog entries are metadata only; they do not claim to be compiled camera effects or verified camera compatibility.
