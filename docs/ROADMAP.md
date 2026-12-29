# HENKEI — Development Roadmap

**Project:** HENKEI / 変形 · **Status:** Active development · **Current product track:** H2 — Motion / native object-centric keyframe authoring. **Parallel integration track:** I2.4 — SVG Composer clip paths/masks (I0/I1 complete; I2.1 flat primitives, I2.2 recursive groups/transforms and I2.3 gradients/local references are browser-verified). See [Cross-Project Integration Roadmap](CROSS_PROJECT_INTEGRATION.md).

H0 is treated as a usable baseline for parallel development, not a release-complete milestone. RF0–RF5 are complete. The M1 media/source, timeline editing/playback and OUTPUT delivery track is implemented through M1.12; M1.12's transaction recovery and pixel-level delivery acceptance passed in CI on 2026-12-29. C1.1–C1.4 are complete; C1.5 remains partial. The cross-project scope correction still prevents duplicate HENKEI effect/geometry foundations while FILTERS and SVG Composer own those foundations. Integration proceeds through the staged adapter plan; I0 and I1.1–I1.4 are complete, I2.1–I2.3 are verified, and I2.4 clip paths/masks is the next native-vector extension. Companion projects continue independently. H2 Motion continues as the independent native product track: native object-centric animation on the shared ELIHK timeline and canonical frame renderer.

See [Architecture & Production Compliance Audit](ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md) for the ten-chapter compliance assessment, source/module mapping, companion-repository ownership, cross-cutting gaps, acceptance suite and longer-term sequence.

## T0 — Temporal transport and application Preferences

**Status:** First integrated slice implemented; keyframe and clip authoring remain future work.

- [x] Add a pure timeline transport with integer-frame stepping, bounded scrubbing, range-limited playback and explicit reconfiguration.
- [x] Render each playhead update through the existing canonical renderProjectFrame path; do not introduce a second renderer or private scene copy.
- [x] Persist a half-open timeline.workRange in ELIHK v2, validate its bounds, and normalize older projects without changing their duration or tracks.
- [x] Keep the interactive playhead and playing/paused state transient to the MOTION workspace.
- [x] Add application Preferences separate from ELIHK: theme, startup workspace, defaults for new projects and project-replacement confirmation.
- [x] Add unit coverage for preference normalization/storage, transport behaviour, work-range validation and project migration/round trip.
- [x] Add Chromium smoke coverage for Preferences dialog storage/reset, transport controls, work-range edits and playback.
- [ ] Verify startup-workspace selection after reload and complete browser-level ELIHK save/reopen acceptance for work-range behaviour.
- [ ] Add keyframes, interpolation/easing and object-property evaluation only as a later temporal milestone.

## M1.1 — Media / Source Lifecycle

**Status:** First contract slice implemented and verified. Checkpoint `ec7b04f68b7ee25e00aa47472be898675849ed0d`; CI #1041 passed (364/364 unit tests, JavaScript syntax and Chromium smoke).

- [x] Define source identity separately from stable project asset identity; placements continue to reference assetId only.
- [x] Add source kind, availability, typed locator, MIME/size metadata and provenance to new embedded assets.
- [x] Normalize legacy asset records in ELIHK v1/v2 migration without changing asset or placement IDs.
- [x] Preserve asset and source identity during in-place relinking; record relink provenance revision.
- [x] Surface source identity, kind, locator and availability in the asset integrity report.
- [x] Define rational source timebase metadata and exact project-frame to source-frame mapping.
- [x] Validate source lifecycle records and document the ELIHK v2 contract.
- [ ] Add browser acceptance for relinking after save/reopen and for missing external-source diagnostics.
- [x] Add external path/URL resolver and user-driven browser-file relink workflow without persisting runtime handles.
- [x] Add image-sequence manifests (ordered frames, numbering/gaps, rational cadence) as a source kind/capability.
- [x] Add native video/audio/font import contracts and runtime decoders after lifecycle resolution is stable (M1.4/M1.6).
- [x] Add source-time mapping to clip instances, including source in/out, playback speed and duration clamping (M1.5).

Boundary: this milestone establishes metadata and resolution contracts, not codecs, waveform generation, font activation or an EDIT/montage implementation.


## M1.2 — External Source Resolution

**Status:** Resolver and session-only relink slice implemented and CI-verified. Commit `2a3bda753870ca56949408e8c9b1342b4b31f824`; CI #1043 passed (371/371 unit tests, JavaScript syntax and existing Chromium smoke). Dedicated external relink/reopen browser acceptance remains open.

- [x] Add a pure resolver contract for external URI, project-relative path, absolute path and browser-file locators.
- [x] Delegate local path access to an injected host adapter; reject relative path traversal before adapter invocation.
- [x] Distinguish missing files, permission denial, unsupported locator/scheme, unresolved resolver and read/network errors.
- [x] Return runtime resources separately from persistent project metadata; never serialize File/Blob/Response objects.
- [x] Add project-wide external source resolution without mutating ELIHK state.
- [x] Add user-driven external relinking in ASSET MANAGEMENT; browser-selected files remain session-only and require reselection after reopen.
- [ ] Add Chromium acceptance for external relink, session resource availability and reopen/relink behavior.
- [x] Add durable browser file-handle permission storage outside ELIHK, with explicit permission renewal and graceful unsupported-browser fallback (implemented in M1.7).
- [x] Add content fingerprint verification and media metadata mismatch diagnostics when importer contracts are defined (implemented in M1.4).

**Boundary:** resolution does not imply decoding or playback. Video/audio/font importers, image-sequence manifests, waveform generation and timeline clip instances remain subsequent tasks.


## M1.3 — Image Sequence Sources

**Status:** Manifest, runtime resolution and ASSET MANAGEMENT import workflow implemented; dedicated browser acceptance is deferred.

- [x] Define a versioned JSON image-sequence manifest on the existing asset source record.
- [x] Preserve original frame numbers and deterministic ordering; reject duplicate frame numbers and mixed filename families.
- [x] Record rational sequence cadence without floating-point FPS conversion.
- [x] Derive explicit gaps and preserve missing-frame positions; do not silently renumber frames or invent held frames.
- [x] Support typed per-frame URI, project-relative, absolute-path and browser-file locators.
- [x] Resolve present frames through the shared external source resolver and return ordered per-frame availability plus explicit sequence gaps.
- [x] Validate sequence manifests as part of native project validation and describe the ELIHK v2 schema.
- [x] Add ASSET MANAGEMENT import UI for selecting a numbered image sequence and creating a browser-file manifest.
- [ ] Add image sequence preview/decoding and frame-cache policy as part of the media runtime milestone.

**Boundary:** M1.3 defines the source and resolution representation. It does not create timeline clips, choose a missing-frame fill policy, or implement image decoding/playback.

## M1.4 — Native Media Import Contracts

**Status:** Import contracts and ASSET MANAGEMENT import workflow implemented; codec decoding/playback remain future work.

- [x] Define shared importer descriptors and capability metadata for raster images, SVG, image sequences, video, audio and fonts.
- [x] Add browser-native video/audio metadata readers with rational duration and available technical metadata; keep decode/playback resources ephemeral.
- [x] Add font import records with family/style metadata and explicit session activation/release lifecycle.
- [x] Add adapter-driven SHA-256 fingerprints and declared-vs-observed metadata diagnostics for relinked sources.
- [x] Extend asset management to import external media, show source metadata and surface relink mismatch state.
- [x] Keep codec-specific decoding behind adapters; no custom codec stack or second asset registry.

## M1.5 — Clip Source-Time Mapping

**Status:** Core clip/source-time model implemented; clip authoring UI and media decoding are separate later milestones.

- [x] Define a versioned clip instance model that references the existing assetId/source identity.
- [x] Store project start/duration and rational source in/out positions independently.
- [x] Support rational playback speed, reverse mapping policy and exact fractional source-frame positions.
- [x] Clamp clip duration to known source duration without destroying intended source in/out metadata.
- [x] Add deterministic mapping helpers for image sequences, video and audio using one shared source-time contract.
- [x] Keep clip instances in the canonical timeline model; do not introduce a second editor timeline or media registry.

## M1.6 — Media Runtime and Decoding

**Status:** Session media runtime and browser-native decode adapters implemented; timeline UI and broad browser acceptance are deferred.

- [x] Add session-owned decoded video/image-sequence frame access behind importer adapters.
- [x] Add audio decode and waveform/peak analysis as a separate derived cache.
- [x] Define deterministic source-time cache keys, byte/entry memory budgets, LRU eviction and resource release.
- [x] Connect clip source-time mapping to runtime frame/sample retrieval without persisting decoded objects.
- [x] Integrate runtime source registration/unregistration with ASSET MANAGEMENT and project lifecycle changes.
- [x] Keep the canonical project-frame renderer as the only scene/composition render entry point.

## M1.7 — Durable External Source Permissions

**Status:** IndexedDB-backed persistent file-handle lifecycle implemented; permission renewal and browser fallback are wired into ASSET MANAGEMENT.

- [x] Add a browser capability adapter for persistent file handles where supported.
- [x] Store handles outside ELIHK in IndexedDB, keyed by stable source identity (sequence frames use source ID plus original frame number).
- [x] Implement permission query/renewal and distinct denied/missing/unsupported states.
- [x] Retain browser-file picker and ordinary file-input fallbacks for unsupported browsers and private sessions.
- [x] Restore granted sources after project reopen and expose a user-initiated RESTORE SOURCES permission renewal action.
- [x] Persist handles during media import, sequence import and external relinking when the browser supports the File System Access API.
- [x] Remove persisted handles when unused source records are explicitly removed.
- [x] Ensure project export remains portable and contains locators/metadata only, never live handles.

## M1.8 — Source Preview and Clip Authoring

**Status:** First functional EDIT source monitor and clip-authoring surface implemented; acceptance and interaction refinement are deferred.

- [x] Add a source preview surface for still images, image sequences, video and audio using the M1.6 media runtime; fonts receive a live specimen preview.
- [x] Add timeline video/audio track creation and clip placement/trim controls using the M1.5 clip model.
- [x] Connect the MOTION playhead to clip evaluation and runtime frame/sample retrieval.
- [x] Add sequence gap visibility and missing-source diagnostics in preview.
- [x] Keep all editing mutations in the canonical ELIHK timeline and existing history/session boundary.

## M1.9 — Timeline Editing Operations

**Status:** Canonical timeline editing operations implemented, including direct clip movement and a full-width timeline workstation; broader acceptance and interaction refinement remain deferred.

- [x] Add visible project-frame ruler, clip blocks and track lanes without creating a second timeline model.
- [x] Give EDIT a dedicated source/program monitor and clip inspector above a full-width timeline; stack monitor, timeline and inspector at narrow widths without changing the canonical project/session model.
- [x] Drag selected clips within EDIT track lanes; preserve source-time ranges and playback interpretation, snap to peer clip edges, clamp multi-selection to project bounds and commit through the shared project session.
- [x] Add clip split-at-playhead, adjacent duplicate, delete and precise source/project trim operations.
- [x] Add track reorder, mute/visibility, lock and naming controls.
- [x] Add snapping to integer project frames and nearby clip edges.
- [x] Add multi-selection and keyboard editing commands through the existing project history/session boundary.
- [x] Preserve rational source mapping, clip duration clamps and source identity through every edit.
- [x] Keep transitions/effects outside this milestone; those remain owned by FILTERS and later integration boundaries.

## M1.10 — Timeline Playback and Track Evaluation

**Status:** Canonical timeline evaluation and transport-driven audio/video preview implemented; acceptance and synchronization refinement remain deferred.

- [x] Evaluate all active media tracks at a project frame using canonical clip/source mapping.
- [x] Mix overlapping active audio clips through the shared audio runtime; respect track mute/visibility and clip playback-rate/reverse semantics.
- [x] Define deterministic program-monitor overlap policy: the last visible video clip in track/clip order is topmost.
- [x] Integrate transport play/pause, work-range looping and frame stepping with audio/video runtime.
- [x] Handle sequence gaps, permission loss and decoder errors without blocking the scene renderer; failed audio sources are skipped with diagnostics.
- [x] Keep media evaluation separate from FILTERS effects and scene geometry ownership.

## M1.11 — Output Sequence and Video Delivery

**Status:** PNG sequence and browser-native WebM delivery implemented; acceptance and browser-specific performance tuning remain deferred.

- [x] Add deterministic frame-sequence rendering through the canonical composed project-frame renderer (scene plus topmost active timeline video clip).
- [x] Apply output-profile frame range, resolution and frame rate to sequence/video delivery.
- [x] Add a render queue with progress, cancellation and per-frame IndexedDB checkpoints; resume skips completed frames and verifies a project/profile fingerprint.
- [x] Add browser-native WebM encoding with mixed timeline audio when MediaRecorder/Canvas capture are supported; PNG sequence ZIP remains the fallback.
- [x] Keep output artifacts separate from project source assets and preserve local-first operation.

## M1.12 — Render Queue Recovery and Delivery Hardening

**Status:** Complete on 2026-12-29. Native IndexedDB rollback, OUTPUT history behavior, PNG pixels and browser-native WebM alpha/color-space acceptance passed in Chromium.

- [x] Add persistent queue history, storage quota diagnostics and safe checkpoint cleanup policies.
- [x] Add a portable render manifest to sequence archives (project identity, scene, frame range, resolution, frame rate and profile).
- [x] Add browser capability diagnostics for WebM codecs, audio capture, canvas capture and IndexedDB availability.
- [x] Add output naming templates and explicit recovery for interrupted WebM recordings.
- [x] Add delivery-level color-space/background controls and verify the actual canvas context options.
- [x] Make render-job deletion atomic across IndexedDB jobs, PNG frame checkpoints and WebM recorder chunks; keep session-only fallback deletion consistent.
- [x] Add regression tests for cross-payload deletion and terminal-history cleanup preserving recoverable WebM chunks.
- [x] Verify a native IndexedDB transaction abort rolls back changes across all three object stores; confirm the job, PNG frames and WebM chunks remain intact.
- [x] Exercise OUTPUT history DELETE and CLEAN in Chromium; verify all payload stores are deleted together and interrupted/recoverable WebM data is retained.
- [x] Verify PNG alpha/background pixels and real MediaRecorder WebM output, including transparent and opaque backgrounds and requested/actual color-space behaviour.
- CI [#1088](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52390426815) on `0b8aeeb197450a06ff348e3103405c0f6f7f5c8d`: Node tests, JavaScript syntax, existing asset-browser smoke, IndexedDB rollback/history and PNG/WebM alpha/color-space browser acceptance all passed.
- Browser result (Playwright Chromium 141, VP8): transparent PNG outside pixel alpha 0 and 50%-opacity shape alpha 128; opaque PNG background `(16, 32, 48, 255)`; actual PNG/WebM Canvas context reported `display-p3` when requested; opaque WebM decoded background `(19, 33, 46, 255)` within VP8 lossy tolerance; transparent WebM decoded outside pixel `(0, 0, 0, 0)`. This records the tested Chromium/VP8 capability, not a universal guarantee for every browser/codec.

## RF — Test Hub Renderer Foundation Port (temporary enabling track)

RF0–RF5 are complete. This track documents the completed reusable Test Hub rendering/effects foundation in `js/render/`; it ports rendering capabilities, not the Test Hub application UI. See [RENDER_ENGINE_PORT_PLAN.md](RENDER_ENGINE_PORT_PLAN.md) and [TEST_HUB_COVERAGE_MATRIX.md](TEST_HUB_COVERAGE_MATRIX.md) for source inventory, coverage and known omissions.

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
- [x] RF5 — Coverage audit, regression verification and return to H1–H6. Source-to-native audit and renderer boundary verification are recorded in `CONTINUATION.md` and `TEST_HUB_COVERAGE_MATRIX.md`.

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
- [x] Asset integrity, size limits, duplicate detection and missing-source recovery.
  - [x] Project ASSETS manager audits nested placement references, malformed embedded data, recorded/embedded size, exact duplicate data URLs and unused sources.
  - [x] Enforce a 64 MiB image-source import ceiling; relink PNG/JPEG/WebP/SVG sources in place while preserving asset IDs and placements; remove unused source records safely.
  - [x] Verify import, duplicate reporting and source relinking in the Chromium workflow.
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
- [x] Layer visibility and lock controls in the recursive SCENE layer tree, including inherited group state and non-editable transform handles for hidden/locked ancestry.
- [ ] Object metadata, lock/visibility and guide semantics.
- [x] SVG still-frame export through the canonical project-frame renderer, excluding editor-only guides and placeholders.
- [x] PNG still-frame export through the canonical frame renderer (SVG still export remains available).
- [ ] PNG image sequences and video export through canonical frame output.

## H2 — Motion

**Status:** First native object-property keyframe slice implemented; dope-sheet, canvas auto-key and curve authoring remain active.

- [x] Add version-1 `timeline.animationTracks` to ELIHK v2 without overloading media `timeline.tracks`; older projects normalize to an empty animation-track list.
- [x] Add stable object/property targets and frame-ordered keyframes for X/Y, width/height, rotation and opacity.
- [x] Evaluate linear, hold, ease-in, ease-out and ease-in-out interpolation from an explicit integer frame.
- [x] Feed evaluated properties into the canonical `renderProjectFrame` scene snapshot without mutating authored layer transforms.
- [x] Add MOTION object/property selection, keyframe creation, value/interpolation editing, deletion and frame navigation through the shared project session.
- [ ] Add visible object tracks/dope-sheet lanes, direct keyframe dragging, multi-selection and keyboard editing.
- [ ] Connect SCENE direct transforms to auto-key/armed animation tracks.
- [ ] Add editable Bezier/easing curves and per-segment interpolation controls.
- [ ] Port MV Titler's editable subtitle/cue model, Japanese ruby/furigana, responsive text layout and deterministic seeded Canvas motion as native text layers and MOTION behaviours.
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

- [ ] Complete the source/frame/visual/effect bounds contract for every layer family.
  - [x] Add a pure shared resolver for source, stable frame, vector primitive visual, stroke and known effect bounds, plus rotated document-space AABBs.
  - [x] Cover primitive, text-metric-provider, vector artboard fallback, raster/SVG asset source dimensions, scene-plate and composition frame contracts with unit tests.
  - [x] Persist decoded raster dimensions and parsed SVG width/height/viewBox in canonical asset records; use them for aspect-preserving initial placement.
  - [ ] Add exact path/curve and browser-measured SVG/text bounds; expose renderer-provided visible-content bounds for transparent compositions.
  - [ ] Derive every registered effect's actual reach and account for clipping/masks; unknown effect bounds must remain explicitly incomplete.
- [ ] Replace the in-flow object library with a non-modal overlay and canvas/OS drag-and-drop.
- [ ] Decompose Test Hub scene passes/components into editable per-instance data.
- [ ] Add scene-level final post-processing above all scene layers, separate from per-layer effects.
- [ ] Integrate MV Titler's cue/ruby/font/motion workflow as native HENKEI data and a TYPE authoring surface.
- [x] Add transparent PNG still export at 1×/2×/3× from the canonical SVG frame; retain SVG source export.

## H1 progress — shared geometry foundation (2026-12-26)

- Added `js/scene/transform/resolve-layer-bounds.js`, a pure non-mutating resolver for source, stable frame, visual and effect bounds, plus rotation-aware document-space AABBs and explicit completeness flags.
- Added coverage for primitive vector geometry/strokes, scaled artboards, unknown/mixed vector paths, injected text metrics, imported asset intrinsic-dimension inputs, scene plates, compositions, known effect reach and invalid frames.
- Added `js/render/color/with-alpha.js` and routed Test Hub scene architecture and analogue effect alpha application through it. This fixes functional CSS color overrides (for example rgba accents) without changing existing hex source-frame traces.
- Fixed re-entrant SCENE inspector rendering when a focused source field is replaced; the smart-object source/instance browser smoke path now returns to instance controls.
- HENKEI CI [#658](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51960399107) passed **194/194 Node tests**, JavaScript syntax checks and the Chromium object-library browser smoke test.
- Geometry remains a foundation, not a completed integration: selection, hit testing, snapping and resize still use existing frame paths; imported assets do not yet persist intrinsic dimensions; exact SVG path/curve, transparent composition and full effect bounds remain open.
- Next exact task: persist decoded raster and sanitized SVG intrinsic dimensions in the canonical asset record, then use them for aspect-preserving initial placement in SCENE.

## H1 progress — intrinsic asset geometry (2026-12-26)

- Raster imports now decode PNG/JPEG/WebP intrinsic dimensions using `createImageBitmap`, with an `HTMLImageElement` fallback; bitmap resources are closed immediately.
- SVG imports sanitize first, then extract width/height and viewBox. Absolute SVG units are converted to CSS px; missing dimensions derive from viewBox aspect ratio, with SVG's 300×150 default when no sizing metadata exists.
- Canonical assets optionally persist `intrinsic: { width, height, viewBox? }`; project validation checks positive finite dimensions and valid viewBox data. Existing assets without metadata remain compatible.
- New imported or re-added instances preserve source aspect ratio, fit within 80% of the active document, avoid upscaling and start centered. Explicit placement overrides remain supported.
- Added tests for SVG metadata parsing, raster decoder fallback, landscape/portrait/square placement, explicit transforms and ELIHK native round-trip compatibility.
- CI [#688](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51961425844) passed **206/206 Node tests**, syntax checks and the Chromium browser smoke test.

## H1 progress — integrated rotated geometry (2026-12-26)

- Connected the shared bounds resolver to hit-testing, transform controls, resize and snapping rather than leaving it as an isolated utility.
- Selection outlines and resize/rotation handles now rotate with the object. Pointer deltas are inverse-rotated into object-local axes; the opposite edge/corner remains anchored in document space, including aspect-locked resizing.
- Smart alignment uses each visible object's rotated document-space frame AABB. It snaps the stable transform frame, not uncertain paint/effect bounds.
- Resolver asset lookup now matches canonical `asset.intrinsic` data. It computes an aspect-fit image viewport but leaves raster alpha/content bounds explicitly incomplete.
- Added an optional renderer-provided visual-bounds hook for compositions. Unknown path/text/effect bounds continue to use conservative fallbacks.
- Added regression tests for local-axis resize, fixed anchors, rotated snapping, inverse-rotation hit testing and canonical intrinsic asset metadata.
- HENKEI CI [#722](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51963050083) passed **214/214 Node tests**, JavaScript syntax checks and the Chromium object-library browser smoke test.

## Source editing contract clarification (2026-12-26)

- “Open original” is a shared capability for preset-backed source objects, not a special scene-plate button. Test Hub scenes, compositions and vector presets must expose editable source definitions from Properties.
- Linked source edits propagate to all instances; per-instance overrides and transforms remain local. The source definition and links must be persistent ELIHK project data, not global-registry mutation or flattened media.
- Next task: generalize the current scene-only smart-object model to vector presets and compositions while preserving existing scene-source behaviour and legacy project compatibility.

## H1 progress — shared editable preset originals (2026-12-26)

- [x] Preserve the existing Test Hub scene-plate source editor and its linked-instance overrides.
- [x] Add persistent source records for registered vector presets and object presets. Source records retain the complete editable preset definition: defaults, parameter schema, palette and vector element templates.
- [x] Link new vector preset placements to their project source record; migrate older unlinked vector instances without losing custom parameters, palette, fill or element differences.
- [x] Resolve every linked vector instance from its source at render time. Instance changes remain local overrides; original-source changes propagate to every linked instance.
- [x] Expose OPEN ORIGINAL / BACK TO INSTANCE for vector presets, including source name, parameters, palette and editable source-element JSON.
- [x] Validate source identity, source definition, renderer version and instance references; test ELIHK persistence and legacy migration.
- HENKEI CI [#740](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51964237225) passed **219/219 Node tests**, syntax checks and the Chromium object-library browser smoke test.
- [ ] Extend the same editable-source workflow to native Test Hub composition presets. Composition transforms, timeline placement and per-instance overrides must remain separate from editable source defaults.
- [ ] Keep “Open original” consistent across scene-source presets, vector/object presets and native compositions. Do not flatten source definitions into media or use a mutable global registry as project state.

## H1 progress — editable native composition originals (2026-12-26)

- [x] Add project-persistent source records for native Test Hub Logo, Title, Text and Countdown compositions, identified by composition type and renderer version.
- [x] Link newly inserted composition layers to the shared source and migrate older unlinked layers without losing their current values.
- [x] Expose OPEN ORIGINAL / BACK TO INSTANCE for compositions. The original exposes editable parameter defaults and source effect-stack JSON.
- [x] Keep each instance's transform, start frame, FPS/timebase, custom parameters and explicit duration override independent.
- [x] Resolve composition source + instance overrides before rendering. Update effective layer snapshots for existing timeline/render readers after source or instance edits.
- [x] Validate source identity, renderer identity/version, source defaults/effects and effective linked instances; preserve ELIHK round-trip.
- [x] Add regression tests for migration, propagation, local override isolation, source-effect editing and duration derivation across per-instance FPS.
- HENKEI CI [#757](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51965205816) passed **224/224 Node tests**, syntax checks and the Chromium object-library browser smoke test.
- Follow-up: add browser smoke coverage for OPEN ORIGINAL / BACK TO INSTANCE on vector and composition instances, then revisit nested scene source editing and source-schema migration/versioning.

## Foundation readiness — diagnostics and infrastructure (2026-12-26)

- [x] Add read-only project structure, asset-integrity and combined readiness reports with deterministic issue codes and severity scopes.
- [x] Add media-family identification and project-wide media/geometry inspection with explicit confidence, unsupported and per-asset failure states.
- [x] Add provider-based geometry measurement for raster alpha, SVG DOM/viewBox, vector elements, presets, renderer content and typography.
- [x] Add reusable rational-time, coordinate-space, effect-stack, renderer-registry and cancellable job-runner contracts.
- [x] Restore the Smart Object Inspector's instance controls after original-source editing; preserve the focused inspector subtree during field commits.
- [x] Add regression coverage for CSS color-alpha composition in Test Hub render paths.

The provider-based geometry package is an opt-in measurement layer. Reconcile it with production `js/scene/transform/resolve-layer-bounds.js` before consumer migration; do not introduce a second authoritative bounds path. Diagnostics and infrastructure remain non-persistent APIs until a specific workspace integration is approved.

## Foundation integration review — merged to main (2026-12-26)

- [x] Merge the foundation-readiness package into `main` through PR [#1](https://github.com/ilyaminineli/eli_lab-henkei/pull/1); the source branch was deleted after merge.
- [x] Preserve the newer production transform-bounds resolver and existing `js/render/color/with-alpha.js` utility instead of replacing them with parallel implementations.
- [x] Keep the provider geometry package, diagnostics, rational-time, coordinate-space, generic effect-stack, renderer-registry and job-runner APIs opt-in until their contracts are reconciled with existing consumers.
- [x] Restore Smart Object Inspector instance controls after source editing, with a scoped change guard and inspector-preservation path.
- [x] Apply the existing alpha-composition helper to the Test Hub Texts renderer and add regression coverage.
- [x] Harden browser SVG measurement clones against external CSS/resource loads, including CSS-escaped URL tokens; add regression tests for stylesheet removal and safe local/raster references.
- [x] Verify the merged `main` commit `8237fc81e338a64f7ba8f03517fbff026a676fe2`: GitHub Actions [#51967606655](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51967606655) passed **273/273 Node tests**, syntax checks and Chromium browser smoke.
- [x] Verify the post-merge SVG measurement hardening at `a6c49c8999fb93bb2d3eebd91d2c4893be073235`: GitHub Actions [#51968765415](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51968765415) passed **274/274 Node tests**, syntax checks and Chromium browser smoke.

### Remaining adoption work

- [ ] Reconcile `js/scene/geometry/resolve-layer-bounds.js` and its providers with the production `js/scene/transform/resolve-layer-bounds.js`; retain one authoritative transform-bounds path.
- [ ] Add browser coverage for vector-preset and composition OPEN ORIGINAL / BACK TO INSTANCE flows. Current browser smoke covers the Test Hub scene-plate source editor; model/source tests cover vector and composition behaviour.
- [ ] Decide whether project readiness/media diagnostics should remain callable audit APIs or gain a project-open UI. Do not imply a repair workflow exists.
- [ ] Reconcile the generic effect-stack, renderer/media registries and rational-time helpers with existing production contracts before adopting them in render/timeline paths.


## HENKEI product direction — Eikyotan composition and post-production

Research baseline: [Eikyotan Production System Research](EIKYOTAN_PRODUCTION_SYSTEM_RESEARCH.md). This document is the evidence and design rationale behind the phased plan below.

The governing product goal is a local-first environment for constructing and post-producing Eikyotan from editable vector/typographic structures, external moving-image and image-sequence sources, and non-destructive treatments. It is not a generic Photoshop clone or a conventional NLE clone. The central abstraction is a reusable editable definition instantiated into compositions; “Smart Object” remains a provisional label, not the schema name.

### Core domain model (architecture prerequisite)

Implementation contract: [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md). It records the verified flat-layer/source-link baseline and the proposed C1.1–C1.5 slices.

1. **Source asset** — preserved raster/SVG/video/image-sequence/audio/font source with identity, provenance and relinking metadata.
2. **Editable definition** — versioned reusable vector object, composition recipe, typography, generator or material definition.
3. **Instance** — placement of a source/definition with independent transform, timing, visibility and property overrides.
4. **Composition/group** — ordered nested hierarchy with parent-child transforms, masks/clipping, isolation, opacity and blending.
5. **Realisation** — independent editable interpretation sharing source assets but owning its composition/timeline/graph/provenance state.
6. **Material/effect/application** — reusable material definitions, processing operations and their target/coordinate-space-specific applications remain separate.

ELIHK remains the only persistent source of truth. All operations are validated commands/atomic transactions with undo/redo and provenance. Preview/playback/export lower the same project snapshot into a backend-neutral render plan and evaluate an explicit rational frame/time. Runtime browser handles and decoded resources are never serialized.

### Updated execution sequence

- **RF5 / foundation convergence — complete:** source-to-native coverage audit, geometry-provider convergence behind the single production bounds resolver, and browser acceptance for vector-preset and native-composition OPEN ORIGINAL / BACK TO INSTANCE have passed. See GitHub Actions [#789](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52030870905) and [#799](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52031456517).
- **C1 — Native object and composition core — active:** C1.1 unified editable-definition resolution, C1.2 ELIHK v2 hierarchy/migration, C1.3 recursive rendering/parent-aware transforms and C1.4 hierarchical layer editing are complete. C1.4 passed full CI [#939](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52089143747) on `8b138059eaa0320085a4a53074a30e64fa1bfead`. The SCENE workspace now has a recursive layer tree, expand/collapse, parent/child selection, group/ungroup, reparent, sibling reorder, OUT, parent-aware canvas gestures and a group/Master Layer inspector. The Paths Crossing / Station fixture includes a native local train and local Master Layer seed/REROLL/per-slot-lock controls. Browser acceptance covers nested figure dragging without moving station architecture, station-sign reparent transform preservation, undo/redo, save/reopen and SVG/PNG still downloads. **C1.5 — group compositing, masks and effect boundaries (paused at the first integrated slice under the companion-repository boundary).** The first integrated slice is implemented on main: real SVG group blend/isolation, group-bounds clipping, vector alpha/luminance masks, and ordered group-boundary blur/drop-shadow effects, exposed in the group inspector and persisted in ELIHK. Remaining C1.5 work: richer multi-shape/source-layer masks, expanded effect/material integration, visual regression fixtures and performance/parity acceptance across representative scenes. Then C1.6 will develop reusable Smart Scene definitions and general deterministic asset variation; the current sample Master Layer is local project state, not yet a reusable linked definition. See [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md), [Sample](SAMPLE_PATHS_CROSSING_STATION.md) and [Master Layer Model](MASTER_LAYER_AND_VARIATION_MODEL.md).
- **C1.6 — Master Layer, Smart Scene and deterministic variation — proposed:** promote an editable nested composition into a reusable Master Layer; expose high-level master properties; define a linked Smart Scene source/instance adapter in the existing editable-definition system; add typed parameter bindings, deterministic seed/rule evaluation, variation profiles, curated asset slots and per-instance overrides. See [Master Layer and Variation Model](MASTER_LAYER_AND_VARIATION_MODEL.md). Depends on C1.4 hierarchical editing and C1.5 compositing.
- **C2 — Vector and editorial construction:** grow the path/shape model beyond fixed preset SVG; add semantic Eikyotan objects (ArchiveFrame, PrintedPage, IllustrationFrame, RegistrationMark, CalibrationMarks, AnnotationText, EditorialCard, SignalVisualizer, FrameMask, HatchingPattern, PrintedBorder); keep guides separate from visible artwork; establish editable text before full MV Titler Japanese typography integration.
- **C3 — External moving image and image sequences:** add external source descriptors, metadata and relinking; implement frame-accurate decode and rational time mapping; support numbered/manifest sequences and gap detection; keep sources external and runtime resources transient.
- **C4 — Materials, masks and post-production:** define reusable PaperSurface/FilmTexture/Ink and effect/application models; declare coordinate-space ownership (object, group, composition, source, output); implement mask/clipping semantics; add non-destructive per-layer/group/composition/final-output stacks; reproduce reference material treatments as independent deterministic passes.
- **C5 — Motion and nested time:** build the canonical frame engine and keyframes/interpolation/easing; animate transforms, text, masks, material parameters and procedural controls; define nested composition time domains.
- **C6 — Multitrack editing and audio:** port selected video_editor timeline interaction/model ideas only after C5; tracks/clips/source monitor/program monitor, trim/split/move, audio lanes, synchronization, waveforms and mixing all use the HENKEI project and renderer.
- **C7 — Rendering, export and integrity:** prove preview/export equivalence; SVG and PNG still-frame export are available; add PNG sequences first, then capability-checked WebCodecs video and audio mux; render queue/cancel/recovery; project package, checksums, relinking and backward-compatible migrations.
- **C8 — Eikyotan acceptance and performance:** maintain representative printed, technical, illustration/typography, moving-image/postproduction and hybrid projects; pixel/visual regression, memory/cache/frame profiling and workflow-level browser tests.

### Implementation boundary update — companion repositories

As of 2026-12-27, do not expand HENKEI's effect-processing or vector/geometry-authoring subsystems. Those capabilities are being developed in dedicated companion repositories. Keep the existing HENKEI code as an integration baseline, but defer further native effect/geometry work; HENKEI should later consume versioned outputs/adapters rather than grow duplicate implementations. Prioritise independent HENKEI systems such as source/asset lifecycle, media metadata/relinking, typography/cues, motion/time, editing and output delivery.

### Reference-project adaptation policy

- `eli_lab-video_editor`: selectively reuse realisation branching/A-B comparison, stable shared source records, timeline authoring behaviour, typed graph concepts, command transactions and provenance. Do not fork its app, copy its project schema or treat it as a replacement for HENKEI. Timeline concepts are future-facing; current mainline execution order remains governed by this HENKEI roadmap and continuation protocol.
- PhotoCraft: study pure-data document/command engine, atomic transactions/history, render-plan lowering, reference CPU compositor, backend parity, immutable snapshots and bounded tile/cache strategies. Do not import Rust/egui, Photoshop tool parity, PSD compatibility obligations or general pixel-painting scope. Adapt only what supports vector/footage composition and Eikyotan post-production in HENKEI's local browser runtime.

### Definition of completion

A capability is not complete because a registry, schema or draft UI exists. It must be connected to the canonical project/session, survive ELIHK save/load, keep source/instance semantics intact, have deterministic render/evaluation tests, pass relevant browser workflow acceptance, and be documented with real limitations. Every milestone must include an Eikyotan example proving its creative usefulness.


## VECTOR / UNFIXED — proposed workflow integration

**Status:** The workflow is actively implemented in the dedicated [eli_lab-svg-composer repository](https://github.com/ilyaminineli/eli_lab-svg-composer), on that repository's main branch. HENKEI-side integration now starts with I0/I1 in [Cross-Project Integration Roadmap](CROSS_PROJECT_INTEGRATION.md); native VECTOR adoption is scheduled under I2 and remains bounded by the existing C1 object/definition architecture. This does not block continued development in the composer repository.

The proposed SVG Composer is a workflow within HENKEI, not a standalone editor or a second project. Its initial entry point should be an internal VECTOR / UNFIXED mode within SCENE (not a new top-level workspace). It may use a focused/full-screen editing surface, but remains connected to the selected HENKEI project, definition, instance and command history.

### Product intent

A browser-native procedural vector composition environment for Eikyotan assets, editorial plates, diagrams, typography-led graphics, geometric systems and experimental visual constructions. UNFIXED contributes design methodology and visual direction—parametric construction, modular systems, controlled irregularity and non-prescriptive composition—not a separate app shell, project model or renderer.

### Shared architecture constraints

- ELIHK remains the only persistent source of truth.
- Persisted generators and preset recipes are versioned editable definitions, with stable identity, source/default parameters, palette and provenance.
- Generated output should become native editable vector objects/groups or linked editable definitions/instances in the existing scene graph—not a flattened SVG/PNG or opaque parallel document.
- Generator and preset execution must use validated project commands/atomic transactions and existing undo/redo.
- Preset stages are typed, ordered, deterministic operations with declared inputs/outputs, parameters, scope, enabled state and version. Preserve original source geometry and non-destructive operation descriptors.
- Reuse HENKEI's project assets, asset import/sanitization, layer hierarchy, selection/transforms, canonical render-plan/frame renderer, effect/material infrastructure and OUTPUT export.
- SVG serialization is an interchange/export representation; it must not replace ELIHK as the authoritative project model.
- Keep pure generator/evaluation logic separate from DOM adapters and UI. Use native HTML/CSS/JavaScript/SVG; no Python/Qt runtime or external rendering service.
- All visual output must be deterministic for an explicit seed and parameter snapshot. Preview and export must evaluate the same canonical state.
- Preserve editable text semantics and keep text objects distinct from scene plates.
- Audit source licenses and bundled fonts/assets before porting code or resources from UNFIXED or the SVG Composer source repository.

### Proposed capability areas

1. **Native SVG construction:** path/rect/circle/ellipse/line/polyline/polygon/text/tspan/textPath; defs/symbol/use; gradients/patterns; markers; clipPath/mask; SVG filters and references; transforms, viewBox, styles and paint properties. Each primitive maps to native HENKEI object/definition contracts where practical.
2. **Procedural generators:** geometric systems, modular grids, mathematical curves, fields, tilings, cellular systems, organic contours, distributions, diagrams, typography layouts and seeded pattern studies.
3. **Preset pipeline:** a typed, validated operation registry; ordered stages; per-object/group/selection scope; bypass/reorder/duplicate; parameter schema; dependency declarations; deterministic evaluation; provenance and version migrations.
4. **Composition systems:** alignment, distribution, hierarchy, responsive safe areas, modular ratios, symmetry, repetition, controlled asymmetry and variation profiles.
5. **Optical/print systems:** non-destructive blur/diffusion, halation-like glow where appropriate, grain, misregistration, ink separation, roughness, distortion, edge/contour treatment and SVG-native filter effects. Coordinate-space ownership and effects must share C1.5/C4 effect-boundary semantics rather than introduce a competing effect stack.
6. **Typography and assets:** native text layouts, font references, SVG/raster asset inputs, reusable symbol/definition slots and later Japanese typography integration through the shared typography/cue model.
7. **Workflow and interchange:** open selected editable source/instance in VECTOR; generate new construction; commit result into the active scene; preserve source link and instance overrides; serialize through ELIHK; hand off to OUTPUT for SVG/PNG. SVG import/export remains explicit interchange.

### Proposed acceptance slices (now scheduled under HENKEI I2; see Cross-Project Integration Roadmap)

- **V0 — Domain contracts:** generator definition, preset recipe, operation descriptor, deterministic evaluation context and provenance model. Audit existing registries and generic effect-stack infrastructure first; avoid duplicate registries/geometry/effect systems.
- **V1 — Native SVG primitive bridge:** create/edit representative native vector nodes and round-trip to ELIHK without flattening.
- **V2 — Seeded generator studio:** build an acceptance composition with geometric distribution, modular grid, typography/annotations and reproducible seed.
- **V3 — Typed preset pipeline:** chain geometry, composition, optical and print operations over selected groups/definitions; reorder/bypass and prove undo/redo.
- **V4 — Asset and typography inputs:** use existing canonical assets and shared text representation.
- **V5 — Full acceptance:** open-original / back-to-instance, insert generated nested group into SCENE, save/reopen ELIHK, rerender deterministically and export through OUTPUT.

The first future atomic task, after roadmap priority permits, is a code/test audit of existing vector preset definitions, composition source records, renderer adapters, generic registry/effect-stack contracts and SCENE command APIs; only then define the minimal VECTOR generator/preset schema. Do not start a duplicate app or replace the C1.5 active track.


## Cross-project integration execution

The former deferred-integration boundary is replaced by the staged I0–I5 plan in [docs/CROSS_PROJECT_INTEGRATION.md](CROSS_PROJECT_INTEGRATION.md). I0 is the next integration milestone and runs in parallel with H2. I1 defines shared contracts; I2 adopts SVG Composer's vector capabilities; I3 adopts Video Editor temporal capabilities; I4 selectively adopts missing editorial workflows; I5 validates the unified experience. The source repositories continue their own core milestones throughout. FILTERS remains excluded from I0–I4 and receives a separate final-stage adapter gate only after its standalone foundation is validated.


## I0 audit result and I1 next step

I0 is complete. The code-level capability matrix, exact companion source revisions, module mapping, test coverage, CI results, ownership decisions and blockers are recorded in [docs/INTEGRATION_CAPABILITY_MATRIX.md](INTEGRATION_CAPABILITY_MATRIX.md). I1.1–I1.3 define manifests, identity and exact time conversion; I1.4 now defines the headless atomic adapter transaction boundary in [ADAPTER_TRANSACTION_CONTRACT.md](ADAPTER_TRANSACTION_CONTRACT.md). The selective native VECTOR bridge now covers flat primitives, recursive groups/transforms and namespaced local gradients/references; the next integration work is I2.4: clip paths and masks. H2 remains a parallel product track; companion roadmaps continue independently; FILTERS remains isolated.
