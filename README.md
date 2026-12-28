# HENKEI / 変形

**A connected system of motion technologies.**

HENKEI is a local-first creative workstation for producing **Eikyotan** — mixed-media video art combining designed graphics, typography, moving image, external source material and analogue rendering approaches.

Built with HTML, CSS and native JavaScript modules. It runs locally in a browser; no hosted service, account or remote rendering backend is required.

## Workspaces

- **SCENE** — composition and layer construction.
- **SCENES** — reusable background scene plates ported from Test Hub.
- **MOTION** — frame transport and work-range editing; keyframes and animation curves remain planned.
- **MATERIAL** — source media and analogue processing.
- **EDIT** — multitrack video/audio assembly.
- **OUTPUT** — rendering and delivery.

All workspaces share one versioned project model.

## Continuing development

For cross-chat continuation, read [`docs/CONTINUATION.md`](docs/CONTINUATION.md) first. It defines the mandatory inspection sequence, architecture invariants, milestone order, acceptance gates and session handoff format. The current system-wide status and chapter-by-chapter traceability are recorded in the [Architecture & Production Compliance Audit](docs/ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md).

## Development

See the [Architecture & Production Compliance Audit](docs/ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md) for the current ten-chapter compliance assessment, module ownership, companion-repository boundaries and recommended execution sequence. The [Eikyotan Production System Research](docs/EIKYOTAN_PRODUCTION_SYSTEM_RESEARCH.md), [Native Object and Composition Model](docs/NATIVE_OBJECT_COMPOSITION_MODEL.md), [Paths Crossing / Station sample](docs/SAMPLE_PATHS_CROSSING_STATION.md) and proposed [Master Layer and Variation Model](docs/MASTER_LAYER_AND_VARIATION_MODEL.md) for the consolidated product definition, visual evidence, architecture research and acceptance criteria. See the [UI Reference Library](docs/UI_REFERENCES.md) for external interface-pattern examples. These are adaptation references, not a replacement for HENKEI's visual language. See the [Development Roadmap](docs/ROADMAP.md), [Architecture](docs/ARCHITECTURE.md), [Workspace Contracts](docs/WORKSPACES.md), [Theme Foundation](docs/THEME.md), [Native Project Format](docs/PROJECT_FORMAT.md), [Foundation Status](docs/FOUNDATION_STATUS.md), [Repository Register](docs/REPOSITORY_REGISTER.md), [Visual Language](docs/VISUAL_LANGUAGE.md) and [Editor UI Contract](docs/EDITOR_UI.md) and [Test Hub Port Plan](docs/TEST_HUB_PORT_PLAN.md).

Application **PREFERENCES** are stored separately from ELIHK projects: theme, startup workspace, new-project dimensions/FPS/duration and replacement confirmations. MOTION now provides frame stepping, scrubbing, playback and a persistent work range; keyframe/curve authoring remains planned. Projects are saved explicitly with **SAVE**; editing marks the current project as unsaved. The SCENE insertion library combines reusable objects with imported raster and SVG assets. The **ASSETS** manager inventories embedded sources, counts nested placements, detects exact duplicate data URLs and malformed/oversized sources, safely removes unused records, and relinks PNG/JPEG/WebP/SVG files in place, restores missing records under orphaned asset IDs, and removes unused records without breaking existing placements (64 MiB per-image import limit). The top-bar **SAMPLE** action loads the editable native-vector **Paths Crossing / Station** debug project, including a local train, station/platform, crossing, figure, archival typography and deterministic paper/track variations. Its top-level group is a versioned local Master Layer with seed, REROLL and per-slot variation locks; it is not yet a reusable linked Smart Scene. Native projects use the versioned, inspectable ELIHK v2 `.elihk` JSON format; ELIHK v1 and legacy `.json` projects migrate on import. C1.1–C1.4 are complete: editable-definition resolution, ELIHK v2 nested group persistence, recursive rendering and parent-aware geometry, plus the hierarchical layer tree with selection, expand/collapse, group/ungroup, drag reparent/reorder, nested canvas manipulation and save/reopen. OUTPUT supports still-frame SVG/PNG (1×, 2× and 3×), PNG sequence ZIP delivery and browser-native WebM recording through the canonical project-frame renderer; WebM remains dependent on browser codec and capture support. C1.5's first group-compositing/mask/effect-boundary slice is implemented but remains partial; richer masks, expanded MATERIAL integration and visual/performance acceptance are incomplete. Further HENKEI effect/geometry foundation work is deferred under the companion-repository boundary. C1.6 reusable Smart Scene definitions/general variation rules remain future work. Document dimensions, aspect ratios, dark/light themes, configurable rotation snapping, frame alignment and direct object transforms remain part of the shared foundation. SCENES inserts the 36-entry Test Hub scene registry as native project layers with per-instance palette/loop/seed controls. Preview/export pixel parity and the full responsive composition audit remain open. MOTION now has an integrated frame-transport/work-range foundation; keyframe and animation-curve authoring remain under development. EDIT provides source/program monitors, video/audio media tracks, clip selection and direct timeline dragging, frame-edge snapping, exact source-range editing, split, duplicate, delete and track controls; it remains distinct from the still-unimplemented native object keyframe editor. MATERIAL has a functional Test Hub scene-plate effect-stack editor, while broader material targets remain planned. See [module boundaries](docs/MODULE_BOUNDARIES.md) for the single-responsibility file policy.

## Run locally

Open `index.html` in a modern browser. If local file module loading is restricted, serve the directory with `python -m http.server 8000` and open `http://localhost:8000`. This is a static file server, not an application backend.

## Tests

Requires Node.js 20 or newer: `npm test`.

## Principles

Preservation · Continuity · Modularity · Reversibility
