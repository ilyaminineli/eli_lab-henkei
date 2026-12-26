# HENKEI — Development Roadmap

**Project:** HENKEI / 変形 · **Status:** Active development · **Current track:** RF — Test Hub Renderer Foundation Port (enabling track before resuming H1–H6)

H0 is treated as a usable baseline for parallel development, not a release-complete milestone. Remaining integrity, browser QA and theme cleanup tasks stay in the maintenance lane; they do not block H1–H5 work.

## RF — Test Hub Renderer Foundation Port (temporary enabling track)

The immediate priority is to complete the reusable Test Hub rendering/effects foundation in `js/render/` before returning to feature milestones. This ports rendering capabilities, not the Test Hub application UI. See [RENDER_ENGINE_PORT_PLAN.md](RENDER_ENGINE_PORT_PLAN.md) for the source inventory, target architecture, phases and acceptance gates. RF5 closes this track and returns execution to the first incomplete HENKEI milestone item.

- [x] RF0 — Source inventory and shared render/effect contracts.
- [x] RF1 — Shared deterministic render core.
- [x] RF2 — Reusable non-destructive analogue effect pipeline.
  - [x] Define render-effect stages and stable stage-local ordering.
  - [x] Extract the reusable Test Hub finish, underlay and gate-weave treatments.
  - [x] Add CRT scanlines, screen reflection, exposure line and halation.
  - [x] Persist versioned effect stacks on scene-plate layers with ELIHK validation and cache identity.
  - [x] Add MATERIAL effect-stack editing for all thirteen registered analogue effects.
- [x] RF3 — Titles, Logo and Texts composition/motion capabilities.
  - [x] Port the ten-mode Logo renderer and retain editable SVG source assets.
  - [x] Port Titles renderer and five title presets; seven palettes and independent title/SVG motion.
  - [x] Port Texts renderer and track/reveal layouts.
  - [x] Keep three text tracks, five layouts, five ink palettes, six reveal modes and track typography independently configurable.
  - [x] Integrate composition renderers as native project layers with ELIHK v1 round-trip, per-type inspectors, SCENE preview and OUTPUT SVG rendering.
- [x] RF4 — Countdown and shared render delivery (native renderer and persistent output profile metadata; PNG/WebM exporters remain planned).
- [ ] RF5 — Coverage audit, regression verification and return to H1–H6.

## H0 — Shared foundation

- [x] Six-workspace application shell and navigation (SCENE, SCENES, MOTION, MATERIAL, EDIT, OUTPUT).
- [x] ELIHK v1 native JSON identity and import/export path, retaining legacy JSON import.
- [x] Document aspect-ratio presets and dimension propagation to scene coordinate spaces.
- [x] Shared asset records and image/vector placed-object references.
- [x] PNG/JPEG/WebP/SVG insertion path into SCENE with SVG sanitization.
- [x] Transform validation, positional snapping, configurable angle snapping and reusable alignment math.
- [x] Dark/light theme tokens and persisted application theme.
- [x] Draft surfaces for MOTION, MATERIAL, EDIT and OUTPUT.
- [x] Direct manipulation: drag, eight resize handles, rotation handle and live preview.
- [x] Visible smart alignment guides during object movement.
- [ ] Configurable snap controls and theme token migration.
- [ ] Asset integrity, size limits, duplicate detection and missing-source recovery.
- [ ] Browser integration tests for import, theme, dimensions and .elihk round-trip.

## H1 — Scene Studio

- [ ] Unified searchable object/asset browser (presets, guides, vectors, images, materials and generated objects).
  - [x] Search-filter the existing object selector across basic shapes, object presets, frames, guides, compositions and imported image/vector assets.
  - [x] Add all 36 Test Hub scene plates to the same selector and insert them as native scene-plate layers using active document dimensions/timebase.
  - [x] Add searchable material palette/effect catalog entries and compatibility-aware apply actions.
  - [x] Replace the select-only surface with a categorized, keyboard-operable browser using the existing option registry and apply actions.
- [x] Dedicated SCENES workspace with the complete 36-entry Test Hub scene preset registry and original five groups.
- [x] Port Test Hub's 36 scene renderers into native HENKEI scene-plate layers and insertion workflow.
  - [x] Extract all 36 original scene-kind geometry branches and drawing primitives into a DOM-free module with explicit dimensions/time inputs.
  - [x] Extract deterministic background, temporal composition, transitions, palette roles and analogue transport; assemble the full frame renderer.
  - [x] Add a versioned native scene-plate layer contract, project validation and ELIHK v1 round-trip.
  - [x] Add a Canvas-backed SVG scene-plate adapter with deterministic grain injection and bounded runtime caches.
  - [x] Add an immutable canonical project-frame evaluator and one project-to-SVG rendering entry point for SCENE and future OUTPUT consumers.
  - [x] Add SCENES insertion into the shared active project, with selectable and independently transformable instances.
  - [x] Add scene-plate-specific palette, loop and grain-seed parameter editing.

  - [x] Add deterministic frame fixtures for all 36 scenes at 16:9, 4:3, 1:1 and 9:16 using explicit time and palette inputs.
  - [ ] Verify canonical preview/export frame parity at all supported document ratios.
- [x] Adapt composition presets to active document dimensions and aspect ratio at insertion (shared parameter scaling).
- [ ] Audit every composition recipe for aspect-ratio-aware layout rules; preserve composition intent across 16:9, 4:3, 1:1, 3:4, 9:16 and custom frames.
- [x] Display the document frame boundary, corner marks and 5% safe-area guide in the canvas.
- [ ] Grouping, clipping, masks and non-destructive effects.
- [x] Full transform UI with bounds, resize/rotation handles and frame alignment presets.
- [ ] Canvas zoom, pan and fit-to-document.
- [x] Visible document frame-range ruler with start, end, total frames and project FPS.
- [ ] Editable work range, in/out points and current-frame playhead.
- [ ] Layer visibility and lock controls.
- [ ] Object metadata, lock/visibility and guide semantics.
- [x] SVG still-frame export through the canonical project-frame renderer, excluding editor-only guides and placeholders.
- [ ] PNG stills, image sequences and video export through canonical frame output.

## H2 — Motion

- [ ] Frame model, keyframes, interpolation, easing, procedural transforms and deterministic playback.
- [ ] Port MV Titler's editable subtitle/cue model, Japanese ruby/furigana, responsive text layout, deterministic seeded Canvas motion and preview/export architecture as native text layers and MOTION behaviours.
- [x] Port Test Hub title composition recipes, logo motion studies and countdown timing as presets on the same frame engine.
- [ ] Introduce reusable workspace panels and tool contexts, not standalone copies of source app shells.

## H3 — Material

- [ ] Video/image-sequence sources, non-destructive effect stack, masks, compositing and analogue treatments.
- [ ] Port AVTranslator's visual generators, compositing/blend logic, modulation and audio-reactive control as independent material and performance modules.
- [x] Port Test Hub analogue transport (grain, dust, scratches, gate weave, registration drift, exposure line and light leak) as deterministic non-destructive effects.
- [ ] Port Waveforming / Math Cover Generator procedural geometry, scalar fields, waveform and pattern engines as native generators with deterministic seeds.

## H4 — Edit

- [ ] Multitrack timeline, clips, trim/split, transitions and synchronization.
- [ ] Subtitle/caption track with SRT import, cue editing, speaker/style presets, per-word emphasis, karaoke timing and multilingual typography.
- [ ] Port MV Titler's editable subtitle/cue model, Japanese ruby/furigana, responsive text layout, deterministic seeded Canvas motion and preview/export architecture as native text layers and MOTION behaviours.
- [ ] Subtitle style editor: font, weight, size, fill, outline, shadow, background, placement, margins, line spacing, reveal and per-cue overrides.
- [ ] Preserve editable cue data separately from rendered text; export SRT/ASS/VTT and burn-in through the canonical renderer.

## H5 — Output

- [ ] Deterministic render queue, frame sequences, WebCodecs video, audio muxing and recovery.
- [ ] Import/export adapters for native source formats and presets; retain provenance and source asset references.
- [ ] Shared output profiles for stills, transparent PNG sequences, subtitle files and video.
  - [x] Persistent SVG-still, PNG-sequence and WebM-video profile metadata with exact frame range, FPS, frame count, duration and encoder fields.
  - [ ] Subtitle profiles and executable PNG/WebM/audio exporters.

## Invariants

- Local-first; no hosted runtime or account required.
- Source assets remain recoverable and effects remain non-destructive.
- Every placed object has a source/type contract and shared transform contract.
- Preview and export evaluate the same canonical project.
- ELIHK is versioned, inspectable UTF-8 JSON; unknown extension fields survive.
- Runtime handles are never serialized.

- [ ] Keep typography, layout, palette, animation and timing independently editable. Test Hub remains the visual/rendering reference; MV Titler is the typography and Japanese text reference.

> **Roadmap reconciliation (2026-12-26):** H2's Test Hub title/logo/countdown port and H3's Test Hub analogue transport are complete. H1's 36 scene renderer insertion work is implemented; canonical preview/export parity and the full aspect-ratio recipe audit remain open. H5 now has persistent profile metadata, but executable PNG/WebM/audio delivery and subtitle profiles remain open. This roadmap currently defines H1–H5 only; no H6 milestone is present in this file.


## H1 progress — material catalog actions (2026-12-26)

- Extended the existing searchable SCENE object selector with the registered Test Hub palette catalog and all thirteen renderer-backed analogue effects.
- Material catalog entries are actions, not placed assets: palette selection updates the selected scene plate's `paletteId`; effect selection enables its existing persisted descriptor. The action rejects non-scene-plate selections and unknown IDs rather than silently mutating incompatible layers.
- All changes go through the active project scene and existing validation/update boundaries. No second asset collection, project store or renderer was introduced.
- The compact select remains in place; replacing it with a richer visual browser is deferred until the catalog and action semantics are exercised in the integrated UI.


## H1 progress — categorized object browser (2026-12-26)

- Replaced the visible native select/search controls with a collapsible SCENE object library: category navigation, live search, and keyboard-operable entry buttons.
- The hidden native select remains the single option registry. Existing insertion/apply handlers remain the only mutation path; clicking a browser entry selects the canonical option and invokes the existing action.
- Categories include basic objects, composition presets, frames, guides, geometry, imported assets, all 36 Test Hub scene plates, palettes and analogue effects. Search matches entry labels, IDs and category names.
- Imported media still comes exclusively from project.assets; no duplicate browser-side asset store is introduced.
- Browser filtering is covered by pure unit tests and the layout adapts to narrow screens.


## H1 progress — object library browser verification (2026-12-26)

- Restored keyboard focus to the matching category or entry button when the browser rerenders after category selection, insertion or material application.
- Added an accessible group role for the entry collection and a polite live status for the catalog count.
- Added a Chromium/Playwright browser smoke test to CI. It exercises details open/close, category navigation and filtering, search, keyboard activation/focus retention, native scene-plate insertion, nonbinary palette application, PNG import, imported asset discovery and placement, and the 390px responsive layout.
- The browser run exposed and fixed a pre-existing startup-breaking import path in `js/material/ui/bind-material-workspace.js`; a Node module-load regression test now guards it.
- HENKEI CI [#563](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51949269025) passed **172/172 unit tests**, JavaScript syntax checks and the Chromium browser smoke test.
- Browser smoke coverage is now automated. Cross-browser testing (Firefox/Safari), screen-reader testing and human visual review remain outside this CI check.


## H1 refinement — geometry, library overlay and editable scene stack (2026-12-26)

See [OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md](OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md). This source-verified audit supersedes the previous immediate next step of canvas zoom/pan.

- [ ] Define source, frame, visual and effect bounds for every layer family; include imported raster/SVG intrinsic dimensions and rotated geometry.
- [ ] Replace the in-flow object library with a non-modal overlay and canvas/OS drag-and-drop.
- [ ] Decompose Test Hub scene passes/components into editable per-instance data.
- [ ] Add scene-level final post-processing above all scene layers, separate from per-layer effects.
- [ ] Integrate MV Titler's cue/ruby/font/motion workflow as native HENKEI data and a TYPE authoring surface.
- [ ] Add PNG still export; keep SVG SOURCE optional.


## Future foundation — deterministic readiness diagnostics (2026-12-26)

- [x] Add `inspectProjectReadiness(project, options)` as a read-only composition of ELIHK schema validation, project identity checks and asset integrity diagnostics.
- [x] Normalize combined diagnostics to stable issue codes, explicit scope and severity; include total scenes/layers/assets, referenced/unused assets and embedded-byte estimates.
- [x] Ensure identical project snapshots produce identical reports; omit wall-clock timestamps and browser/runtime handles.
- [x] Preserve useful asset diagnostics when schema-valid projects contain duplicate/missing structural identities.
- [x] Keep invalid-schema handling structured and skip unsafe asset inspection.
- [x] Add tests for deterministic report equality, immutability, structural duplicates, unresolved references, byte limits and invalid schema.

This remains an isolated foundation capability. It does not change the production workspace, render path, ELIHK schema or asset lifecycle.

**Next:** add a read-only asset inspection facade composing the media-kind and geometry-provider registries for each project asset; report source/visual bounds and confidence explicitly, without persisting measurement output or changing imported placement.


## Future foundation — asset inspection facade (2026-12-26)

- [x] Add inspectProjectMediaAssets(project, options) as an asynchronous, read-only facade over the existing media and geometry registries.
- [x] Identify each asset by MIME type and filename extension, retaining unknown and mismatch states rather than silently guessing.
- [x] Report provider identity, source bounds, visible-content bounds, effect bounds, viewport and aspect ratio where available.
- [x] Separate source-bound confidence from visible-bound confidence and preserve partial, approximate, incomplete, failed and not-applicable outcomes.
- [x] Isolate decoder/measurement failures per asset so one malformed asset does not stop the project scan.
- [x] Add injected raster/SVG adapter, non-geometric media, mismatch and immutability coverage.

Verification: HENKEI CI #675 passed 225/225 Node tests and JavaScript syntax checks. Its Chromium smoke test failed at the existing smart-object source editor return-to-instance assertion (tests/browser/asset_browser_smoke.py:189); no UI/browser code was changed by this facade task.

This remains an isolated foundation capability. It does not change the production workspace, render path, ELIHK schema or asset lifecycle.

**Next:** fix the smart-object source editor Back to Instance restoration so the existing browser smoke assertion sees the instance-level inspector controls again.

## Future foundation — Smart Object Inspector Restoration (2026-12-26)

- [x] Refresh SCENE layer list and selected-layer inspector before project-frame preview rendering so a preview failure cannot leave source-edit controls mounted.
- [x] Preserve the focused inspector DOM during synchronous field commits while still updating shared project state, layer list and preview.
- [x] Add a scoped reentrancy guard for inspector change events; explicit Smart Object actions perform a full inspector refresh.
- [x] Verify Back to Instance restores the selected instance's color/parameter controls.
- [x] Normalize alpha composition for editable CSS colors across Test Hub scene architecture, analogue effects and Texts rendering.
- [x] Preserve captured Test Hub source-frame hashes for legacy hex palettes.

Verification: HENKEI CI [#718](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51962972644) passed **229/229 Node tests**, JavaScript syntax checks and the Chromium smoke test, including source-edit/Back-to-Instance interaction and browser console checks.

This is committed only on `future/foundation-readiness`; production `main` remains untouched.

**Next:** integrate the existing pure geometry contract into SCENE selection, snapping and resize-handle calculations, beginning with primitive and vector-preset objects while preserving the persisted frame-bounds contract.
