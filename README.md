# HENKEI / 変形

**A connected system of motion technologies.**

HENKEI is a local-first creative workstation for producing **Eikyotan** — mixed-media video art combining designed graphics, typography, moving image, external source material and analogue rendering approaches.

Built with HTML, CSS and native JavaScript modules. It runs locally in a browser; no hosted service, account or remote rendering backend is required.

## Workspaces

- **SCENE** — composition and layer construction.
- **MOTION** — keyframes and procedural movement.
- **MATERIAL** — source media and analogue processing.
- **EDIT** — multitrack video/audio assembly.
- **OUTPUT** — rendering and delivery.

All workspaces share one versioned project model.

## Development

See the [Development Roadmap](docs/ROADMAP.md), [Architecture](docs/ARCHITECTURE.md), [Workspace Contracts](docs/WORKSPACES.md), [Theme Foundation](docs/THEME.md), [Native Project Format](docs/PROJECT_FORMAT.md), [Foundation Status](docs/FOUNDATION_STATUS.md), [Repository Register](docs/REPOSITORY_REGISTER.md), [Visual Language](docs/VISUAL_LANGUAGE.md) and [Editor UI Contract](docs/EDITOR_UI.md).

Projects are saved explicitly with **SAVE**; editing marks the current project as unsaved. The SCENE insertion library combines reusable vector objects with imported raster and SVG assets. Native projects use the versioned, inspectable `.elihk` JSON format; legacy `.json` projects remain importable. Document dimensions, aspect ratios, dark/light themes and snapped object movement are part of the shared foundation. The other workspaces have draft layouts while their engines remain under development. H0 is still open: resize/rotation handles, visible smart guides, asset integrity and browser-level smoke tests remain. See [module boundaries](docs/MODULE_BOUNDARIES.md) for the single-responsibility file policy.

## Run locally

Open `index.html` in a modern browser. If local file module loading is restricted, serve the directory with `python -m http.server 8000` and open `http://localhost:8000`. This is a static file server, not an application backend.

## Tests

Requires Node.js 20 or newer: `npm test`.

## Principles

Preservation · Continuity · Modularity · Reversibility
