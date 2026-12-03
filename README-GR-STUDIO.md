# GR Studio

GR Studio is a free and open-source project built as a GRKit-based fork. It is designed to grow into a camera workflow studio with film-look management, recipes, preview, and SD-card package preparation.

## Phase 1 status

- [x] Clone and inspect GRKit 1.7.2 upstream source
- [x] Preserve upstream license files and directory layout
- [x] Record third-party effect and font notices
- [x] Create a separate React + TypeScript + Vite web application in `studio/`
- [x] Add Netlify build configuration
- [ ] Publish the new GitHub repository and connect Netlify
- [ ] Run CI, typecheck, and production build on the deployment Node runtime

## Development

```sh
cd studio
npm install
npm run dev
npm run typecheck
npm run build
```

The upstream GRKit web application remains under `web/`. GR Studio's new interface is under `studio/`; it does not overwrite the upstream app.

## Licensing

The current GRKit workspace is AGPL-3.0-only. Some legacy portions and third-party assets retain separate licenses. Read [UPSTREAM.md](UPSTREAM.md), [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md), and [the Phase 1 audit](docs/licensing/license-audit.md) before adding assets or distributing builds.
