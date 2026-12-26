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

See the [Development Roadmap](docs/ROADMAP.md), [Repository Register](docs/REPOSITORY_REGISTER.md) and [Visual Language](docs/VISUAL_LANGUAGE.md), and [Editor UI Contract](docs/EDITOR_UI.md).

Projects are saved explicitly with **SAVE**; editing marks the current project as unsaved. The SCENE object library currently includes composition plates, frames, crop/target marks, modular and perspective grids, film gates, labels and torn-paper shapes. H0 foundation is implemented; H1 Scene Studio is underway. See [module boundaries](docs/MODULE_BOUNDARIES.md) for the single-responsibility file policy.

## Run locally

Open `index.html` in a modern browser. If local file module loading is restricted, serve the directory with `python -m http.server 8000` and open `http://localhost:8000`. This is a static file server, not an application backend.

## Tests

Requires Node.js 20 or newer: `npm test`.

## Principles

Preservation · Continuity · Modularity · Reversibility
