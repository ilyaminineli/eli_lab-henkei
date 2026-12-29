# HENKEI — Cross-Chat Continuation Protocol

**Canonical project:** https://github.com/ilyaminineli/eli_lab-henkei  
**Working branch:** `main` only
**Current track:** H2 Motion — native object-centric animation/keyframe authoring on the canonical ELIHK timeline and frame renderer; cross-project integration I1.4 is complete; I2.1 flat primitives, I2.2 recursive groups/transforms, I2.3 gradients/references and I2.4 clip paths are closed and browser-verified (CI #1216, #1229, #1256 and #1277); I2.5 masks is next. Read docs/CROSS_PROJECT_INTEGRATION.md and docs/INTEGRATION_CAPABILITY_MATRIX.md for the sequence, evidence and ownership gates. The numeric property keyframe slice is implemented; dope-sheet, direct manipulation and canvas auto-key remain open. M1.3–M1.12 source lifecycle, media editing/playback, OUTPUT queue recovery and browser delivery acceptance are implemented. See the latest M1.12 acceptance handoff below and `docs/ROADMAP.md` for exact boundaries.  
**This file is the handoff entry point for every new ChatGPT conversation.**

## Mandatory start-of-session procedure

Before changing code, an assistant continuing this project must:

1. Read this file, `docs/CROSS_PROJECT_INTEGRATION.md` when working on I0–I5, `docs/ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md`, `docs/ROADMAP.md`, `docs/REPOSITORY_REGISTER.md`, `docs/WORKSPACES.md`, `docs/FOUNDATION_STATUS.md`, and the relevant port plan.
2. Inspect the current `main` HEAD and working tree state. Never assume the SHA in an old chat is current.
3. Inspect the actual source repository files for the milestone being worked on. Do not reconstruct source functionality from summaries or names.
4. Check existing implementations and tests before adding modules. Extend HENKEI's shared project model; do not create a second app or private state model.
5. Continue the first incomplete acceptance item in the current milestone. Do not jump ahead because another source repository looks interesting.
6. Work on `main`; do not create branches, rewrite history, force-push, or replace the architecture.
7. After implementation, run the available tests and syntax/build checks. Inspect the diff and relevant runtime flows. Never claim browser verification unless a browser test was actually run.
8. Update this file and the relevant roadmap/port plan with completed items, exact commit SHA, test results, and the next atomic task.

If repository access or tool execution is unavailable, provide a ready-to-apply implementation or precise blocker. Do not invent a successful change.

## Product and architecture invariants

- HENKEI is one local-first mixed-media composition and motion workstation.
- ELIHK is the canonical native project format and the shared persistent project model.
- Existing workspaces are views over one project, not independent applications.
- Keep source assets and provenance recoverable; avoid baking effects or flattening editable content.
- Preview and export must evaluate the same canonical state at an explicit frame/time.
- Scene plates are text-free backgrounds. Titles, subtitles, captions and other text remain independent editable layers/tracks.
- Port reusable algorithms, data, rendering primitives and workflows—not duplicate application shells, app-specific DOM, or private state.
- Keep all new persistent fields schema-versioned and backward-compatible; preserve unknown extension fields.
- Respect source licenses and bundled font/media/glyph licenses before copying assets.

## Current governing scope — 2026-12-27

The current system-wide compliance and ownership baseline is [ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md](ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md). It takes precedence over older unchecked milestone items and proposed next-task notes when those conflict with the latest companion-repository boundaries.

- C1.1–C1.4 are complete. C1.5 has a first integrated group compositing, mask and effect-boundary slice, but remains partial; C1.6 linked Smart Scene definitions are not complete.
- Do not continue HENKEI's physical-process/effect foundation while ELI LAB FILTERS owns that foundation. Keep FILTERS development isolated until it is coherent and validated; HENKEI integration is a final-stage adapter task.
- Do not create a competing vector/geometry-authoring foundation while SVG Composer / VECTOR owns that workflow. Begin only the scheduled I0/I1 audit and adapter-contract work; native VECTOR adoption is governed by I2 in docs/CROSS_PROJECT_INTEGRATION.md.
- Preserve existing HENKEI implementation as the integration baseline. Do not create parallel renderers, registries, project stores, scene graphs, timelines or application shells. SVG Composer and Video Editor remain independently developed source projects; integration is selective and must not stall their main roadmaps.
- Cross-project integration is now an explicit parallel track: I0 and I1.1–I1.3 are complete; I1.4 transactions are next, followed by I2 (SVG Composer), I3 (Video Editor temporal), I4 (Video Editor editorial) and I5 (unified acceptance). See docs/CROSS_PROJECT_INTEGRATION.md and docs/INTEGRATION_CAPABILITY_MATRIX.md. H2 continues independently. FILTERS remains isolated until its final-stage adapter gate.
- T0 — temporal transport and application Preferences — now provides frame stepping, scrubbing, pause/playback, a persisted half-open timeline.workRange and application-local settings separate from ELIHK. The playhead remains transient and canvas refreshes use the canonical frame renderer. Keyframes, source-time mapping and clip editing remain incomplete.
- M1.1 media/source lifecycle now defines a nested assets[].source contract while preserving asset.id as the only placement reference. New embedded assets have durable source identity, kind, availability, typed locator, provenance and optional rational timebase. Legacy assets are normalized in ELIHK v1/v2 migration. In-place image relinking preserves both asset and source IDs. A pure rational project-frame/source-frame mapper exists; it does not yet create clip instances or decode media.
- Latest M1.1 implementation checkpoint `ec7b04f68b7ee25e00aa47472be898675849ed0d` passed CI run #1041 (364/364 unit tests, JavaScript syntax, Chromium smoke).
- M1.2 defines adapter-driven resolution for `uri`, `relative-path`, `absolute-path` and `browser-file` locators. Runtime outcomes distinguish missing, permission denied, unsupported locator/scheme, unresolved resolver and read errors. Runtime resources are not persisted. ASSET MANAGEMENT supports user-driven browser-file relinking; the selected File is held only in session memory, while ELIHK stores a browser-file descriptor and requires reselection after reopen.
- M1.3 adds versioned image-sequence manifests on the same source record, with rational cadence, ordered original frame numbers, typed per-frame locators, explicit gaps and adapter-driven per-frame resolution. ASSET MANAGEMENT can import numbered image files into a browser-file sequence manifest; files remain session-only.
- M1.4 adds shared importer capability descriptors and ASSET MANAGEMENT import for external video, audio and font assets. Browser-native video/audio metadata readers capture rational duration and available technical metadata; fonts have explicit family/style/weight and session activation/release. SHA-256 fingerprint and metadata mismatch helpers support relink diagnostics. These are source/import contracts, not a decoder or playback implementation.
- M1.5 adds version-1 media tracks and clip instances directly to `timeline.tracks`. Clips reference the canonical asset/source IDs and store project placement separately from a rational half-open source range, explicit units (frames/samples/seconds), rational playback speed, reverse policy and source-duration clamp. Exact mapping helpers cover image sequences, video with/without known FPS, and audio with/without known sample rate. Validation rejects mismatched source identity, track kind, invalid ranges and clips that exceed project/source bounds.
- M1.6 adds a session-owned media runtime and browser-native adapters. Image-sequence frames and video frames are decoded to cacheable ImageBitmap resources; audio sources decode to AudioBuffer and derive peak waveforms. Cache keys use stable source identity plus exact source time, with byte/entry budgets and LRU eviction. ASSET MANAGEMENT registers and unregisters session resources with project changes. Runtime resources, object URLs, video elements, AudioContexts, bitmaps and waveform caches never enter ELIHK.
- M1.7 adds an IndexedDB-backed FileSystemFileHandle store outside ELIHK. ASSET MANAGEMENT can pick persistent file handles for media and image sequences, restore already-granted handles after reopening a project, and request permission renewal through RESTORE SOURCES. Ordinary file inputs remain the fallback. Sequence handles are keyed by source ID and original frame number; unused-source removal also deletes their stored handles.
- M1.8 adds the first functional EDIT surface: source monitor for embedded still/vector assets, image sequences, video, audio and fonts; timeline video/audio track creation; clip placement at the MOTION playhead; rational source-range trim and playback controls; sequence gap diagnostics; waveform display and audio preview; and MOTION-driven video frame retrieval. All changes commit through the existing project session/history and canonical `timeline.tracks` model. It deliberately does not introduce transitions, effect processing or a second timeline.
- M1.9 adds visible frame ruler and track lanes, multi-selection, clip split-at-playhead, adjacent duplicate, delete, exact rational trim, frame/clip-edge snapping, track reorder/name/mute/visibility/lock controls, and Delete / Ctrl-or-Cmd+D / S keyboard commands. Media track lock defaults are migration-safe for existing v2 projects. All edits continue through the existing project session/history.
- M1.10 adds a pure per-frame timeline evaluator and transport-driven audio scheduler. Hidden tracks are excluded, muted audio tracks are not scheduled, overlapping audio clips mix, and the last visible video clip in track/clip order is the deterministic program-monitor top layer. MOTION play/pause and work-range looping start/stop/schedule audio; source positions, reverse and playback rate are taken from the canonical clip mapper. Audio decode/permission errors are isolated and reported without blocking the scene renderer. EDIT now toggles between SOURCE and PROGRAM monitors.
- M1.11 adds composed project-frame output (canonical scene plus topmost timeline video), PNG sequence ZIP export, browser-native WebM recording with optional mixed timeline audio, output-profile frame range/resolution/FPS, and an IndexedDB-backed resumable frame queue with cancellation and project/profile fingerprint checks. If IndexedDB is unavailable, checkpoints fall back to session memory. WebM remains browser-capability dependent; PNG sequence is the portable fallback. Runtime outcomes distinguish missing, permission denied, unsupported locator/scheme, unresolved resolver and read errors. Runtime resources are not persisted. ASSET MANAGEMENT supports user-driven browser-file relinking; the selected File is held only in session memory, while ELIHK stores a browser-file descriptor and requires reselection after reopen.
- M1.12 adds persistent job history, quota/persistence diagnostics, safe terminal-history cleanup, a portable PNG sequence render manifest, browser capability probing, tokenized output names, partial WebM recorder checkpoint/recovery, and profile-level Canvas color-space/background settings. Queue records and recorder chunks remain outside ELIHK.
- Remaining M1.2 implementation item: durable browser file-handle permission storage outside ELIHK; this is grouped as M1.7. Browser acceptance and debugging are deferred until the planned milestone implementation sequence is complete. M1.6 covers runtime decoding/cache; M1.7 covers durable external permissions. Keep project time and source time distinct.
- The older H1–H6 and C1.5 execution notes below/above remain useful historical plans and acceptance references, but their effect/geometry tasks do not override this scope correction.

## Current project state at last handoff

The exact current state must be re-read from `main`; this list is a navigation aid, not authority over the repository.

- H0 shared foundation exists: project model, ELIHK, scene graph, assets, transforms, snapping, workspace shell.
- Six workspaces exist: SCENE, SCENES, MOTION, MATERIAL, EDIT, OUTPUT.
- SCENES retains the 36-entry metadata/palette registry and now inserts native scene-plate layers into the shared project. The SVG preview uses the Canvas-backed Test Hub renderer adapter.
- Seven Test Hub semantic palettes are represented.
- Composition presets are sized from the active document at insertion using shared dimension parameters. This is an initial scaling pass, not yet intelligent layout adaptation for every aspect ratio.
- The SCENE frame-range readout reports document start/end/total frames/FPS. MOTION now owns the interactive playhead, frame stepping/scrubbing/playback and persisted half-open in/out work range; keyframe authoring remains future work.
- Alignment controls live in Properties; rotation snapping is configurable and Alt bypasses snapping.
- Test Hub's 36 original scene architectures and full text-free frame composition are extracted into `js/scene/render/test-hub-scene-architecture.js` and `js/scene/render/test-hub-scene-frame.js`. A versioned `scene-plate` layer factory, ELIHK v1 validation/round-trip, Canvas-backed SVG adapter, SCENES insertion and native palette/loop/seed controls now exist. `evaluateProjectFrame` and `renderProjectFrame` provide the canonical project-frame and project-to-SVG composition contracts. SCENE preview and OUTPUT still-frame export use this path. MOTION transport now refreshes the same canvas renderer at explicit frames. Keyframe/curve authoring and PNG-sequence/video delivery remain open.
- Subtitle cue authoring, full Japanese typesetting, keyframe/curve editing, source-time mapping, external video/audio/image-sequence/font lifecycle, multitrack editing and final video export are not complete merely because their source repos are registered.
- Application Preferences are stored in a separate versioned local preference record (henkei:preferences:v1), not in ELIHK. New-project defaults do not mutate existing or imported projects.
- MOTION transport uses timeline.workRange as an inclusive-start/exclusive-end interval. Current playhead and playing state are transient workspace state; every visible frame is evaluated through the canonical project-frame renderer.

## Historical source-port execution plan (not the current priority order)

The H1–H6 sequence below records the original Test Hub, material, motion and editing port plan. It is retained as source/acceptance history, not as authorization to resume every unchecked item. Follow the current governing scope above and the Architecture & Production Compliance Audit when selecting work. In particular, do not resume HENKEI effect/geometry foundation tasks assigned to FILTERS or SVG Composer.

### H1 — Native Scene Studio

**H1.1 Source extraction**

- Inspect `eli_lab-test-hub/index.html` and its scene-rendering script in full.
- Extract the original 36 scene descriptors and every scene drawing branch; preserve their geometry and scene identity.
- Extract the actual drawing helpers, palettes, temporal parameters, transitions and analogue movement. Record source line/function boundaries and dependencies.
- Do not approximate or replace original scenes with generic gradients/shapes.
- Remove DOM selectors, UI state, wall-clock assumptions and export-specific side effects from the renderer. Inject an explicit descriptor, dimensions, frame/time, palette and deterministic seed.
- Preserve the text-free scene-plate contract.

**H1.2 Native renderer**

- Implement a pure deterministic renderer usable by both preview and export.
- Support arbitrary document dimensions/aspect ratios. Recompose scene geometry using explicit layout rules; avoid blind non-uniform stretching.
- Add a native `scene-plate` layer/source type to the shared scene graph and ELIHK serialization.
- Store source scene ID, renderer version, parameters, palette overrides, seed, duration/timebase and transform. Multiple instances must be independent.
- [x] Add SCENES insertion, selection and independent multi-instance transform support.
- [ ] Add scene-plate-specific palette, loop-duration and grain-seed parameter editing.
- Add deterministic frame snapshots/tests at 16:9, 4:3, 1:1 and 9:16.
- Confirm save/load round-trip and preview/export pixel equivalence for the same frame.

**H1.3 Composition adaptation**

- Audit every composition preset and title recipe individually.
- Define per-preset responsive layout strategy: anchor-based, proportional, safe-area, typographic reflow or explicit alternate composition.
- Ensure title text remains inside safe areas and maintains hierarchy at portrait/square/landscape.
- Add tests that validate geometry and safe-area bounds at all supported aspect ratios.

### H2 — Shared Motion and Typography

**H2.1 Frame engine**

- Implement project frame/timebase, current frame, playback range, playhead, deterministic evaluation, keyframes, interpolation and easing.
- Keep frame range, editable in/out range and playback position as distinct concepts.
- Make the visible frame ruler interactive only when its model and operations are implemented.

**H2.2 Titles and logo motion**

- Inspect `eli_lab-mv-titler` and Test Hub Titles/Logo source.
- Port title composition recipes, text layout, SVG artwork handling, logo motion studies and reveal behaviours as native editable layers/presets.
- Retain source SVG geometry as assets; don't flatten into bitmaps.
- Separate content, typography, layout, palette, animation and timing parameters.

**H2.3 Japanese typography and subtitles — MV Titler reference**

- Use `eli_lab-mv-titler` as the implementation reference; do not use Kanji Animator.
- Keep original text/cue data separate from generated ruby/furigana and rendered glyph output.
- Support Japanese-aware line breaking, explicit and dictionary furigana, true vertical Japanese layout, and Japanese-capable font fallback.
- Port MV Titler's separation of parser, cue model, layout/generation, motion evaluation, Canvas preview and deterministic export.
- Keep seeded variation reproducible; use one target graph for character/word/line choreography and separate layout metrics from animation.

**Out of scope**

- Character/face rigs, phoneme rigs and anatomy systems are not part of HENKEI.
- `eli_lab-kanji-animator` is not an implementation reference; its final implementation was non-working.

### H3 — Material and Generative Visuals

- Port Test Hub analogue transport as non-destructive deterministic effects: grain, dust, scratches, gate weave, registration drift, exposure line and light leak.
- Inspect AVTranslator's visual grammar, generators, modulation, composition, audio analysis and performance controls.
- Inspect Waveforming, Math Cover Generator and Pattern Generator for scalar fields, coupled methods, waveform-driven geometry and repeatable pattern systems.
- Use explicit seeds and deterministic frame evaluation. Keep audio-reactive inputs abstracted behind a source/automation contract.
- Do not port Python/Qt application shells into the browser runtime.

### H4 — Edit and Subtitles

- Implement multitrack timeline model, clips, trim/split, transitions and synchronization.
- Inspect MV Titler parser, renderer, subtitle fixtures and Japanese ruby/furigana.
- Implement editable subtitle cues and style presets: font, weight, size, fill, outline, shadow, background, placement, margins, line spacing, reveal, per-cue overrides and word emphasis/karaoke timing.
- Support SRT/VTT/ASS import/export. Keep cue data separate from rendered output.
- Render subtitles through the same canonical frame renderer; ensure preview and export match.

### H5 — Output

- Deterministic render queue, stills, transparent PNG sequences, video, audio muxing and recovery.
- Shared output profiles and validation.
- Export captions/subtitles as sidecar files or burn-in.
- Add regression tests for project round-trip and deterministic output.

### H6 — Integration and performance

- Review JIHANKI/archive provenance, asset integrity, spatial presentation and metadata patterns.
- Review MIDI Sequencer/Reawarp timing, event and modulation models.
- Review Multimedia Framework for asset validation, production pipeline and workspace patterns.
- Integrate only capabilities that fit HENKEI's purpose and architecture.

## UI reference sources

Consult [`docs/UI_REFERENCES.md`](UI_REFERENCES.md) when designing or revising workspace UI. It records VibeUI and VibePrompts as external pattern libraries and defines how to adapt examples without overriding HENKEI's visual language or architecture. References are inspiration; inspect specific examples and document the chosen adaptation.

## Repository source map

See `docs/REPOSITORY_REGISTER.md` for the full list. Core references:

- Test Hub (primary visual/rendering reference): https://github.com/ilyaminineli/eli_lab-test-hub
- MV Titler (primary typography/Japanese text/motion reference): https://github.com/ilyaminineli/eli_lab-mv-titler
- AVTranslator: https://github.com/ilyaminineli/eli_lab-av-translator
- Waveforming: https://github.com/ilyaminineli/eli_lab-waveforming
- Math Cover Generator: https://github.com/ilyaminineli/eli_lab-math-cover-generator
- Reawarp: https://github.com/ilyaminineli/eli_lab-reawarp
- Multimedia Framework: https://github.com/ilyaminineli/eli_lab-multimedia-framework
- MIDI Sequencer: https://github.com/ilyaminineli/eli_lab-midi-sequencer
- JIHANKI: https://github.com/ilyaminineli/jihanki-site

## Definition of done for each atomic task

A task is not complete until:

- The native HENKEI workflow is connected to the existing project/session and workspace navigation.
- Data persists correctly through ELIHK save/load.
- No source app DOM, duplicate project state or hidden global dependency has leaked into the implementation.
- Unit tests cover important algorithms and edge cases.
- Existing tests pass.
- The UI reflects actual capability and does not advertise placeholders as working tools.
- Relevant docs, roadmap and this handoff are updated.
- The exact commit SHA and verification evidence are recorded.


## I1.2 identity mapping handoff — 2026-12-29

I1.2 is complete. Read `docs/SOURCE_IDENTITY_MAPPING.md` and `docs/I1_CONTRACT_BASELINE.md` before proceeding.

- Shared schema: `schemas/source-identity-map.v1.schema.json`.
- SVG map: `interchange/identity-maps/svg-composer-v1.json`; pinned fixture includes nested nodes, gradient references, a reusable `symbol`/`use` instance and structural locators for anonymous gradient stops.
- Video map: `interchange/identity-maps/video-editor-v1.json`; covers project assets shared across realisations, composition-owned cloned identities, tracks/clips, automation/motion/time-remap points and ownership links.
- Registry storage: `ELIHK.extensions["org.eli-lab.interchange.identity.v1"]` with `{ format: "ELI-LAB-IDENTITY-REGISTRY", version: 1, maps: [...] }`.
- Identity rules: scoped source keys; one-to-one target identities; reversible lookup; explicit owner/reference links; clone lineage; shared project assets; allocate IDs once and persist them. Anonymous source children remain structural locators, not fake stable IDs.
- HENKEI CI #52408873325 passed 459/459 tests, syntax checks and all browser acceptance jobs. SVG Composer CI #52408912357 passed 77/77 tests, syntax checks and browser acceptance.
- No source-to-native import command was added. Materialization remains I2/I3 after I1.4. Keep all unknown or not-yet-equivalent semantics in the namespaced extension.

**Next atomic task:** I1.3 — define and test exact rational conversion from Video Editor's 141,120,000 ticks/second to HENKEI project frames and source-local units. Start by auditing HENKEI's existing rational source-time mapper and Video Editor's frame/tick conversion; reject non-integral frame boundaries rather than rounding through floating-point seconds.


## I1.3 rational time conversion handoff — 2026-12-29

I1.3 is complete. Read `docs/INTERCHANGE_TIME_CONVERSION.md` and its schema/fixture before I1.4.

- The Video Editor clock is fixed at 141,120,000 integer ticks per second.
- `js/core/media/rational-time-conversion.js` uses BigInt for reduced rational arithmetic, tick/frame conversion, source-unit conversion and point mapping. It rejects fractional exact boundaries, overflow and invalid rates rather than rounding.
- ELIHK v2 supports optional `settings.frameRate: { numerator, denominator }` as the exact project-rate authority. `settings.fps` remains the compatibility number. Legacy numeric FPS is interpreted from its decimal spelling (e.g. 29.97 = 2997/100), not silently reinterpreted as 30000/1001.
- The exact rational setting is used in media-track validation, clip creation, editing/splitting, timeline evaluation, preview, video-frame access and audio position requests.
- Piecewise Video Editor time-remap point IDs, interpolation, local frame positions and rational source positions are retained; mapping is marked extension-required because the present HENKEI media-clip model is affine.
- HENKEI CI #52418519066 passed 471/471 tests, syntax checks and all three browser acceptance jobs. Video Editor CI #52417824516 passed its model/script checks and viewer browser acceptance. I1.3 implementation checkpoint: `4e7c64e27cd5d17c4e51a6812ab05429a03cb78a`; final verification: HENKEI CI #52418519066.

**Next atomic task:** I1.4 — specify and test preview/validate/commit/cancel/undo/redo/idempotency transaction semantics. Keep adapters headless; no actual I2/I3 bridge until I1 closes.

## Session handoff record

At the end of every session, append a concise entry:

- Date:
- Starting `main` SHA:
- Ending `main` SHA:
- Milestone / atomic task:
- Files changed:
- Tests/build/browser checks and results:
- Known limitations or blockers:
- Next exact task:

Never write “continue with the rest” as the only next step. Name the next concrete source file/module and expected deliverable.

## Session handoff — 2026-12-26

- Starting `main` SHA: `11fa4833cd3c2ff3a2655bace1326f06b3b46063`
- Implementation checkpoint SHA: `8c12c94e3f7ee89c6416d7216a131704b44bc6f3` (geometry module, injected-context fix and passing test harness)
- Milestone / atomic task: H1.1 — extract original Test Hub scene architecture drawing branches and primitive helpers.
- Files changed: `js/scene/render/test-hub-scene-architecture.js`; `tests/test-hub-scene-architecture.test.js`; this handoff, `docs/ROADMAP.md` and `docs/TEST_HUB_PORT_PLAN.md`.
- Tests/build/browser checks and results: GitHub Actions run [#237](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51874831378) passed: `npm test` 45/45 and JavaScript syntax check passed. Added three Node tests (36 scene kinds × three aspect ratios, deterministic repeated evaluation, invalid-input guards). Static source audit confirms 36 unique source branches and no DOM, wall-clock, animation-frame or random references in the extracted module. No browser test was run.
- Known limitations or blockers: the extracted module draws only the original scene architecture; it does not yet render the background/haze, time-cycle, transitions or analogue finish and is not wired to the project model or UI. The Test Hub source repository has no root LICENSE file.
- Next exact task: extract the source composition loop and its background/haze, temporal transition and gate-movement logic from `eli_lab-test-hub/index.html` into a deterministic wrapper accepting explicit frame/time, dimensions, descriptor and palette inputs; add tests for fixed-time frame output before beginning native scene-plate insertion.

## Session handoff — 2026-12-26 (H1.1 full-frame renderer)

- Starting `main` SHA: `183fdf6cf2db74d0107080e8ee5816ebb0f5d9af`
- Ending implementation SHA: `ec0a7870ee19877d1a3c2a3e136e8ea50b3331fc` (documentation commits follow)
- Milestone / atomic task: H1.1 — extract the complete deterministic Test Hub scene frame composition after the geometry-only checkpoint.
- Files changed: `js/scene/render/test-hub-scene-frame.js`; `tests/test-hub-scene-frame.test.js`; `docs/CONTINUATION.md`; `docs/ROADMAP.md`; `docs/TEST_HUB_PORT_PLAN.md`.
- Tests/build/browser checks and results: GitHub Actions run [#248](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51875254645) passed 54/54 tests and the JavaScript syntax check. Tests cover all 36 kinds at landscape, square and portrait dimensions, deterministic inputs, explicit temporal change, transition overlay, seeded grain, shared palette integration and invalid inputs. No browser test was run.
- Known limitations or blockers: this is a pure Canvas 2D frame renderer, not yet connected to the existing SVG scene preview, native project layer model, SCENES insertion or ELIHK round-trip. The host must supply a Canvas 2D context and may cache/inject the seeded grain tile. The source Test Hub repository has no root LICENSE file.
- Next exact task: H1.2 / first atomic item — define a versioned `scene-plate` layer/source contract in the existing shared scene model. Inspect `create-layer.js`, `validate-project.js`, `render-layer.js`, `render-scene.js`, and the current SCENES workspace bindings. Add source scene ID, renderer version, parameter overrides, palette ID/overrides, grain seed, duration/timebase and normal transform/visibility fields; validate these fields without breaking legacy ELIHK v1 projects or unknown extensions. Add create/validate/serialize/parse round-trip tests before wiring UI insertion or claiming preview/export parity.

## Session handoff — 2026-12-26 (H1.2 scene-plate data contract)

- Starting `main` SHA: `ec0a7870ee19877d1a3c2a3e136e8ea50b3331fc`
- Ending implementation SHA: `be985aa49cbb5fbb4b4e423ee6289ae158776f90` (documentation commits follow)
- Milestone / atomic task: H1.2 — introduce the versioned native scene-plate layer contract and ELIHK v1 validation/round-trip.
- Files changed: `js/scene/model/create-layer.js`; `js/scene/model/create-scene-plate-layer.js`; `js/core/project/validate-project.js`; `tests/scene-plate-project.test.js`.
- Tests/build/browser checks and results: GitHub Actions run [#252](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51875602286) passed 59/59 tests and JavaScript syntax checks. The first test runs exposed two test expectation issues (default duration must follow overridden loop seconds; extension field assertion must target the cloned layer in the project). Both were corrected before the passing run. Legacy ELIHK v1 projects without scene plates remain valid. No browser test was run.
- Known limitations or blockers: scene plates are now model data only. `renderLayer` still does not rasterize scene plates into the SVG workspace; the SCENES library remains a selector/preview-only panel and does not insert layers. No preview/export parity is claimed.
- State at the end of this checkpoint: the Canvas-backed SVG adapter and SCENES insertion were still pending; those tasks are completed in the next handoff entry.

## Session handoff — 2026-12-26 (H1.2 Canvas adapter and native insertion)

- Starting `main` SHA: `1c7d2eb25f3a4fd5040a8fe916d6625f06bad708`
- Implementation commit SHA: `7d3d318605c1308273bf92db0c23171df07334fb`
- Milestone / atomic task: H1.2 — connect the native scene-plate model to the existing SVG preview and insert from SCENES through the shared project session.
- Files changed: `js/scene/render/create-test-hub-scene-plate-renderer.js`; `js/scene/render/render-layer.js`; `js/scene/render/render-scene.js`; `js/scene/ui/render-scene-workspace.js`; `js/scene/ui/bind-scene-workspace.js`; `js/scene/ui/bind-test-hub-scene-library.js`; `js/scene/ui/handle-add-scene-plate.js`; `js/app/start-application.js`; `index.html`; `tests/test-hub-scene-plate-renderer.test.js`; `tests/scene-plate-insertion.test.js`.
- Tests/build/browser checks and results: GitHub Actions run [#265](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51926804423) passed `npm test` 67/67 and `find js tests -name '*.js' -print0 | xargs -0 -n1 node --check`. Tests cover layer-to-SVG adaptation, explicit frame/timebase, start/duration boundaries, palette merging, grain/frame cache reuse, native render dispatch and independent multi-instance insertion. No browser/manual visual QA was run.
- Known limitations or blockers: the preview reads `timeline.currentFrame` when available and defaults to frame 0 because the MOTION playhead/playback model is not implemented. Per-plate palette, loop and grain-seed controls are not yet exposed in the inspector. No preview/export pixel parity is claimed. The source Test Hub repository has no root `LICENSE` file.
- Next exact task: extend `js/scene/ui/render-layer-inspector.js` and `js/scene/ui/bind-scene-workspace.js` with validated controls for a selected scene plate's `paletteId`, `paletteOverrides`, `parameters.loopSeconds` and `grainSeed`. Persist changes through the existing project session and cover save/load plus independent-instance behavior; do not add private SCENES state.

## Session handoff — 2026-12-26 (H1.2 inspector and deterministic ratio fixtures)

- Starting `main` SHA: `23b53b7e1a5a98001f6465fe8690c5490f328255`
- Ending source/test SHA: `ffddc9ed37afbfb28303b0b2fc734688b54adb17`
- Milestone / atomic tasks: H1.2 — scene-plate parameter inspector, corrected HENKEI source scope, and deterministic frame evaluation across four document ratios.
- Files changed: `js/scene/ui/render-layer-inspector.js`; `js/scene/ui/bind-scene-workspace.js`; `js/scene/ui/render-scene-plate-controls.js`; `js/scene/ui/handle-scene-plate-change.js`; `tests/scene-plate-controls.test.js`; `tests/test-hub-scene-frame.test.js`; `docs/ROADMAP.md`; `docs/CONTINUATION.md`; `docs/REPOSITORY_REGISTER.md`; `docs/TEST_HUB_PORT_PLAN.md`.
- Tests/build/browser checks: GitHub Actions [#269](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51930783436) passed 71/71 tests plus syntax checks for scene-plate inspector, validation, independent-instance behavior and ELIHK v1 round-trip. GitHub Actions [#270](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51930875539) passed 71/71 tests plus syntax checks after expanding all 36 scene-kind deterministic tests to 16:9, 4:3, 1:1 and 9:16. The ratio fixture compares repeated Canvas command traces under identical explicit time/palette inputs; it is not a browser pixel snapshot. No browser/manual visual QA was run.
- Source decisions: Test Hub is the rendering/visual baseline, including explicit deterministic frame evaluation, phase-locked loop timing, text-free plates and restrained analogue transport. MV Titler is the typography/Japanese text reference, including separate cue/text data, layout, motion, ruby/furigana, vertical layout and deterministic Canvas preview/export. Face/character rigs are out of scope; Kanji Animator is excluded as a non-working implementation reference.
- Known limitations: HENKEI still has no canonical OUTPUT frame renderer; no preview/export pixel parity is claimed. The MOTION playhead/playback system is not implemented, so scene preview defaults to frame 0. No browser pixel snapshots were taken. Test Hub has no root `LICENSE` file.
- Next exact task: inspect the current SVG scene renderer and OUTPUT workspace contracts, then define a canonical project-frame evaluator shared by SCENE preview and future OUTPUT rendering. Start with `js/scene/render/render-scene.js`, `js/scene/render/render-layer.js` and the OUTPUT workspace files; retain one rendering path and explicit frame context.

## Session handoff — 2026-12-26 (canonical project-frame evaluation)

- Starting `main` SHA: `88bd1f24821eb5ecf92e23a12b2176297f44b98f`
- Ending implementation SHA: `170562d074fa4f431a9eda5d23a41ff7c66c15ea`
- Milestone / atomic task: H1.2 — define the canonical project-frame context and shared project-to-SVG rendering entry point.
- Files changed: `js/core/timeline/evaluate-project-frame.js`; `js/scene/render/render-project-frame.js`; `js/scene/render/create-test-hub-scene-plate-renderer.js`; `js/scene/ui/render-scene-workspace.js`; `tests/project-frame-evaluation.test.js`.
- Tests/build/browser checks: GitHub Actions [#273](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51931323981) passed the unit-test step and JavaScript syntax check. The test suite now includes canonical frame evaluation, scene selection/dimensions, frame-range validation and the shared renderer hand-off. No browser/manual visual QA was run.
- Architecture: `evaluateProjectFrame(project, { frame, sceneId })` is the immutable project timebase contract. `renderProjectFrame({ svg, project, sceneId, frame })` is the single composition entry point; SCENE uses it. OUTPUT must call the same entry point and may only add serialization/encoding around its SVG result.
- Known limitations: OUTPUT remains a draft surface with no delivery adapter; the playhead defaults to frame 0; no preview/export pixel parity or browser pixel snapshot is claimed.
- Next exact task: implement an OUTPUT still-frame SVG export adapter that creates an offscreen SVG surface, calls `renderProjectFrame` with an explicit scene ID/frame, and serializes that same SVG. Add deterministic tests for SVG dimensions, scene/layer content, and frame selection; do not add an independent layer renderer.

## Session handoff — 2026-12-26 (OUTPUT SVG still-frame export)

- Starting `main` SHA: `7ca8ee5459e4f21bd1ac4b2b2b933180230796e5`
- Ending implementation SHA: `c4b7c6a0a4396304af72e6430c8de465d4b87c4d`
- Milestone / atomic task: H5 — first OUTPUT delivery path: deterministic SVG still-frame export using the canonical project renderer.
- Files changed: `js/output/create-svg-frame-exporter.js`; `js/output/bind-output-workspace.js`; `js/scene/render/render-scene.js`; `js/app/start-application.js`; `index.html`; `css/controls.css`; `tests/svg-frame-export.test.js`.
- Tests/build/browser checks: the first run exposed a missing `dataset` property in the fake SVG DOM test fixture; corrected. GitHub Actions [#276](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51931570347) then passed 78/78 tests and JavaScript syntax checks. No browser/manual download QA was run.
- Architecture: OUTPUT creates an offscreen SVG, calls `renderProjectFrame({ project, sceneId, frame })`, serializes the result and downloads it. Editor frame/safe-area guides and the empty-scene placeholder are excluded from delivery. No duplicate layer renderer or output-only project state was added.
- Known limitations: SVG still-frame only. PNG raster export, image sequences, video, audio muxing and browser verification remain incomplete. MOTION playback still defaults to the project frame fallback (frame 0 unless a frame is supplied).
- Next exact task: implement PNG still-frame export by rasterizing the SVG produced by the same `renderProjectFrame` path at the selected scene's exact dimensions. Inject image decode, canvas creation and download adapters so it remains testable without browser globals; do not add a second project/layer renderer.

## Session handoff — 2026-12-26 (priority reset: complete Test Hub renderer port)

- Starting `main` SHA: `0928795aa91be058c1da56c46ab2bf8d79676c5f`
- Ending planning SHA: `[pending]`
- Milestone / atomic task: RF0 planning — reset execution priority from incremental OUTPUT work to a complete reusable Test Hub renderer/effects port.
- Source audit: Test Hub has five rendering desks (Scenes, Titles, Logo, Countdown, Texts). Their browser renderers are embedded in `index.html` across the source script regions; Python/Playwright scripts are delivery automation, not a runtime to port. Analogue finish is repeated across desks and must become shared, parameterized effects.
- Files changed: `docs/RENDER_ENGINE_PORT_PLAN.md`; `docs/ROADMAP.md`; `docs/CONTINUATION.md`; `docs/TEST_HUB_PORT_PLAN.md`.
- Tests/build/browser checks: documentation-only change; no implementation tests run. Latest implementation baseline remains CI #276 (78/78 tests and syntax checks).
- Architecture decision: build a reusable `js/render/` foundation around deterministic project-frame evaluation, composition and non-destructive effect stacks. Keep `js/scene/render/` as the HENKEI scene/layer integration boundary. Port renderer capabilities, not Test Hub's app shell, DOM controller, UI state or second project model.
- Scope: Scenes (36), analogue transport, palettes, Titles, Logo, Countdown and Texts. Keep Japanese typography implementation anchored to MV Titler. Face rigs remain out of scope.
- Next exact task: define the shared render-input and effect-descriptor contracts in `js/render/core/` and `js/render/effects/` from the completed source inventory. The contract must support explicit project frame/time/FPS/dimensions, deterministic seed, semantic palette roles, effect ordering, per-effect parameters and backend context without DOM or scheduler dependencies.

## Session handoff — 2026-12-26 (RF0 source inventory)

- Source revision audited: `eli_lab-test-hub/main` `d80bde3a96b93b471aefdedfcf63a8e6f8550ee3`.
- HENKEI planning baseline: `34476188579822628c9435ab46403e5b1bbe71de`.
- Completed: mapped the source line boundaries for Scenes, Logo, Titles, Countdown and Texts; identified reusable drawing/easing/layout/sequence functions, DOM/scheduler/storage dependencies, export-only APIs, source data registries and SVG artwork assets. Added the source-to-native table and runtime dependency audit to `docs/RENDER_ENGINE_PORT_PLAN.md`.
- RF0 source inventory and provenance items are complete. Shared render-input/effect descriptor contracts remain pending.
- Next exact task: define backend-aware but deterministic render context and serializable effect descriptor contracts. Do not extract a generic analogue stack until effect inputs/order and scene-renderer compatibility are explicit.

## Session handoff — 2026-12-26 (RF0 contracts complete)

- Starting implementation SHA: `5148920027a8d44c85bb7e6aebb2ee441626a7b9`
- Ending implementation SHA: `9ddee8a43719720e0afff41c7be01af1ab610c95`
- Milestone / atomic task: RF0 — complete Test Hub source inventory and define shared render/effect contracts.
- Files changed: `js/render/core/create-render-context.js`; `js/render/effects/create-render-effect-descriptor.js`; `js/render/effects/normalize-render-effect-stack.js`; `tests/render-foundation-contracts.test.js`; `docs/RENDER_ENGINE_PORT_PLAN.md`; `docs/CONTINUATION.md`; `docs/ROADMAP.md`.
- Tests/build/browser checks: GitHub Actions [#281](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932299942) passed 83/83 tests and JavaScript syntax checks. No browser QA was run.
- Contracts: immutable render context wraps canonical frame identity/timing/dimensions and explicit backend/palette/seed inputs. Effect descriptors are versioned JSON-compatible data with stable instance identity, enabled state, order, optional seed and parameter object. Stack normalization validates IDs and stable-sorts effects.
- Known limitations: the effect registry/executor is not implemented; no Test Hub effect has been generalized or attached to native project layers yet. Existing scene rendering remains unchanged.
- Next exact task: RF1 — implement deterministic phase/easing/seed utilities plus a registry/executor for render effects, integrate `createRenderContext` into `renderProjectFrame`, and prove the existing 36-scene frame fixtures remain deterministic and unchanged.

## Session handoff — 2026-12-26 (RF1 deterministic core and effect executor)

- Starting implementation SHA: `9ddee8a43719720e0afff41c7be01af1ab610c95`
- Ending implementation SHA: `f04256446ce070508f5912362d906e2bf1f8e5a5`
- Milestone / atomic task: RF1 — deterministic render utilities, backend-aware context, runtime effect registry and ordered effect executor.
- Files changed: `js/render/core/deterministic-time.js`; `js/render/core/seeded-random.js`; `js/render/effects/create-render-effect-registry.js`; `js/render/effects/render-effect-stack.js`; `js/scene/render/render-project-frame.js`; `tests/render-foundation-contracts.test.js`; `tests/project-frame-evaluation.test.js`.
- Tests/build/browser checks: CI [#284](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932486840) passed 88/88 tests and JavaScript syntax checks. Follow-up CI [#285](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932556672) includes explicit assertions that the render context reaches the layer renderer; it was queued at handoff. No browser QA was run.
- Architecture: one canonical frame context is wrapped in a backend-aware immutable render context; effect data is serializable and separate from runtime effect functions. The executor is synchronous and seeded; no DOM, wall clock, RAF or unseeded randomness is introduced.
- Known limitations: effect registry is not yet populated with Test Hub visual effects; no native project effect stack is persisted or shown in MATERIAL yet. The current scene-frame renderer remains unchanged.
- Next exact task: complete RF1 golden-frame fixture baseline for representative source scenes and all 36 at the four target ratios; then start RF2 by extracting the analogue effects (grain, dust, scratches, gate weave, registration drift, exposure line, light leak, haze, vignette and paper veil) into independent registered implementations without changing source draw order or scene output.

## Session handoff — 2026-12-26 (RF1 complete: render core and frame baselines)

- Starting implementation SHA: `f04256446ce070508f5912362d906e2bf1f8e5a5`
- Ending implementation SHA: `753f142a20775ef0bff2b0b28b241d55780ab065`
- Milestone / atomic task: RF1 — deterministic shared render core, runtime effect registry/executor, canonical context hand-off and scene-frame regression baseline.
- Files changed: `js/render/core/deterministic-time.js`; `js/render/core/seeded-random.js`; `js/render/effects/create-render-effect-registry.js`; `js/render/effects/render-effect-stack.js`; `js/scene/render/render-project-frame.js`; `tests/render-foundation-contracts.test.js`; `tests/project-frame-evaluation.test.js`; `tests/test-hub-scene-frame.test.js`; `tests/fixtures/test-hub-scene-frame-baseline.js`.
- Tests/build/browser checks: GitHub Actions [#288](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932757053) passed 90/90 tests and JavaScript syntax checks. The follow-up render-context hand-off run [#285](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932556672) also passed. No browser QA was run.
- Baseline: captured 144 Canvas command-trace hashes (36 scenes × four ratios) at fixed time 3.25 seconds, 24-second loop and Nonbinary palette. This locks the current HENKEI renderer before refactoring; it is not a pixel snapshot or pixel-level comparison with Test Hub's original browser output.
- Architecture: `js/render/` now contains immutable render context, deterministic timing/easing/seed utilities, serializable effect descriptors, runtime registry and synchronous ordered executor. `renderProjectFrame` creates and propagates the context. Existing scene drawing is unchanged.
- Known limitations: the registry has no Test Hub effect implementations yet; effect stacks are not yet persisted on project layers or exposed in MATERIAL. Titles, Logo, Countdown and Texts remain unported.
- Next exact task: RF2.1 — extract the source's analogue finish from `js/scene/render/test-hub-scene-frame.js` into registered effect modules. Start with grain, dust/scratches and light leak/vignette; preserve the original composition order and make the existing 144 command-trace fixtures pass unchanged. Keep scene-specific snow/fog and architecture in the scene compositor unless the source audit proves they are reusable effects.

## Session handoff — 2026-12-26 (RF2.1 — reusable scene finish effects)

- Starting `main` SHA: `1719b52382a127986e426087a436025707744a32`
- Ending `main` SHA: `eb943f13b1cd43d106c0ea78889e45b3dcdf8d44`
- Milestone / atomic task: RF2.1 — introduce staged effect execution and extract the Test Hub scene analogue finish into reusable registered effects.
- Files changed: `js/render/effects/create-render-effect-descriptor.js`; `js/render/effects/normalize-render-effect-stack.js`; `js/render/effects/render-effect-stack.js`; new `js/render/effects/canvas2d/test-hub-analogue-effects.js`; `js/scene/render/test-hub-scene-frame.js`; `tests/render-foundation-contracts.test.js`; `tests/test-hub-scene-frame.test.js`; `docs/RENDER_ENGINE_PORT_PLAN.md`; `docs/ROADMAP.md`; this handoff.
- Tests/build/browser checks: GitHub Actions [#298](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51933569857) passed 95/95 tests and all JavaScript syntax checks. All 144 scene/ratio command traces still match their captured baseline. No browser visual QA was run.
- Architecture: effects now declare one of five stages — underlay, pre-composition, post-composition, finish or transition. Stage order is deterministic; local effect order and authored ties remain stable. Render-time resources are injected separately from serializable effect descriptors.
- Extracted effects: dust/scratches, light leak, film grain, paper veil, vignette and frame edge. The scene compositor still owns architecture, environmental snow/fog, background composition, gate movement, and transition capture. The existing grain texture factory remains injected and cached by the scene adapter.
- Known limitations: effect descriptors are not yet persisted on project layers/shared adjustment layers or exposed in MATERIAL. The current test proves HENKEI command-trace preservation, not pixel parity against Test Hub's original browser output.
- Next exact task: RF2.2 — extract gate weave and reusable optical haze/registration treatments into the pre-composition and underlay stages, retaining scene-specific snow/fog and scene architecture in the compositor and keeping all 144 command-trace fixtures unchanged.

## Session handoff — 2026-12-26 (RF2.2 — staged gate weave and optical underlay)

- Starting `main` SHA: `efc44cce15f9c2a145946dc6ea25f8e6ad3b5873`
- Ending implementation SHA: `33d00e8df9d0eec7c9dd528842f58aacec17d47e`
- Milestone / atomic task: RF2.2 — extract gate weave, optical haze and registration drift into reusable staged effects.
- Files changed: `js/render/effects/canvas2d/test-hub-analogue-effects.js`; `js/render/effects/create-render-effect-descriptor.js`; `js/scene/render/test-hub-scene-frame.js`; `tests/test-hub-scene-frame.test.js`; `docs/RENDER_ENGINE_PORT_PLAN.md`; `docs/ROADMAP.md`; this handoff.
- Tests/build/browser checks: GitHub Actions [#306](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51937365486) passed unit tests and all JavaScript syntax checks. The 144 scene/ratio command-trace fixture remains unchanged.
- Extracted effects: `gate-weave` (pre-composition), `optical-haze` (underlay), `registration-drift` (underlay). Source draw order is retained. Environmental snow/fog remain scene-specific. The fog gradient helper remains in the scene compositor.
- Pipeline stage order: pre-composition → underlay → post-composition → finish → transition.
- Limitations: no browser visual QA; no pixel comparison against Test Hub original; no project-level effect stack persistence or MATERIAL controls yet.
- Next exact task: RF2.3 — inspect the native project/layer model, validation, ELIHK persistence and MATERIAL workspace, then define where effect stacks belong without duplicating project state or render entry points. Consider per-layer stacks and shared adjustment layers only if both fit existing architecture.

## Session handoff — 2026-12-26 (RF2.3 — native scene-plate effect stacks)

- Starting `main` SHA: `33d00e8df9d0eec7c9dd528842f58aacec17d47e`
- Ending implementation SHA: `f76066beb1f781508879a8cfa36185061c3cd52f`
- Milestone / atomic task: RF2.3 — make the analogue effect stack persistent project data and evaluate it through the existing scene-plate renderer.
- Files changed: new `js/render/presets/test-hub-scene-effects.js`; `js/render/effects/canvas2d/test-hub-analogue-effects.js`; `js/scene/render/test-hub-scene-frame.js`; `js/scene/render/create-test-hub-scene-plate-renderer.js`; `js/scene/model/create-scene-plate-layer.js`; `js/core/project/validate-project.js`; tests for scene frames, scene-plate project and scene-plate renderer; `schemas/project.schema.json`; `docs/PROJECT_FORMAT.md`; `docs/WORKSPACES.md`; this plan and handoff.
- Tests/build/browser checks: GitHub Actions [#319](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51937772157) passed unit tests and all JavaScript syntax checks. The 144 scene/ratio command-trace fixture remains unchanged.
- Model: scene-plate layers now store a normalized `effects` array with nine source-matching descriptors. Each descriptor stores stable ID, type/version, enabled state, stage, order, seed and explicit parameters. The preset data is separate from the Canvas 2D implementation registry.
- Runtime: scene-plate rendering uses the layer's descriptors; frame-cache identity includes the complete effect stack. Old scene-plate records without `effects` remain valid and use the default stack.
- Persistence: project validation normalizes and checks effect descriptors and duplicate IDs. ELIHK v1 retains the data; JSON Schema and format docs describe the optional field.
- Limitations: MATERIAL controls are not yet implemented. Effects are currently supported on Test Hub scene plates only; generic SVG/vector/image effect backends and shared adjustment layers are not implemented. No browser visual QA was run.
- Next exact task: RF2.4 — build the first MATERIAL effect-stack editor for a selected scene-plate layer, using canonical project state, with per-effect enable/disable and validated parameters for all nine registered effects. Preserve preview-cache invalidation and ELIHK round-trip.

## Session handoff — 2026-12-26 (RF2.4 — MATERIAL effect-stack editor)

- Starting `main` SHA: `f76066beb1f781508879a8cfa36185061c3cd52f`
- Ending implementation SHA: `3bd742f1b8ef8717a49bac1e17e93f181ac5e31d`
- Milestone / atomic task: RF2.4 — edit persisted scene-plate effect stacks from MATERIAL.
- Files changed: new `js/material/effects/update-scene-plate-effect.js`; new `js/material/ui/bind-material-workspace.js`; `js/scene/ui/bind-scene-workspace.js`; `js/app/start-application.js`; `index.html`; `css/controls.css`; `css/responsive.css`; new `tests/material-effect-workspace.test.js`; plan, roadmap and workspace handoff docs.
- Tests/build/browser checks: GitHub Actions [#333](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51938101870) passed unit tests and JavaScript syntax checks. No browser interaction/visual QA was run.
- UI: MATERIAL now follows SCENE selection and edits the selected scene-plate's nine effects. Each effect has an enable toggle and validated controls for all declared parameters. Changes update the canonical project session; SCENE preview refreshes and cache identity includes the changed descriptors.
- Architecture: no duplicate state, no separate project model. A pure update function validates parameters via the runtime effect registry and returns a new layer.
- Limitations: current UI/effect execution is scoped to Test Hub scene-plate layers. Generic SVG/vector/image processing and shared adjustment layers are not implemented.
- Next exact task: RF2.5 — inspect Titles, Countdown and Texts source renderers for exposure-line, CRT and scanline treatments. Extract only generic effects with clearly reusable semantics and explicit stage placement; preserve title/text-specific composition and ink treatments in their respective renderer modules.

## Session handoff — 2026-12-26 (RF2.5 — CRT and exposure treatments; RF2 complete)

- Starting `main` SHA: `8adff4c1e96f99e11fb1f2ec2d261b6a317fdf25`
- Ending implementation SHA: `8ba07fa2be8b47ac2853a40a986006f0b91e0882`
- Milestone / atomic task: RF2.5 — audit Test Hub Titles, Countdown and Texts and extract reusable CRT/exposure treatments.
- Files changed: `js/render/effects/canvas2d/test-hub-analogue-effects.js`; `js/render/presets/test-hub-scene-effects.js`; `js/material/ui/bind-material-workspace.js`; `tests/scene-plate-project.test.js`; `tests/test-hub-scene-frame.test.js`; this plan and handoff.
- Source audit: Titles has a CRT screen finish, travelling exposure line and film-gate transport detail; Countdown has a CRT finish and analogue halation/scanline pass; Texts has a restrained grain/dust/light-leak finish. The latter treatments reuse existing effects. Typography/film-gate marks remain composition-specific.
- Added effects: `scanlines` and `screen-reflection` at post-composition; `exposure-line` and `halation` at finish. They are in the default scene-plate stack disabled, preserving current output while making them editable in MATERIAL.
- Tests/build/browser checks: GitHub Actions [#343](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51938397873) passed unit tests and all JavaScript syntax checks, including the 144 scene/ratio command-trace baseline. No browser visual QA was run.
- Current analogue registry has 13 effects. MATERIAL exposes all 13 on scene-plate layers.
- RF2 is complete. Additional SVG/vector/image backends will be integrated alongside their respective renderer ports, not by introducing a parallel compositor.
- Next exact task: RF3.1 — port Test Hub Titles, Logo and Texts as native HENKEI rendering capabilities, reusing the deterministic context, effect registry and editable project descriptors. Keep app DOM, RAF/live clock, recorder/encoder and app-local storage out of the port; preserve Japanese typography and MV Titler interoperability.

## Session handoff — 2026-12-26 (RF3.1 — Test Hub Logo renderer)

- Starting `main` SHA: `2c1fa8a391a66a693ab08e94273d563e0e901729`
- Ending implementation SHA: `ecfa04143a23ec930d200bad5adeaf1362908c79`
- Milestone / atomic task: RF3.1 — port the Test Hub Logo motion renderer and retain editable source SVG assets.
- Files added: `assets/sources/test-hub/logo/eli_lab-logo.svg`; `assets/sources/test-hub/logo/parts/0.svg` through `5.svg`; `assets/sources/test-hub/logo/README.md`; `js/render/sources/test-hub/logo-path-data.js`; `js/render/composition/test-hub-logo-frame.js`; `tests/test-hub-logo-frame.test.js`.
- Tests/build/browser checks: GitHub Actions [#357](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51938785768) passed unit tests and all JavaScript syntax checks. All ten motion modes were tested at 16:9, 4:3, 1:1 and 9:16. No browser visual QA was run.
- Renderer contract: explicit Canvas 2D context, six injected path objects, dimensions, time, mode, palette, speed, power and optional shared effect descriptors. No DOM, scheduler, wall-clock or recording controller.
- Ported modes: lock, trace, phase, drift, orbit, comet, raster, fragment, cascade and identity. Three palettes retained.
- Source SVGs are retained as editable vector files; renderer path data is derived from the six component SVGs. Provenance points to Test Hub revision `d80bde3a96b93b471aefdedfcf63a8e6f8550ee3`.
- Limitation: Logo renderer is a reusable composition module, not yet a native HENKEI project layer or UI control.
- Next exact task: RF3.2 — port the Test Hub Titles renderer and five title presets as a deterministic Canvas 2D composition. Keep title copy, Reiwa date, SVG asset reference, typography/layout, palette, title motion and SVG motion separate; use HENKEI's asset registry rather than the source UI's custom SVG file controls.

## Session handoff — 2026-12-26 (RF3.2 — Test Hub Titles renderer)

- Starting `main` SHA: `bdd33c4125000fe7a97c43a7d1430c2cda11f364`
- Ending implementation SHA: `9a99e9922c3adf90ad221d8204ad3880ef514ca0`
- Milestone / atomic task: RF3.2 — port Test Hub Titles composition renderer and source presets.
- Files added: `js/render/composition/test-hub-title-frame.js`; `js/render/presets/test-hub-title-presets.js`; `js/render/palettes/test-hub-title-palettes.js`; `js/render/presets/test-hub-title-presets.json`; `assets/sources/test-hub/title-presets.json`; `tests/test-hub-title-frame.test.js`.
- Renderer: explicit Canvas 2D surface, dimensions, time, duration, title/subtitle/year/date, preset/palette, title and SVG motion, optional already-decoded artwork, optional film pattern, font family overrides, effect descriptors/registry/resources. No DOM, live clock, scheduler, storage or encoder.
- Ported five presets, seven palettes, four title motion behaviours, nine SVG motion behaviours, background/layout frames, title hierarchy, Reiwa date, CRT and film-gate finish.
- SVG loading/sanitization intentionally remains outside the renderer. Callers must pass an already-decoded CanvasImageSource; HENKEI's existing asset pipeline owns sanitization and asset persistence.
- Japanese text is rendered as supplied, with injectable font family. Ruby/furigana, vertical composition and line-breaking are not implemented here; use MV Titler for those features.
- Tests: all five presets × four aspect ratios, all title/SVG motion combinations, Reiwa era boundary and invalid dates, deterministic command traces, shared effect stages and invalid inputs.
- CI [#368](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51939317414) passed **117/117 tests** and JavaScript syntax checks.
- Limitations: no browser visual QA; renderer is not yet a native project layer, timeline object or editable workspace UI.
- Next exact task: RF3.3 — port Test Hub Texts multi-track renderer, five layouts, line wrapping/tracking, reveal behaviours and track-specific ink treatments. Keep content/track geometry/type/palette/reveal separate; do not introduce English-only wrapping assumptions, and coordinate Japanese line breaks/ruby with MV Titler.

## Session handoff — 2026-12-26 (RF3.3 Texts renderer)

- Starting `main` SHA: `eeffda833914dde5d468455bb3c1d070f7f288d3`
- Ending implementation SHA: `2ddddb1c9f6333bbd4d678dd49f5041d8de57573`
- Milestone / atomic task: RF3.3 — port the Test Hub Texts renderer as a deterministic Canvas 2D composition module.
- Files changed: `js/render/composition/test-hub-text-frame.js`; `js/render/palettes/test-hub-text-palettes.js`; `js/render/presets/test-hub-text-layouts.js`; `assets/sources/test-hub/texts/README.md`; `tests/test-hub-text-frame.test.js`; `docs/RENDER_ENGINE_PORT_PLAN.md`; `docs/ROADMAP.md`; this handoff.
- Tests/build/browser checks and results: HENKEI [CI #378](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51939943338) passed **127/127 tests** and JavaScript syntax checks. The first CI attempt (#377) exposed a test fixture mistake (a single newline was incorrectly expected to create a blank paragraph); the fixture was corrected to use an explicit blank line, then the full suite passed. Tests cover 120 layout/reveal/aspect combinations, track-level typography, Japanese text wrapping, injected MV Titler layout, scene-background resources, shared effect stages and validation. No browser visual QA was run.
- Known limitations: the fallback wrapper is conservative, not a complete Japanese line-layout implementation. Ruby/furigana, vertical typography and complete kinsoku remain MV Titler responsibilities. The renderer is not yet a native project layer or UI editor. The source Test Hub repository has no root LICENSE file.
- Next exact task: RF3.4 — add a versioned native `composition` layer contract for Logo, Titles and Texts; preserve independent editable configuration and ELIHK v1 round-trip; add a Canvas-to-SVG adapter and renderer dispatch through `renderLayer`/`renderProjectFrame`; then expose per-type editing controls through the existing SCENE inspector and shared project session. Keep runtime Path2D, CanvasImageSource and Canvas resources out of serialized project data.

## Session handoff — 2026-12-26 (RF3.4 — Native composition integration)

- Starting `main` SHA: `db6a428b1c6a8f9cdfc3de0102e3bb3bd94a1a29`
- Ending verified `main` SHA: `6cc5fe772be054402bdaf2b1f27594a7cc8f1fd0`
- Milestone / atomic task: RF3.4 — integrate Test Hub Logo, Titles and Texts as native HENKEI composition layers.
- Files added: `js/scene/model/create-composition-layer.js`; `js/scene/render/create-test-hub-composition-renderer.js`; `js/scene/ui/handle-add-composition-layer.js`; `js/scene/ui/handle-composition-change.js`; `js/scene/ui/render-composition-controls.js`; `tests/composition-layer.test.js`; `tests/composition-workspace.test.js`; `tests/composition-render-path.test.js`; `tests/test-hub-composition-renderer.test.js`.
- Files updated: `js/scene/model/create-layer.js`; `js/core/project/validate-project.js`; `js/scene/render/render-layer.js`; `js/scene/ui/render-layer-inspector.js`; `js/scene/ui/bind-scene-workspace.js`; `js/scene/ui/render-scene-workspace.js`; `js/output/create-svg-frame-exporter.js`; `js/app/start-application.js`; `index.html`; `js/render/composition/test-hub-logo-frame.js`; `js/render/composition/test-hub-title-frame.js`; Text renderer/layout/factory/tests; project/architecture/workspace docs and this handoff.
- Native contract: one `type: composition` layer with `compositionVersion: 1`, `sourceLibrary: test-hub`, `compositionType: logo|title|text`, renderer identity/version, JSON-compatible parameters, effect descriptors, duration frames, timebase and common transform fields. ELIHK v1 validates and round-trips it.
- Integration: SCENE library creates each composition type; inspectors edit serializable per-type parameters via the shared project session. One Canvas-to-SVG adapter dispatches the three pure frame renderers. It uses retained Logo path data as the default Title artwork and accepts an injected already-decoded artwork/resource resolver. The same adapter is injected into SCENE preview and OUTPUT SVG still export.
- Tests/build/browser checks: HENKEI [CI #450](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51941857824) passed **140/140 tests** and all JavaScript syntax checks. Coverage includes 120 Text layout/reveal/aspect combinations, source defaults, native layer validation/round-trip, inspector immutability, timebase, adapter caching, SCENE and OUTPUT render dispatch. No browser visual QA was run.
- Known limitations: composition layers are rasterized into PNG images embedded in SVG still output. PNG sequence/video/audio export remains incomplete. External artwork loading is an injectable runtime resolver; the UI currently uses built-in Logo artwork for Titles. MATERIAL effect editing is still limited to scene plates. Text wrapping is conservative; MV Titler remains responsible for full Japanese kinsoku, ruby/furigana and vertical typesetting.
- RF3 is complete. Continue on `main`; do not create a branch.
- Next exact task: RF4 — Countdown renderer. Audit the Test Hub Countdown source and port its presets/sequence as deterministic frame rendering. Separate target timestamp/timezone settings from render timeline; no live clock, RAF, DOM or recorder. Keep output on the canonical renderer path and add deterministic ratio/time/date tests.

## Session handoff — 2026-12-26 (RF4 — Countdown and output profiles)

- RF4 started from the completed RF3.4 state on `main`; final verified code state before docs: `07088af16e2af81d1832d487e6e18f0666448a36`. Latest documentation commit after RF4: `dd5944c2a11b575bb4def05d54117892627f6066`.
- Added source Countdown registry and palette data: `assets/sources/test-hub/countdown-presets.json`, `assets/sources/test-hub/countdown/README.md`, `js/render/presets/test-hub-countdown-presets.js`, `js/render/palettes/test-hub-countdown-palettes.js`.
- Added `js/render/composition/test-hub-countdown-frame.js`: eight presets, seven palettes, three ratios, digital/timecode/split-flap/analogue displays, CRT and analogue finish, deterministic JIHANKI intro/fireworks/finale, Japanese calendar target labels, and explicit IANA timezone conversion. Sequence evaluator separates intro, countdown, zero hold and outro.
- Extended native composition type to `countdown`: target stored as UTC epoch milliseconds, display timezone as IANA identifier, sequence durations as project parameters. ISO target inspector requires an explicit Z or UTC offset. No wall-clock, machine timezone, DOM, RAF or recording dependency in the renderer.
- Added `js/output/model/output-profile.js`, persistent `project.outputProfiles`, project migration/validation and OUTPUT editor. Profiles preserve format, dimensions, color space, FPS, half-open frame range, exact derived frame count/duration, alpha/audio and encoder/container/MIME/codec/bitrate metadata. SVG still is available; PNG sequence and WebM remain planned metadata only.
- OUTPUT still button remains a direct single-frame export using project settings and the frame input; profile overrides are not applied yet. PNG sequence, WebM and audio muxing remain unimplemented.
- Tests: HENKEI [CI #501](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51944223551) passed **159/159 tests** and JavaScript syntax checks. Coverage includes all Countdown presets/ratios, deterministic sequence boundaries, Japanese era/timezone labels, native composition validation/round-trip, target timestamp parsing, profile metadata consistency/round-trip and adapter dispatch.
- No browser visual QA. Continue on `main`; do not create branches.
- RF4 complete. Next exact task: RF5 — audit source-to-native coverage and omissions; verify every renderer family and effect from explicit frame inputs; reconcile H1–H6 and return to the first incomplete HENKEI milestone.

## Session handoff — 2026-12-26 (RF5 audit complete; H1 resumed)

- RF5 source coverage matrix: `docs/TEST_HUB_COVERAGE_MATRIX.md`. It maps Scene Plates, 13 analogue effects, Logo, Titles, Texts, Countdown, native composition integration and OUTPUT; lists deliberate omissions and verification limits.
- Retained source scene data: `assets/sources/test-hub/title-scenes.json` and `countdown-scenes.json`. Title native factory defaults now use `new-year-address-2027`. Countdown inspector offers both the source 10-minute `new-year-2027` template and the HENKEI JIHANKI analogue-clock template. Source null target time is resolved to an explicit UTC epoch for deterministic playback.
- Added a static regression test proving renderer modules/adapters/effect executor contain no wall-clock, unseeded randomness, DOM, RAF, storage, MediaRecorder or timer dependencies.
- Latest verification: HENKEI [CI #528](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51945227963) passed **163/163 tests** and JavaScript syntax checks.
- RF0–RF5 are complete. Coverage matrix explicitly records remaining gaps: no browser visual QA/pixel parity, no profile-driven SVG export, no PNG/WebM/audio exporters, no imported artwork UI, no advanced Japanese ruby/vertical typography, and MATERIAL effect editing remains scene-plate-only.
- Roadmap reconciliation: H2 Test Hub title/logo/countdown port is complete; H3 Test Hub analogue transport is complete; H1 scene renderer insertion is implemented but preview/export parity and ratio audit remain open; H5 output profiles exist as metadata but executable delivery remains open. Current `docs/ROADMAP.md` defines H1–H5 only; no H6 is present.
- **Next task:** H1 — unified searchable object/asset browser. Before implementation, inspect current SCENES preset insertion, asset/library model, MATERIAL source selection and shared workspace panel architecture. Do not create a parallel browser or duplicate asset state. Continue on `main`.

## H1 progress — searchable object library (2026-12-26)

- Added `#asset-browser-search` to the SCENE workspace. It filters existing static object/preset/guide/composition options and imported image/vector options without duplicating asset state.
- Added all 36 Test Hub scene-plate presets to the same object selector and a dedicated insertion handler that creates native scene-plate layers using the active scene dimensions and project FPS.
- The current surface is intentionally a search-filtered select, not yet the final rich categorized browser. Material palettes/effects and apply actions are not included yet.
- HENKEI [CI #540](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51945885173) passed **164/164 tests** and JavaScript syntax checks.
- Next exact task: continue H1 browser integration by adding material/palette/effect catalog entries with compatibility-aware apply actions, then decide whether the select should be replaced by a richer categorized panel. Keep the canonical `project.assets` collection as the only imported-asset state.

## Session handoff — 2026-12-26 (H1 — searchable material catalog actions)

- Starting `main` SHA: `4e9e31a2a7b36e49089cece0299606cb43ce0e43`
- Ending implementation SHA: `eef22c952401e1cc63849989b7448ad996c12320` (follow-up documentation commit may advance `main`).
- Milestone / atomic task: H1 — extend the existing searchable SCENE object browser with palette/effect catalog entries and compatibility-aware apply actions.
- Files changed: `js/scene/ui/render-asset-options.js`, `js/scene/ui/bind-scene-workspace.js`, new `js/material/catalog/apply-material-catalog-item.js`, new `tests/material-catalog.test.js`, `docs/ROADMAP.md`, and this handoff.
- Implementation: palette actions set the selected scene plate's registered `paletteId`; effect actions enable the matching persisted descriptor, adding a registered default descriptor only if absent. Non-scene-plate selections and unknown catalog IDs are rejected. All mutations use the existing active-scene/project-session path.
- Tests/build/browser checks: GitHub Actions [#546](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51946646371) completed successfully on the implementation SHA: **167/167 tests passed**, and the full JavaScript syntax check passed. No browser visual QA was run.
- Known limitations: the browser remains a categorized native select, not a rich visual grid. Catalog entries currently apply only to Test Hub scene-plate layers because those are the only layers with a compatible persisted palette/effect contract. No imported asset state or parallel browser model was added.
- Next exact task: inspect H1's browser usage and design the richer categorized browser as a replacement for `#scene-preset` only after confirming the compact catalog actions in a browser; preserve keyboard search, existing preset insertion, imported asset references and shared project state.

## Session handoff — 2026-12-26 (H1 — categorized object browser)

- Starting main SHA: 4d549352999375230c45d8c5c14b433064d16f83
- Final implementation SHA: 449c148b761b1852a29409599b3e5338cd870c69
- Milestone / atomic task: H1 — replace the select-only object library surface with a categorized browser while preserving existing project actions.
- Files changed: index.html, js/scene/ui/render-asset-options.js, js/scene/ui/bind-scene-workspace.js, css/controls.css, css/responsive.css, new tests/asset-browser-catalog.test.js, docs/ROADMAP.md, and this handoff.
- Implementation: collapsible SCENE library with category navigation, live search, keyboard-operable item buttons and responsive layout. The hidden native select remains the option registry; existing add/apply handlers remain the only project mutation path. Imported assets continue to originate from project.assets.
- Tests/build/browser checks: GitHub Actions [#548](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51947485886) passed **169/169 tests** and all JavaScript syntax checks. A follow-up fix ensures item selection is distinguished from category navigation and category visibility remains stable during search. No browser visual QA was run.
- Known limitations: entries are typographic buttons rather than thumbnail cards; preview thumbnails and richer metadata remain a future refinement. Browser search/category tests are DOM-free; browser interaction has not been exercised in an actual browser.
- Next exact task: browser smoke-test the categorized library (open/close, category filtering, search, imported assets, scene plate insertion, material apply, keyboard focus and narrow layout), then address any integration defects before advancing H1 to canvas zoom/pan/fit.

## Session handoff — 2026-12-26 (H1 — object library browser verification)

- Starting `main` SHA: `1df859c84be878be20abf46e4ca23fcd50830a89`
- Ending verified `main` SHA: `ec125cb20aeed9f87ca0ce60f0b269f6bff6f228`
- Milestone / atomic task: H1 — browser-level verification of the categorized object library, keyboard focus retention and integrated project actions.
- Files changed: `js/scene/ui/render-asset-options.js`; `index.html`; `tests/asset-browser-catalog.test.js`; `tests/material-workspace-module.test.js`; `tests/browser/asset_browser_smoke.py`; `js/material/ui/bind-material-workspace.js`; `.github/workflows/ci.yml`; `docs/ROADMAP.md`; this handoff.
- Implementation: focus is restored to the same category/entry after DOM replacement; item collection has an accessible group role; catalog count announces changes politely. Fixed the invalid MATERIAL effect editor import path that prevented the app entry module from loading. Added a module-load regression test and a real Chromium smoke test in GitHub Actions.
- Browser checks: details open/close; required categories; keyboard category selection and focus; search for a scene preset; keyboard insertion of a native scene plate; palette apply through the canonical project session; PNG import into `project.assets`; discovery and placement of the imported asset; and 390px responsive layout bounds/grid.
- Tests/build/browser checks: GitHub Actions [#563](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51949269025) passed **172/172 Node tests**, JavaScript syntax checks and the Playwright Chromium browser smoke test. The workflow is pinned to `ubuntu-24.04` because the runner's `ubuntu-latest` image had moved to an unsupported Ubuntu release for the pinned Playwright version.
- Known limitations: automated Chromium smoke coverage is not a substitute for human visual review, Firefox/Safari coverage or screen-reader testing. The browser remains typographic rather than thumbnail-based.
- Next exact task: H1 canvas navigation — inspect `js/scene/ui/render-scene-workspace.js`, `js/scene/ui/bind-scene-workspace.js`, `css/scene.css` and `css/layout.css`; implement transient zoom, cursor-anchored wheel zoom, pan and fit-to-document without changing document coordinates or serializing viewport state into ELIHK. Add coordinate-conversion, clamping and reset tests before wiring controls.

## Session handoff — 2026-12-26 (object geometry, scene editability and source-workflow audit)

- Starting verified `main` SHA: `12fb3e9304afaa3eeeae57bd0f14bdaa3767084c`
- Audit reference revision: `12fb3e9304afaa3eeeae57bd0f14bdaa3767084c`
- Milestone: H1 scope refinement — inspect layer boundaries, imported media, Test Hub scene compositing, library interaction and MV Titler workflow completeness.
- Files changed: new `docs/OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md`; updated `docs/ROADMAP.md`, `docs/WORKSPACES.md`, `docs/TEST_HUB_COVERAGE_MATRIX.md`, and this handoff.
- Source-verified findings: imported image layers default to 640×360 without intrinsic asset dimensions; text and composition bounds are not content-aware; vector presets use artboard bounds without geometry/stroke calculation; rotated objects have unrotated selection/resize/snap controls. The asset browser expands in normal flow. Test Hub scenes are monolithic Canvas architecture branches with shared environment and finish passes. HENKEI's local scene finish runs before upper project layers and does not affect them; the registered post-composition stage is not called in the scene-frame renderer. MV Titler's cue, ruby/furigana, font, vertical layout and per-cue motion workflow is not yet integrated.
- Source scene order recorded: gate transform; background/haze/registration; architecture; snow; fog; dust/scratch; light leak; grain/paper veil; vignette/frame; scene-switch dissolve.
- No runtime code changed. Previous verified CI #563 remains the latest implementation verification.
- Next exact task: H1 geometry contract — add a pure layer-bounds resolver and tests for primitive, text, vector-preset, raster/SVG asset, scene-plate and composition families. Then persist intrinsic media dimensions and correct initial placement. Only after this should the object library become a floating drag/drop overlay. Canvas zoom/pan remains deferred until geometry and drop coordinates share the same transform model.

## Session handoff — 2026-12-26 (H1 — shared layer-bounds resolver)

- Starting inspected `main` SHA: `e22ce36e05f53fdd3a6acabe66cf157cd27d4636`.
- Ending verified implementation SHA: `3c9c7b5feb5bf3b648289c7431fe0a9c17877cb4` (documentation commits may advance `main`).
- Implementation commits: `2a56c76b97b628199ed263cd3ffaea604f82edd2` (resolver + tests), `afa67655e5a79bb3f5c76e512d8e4e1a643533b3` (vector fixture correction), `864ea975f920e35e849c8ebb808f7e3a6f71dc8f` (rotated AABB precision normalization), `5799154d6e4f4ed36d394170faaab1b5be3207e7` (scaled vector fixture correction), `09621f252503c81688681cd4c0d9f221ae570e37` (text baseline alignment), `6f60a25f330255bb8c2834eb32def2408df3f447` / `7cea5078312568d19d04a3f2ef91d772981b0ecf` / `867dd20db1618483192f9524f88183a3772f93ee` / `455f88d2cec05f8ae56f3db9e649ddcc9e1b341d` / `b767708e1d0f908f7803535d78f497bba2af15e4` (CSS color alpha compatibility and scene-render regression fixes), `6cbfa9fc8e0dd2b2d04cde6eeb3a6f05ff5235c7` (mixed unsupported vector fallback), `4edb3769f5bfe1cb83865c558e546c6db615f9c3` (functional CSS color support in scene finish effects), and `3c9c7b5feb5bf3b648289c7431fe0a9c17877cb4` (coalesced re-entrant inspector renders).
- Milestone / atomic task: H1 geometry contract — establish a pure shared source/frame/visual/effect bounds resolver before changing manipulation controls or asset placement.
- Files added: `js/scene/transform/resolve-layer-bounds.js`; `tests/layer-bounds.test.js`; `js/render/color/with-alpha.js`; `tests/color-alpha.test.js`.
- Files updated: `js/scene/render/test-hub-scene-architecture.js`, `js/scene/render/test-hub-scene-frame.js`, `js/render/effects/canvas2d/test-hub-analogue-effects.js`, `tests/test-hub-scene-frame.test.js`, and `js/scene/ui/bind-scene-workspace.js`.
- Implementation: returns local source, stable frame, visual and effect bounds plus document-space AABBs after rotation; handles rect/ellipse/circle/line/polygon and conservative SVG text estimates; accounts for vector stroke width, known numeric effect reach and injected text metrics; reads intrinsic asset dimensions when available; preserves full-document scene-plate/composition frames. Incomplete mixed vector geometry falls back to the full artboard instead of under-reporting content. Completeness flags identify unsupported path geometry, renderer-dependent composition bounds and unknown effect reach. No project schema or persisted fields changed.
- Related regression repair: alpha application now supports hex, RGB(A), HSL(A) and named colors. Test Hub architecture, optical haze, registration drift and frame-edge effects no longer concatenate hex alpha suffixes onto rgba overrides. Existing authored hex casing/alpha strings retain the original scene trace. SCENE rendering now coalesces re-entrant renders triggered when replacing a focused inspector field.
- Verification: HENKEI CI [#658](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51960399107) passed **194/194 Node tests**, JavaScript syntax checks and the Chromium object-library browser smoke test. The browser smoke test also verifies rgba source color editing, render pass toggling, return from original-source editing to instance controls and imported-asset placement. Early CI attempts exposed incorrect geometry fixtures, a color-alpha concatenation bug, and re-entrant inspector rendering; all were corrected before the passing run. Local tests could not be run because the environment cannot resolve github.com.
- Known limitations: the resolver is not yet wired into selection controls, snapping or resize; imported assets do not yet persist intrinsic dimensions; SVG path/curve geometry and exact text/composition content bounds are incomplete; effect reach is only inferred for recognized numeric parameter keys. The latest pre-existing `main` CI run also failed before this work; inspect its logs before attributing unrelated failures to this change.
- Next exact task: H1 geometry — extend `js/core/assets/create-asset.js` and `js/scene/ui/handle-import-image.js` to decode and persist intrinsic raster dimensions and parse sanitized SVG width/height/viewBox into canonical asset metadata; update `js/scene/model/create-image-layer.js` and `js/scene/ui/handle-add-asset.js` to fit source aspect within the active document without mutating source data. Add PNG/JPEG/WebP and SVG import fixtures plus ELIHK round-trip validation before wiring the bounds resolver into rotated selection controls.

## Session handoff — 2026-12-26 (H1 — intrinsic asset geometry)

- Starting inspected `main` SHA: `77c269476cd2719a450fe79e9a61f455eb82b5bd`.
- Ending verified implementation SHA: `261b51323eb460289c127e8b674ef9cdbdac74cc` (the documentation update advances `main`).
- Milestone: persist intrinsic dimensions for imported raster and SVG assets; use those dimensions for correct initial placement and retain them in ELIHK v1.
- Added `js/core/assets/resolve-svg-intrinsic-dimensions.js` and `js/scene/ui/decode-raster-dimensions.js`. Raster decoding uses `createImageBitmap` with a DOM image fallback; SVG dimensions are extracted only after sanitization.
- Canonical asset metadata is optional `intrinsic: { width, height, viewBox? }`. Legacy records remain valid. Project validation checks the metadata shape; native serialization already retains it without a format-version bump.
- `createImageLayer` now fits assets inside 80% of the active document, preserves source aspect ratio, does not upscale, centers by default and respects explicit geometry overrides. Both file import and asset-library insertion pass active document dimensions.
- Added `tests/asset-intrinsic-geometry.test.js` for SVG unit/viewBox parsing, raster decode and fallback, landscape/portrait/square placement, explicit overrides and ELIHK round-trip.
- Verification: GitHub Actions [#688](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51961425844) passed **206/206 Node tests**, JavaScript syntax checks and the Chromium object-library browser smoke test. The run was green on implementation commit `261b51323eb460289c127e8b674ef9cdbdac74cc`.
- Next: integrate `resolve-layer-bounds.js` into selection/hit-testing/snapping/resize; keep unsupported geometry explicitly incomplete. Do not start the floating object-library overlay until manipulation uses the shared geometry contract.

## Session handoff — 2026-12-26 (rotated geometry integration)

- Starting verified `main` SHA: `a1d2b03eeea8fea6217c58fb679cfd63d8154f81`.
- Milestone / atomic task: H1 geometry — integrate the shared source/frame/visual/effect bounds resolver into pointer hit-testing, rotated selection controls, local-axis resize and smart snapping.
- Implementation: selection outline, all eight resize handles and rotation handle now share the layer's rotation; resize deltas are converted into layer-local axes and the opposite anchor is held fixed in document space. Snapping compares rotated document-space frame AABBs and uses canonical asset intrinsic metadata. A shared hit-test gate inverse-rotates the pointer and uses complete visual bounds where known, with stable-frame fallback for incomplete paths, text, transparent media and compositions.
- Asset bounds: the resolver reads `asset.intrinsic.width/height/viewBox` (the persisted ELIHK structure), computes aspect-fit image viewport bounds, and does not claim viewport geometry is exact non-transparent pixel geometry. Optional renderer-provided composition content bounds are supported by the resolver contract.
- Tests added for rotated edge/corner resize, anchor preservation, aspect locking, rotated snapping, inverse-rotation hit testing, vector fallback, canonical asset metadata and renderer-provided composition content bounds.
- Verification: HENKEI CI [#722](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51963050083) passed **214/214 Node tests**, JavaScript syntax checks and the Chromium object-library browser smoke test. The run was green on `main` commit `7dfac06a6f2f816303b71781de3a52c3dc354ffa`. Local tests were not separately run in this environment.
- Known limitations: exact SVG path/curve bounds, raster alpha bounds, browser-measured text, clipping/mask intersections and complete effect reach remain open. SVG-native pointer targeting remains the precise hit test for rendered paths and glyphs.
- Product clarification recorded: “Open original” must be generalized to all editable preset-backed source types, including Test Hub scenes, native compositions and vector presets. Current scene smart objects are specialized; vector preset/composition source linking and shared source editing are the next implementation milestone. Source edits must propagate to linked instances, preserve per-instance overrides and round-trip through ELIHK.
- Next exact task: generalize the source-object contract from the scene-only `test-hub-scene` kind to preset-backed vector layers and compositions. Add source record migration, source edit context and instance override resolution without changing existing Test Hub scene behaviour; then expose OPEN ORIGINAL from their Properties controls.

## Session handoff — 2026-12-26 (shared editable preset sources)

- Starting source-edit milestone from verified geometry state; all work remained directly on `main`.
- Existing Test Hub scene plates already use project-persistent `smartObjects` with an OPEN ORIGINAL / BACK TO INSTANCE flow, shared source defaults and local instance overrides. This remains intact.
- Added `js/scene/model/create-vector-preset-smart-object.js`: registered vector presets/objects now have project-persistent source records containing their editable definition (parameter defaults/schema, palette and element templates), renderer identity and stable source ID.
- New preset placements link to a reusable source. Existing unlinked vector layers are migrated by `ensureProjectScene`; pre-existing parameter, palette, fill and custom-element differences become per-instance overrides so migration preserves each layer's authored appearance.
- The renderer resolves linked vector instances from the project source on every render. Instance parameter/palette/fill edits are stored in `instanceOverrides`; OPEN ORIGINAL exposes source name, parameter defaults, palette and JSON-editable source elements. Source edits update all linked instances while local overrides remain local.
- Smart-object validation accepts the new `vector-preset` source kind, validates definition/schema/renderer identity and checks all vector instance references. Scene-source validation and editing behaviour remain unchanged.
- Source mode disables the selected instance's name, transform and fill controls; source edits are performed through the original-source inspector instead of changing the selected placement.
- Added `tests/vector-preset-smart-object.test.js`: legacy migration, multiple instances sharing a source, source propagation, local override isolation, element-definition editing, palette isolation, validation and ELIHK round-trip.
- HENKEI CI [#740](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51964237225) passed **219/219 Node tests**, JavaScript syntax checks and the Chromium object-library browser smoke test. It ran on `17273d46a5f041b194a3c39fa41b5d23c0659ccd`; a subsequent inspector-control lock change is included in the current `main` head and will be covered by the next CI run.
- Not implemented yet: native Test Hub composition layers do not yet expose a shared editable original; their parameters remain per-layer. Extend the same source contract to composition presets next, with a source schema per renderer type and per-instance parameter/effect overrides. Preserve renderer IDs/versions and keep composition transforms/time placement per instance.
- Remaining geometry work is unchanged: exact SVG path/curve bounds, raster alpha bounds, browser-measured text, clipping/mask intersections and complete effect reach.
- Do not confuse a scene/preset source with a flattened image. Source definitions must remain editable, serializable project data; instances are references plus local overrides.

## Session handoff — 2026-12-26 (native composition preset sources)

- Continued on `main`; no side branch or disconnected implementation was created.
- Added `js/scene/model/create-composition-smart-object.js` to give native Test Hub Logo, Title, Text and Countdown composition types project-persistent editable source records.
- New composition insertion now reuses the source for its composition type and links each composition layer through `smartObjectId`. Legacy unlinked compositions are migrated by `ensureProjectScene`; differing parameters, effect stacks and explicit duration values are captured as instance overrides.
- Source records retain renderer identity/version, parameter defaults and the editable effect stack. OPEN ORIGINAL exposes the source name, the renderer's parameter controls and source-effects JSON. Source edits propagate to inheriting instances.
- Composition-specific instance state remains independent: transform, position, timebase FPS/start frame and local parameter/effect/duration overrides stay with each placed layer. Effective duration frames are derived from each instance's effective parameters and its own timebase.
- Instance edits continue to update the layer's effective parameter/duration snapshot for existing render/timeline readers while preserving the canonical source + override representation. Editing a source refreshes linked instances' effective snapshots without removing local overrides.
- `render-layer.js` resolves composition sources before invoking the existing injected renderer; no renderer implementation or workspace model was replaced.
- Project validation now checks composition source kind/renderer/defaults, source definitions, linked instance references and resolved effective parameters. Source records and overrides are persisted in ELIHK.
- Added `tests/composition-smart-object.test.js` for legacy migration, source propagation, local overrides, effects editing, ELIHK round-trip, invalid definitions and per-instance FPS/duration behaviour.
- HENKEI CI [#757](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51965205816) passed **224/224 Node tests**, JavaScript syntax checks and the Chromium object-library browser smoke test. The run was green on implementation commit `5ba452edd598ebe17043ab276af4c566733681b3`.
- Shared “Open original” coverage now includes Test Hub scene plates, registered vector/object presets and native Test Hub compositions. Each family keeps its source definition in project data and each placed object remains an instance with independent placement/overrides.
- Remaining source-system work: consider scene-level source editing beyond scene-plate presets, version/migrate source definitions if renderer schemas evolve, and add source-edit browser coverage for the vector/composition inspectors.
- Remaining geometry work: exact SVG path/curve bounds, raster alpha bounds, browser-measured text, clipping/mask intersections and complete effect reach.
- Next H1 work should return to geometry/interaction completeness: add source-aware transform bounds for nested composition content, exact vector paths and renderer effect reach. Keep the floating object-library overlay deferred until this shared bounds model covers every object family.

## Foundation integration handoff — 2026-12-26

- Reviewed `future/foundation-readiness` at `18aaa8ed62435b8fbd78ef5791226ddd14fe83ae` against production `main` at `dcca865fcbb08deeac8391fa6b6dd7d3d763f1fc`.
- The package adds read-only readiness/media diagnostics, geometry measurement providers, rational time, coordinate-space, effect-stack, renderer-registry and job-runner contracts, plus the verified Smart Object Inspector return-to-instance fix.
- Base reconciliation retains the production transform-bounds resolver and existing render-core `withAlpha` utility; it does not introduce a duplicate alpha helper or replace current renderer code wholesale.
- The provider-based geometry contract remains opt-in until reconciled with the production bounds resolver. This is an explicit integration follow-up, not a claim that all object families now share one unified measurement authority.
- Pre-reconciliation branch CI: [#51963160067](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51963160067) passed 229/229 Node tests, syntax checks and Chromium browser smoke.

## Mainline foundation integration — 2026-12-26

- PR [#1](https://github.com/ilyaminineli/eli_lab-henkei/pull/1), `Integrate foundation diagnostics and inspector restoration`, was merged into `main`.
- Merge commit: `8237fc81e338a64f7ba8f03517fbff026a676fe2`. The source branch `future/foundation-readiness` was deleted after merge; no separate working branch remains.
- Post-merge GitHub Actions [#51967606655](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51967606655) passed on that exact commit: **273/273 Node tests**, all JavaScript syntax checks and the Chromium asset-browser smoke test.
- The browser smoke verifies the Test Hub scene-plate OPEN ORIGINAL / BACK TO INSTANCE path, including restoration of instance controls and absence of browser console errors. It does not yet exercise vector-preset or composition source editors in the browser.
- Merged capabilities: read-only project/asset/media/readiness diagnostics; raster/SVG/vector/preset/renderer/typography geometry measurement providers; media-family registry; rational-time, coordinate-space, generic effect-stack, renderer-registry and cancellable job-runner contracts; Smart Object Inspector lifecycle restoration; Test Hub Texts CSS-alpha correction.
- Adoption boundary: provider-based geometry is not the production selection/snapping/resize resolver. `js/scene/transform/resolve-layer-bounds.js` remains authoritative. The generic registries and diagnostics are not connected to project-open UI, repair flows, production timeline or renderer dispatch.
- Next exact task: unify the provider geometry result contract with the production transform resolver without creating a second authority; then add browser-level OPEN ORIGINAL / BACK TO INSTANCE coverage for vector presets and compositions.

## Mainline SVG measurement hardening — 2026-12-26

- Reviewed the newly merged SVG DOM measurement provider and found that stylesheet nodes, inline styles and escaped CSS URL tokens could bypass the original external-resource filtering.
- Hardened `sanitizeSvgMeasurementClone`: remove stylesheet/link nodes, inline style attributes, event handlers, animation/active content, external hrefs and `xml:base`; reject URL-bearing presentation attributes except simple same-document fragment URLs. Keep embedded raster data images, but reject nested SVG data images.
- The original SVG asset remains untouched. Removed features are reported as unsupported, so measurement is marked incomplete rather than pretending the stripped styling/resources were measured exactly.
- Added regression coverage in `tests/geometry-providers.test.js` for CSS-escaped URL references, external and local URLs, stylesheet/style removal, external hrefs and safe raster data URLs.
- Implementation commit: `a6c49c8999fb93bb2d3eebd91d2c4893be073235`.
- Verification: GitHub Actions [#51968765415](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51968765415) passed **274/274 Node tests**, JavaScript syntax checks and Chromium browser smoke.
- Next task remains geometry contract convergence: integrate provider measurements behind the production `js/scene/transform/resolve-layer-bounds.js` authority, rather than creating another transform-bounds path.


## Product-context update — Eikyotan / native object core (2026-12-27)

### User-confirmed product intent

HENKEI is intended to combine selected Photoshop-like construction/editing capabilities with video-editor capabilities, specifically for Eikyotan production. The user identifies the reusable editable object concept as the core of the application; “Smart Object” is only a provisional borrowed name and may be renamed. The parallel `eli_lab-video_editor` repository contains multitrack and scene/workspace drafts created for later selective integration once HENKEI's sequencer is sufficiently functional. The supplied stills are visual references for the user's Eikyotan work and are acceptance references, not generic style inspiration.

### Visual acceptance references observed in this session

- Printed Memory: 4:3 paper/card compositions with a rough dark frame or plate, visible fibres/grain, hand-drawn or inked illustration, editorial Japanese text (including vertical side text and larger title/caption treatment), generous negative space and imperfect printed edges.
- Technical Archive: dark high-contrast plates with registration crosses/ticks, corner marks, dashed tracking/crop guides, technical labels, waveform/signal traces, layered moving subjects and grain/dust/scan disturbance.
- Hybrid graphic/moving-image composition: preserved moving-image/sequence source placed under vector frames, typography, calibration elements and independent post-production passes.
- Frames show that the material is not one universal filter: paper, charcoal/black, ink, linework, colour pencil accents, halftone/noise and technical overlays must remain controllable separately.

### Core terminology and invariants

Use the following distinct concepts in architecture and discussion:

- Source asset: preserved external/embedded media, stable identity, provenance and relink contract.
- Editable definition: versioned reusable vector, object, composition recipe, typography, generator or material definition.
- Instance: placed use of a source/definition with independent transform/time and property overrides.
- Composition/group: nested editable hierarchy with ordered children and explicit transforms/mask/clip/blend/opacity semantics.
- Realisation: independent creative interpretation sharing source assets but retaining its own composition and timeline/graph state.
- Material definition, effect operation and application instance are distinct entities.

ELIHK remains the one persistent source of truth. “Smart Object” may remain a user-facing label temporarily but must not dictate the model. Source changes propagate to inheriting instances only; local overrides remain local. Commands/transactions own persistent mutation and history. Rendering lowers the canonical hierarchy into one backend-neutral plan; preview, playback and output evaluate the same immutable project snapshot at explicit rational time. Runtime handles/decoded media/GPU resources are not serialized.

### Selective reference use

- `eli_lab-video_editor`: realisation branching/A-B comparison, source registry separation, command/transaction history, typed graph concepts, multi-track authoring and timeline interaction. Do not import its UI, project schema or separate app state. Its current timeline/multitrack draft can be integrated only after HENKEI frame/timebase and sequencer requirements are met.
- PhotoCraft: engine-first pure-data core, stable typed commands, atomic transactions, history semantics, render-plan lowering, CPU reference composition, backend parity, immutable snapshots and bounded caching. Do not import its Rust/egui stack, Photoshop parity scope, PSD work or proprietary assets.

### Current execution guardrail

This context update does not supersede the existing active sequence. RF5 is recorded complete in the detailed continuation, but mainline handoff notes still identify geometry convergence and browser Open Original coverage as the next atomic tasks. Re-read the exact latest handoff/roadmap state before implementation. Do not jump directly into timeline features or a new object hierarchy while geometry/provider authority and source/instance browser acceptance remain open.

### Added artifacts

- `docs/ARCHITECTURE.md`: Eikyotan production model and source/definition/instance/composition/realisation semantics; command/transaction and canonical render-plan contract; local media and material coordinate-space requirements; reference-project adaptation boundaries.
- `docs/ROADMAP.md`: phased C1–C8 expansion, dependencies and acceptance rules, while retaining RF5/H1–H5 existing tracking.
- Trello board: HENKEI — Core & Production Roadmap (private), with product, foundation, object/composition, vector, external media, material/post, motion, multitrack/audio, output and acceptance workstreams.

Next exact implementation task remains: converge geometry providers behind the production `js/scene/transform/resolve-layer-bounds.js` authority, then add browser-level vector-preset and composition OPEN ORIGINAL / BACK TO INSTANCE workflows before starting nested group/composition implementation.


## Session handoff — 2026-12-27 (foundation gates complete; C1.1 active)

- Starting verified main SHA: `083c9582155b61abb0dee18a8c1696ba04dafd92`.
- Foundation geometry implementation: production `js/scene/transform/resolve-layer-bounds.js` remains the single bounds authority; provider measurements are consumed as plain data, the old geometry-package resolver is a compatibility facade, native vector geometry and stroke/path metrics are integrated, approximate/incomplete quality is surfaced. Detailed record: `docs/OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md` and `docs/EIKYOTAN_PRODUCTION_SYSTEM_RESEARCH.md`.
- Geometry verification: GitHub Actions [#789](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52030870905) passed Node tests, JavaScript syntax checks and Chromium object-library smoke on `17a848634bb952a3d8c09fe53075422b6bc26f39`.
- Browser source-editor acceptance: `tests/browser/asset_browser_smoke.py` now exercises vector preset OPEN ORIGINAL / BACK TO INSTANCE with a source-width edit, and native Logo composition OPEN ORIGINAL / BACK TO INSTANCE with a source-duration edit. It checks that changed defaults resolve back into the placed instance. GitHub Actions [#799](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52031456517) passed the full configured workflow on `3f9372f0f22677150c107b196a8eb495ddb50542`.
- Trello cards for geometry-provider convergence and browser source-editor acceptance are marked complete.
- Research/documentation artifacts: `docs/EIKYOTAN_PRODUCTION_SYSTEM_RESEARCH.md`, `docs/NATIVE_OBJECT_COMPOSITION_MODEL.md`, updated `ARCHITECTURE.md`, `ROADMAP.md`, `README.md` and `OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md`.
- Active milestone: C1 — Native Object & Composition Core.
- Next exact atomic task: **C1.1 — Unified editable-definition resolution**. Add a type-independent resolver for the three existing source families (Test Hub scene plates, vector presets and native compositions), normalize definition/instance/override/effective-layer results, then route render and inspector read paths through it. Preserve existing `project.smartObjects[]`, `layer.smartObjectId`, ELIHK v1 and each type-specific source editor. Add tests for resolved, unlinked, missing, unsupported and incompatible definitions, source propagation and override isolation. Do not add a group type or schema migration in C1.1.
- Following task: C1.2 — ELIHK v2 hierarchy and migration, after C1.1 passes full tests and browser smoke.


## Session handoff — 2026-12-27 (C1.1 unified editable-definition resolution)

- Starting verified main SHA: `083c9582155b61abb0dee18a8c1696ba04dafd92`.
- Ending verified main SHA: `e83cc927d1af8a4e92ab1c073f6450b9996492a5`.
- Milestone: C1.1 — unified editable-definition resolution.
- Added `js/scene/model/resolve-editable-definition.js` with `getEditableDefinition(project, definitionId)` and `resolveEditableDefinition(project, instance)`. It normalizes the three existing definition families: `test-hub-scene`, `vector-preset`, and `composition-preset`. Results distinguish resolved, missing, unsupported and incompatible links; unlinked instances return null. Resolved results expose definition identity/kind, instance identity, overrides, effective settings and effective layer.
- Routed `js/scene/render/render-layer.js`, `js/scene/render/create-test-hub-scene-plate-renderer.js` and `js/scene/ui/render-layer-inspector.js` read paths through the shared facade. Type-specific source-edit controls and mutation handlers remain unchanged.
- Added `tests/editable-definition-resolution.test.js` for all three source families; unlinked/missing/unsupported/incompatible cases; resolver immutability; and ELIHK v1 source/instance/effective data round-trip.
- Compatibility: no ELIHK schema/format bump; `project.smartObjects[]`, `layer.smartObjectId`, source definitions and instance override fields remain intact. ELIHK v1 migration's existing normalization (including `assetId: null` for legacy vector layers) is preserved.
- Verification: GitHub Actions [#812](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52032202013) passed Node unit tests, JavaScript syntax checks and the Chromium browser smoke test on `e83cc927d1af8a4e92ab1c073f6450b9996492a5`.
- Trello C1.1 card marked complete. C1.2 — ELIHK v2 hierarchy and v1 migration — is prepared as the next open card.
- Next exact task: C1.2 schema-only slice. Define native group/container persistence with ordered nested children; add explicit v1 → v2 migration and format compatibility; validate unique IDs, parent ownership, cycles and sibling order; preserve project/source/layer IDs, transforms, z-order, overrides and unknown extensions. Add v1/v2 round-trip tests. Do not start nested rendering, transforms, layer-tree UI or masks until the new persisted hierarchy contract is validated.


## Session handoff — 2026-12-27 (C1.2 ELIHK v2 hierarchy and v1 migration)

- Starting verified main SHA: `e83cc927d1af8a4e92ab1c073f6450b9996492a5` (C1.1 completion).
- Ending implementation SHA: `15d3598ad7048067c66daac8adb34c3ea2b63e17` (C1.2 code + tests; subsequent documentation commits follow).
- Milestone: C1.2 — ELIHK v2 hierarchy and v1 migration.
- New projects now use `schemaVersion: 2`; native exports use `format: "ELIHK"`, `formatVersion: 2`. `PROJECT_SCHEMA_VERSION` and `NATIVE_PROJECT_VERSION` both identify v2.
- `migrateProject` explicitly migrates schema v1 to v2, retaining flat scene root order, project/scene/layer/source IDs, assets, transforms, smart-object links and instance overrides, existing compatibility defaults and unknown JSON extension fields. `parseProject` and `parseNativeProject` migrate v1/legacy JSON before validation; native parser rejects unsupported versions and mismatched envelope/schema pairs.
- `serializeProject` and `serializeNativeProject` migrate legacy inputs then validate and emit current v2 data. Existing saved browser projects are also migrated in `restoreLastProject` before being returned to the session.
- Added `type: "group"`, `groupVersion: 1` factory defaults with ordered `children[]`, x/y/width/height/rotation, visibility/lock, opacity, blend mode and isolation. Validation recursively enforces IDs, JSON safety, group fields and maximum depth 32, and validates source-linked leaf layers nested inside groups.
- Added `tests/project-schema-v2.test.js` for new-project/native v2 identity, v1 flat migration, legacy JSON migration, v1/v2 envelope checks, v2 group nested round-trip, source-linked leaf validation, duplicate IDs, malformed groups, nesting limits and cyclic structures. Added `tests/restore-last-project.test.js` for IndexedDB/local restore migration. Updated legacy Countdown/foundation fixtures to explicitly test v1 semantics and v2 current-format expectations.
- Files changed: `js/core/project/create-project.js`, `js/core/project/migrate-project.js`, `js/core/project/native-format.js`, `js/core/project/parse-project.js`, `js/core/project/parse-native-project.js`, `js/core/project/serialize-project.js`, `js/core/project/serialize-native-project.js`, `js/core/project/validate-project.js`, `js/core/project.js`, `js/scene/model/create-layer.js`, `js/app/persistence/restore-last-project.js`, tests listed above, plus `docs/PROJECT_FORMAT.md`, `docs/ARCHITECTURE.md`, `docs/FOUNDATION_STATUS.md`, `README.md`, `docs/ROADMAP.md`, `docs/NATIVE_OBJECT_COMPOSITION_MODEL.md` and this handoff.
- Verification: GitHub Actions [#837](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52032966131) passed the full configured workflow on `15d3598ad7048067c66daac8adb34c3ea2b63e17`: Node unit tests, JavaScript syntax checks and Chromium object-library browser smoke.
- Scope boundary: C1.2 establishes v2 persistence/migration and structural group validation only. It does not implement recursive group rendering, parent-child transforms, parent-aware hit testing/snapping, group creation/editing UI, masks or group compositing. Existing SCENE renderer and layer editor remain flat. Do not claim groups as a complete interactive feature yet.
- Trello C1.2 is ready to be marked complete; C1.3 is the next milestone.
- Next exact implementation task: **C1.3 — recursive composition rendering and parent-aware transforms**. Start by auditing `renderScene`, `renderLayer`, the SVG layer adapters and existing transform resolver. Define one pure recursive scene traversal and a parent-to-document transform composition helper. Integrate group child rendering through the existing `renderProjectFrame` path, then extend bounds/hit-testing/snapping/resize to use composed transforms. Flat root layers must remain pixel/behaviour compatible. Add deterministic unit and browser fixtures for nested groups, rotation, source-linked leaf layers and projects without groups. Keep hierarchical layer UI and group/ungroup controls for C1.4; masks and full group compositing semantics remain C1.5.


## C1.3 progress checkpoint — 2026-12-27 (recursive renderer slice)

- C1.3 is in progress on `main`; do not mark it complete yet.
- Added `js/scene/transform/compose-layer-transform.js`: validated SVG-convention 2D affine matrices, layer-frame-to-parent transform creation, parent × local composition and point transformation. The contract is parent-to-child: a group's own frame maps its local child coordinate system into its parent; nested child groups compose recursively.
- Integrated recursive group rendering in `js/scene/render/render-layer.js`, still through the canonical `renderProjectFrame → renderScene → renderLayer` path. Group children render in parent-local coordinates, preserve sibling order and nested hierarchy, inherit SVG group opacity, and can render selected child/group outlines. Invisible groups suppress their subtree. The group wrapper records the persisted isolation/blend metadata, but full isolation/blend compositing is not implemented yet.
- `renderScene` now passes selectedLayerId through render options so a descendant can be highlighted while rendering recursively.
- Added `tests/compose-layer-transform.test.js` and `tests/nested-group-render.test.js`. The current CI run [#854](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52037501699) has passed unit tests and syntax checks; Chromium browser smoke is still pending at this checkpoint.
- Current implementation is deliberately a first C1.3 slice, not milestone completion. Parent-aware geometry bounds, visual/effect bounds, hit testing, drag/resize, snapping and full browser acceptance remain to be implemented. The current layer UI is still flat (C1.4).
- Next: extend the canonical geometry/transform path to compose nested local bounds into document-space AABBs and use those same composed transforms for hit testing, drag/resize and snapping. Add regression tests for mixed nested rotations, visibility, selection and flat-scene parity. Keep full blend/isolation and mask semantics for C1.5.


## C1.3 progress checkpoint — parent-aware geometry and manipulation (2026-12-27)

- Implementation branch remains `main`; no parallel branch or second renderer was introduced.
- Latest code/test commit before this handoff update: `b52b30781e1a87e742647add58d9b85015fb2817`.
- Added affine APIs to `js/scene/transform/compose-layer-transform.js`: matrix multiply, layer local-to-parent matrix, parent-to-child composition, point/vector transform, inverse transform, AABB transformation and `resolveLayerContext(scene, layerId)` to return a nested node, ancestor chain and its parent-to-document transform.
- `resolveLayerBounds(layer, { parentTransform })` now keeps source/frame/visual/effect measurements in layer-local coordinates and returns parent-composed document AABBs plus `documentTransform`. Identity parent matrices preserve existing flat-root geometry behaviour.
- `hitTestLayer` inverse maps document-space pointers to layer-local space using the complete parent × local matrix.
- `dragLayer` converts document-space pointer deltas into parent-local movement. It accepts `parentTransformForLayer` for per-layer ancestry.
- `resizeLayer` converts document pointer vectors into parent-local and then object-local axes; the opposite handle anchor remains fixed in the parent's coordinate system.
- `snapTransform` calculates frame AABBs and guide distances in document space, then converts the correction vector back to parent-local coordinates. It supports a per-layer parent transform callback for peers in different groups.
- The canonical recursive SVG group renderer remains the existing `renderProjectFrame → renderScene → renderLayer` path. The layer UI is still flat, so interactive gestures are not yet routed through nested ancestry by a tree selection UI; that belongs to C1.4.
- Tests added/extended: `tests/nested-transform-interaction.test.js`, `tests/compose-layer-transform.test.js`, and `tests/browser/asset_browser_smoke.py`. Unit coverage checks nested local/document bounds, inverse hit testing, drag, resize with fixed anchor, document-space snapping, matrix inversion and ancestry discovery. The browser test compares the browser's actual SVG `getCTM()` with the canonical composed transform for a two-level nested group.
- GitHub Actions [#870](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52082499487) passed Node tests and JavaScript syntax, but its Chromium smoke failed because the fixture passed a frame-local point directly to the SVG `<rect>` CTM without including the rect's own SVG x/y geometry coordinates. The fixture was corrected in `b52b30781e1a87e742647add58d9b85015fb2817`; GitHub Actions [#874](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52082746462) is the current full verification run and must pass before this browser gate is closed.
- **Still open:** verify #874's Chromium result; test group/child local and document bounds for material/effect-expanded geometry; wire `resolveLayerContext` into hierarchical selection/gesture call sites as C1.4 introduces the tree layer panel; define child clipping/overflow; and leave proper blend/isolation/mask/effect ordering for C1.5. C1.3 must not be marked complete while browser parity is unverified.
- Next after successful verification: finish C1.3's nested effect-bound/overflow contracts and update the acceptance record; then begin C1.4 hierarchical layer selection, group/ungroup, reparent, reorder and instance inspector workflow.


## Session handoff — 2026-12-27 (C1.3 complete; C1.4 active)

- C1.3 is complete on `main`.
- Code + browser-test commit verified by CI: `b52b30781e1a87e742647add58d9b85015fb2817`.
- GitHub Actions [#874](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52082746462) passed the full configured workflow: Node unit tests, JavaScript syntax checks, pinned Chromium runtime installation and browser object-library smoke including nested group SVG `getCTM()` parity against the canonical matrix.
- Recursive rendering remains in the canonical `renderProjectFrame → renderScene → renderLayer` path. Parent-aware geometry and manipulations are implemented through one affine matrix contract in `js/scene/transform/compose-layer-transform.js` and `js/scene/transform/resolve-layer-bounds.js`.
- Public helper `resolveLayerContext(scene, layerId)` returns a nested layer, its group ancestor chain and the parent-to-document transform. This is the bridge for C1.4's hierarchical selection/gesture workflow.
- `resolveLayerBounds` returns local source/frame/visual/effect bounds plus transformed document AABBs and the full document transform. `hitTestLayer` inverse maps document points. `dragLayer` converts document deltas to parent-local movement. `resizeLayer` converts pointer vectors through the parent and object axes while preserving the opposite anchor. `snapTransform` measures in document space and maps the correction back to parent-local coordinates.
- Existing flat-layer callers still default to identity parent transforms. No ELIHK schema bump or second renderer was introduced in C1.3.
- Tests: `tests/compose-layer-transform.test.js`, `tests/nested-group-render.test.js`, `tests/nested-transform-interaction.test.js`; Chromium coverage in `tests/browser/asset_browser_smoke.py` compares a real nested SVG DOM transform with the canonical composed transform.
- Known boundary: the SCENE layer list/selection UI is still flat. C1.3 provides the rendering/geometry/manipulation core and ancestry API, but it does not yet expose a user-facing hierarchical layer tree or group/ungroup/reparent operations. Those are C1.4. Actual group blend/isolation, clipping, masks and group-level effect ordering are C1.5.
- Documentation updated: `NATIVE_OBJECT_COMPOSITION_MODEL.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `README.md` and `FOUNDATION_STATUS.md`.
- Trello C1.3 card is marked complete. C1.4 card is open: [Hierarchical layer workflow and group operations](https://trello.com/c/rpBXDwvH/24-c14-hierarchical-layer-workflow-and-group-operations).
- **Next exact task: C1.4 — hierarchical layer workflow.** Extend the existing layer lookup and list into a recursive tree; expand/collapse groups; select parent and child independently; implement group from selection, ungroup, reparent and reorder; preserve world/document appearance when changing parents; route gesture hit-test/drag/resize/snap through `resolveLayerContext`; distinguish group vs editable definition vs placed instance in inspector; preserve OPEN ORIGINAL / BACK TO INSTANCE for nested linked instances; verify undo/redo, ELIHK save/reopen and hidden/locked ancestor behaviour in Chromium. Keep C1.5 blend/mask/isolation work out of this slice.

## Session handoff — 2026-12-27 (Paths Crossing / Station sample and Master Layer direction)

- Work remains on main.
- Added js/scene/samples/create-paths-crossing-station.js, which builds a complete ELIHK v2 project named "PATHS CROSSING / STATION — Eikyotan Study" (1920×1080, 30 FPS). It contains one top-level "MASTER / PATHS CROSSING — STATION" ordinary group and six nested assemblies: PAPER & FIELD, STATION & PLATFORM, TRACKS & CROSSING PATH, SIGNALS & OVERHEAD WIRES, WAITING FIGURE and EDITORIAL ANNOTATION.
- All artwork is native vector geometry. Supported current SVG element types used: rect, line, polygon, circle, ellipse, path and text. The project has zero external asset records and no flattened background image.
- Added deterministic seeded sample generation using the existing createSeededRandom / deriveSeed APIs: paper speckles/fibres and railway sleepers use independent derived streams. Default sample seed is 240713; same seed yields identical sample layer data, alternate seed changes the generated decoration. This is baked sample generation only; no seed editor or variation UI exists yet.
- Added SAMPLE button to the top bar. It confirms replacement of the current project, creates the sample with session.replaceProject and routes through existing render/save/export/ELIHK paths. User can export the loaded sample as an editable .elihk project.
- Added tests/paths-crossing-station-sample.test.js for ELIHK v2 validation, only-supported-vector-element usage, zero asset records, deterministic seeded variation, different-seed output, native round-trip, and recursive SVG render tree coverage.
- Extended tests/browser/asset_browser_smoke.py to click SAMPLE in Chromium, accept the replacement confirmation, assert project identity, locate the master group and all six nested assemblies/representative vector layers, and verify the expected vector geometry is present.
- Verification: GitHub Actions #889 (https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52084581371) passed the full workflow on 41d2ab7320d749deb4e1ff1c40076cfd178a4282: Node unit tests, JavaScript syntax checks and Chromium browser smoke including sample load/render assertions.
- Added docs/SAMPLE_PATHS_CROSSING_STATION.md documenting the sample, its seed, contents and discovered gaps. Added docs/MASTER_LAYER_AND_VARIATION_MODEL.md defining the proposed Master Layer / Smart Scene / variation architecture. Updated README, ROADMAP, FOUNDATION_STATUS and the Native Object & Composition contract.
- Important distinction: the sample root is deliberately an ordinary ELIHK v2 group named MASTER. It has no unsupported special master data shape and does not pretend Smart Scene source/instance behaviour already exists. The visible layer list is still flat, so only the root group is directly selectable through the current UI; the nested source tree itself is present and rendered.
- Gaps made concrete by the fixture: C1.4 recursive layer-tree UI/selection/gestures; C2 vector sub-element/path/text editing and semantic Eikyotan object library; C4 real procedural material textures instead of baked speckle geometry; Japanese typography/font-family/glyph metrics; C1.5 group blend/isolation/mask/clipping/effect boundaries; and future C3 moving-image/source slots.
- Master Layer direction: keep group as the structural/rendering primitive. A Master Layer should be a semantic editable source role over a native nested group, a Smart Scene should be a project-persistent editable definition in the existing smartObjects adapter system, and a placed Smart Scene should be a linked instance with stable child IDs and local overrides. Deterministic variations must use stable rule IDs and the existing seed utility; no unseeded Math.random() in rendering. The full model and M1–M6 sequence are in docs/MASTER_LAYER_AND_VARIATION_MODEL.md.
- Next exact task: C1.4 hierarchical layer workflow. Implement recursive layer list, group/child selection, expand/collapse, group/ungroup/reparent/reorder, document-space-preserving structural edits, gesture ancestry routing through resolveLayerContext, and group/instance inspector states. Use the station sample as the primary acceptance project: select the figure inside its group, move it without moving the station, reparent a sign while preserving its document-space position, save/reopen and undo/redo.
- After C1.4, finish C1.5 group compositing semantics. Then pursue C1.6 Master Layer / Smart Scene / deterministic variation following the new model document. The initial Master properties section can be staged within C1.4 once hierarchical selection exists, but linked Smart Scene definitions and variation-rule evaluation should remain separately testable.


## Session handoff — 2026-12-27 (C1.4 complete; C1.5 active; PNG still export)

- Active branch remains `main`.
- C1.4 implementation and full browser acceptance commit: `8b138059eaa0320085a4a53074a30e64fa1bfead`.
- Verification: GitHub Actions [#939](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52089143747) passed Node unit tests, JavaScript syntax checks, Chromium browser smoke and cleanup.
- Hierarchical SCENE layer tree: recursive rows with depth, group expand/collapse, independent parent/child selection, multi-select siblings, group/ungroup, drag into group, sibling reorder, OUT one level and nested inspector states.
- `js/scene/model/layer-tree.js` provides recursive `resolveLayerNode`, immutable update/remove/reorder, `groupLayers`, `ungroupLayer`, `reparentLayer` and `moveLayerRelative`. Group/ungroup/reparent operations preserve document-space transforms; child IDs and local coordinate relationships persist. Hidden/locked ancestor state is inherited and blocks editing.
- Gesture integration routes nested pointer selection, hit testing, drag, resize, rotation and snapping through the selected node's parent-to-document transform. Chromium test selects and drags the waiting figure: its document transform changes while station-building transform stays unchanged. It also reparents station-sign and confirms its SVG `getCTM()` remains unchanged.
- Browser acceptance additionally tests group/ungroup, undo/redo, OUT, save/reload and restoration of nested station sign / figure rows. The sample now includes a native editable vector local train in the railway assembly.
- Local Master Layer prototype: the sample root group carries `masterLayer` version 1, role `scene-master`, a seed and two typed variation slots. PROPERTIES exposes seed, REROLL and individual locks for paper grain and railway sleepers. REROLL deterministically regenerates only unlocked sample vector targets, preserving IDs, transforms and other objects. Ordinary groups can be promoted/demoted to a local Master Layer descriptor.
- Scope boundary: this is **not** yet a reusable Smart Scene. The Master Layer descriptor does not create a separate project definition or linked instances; no cross-instance source propagation, generic typed child-property binding, arbitrary curated asset slots or general variation-rule editor exists. Those remain C1.6/M2–M5 work. The full distinction and proposed model remain in `docs/MASTER_LAYER_AND_VARIATION_MODEL.md`.
- PNG still export: OUTPUT offers SVG and PNG frame downloads. PNG uses the same canonical `renderProjectFrame` evaluation, serializes the frame SVG, and rasterizes through browser Image/Canvas2D. It is transparent by default and supports 1×/2×/3× scale. The browser test verifies the `.png` download and PNG file signature. This is a still-image exporter only; PNG sequences and video are not implemented.
- Output controls and tests: `js/output/create-png-frame-exporter.js`, `js/output/bind-output-workspace.js`, `js/app/start-application.js`, `tests/png-frame-export.test.js` and Chromium coverage in `tests/browser/asset_browser_smoke.py`.
- Sample and Master Layer updates: `js/scene/samples/create-paths-crossing-station.js`, `js/core/project/validate-project.js`, `js/scene/ui/render-layer-inspector.js`, `js/scene/ui/bind-scene-workspace.js`, `tests/paths-crossing-station-sample.test.js`, `tests/layer-tree-operations.test.js` and browser smoke.
- Documentation current: `README.md`, `docs/ROADMAP.md`, `docs/FOUNDATION_STATUS.md`, `docs/ARCHITECTURE.md`, `docs/PROJECT_FORMAT.md`, `docs/NATIVE_OBJECT_COMPOSITION_MODEL.md`, `docs/SAMPLE_PATHS_CROSSING_STATION.md` and `docs/MASTER_LAYER_AND_VARIATION_MODEL.md`.
- Trello: C1.4 is complete — [Hierarchical layer workflow and group operations](https://trello.com/c/rpBXDwvH/24-c14-hierarchical-layer-workflow-and-group-operations). C1.5 is active — [Group compositing, masks and effect boundaries](https://trello.com/c/dYV5nbUw/26-c15-group-compositing-masks-and-effect-boundaries).
- **Next exact task: C1.5 — group compositing, masks and effect boundaries.** Define isolated/pass-through semantics, group blend modes, child clipping/overflow, vector/alpha masks, and object/group/composition effect order through the one canonical render path. Use Paths Crossing / Station to mask a station window, clip the train/figure at group boundaries, compare isolated/pass-through overlap and apply a group-level analogue treatment. Verify identical semantics in Scene preview, SVG and PNG still output with deterministic pixel fixtures. Do not create a second renderer or change to Smart Scene linked-source implementation before C1.5 is stable.


## Proposed workflow handoff — VECTOR / UNFIXED (2026-12-27)

- Product clarification: `eli_lab-svg-composer` is a capability/workflow inside HENKEI, not an independent product or editor. UNFIXED is a conceptual/visual-method reference for modular, parametric, experimental composition; it does not define a second runtime or project model.
- Initial entry point: an internal VECTOR / UNFIXED mode within SCENE, potentially with a focused/full-screen editing surface. Do not add a top-level workspace until a later deliberate product decision.
- Canonical state: ELIHK shared project model only. Use existing asset, scene graph, editable-definition/source-instance, command/history, renderer and OUTPUT contracts. No private parallel SVG document or private undo stack.
- Output: editable native HENKEI vector nodes/groups or versioned editable definitions/instances. SVG is interchange/export, not canonical project persistence.
- Pipeline: typed, ordered, deterministic operations with explicit version, parameters, target scope, dependencies and enabled/bypass state. Original inputs and provenance remain recoverable.
- Development location: continue implementing the actual HTML/CSS/JavaScript/SVG composer in `eli_lab-svg-composer` on that repository's `main` branch. The composer is independently testable as a workflow implementation; its project/editor shell is not a second HENKEI product or source of truth.
- HENKEI integration boundary: later adapt the composer's reusable generator and preset engine into HENKEI's ELIHK editable-definition, scene graph, command/history and canonical-renderer contracts. Do not move the composer application shell into HENKEI or create a competing persistent document model.
- Scheduling constraint: HENKEI-side integration work must respect the active C1.5/C2 roadmap. This does not block continued implementation and testing in `eli_lab-svg-composer`.
- Source repository: https://github.com/ilyaminineli/eli_lab-svg-composer. It was inspected and found nearly empty at the time of review; its initial separate-app approach must not be developed independently.
- Next VECTOR task when scheduled: inspect existing vector preset registry/source records, generic renderer/effect registry, SCENE command/session APIs and relevant tests; map extension points and identify duplicate infrastructure before proposing any new persistent schema.


## External workflow handoff — ELI LAB FILTERS / MATERIAL look presets (2026-12-27)

- Source workflow: https://github.com/ilyaminineli/eli_lab-filters
- Role in HENKEI: ELI LAB FILTERS is a preset-authoring/reference laboratory, not a separate application to embed. HENKEI owns execution, project persistence and editing through the existing MATERIAL workspace and shared ELIHK project.
- Source contract: `ELI_LOOK` v1 JSON exports serializable effect descriptors (stable ID, type, version, enabled, order, stage, seed and parameters) plus local preview recipe metadata and an explicit HENKEI capability manifest. Preview metadata is for look-library thumbnails and is not part of the render effect execution contract.
- Current HENKEI architecture already provides versioned render-effect descriptors, registry validation/execution and scene-plate MATERIAL effect editing. Continue to reuse these. Do not introduce a second project schema, private FILTERS UI state, or another effect registry.
- Scope boundary: current MATERIAL effects are attached to native scene-plate layers. A scene-level final-output finishing stack is a separate future requirement; do not conflate the two scopes.
- Compatibility note: the source look catalogue includes FILTERS-only stages (lens, film stock, tape/CCD, CRT, optical diffusion, surface grime, xerox and related operations). HENKEI must reject or explicitly mark unsupported descriptors; never silently drop stages. HENKEI has related halation, light-leak and gate-weave primitives, but their parameter contracts and physical semantics are not drop-in equivalents to FILTERS. They require explicit adapters or native ports and tests before a look stage can be marked compatible.
- Ordering constraint: the active continuation sequence at this handoff is C1.5 (group compositing, masks and effect boundaries). Do not jump to FILTERS integration before C1.5 is complete. After C1.5, resume material-effect integration as a bounded C2/MATERIAL task: (1) define import/migration from ELI_LOOK v1 into HENKEI render descriptors; (2) extend the native Canvas 2D registry with missing optical/surface algorithms as separately versioned effects; (3) make MATERIAL show grouped reusable looks and parameter controls against the selected native layer; (4) add unsupported-effect diagnostics and round-trip tests; (5) add deterministic pixel fixtures and a Paths Crossing / Station acceptance project; (6) preserve a distinct future scene-level finishing scope.
- No HENKEI implementation was made in this session. This entry records the integration contract and ordering only.

## Session handoff — 2026-12-27 (C1.5 first group-compositing slice)

- Work remained on `main`; current verified implementation commit: `dc0b98a607aa7e98bb0c82b9b2f9067d611dab68`.
- Implemented a true group composition boundary in `js/scene/render/render-layer.js`, still through `renderProjectFrame → renderScene → renderLayer`. Group opacity, CSS blend mode and isolation scope apply to the flattened child composition; editor selection outlines remain outside the visual boundary.
- Added optional persisted version-1 group `clip`, `mask` and `effects` descriptors. Clip/mask geometry supports rect, ellipse and path; mask mode is alpha/luminance. The SVG filter compiler supports ordered blur and drop-shadow descriptors. The validator rejects invalid shapes, mask modes, malformed filter parameters and unsupported effect backends.
- The group inspector now exposes blend mode, isolated/pass-through, bounds clipping, mask shape/mode and a first group effect preset. A mask-mode control is enabled in place when the user chooses a shape because SCENE intentionally preserves the inspector DOM during property commits.
- Added `tests/group-compositing.test.js`; updated `tests/nested-group-render.test.js` and `tests/paths-crossing-station-sample.test.js` for explicit composition wrappers; browser smoke applies group compositing to the station and waiting-figure groups and inspects actual SVG clipPath/mask/filter output.
- Verification: GitHub Actions [#969](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52093236341) passed Node unit tests, JS syntax and Chromium browser smoke. Earlier C1.5 runs exposed renderer-tree expectation changes and the mask control's inspector-preservation interaction; both were fixed before this green run.
- `docs/PROJECT_FORMAT.md`, `docs/ROADMAP.md`, `docs/NATIVE_OBJECT_COMPOSITION_MODEL.md`, `docs/ARCHITECTURE.md` and `docs/SAMPLE_PATHS_CROSSING_STATION.md` record the updated current contract.
- **C1.5 is still active, not complete.** Remaining: editable compound/source-layer/image masks; fuller shared effect/MATERIAL integration and parameter/order controls; deterministic pixel regression fixtures (including SVG-to-PNG parity); and profiling/performance validation on representative nested scenes.
- Next exact task: build a richer editable mask model that supports both native vector geometry and source-layer masks without making a second render tree; preserve stable references and group-local/document-local coordinate semantics; wire it through validation, the group inspector and canonical SVG/PNG path. Then add deterministic visual fixtures and measure nested-scene filter/clip costs.
- C1.6 linked Smart Scene definitions remain behind C1.5; the current local Master Layer descriptor is not yet a reusable linked source.


- **Physical-process architecture update:** see [docs/MATERIAL_PROCESS_GRAPH.md](MATERIAL_PROCESS_GRAPH.md). The target is a typed cross-medium process graph, not a larger RGB filter catalogue. It separates profile resources, process operators and reusable recipes; introduces lazy intermediate fields for radiance, negative density, paper reflectance, ink coverage, registration and defects; and treats xerography/print/film/tape/CRT as transfer processes. The MATERIAL microscope must inspect actual intermediate renderer outputs, and preset thumbnails must be produced by the same real graph as the main preview.
- **Failure evidence from FILTERS prototype:** three recent looks rendered almost entirely black. Inspection found a confirmed coordinate-space defect in the grime noise sampler: image-space x/y coordinates were normalized against the tiny noise-grid width/height rather than the full image dimensions, causing NaN samples that became zero in Uint8ClampedArray output. The source fix was committed in FILTERS as `ac29deb9b50d0e9d012c595d6ce24b6e31aee285`; a 512×384 deterministic grime smoke test after the fix reported zero invalid values and zero black channels. Add a formal HENKEI-side numerical-health test (finite pixels, alpha preservation, luma range) before porting any further effect.\n\n## Session handoff — 2026-12-27 (H0 Asset Manager)

- Current implementation remains on `main`. The asset-management code is verified by GitHub Actions [#993](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52095860890) on `947e6361ab0a2cbe7b6c1c590a13d664e6d58629`. Unit tests, JavaScript syntax and Chromium browser smoke all passed.
- Added `js/app/bind-asset-management.js` and an accessible **ASSETS** dialog in SCENE. It reports embedded sources, nested reference counts, unused records, malformed data URLs, duplicate IDs, exact duplicate data URLs, size mismatches, oversized sources and missing layer references.
- Extended the existing `js/core/assets/inspect-project-assets.js` contract rather than creating another diagnostics system. It retains the existing readiness-report fields and adds nested-group traversal, duplicate payload reporting, summary aliases, safe unused-source cleanup and in-place source replacement.
- Image import and recovery share `js/scene/ui/read-image-asset-file.js`. PNG/JPEG/WebP/SVG imports are limited to 64 MiB. SVGs continue through the existing sanitizer. Relinking preserves the asset ID and all placed-layer references while updating source metadata/data; the UI reports recovered source identity.
- `removeUnusedProjectAssets` checks references recursively through groups and composition artwork references; only source records with no current references are removed.
- Missing asset references are now recoverable too: the ASSETS dialog can create a source record under an orphaned `assetId`, which reconnects every existing layer reference without editing those layers. `restoreMissingProjectAssetSource` is covered by a unit test with two broken placements.
- Tests: `tests/project-asset-integrity.test.js` covers nested use counting, missing data, size violations, exact duplicate payloads, duplicate IDs, orphan references, unused cleanup, recovery identity preservation and import limits. `tests/browser/asset_browser_smoke.py` imports the same PNG twice, verifies duplicate reporting, relinks one record and asserts the original ID and two placements remain.
- Scope boundary: duplicate detection is exact on stored data URLs; it does not canonicalise different encodings of byte-equivalent files. Relinking currently supports PNG/JPEG/WebP/SVG image assets, not audio/video/font sources. The 64 MiB limit is per image source; no aggregate project-package cap or thumbnail cache has been added.
- This H0 asset-integrity item is complete. Other H0 tasks (configurable snap/grid, theme-token migration and wider browser coverage) remain open.
- **Implementation scheduling correction:** do not continue expanding effect-processing or vector/geometry authoring inside HENKEI. Those areas are being developed in dedicated companion repositories. HENKEI should focus on independent systems—asset/source lifecycle, media metadata, typography/cues, motion/time, editing and output—and later integrate companion capabilities through versioned adapters. Keep the existing C1.5 partial work documented, but do not schedule further effect/geometry implementation here unless explicitly asked.
- Suggested next HENKEI area: editable project/media organisation or the motion/time model. Avoid building another effect catalogue or vector/geometry composer in this repository.



## Audit baseline recorded — 2026-12-27

- Added [docs/ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md](ARCHITECTURE_PRODUCTION_COMPLIANCE_AUDIT.md), mapping all ten Visual Language chapters to observed HENKEI modules, tests, limitations, external ownership and acceptance requirements.
- The audit records the current repository state at HEAD `abce83ffe0593ee50ec652f9460dd70cd1e0dfed`; the audit-document commit and subsequent documentation-link commits follow that inspected implementation state.
- The latest implementation scope correction remains binding: no further HENKEI physical-effect or vector/geometry foundation work during the FILTERS / SVG Composer foundation phase. Choose the next independent HENKEI milestone only after a fresh main-branch inspection.


## Session handoff — 2026-12-27 (T0 temporal transport and Preferences)

- Starting main revision: fc6836c93e0ccb01f6298eab8f62e2468cd52f20 (architecture/production compliance audit and scope reconciliation).
- T0 adds a pure integer-frame transport, MOTION play/pause/step/scrub controls, range-limited playback and an ELIHK-persisted half-open work range. The playhead and active playback state remain transient.
- Canvas refreshes from transport use the existing renderProjectFrame path; no second project/session or renderer was introduced.
- Preferences are stored separately from ELIHK and include theme, startup workspace, new-project width/height/FPS/duration defaults and project-replacement confirmation. The legacy henkei-theme preference is read when the new preference record is absent.
- Added tests: tests/preferences.test.js, tests/timeline-transport.test.js and tests/project-work-range.test.js.
- CI initially exposed a test-message regex mismatch and mobile top-bar overflow from the Preferences label. Both were corrected. GitHub Actions run #1035 passed all 355 Node tests, JavaScript syntax checks and the expanded Chromium browser smoke workflow, including Preferences and MOTION controls.
- This is a transport foundation, not a complete animation/timeline engine. Keyframes, interpolation/easing, source-time mapping and clip editing remain open.
- Next exact milestone: inspect the asset/media registry and media-inspection consumers, then define the smallest versioned source-lifecycle extension for video, image sequences, audio and fonts. Preserve stable source identity and the existing image relinking path; do not introduce a second asset registry.


- Final verification for this handoff: GitHub Actions run #1035 on commit e2d22f2b2a14c5ad7edbd8c7be477b0ba9ef5794 succeeded. It passed 355/355 Node tests, JavaScript syntax checks and Chromium browser smoke coverage for Preferences, MOTION transport and the existing asset/source workflows.


## Session handoff — 2026-12-28 (M1.12 queue cleanup hardening)

- Starting `main` HEAD inspected: `1f1141bcf072e67f5c02a8465b99d47f04ce468b`. Latest change before this session was the OUTPUT history refresh/interrupted-WebM status fix.
- Continued the first M1.12 implementation-hardening item by making explicit render-job deletion atomic across the persistent `jobs`, `frames` and `recordingChunks` IndexedDB stores. A single read/write transaction now removes the parent job and all indexed payload rows; it no longer commits WebM chunk deletion separately from job/frame deletion.
- The no-IndexedDB session fallback mirrors the same three-store deletion semantics. The dedicated `deleteRecordingChunks` operation remains available for successful partial-WebM recovery and is not used by history retention cleanup.
- Added regression tests proving complete job/payload deletion and ensuring cleanup removes expired terminal PNG jobs while retaining interrupted/recoverable WebM recorder chunks.
- Implementation commit on `main`: `1f3f04dd68e8bad7229f74134cdf41611e23b19e` — [Make render job payload cleanup atomic](https://github.com/ilyaminineli/eli_lab-henkei/commit/1f3f04dd68e8bad7229f74134cdf41611e23b19e).
- CI run [#52281643332](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52281643332) for this commit: Node unit tests passed; JavaScript syntax checks passed. Chromium browser smoke was still pending while the browser runtime was installing at handoff. No browser verification is claimed here.
- Next atomic task: add a deterministic IndexedDB-backed store test (using a fake IndexedDB implementation or the browser harness) that proves transaction rollback/atomicity across all three object stores, then exercise OUTPUT history deletion and cleanup from the UI. Follow with alpha/color-space browser acceptance for PNG and WebM.


## Session handoff — 2026-12-28 (product interaction follow-up)

- User priority: assess HENKEI as a production creative studio against browser-based motion/video editors and Photoshop-like tools. Testing and CI are supporting evidence, not the primary product objective.
- Inspected the authenticated `main` source after the previous external research report could not access it. The report's assumption that the project lacked a layer tree or timeline was incorrect: HENKEI already has a recursive SCENE layer tree and EDIT media lanes. The significant gaps are the depth and continuity of those interactions, and the still-missing native object animation/keyframe workflow.
- Implemented in commit [`c29d4519ea7c3a6e3c685038772ebfc2cae7032e`](https://github.com/ilyaminineli/eli_lab-henkei/commit/c29d4519ea7c3a6e3c685038772ebfc2cae7032e):
  - SCENE layer-tree visibility and local lock controls, backed by the existing `visible`/`locked` flags and immutable layer-tree update path. The tree reflects inherited group state; transform handles are suppressed when selected ancestry is hidden or locked.
  - EDIT direct clip movement by pointer drag, including multi-selection, three-frame peer-edge snapping, project-range clamping and one shared-session commit on release. Only project start frames change; rational source ranges, playback rate and reverse semantics remain untouched.
  - Removed a duplicate `edit-preview-mode` element ID and corrected the mobile workspace rail to lay out all six workspaces.
  - Added `tests/media-timeline-move.test.js` for source-interpretation preservation, edge snapping, multi-clip clamping and locked-track rejection.
- A follow-up source correction resolves the primary clip from the dragged track rather than whichever track had been active before the gesture.
- These changes were reviewed against the current source and domain contracts. No local Chromium/browser session was available in this pass, so visual pointer/drag acceptance is not claimed. The focused Node test file has been added but was not executed in this environment.
- Highest-impact remaining product gap: MOTION is transport/work-range only. Native SCENE objects still have no user-facing keyframe tracks, editable easing/interpolation or transform animation curves. This must become a unified object-centric timeline using the same ELIHK project/session and canonical frame renderer—not a second timeline or a parallel project model.
- Other high-value workflow gaps remain: canvas zoom/pan/fit, editable layer hierarchy affordances at scale (search/filter and per-row controls need polish), clip edge trimming/roll/ripple operations, asset thumbnails/batch workflows and a responsive desktop panel system. Avoid treating feature count as the goal; prioritize end-to-end artist tasks.
- The previously recorded M1.12 IndexedDB transaction/rollback browser acceptance and PNG/WebM alpha/color-space acceptance remain pending. They are not represented as complete by this UX follow-up.


## Verification follow-up — 2026-12-28 (interaction regression closure)

- The first implementation commit `c29d4519ea7c3a6e3c685038772ebfc2cae7032e` passed Node tests and JavaScript syntax checks but failed the existing Chromium asset-browser smoke at the sample group's selection step. Adding visibility/lock columns had changed the row's click target geometry; the test (and expected interaction) clicked the row body, which no longer consistently selected the layer.
- Corrected this in `e3a78789d26d9b08fd76bb5e81c6f27ff560f4d0` by making non-button areas of a layer row select that layer, while the expand, visibility, lock and explicit name buttons retain independent actions.
- GitHub Actions run [#1072](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52373739005) on `e3a78789d26d9b08fd76bb5e81c6f27ff560f4d0` completed successfully: Node unit tests, JavaScript syntax checks and the existing Chromium asset-browser smoke test all passed. The new `media-timeline-move.test.js` cases were included in the Node test run.
- This verifies the regression fix and protects existing source/instance, nested group compositing and object-library workflows. It does **not** yet provide dedicated browser coverage for pointer-dragging EDIT clips or manual visual acceptance of the SCENE/EDIT layout. Those remain explicit interaction-review items; CI green is not a production-readiness claim.


## Session handoff — 2026-12-28 (EDIT workstation layout)

- Product direction: EDIT should behave like a browser-native NLE, not a source monitor and narrow timeline placed as equal side-by-side cards. The monitor and selected-clip inspector now occupy the upper work row; the canonical media timeline spans the full workspace width below them.
- Implementation commit on `main`: `f2cc7cd21904ca3debc4768a68309997dac94d68` — [Give EDIT a full-width timeline workstation](https://github.com/ilyaminineli/eli_lab-henkei/commit/f2cc7cd21904ca3debc4768a68309997dac94d68).
- The selected-clip inspector was moved to its own panel without changing its control IDs or document/project bindings. Existing EDIT selectors continue to reference the same inputs and buttons; the panel is still backed by the existing shared project/session.
- Desktop layout uses a monitor + inspector row over a full-width timeline. At narrower widths the panel order becomes monitor → timeline → inspector. Timeline ruler/track/clip labels and lane sizes were increased from prototype-sized values to improve sustained editing readability.
- Updated `docs/EDITOR_UI.md`, `docs/ROADMAP.md` and `docs/FOUNDATION_STATUS.md` to record the workstation contract and current product state.
- Added desktop/mobile geometry assertions to `tests/browser/asset_browser_smoke.py`: desktop asserts monitor/inspector alignment and full-width timeline; mobile asserts panel order and horizontal viewport bounds.
- GitHub Actions run [#1075](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52374612318) on commit `f03bac78b4b58bd22d3aad096b65d269145ccb00` completed successfully, including unit tests, JavaScript syntax checks and Chromium browser smoke with the new EDIT layout assertions. An overlapping earlier run #1074 failed at the existing asynchronous duplicate-image import layer-count assertion; the same browser flow passed in #1075. Do not attribute the #1074 failure to this layout change.
- Browser geometry is now verified, but a manual visual pass on the real UI is still outstanding. This does not establish full production readiness.
- Highest-impact product work remains the native object-centric animation timeline: keyframe tracks for SCENE layers, direct manipulation of keyframe position/value, interpolation/easing controls and a continuous handoff between canvas transforms and MOTION. Keep it on the canonical ELIHK project/session and frame renderer; do not add a parallel timeline store.


## Session handoff — 2026-12-28 (M1.12 IndexedDB rollback and history acceptance)

- Continued the active M1.12 gate before returning to the larger native animation timeline milestone.
- Added `tests/browser/output_queue_storage_smoke.py` and a CI step in `.github/workflows/ci.yml`. The test uses real Chromium IndexedDB, seeds a render job, PNG frame checkpoints and WebM recorder chunks, then injects a native transaction abort at the `recordingChunks` cursor continuation after the production delete callback has queued a cursor deletion.
- The test confirms rollback retains the job record, both frame checkpoints and both WebM chunks with their original payloads. It then seeds records into the application's actual queue database, reloads so the app-owned queue-store instance sees them, exercises history DELETE and CLEAN TERMINAL HISTORY, confirms all three stores are deleted together for the selected job, removes expired terminal PNG history, and preserves interrupted/recoverable WebM data.
- No production store change was necessary: the existing `deleteJob` implementation already uses one read/write transaction over `jobs`, `frames` and `recordingChunks`. The missing part was real-browser evidence of rollback and user-facing history behavior.
- The test harness initially exposed hidden-workspace visibility assumptions and a proxy-based IndexedDB abort injector that did not reliably call native transaction abort. Both were replaced with attached-state waits and a native `IDBCursor.prototype.continue` hook that invokes `IDBTransaction.abort()` from the active cursor callback. The test restores the native prototype in a `finally` block.
- Implementation/test commit: `9035a3d838a3d9c986a8663b6cdc2a61fe1b2411` — native cursor-boundary rollback acceptance.
- GitHub Actions run [#1085](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52389886137) completed successfully. It passed Node unit tests, JavaScript syntax checks, the existing Chromium asset-browser smoke and the new OUTPUT IndexedDB rollback/history browser acceptance.
- M1.12 is **not complete**. The remaining gate is focused browser acceptance of PNG/WebM alpha and color-space behavior using actual pixels/recorded output, covering transparent and opaque backgrounds and documenting browser/codec limitations.
- After M1.12 closes, return to the planned native object-centric animation timeline: SCENE object keyframe tracks, direct keyframe manipulation, interpolation/easing, and transport integration through the same ELIHK project/session and canonical frame renderer. Do not create a parallel timeline store.


## Session handoff — 2026-12-29 (M1.12 complete: browser delivery acceptance)

- M1.12 is complete. The verification work stayed inside the existing OUTPUT queue store and browser-native exporters; no parallel store, encoder or renderer was introduced.
- Added `tests/browser/output_queue_storage_smoke.py` and wired it into `.github/workflows/ci.yml`. It uses real Chromium IndexedDB, seeds a job plus PNG/WebM payloads, aborts the native three-store delete transaction at the recording-chunk cursor boundary, and confirms the job, both frame records and both chunk records survive rollback with their original payloads.
- The same browser test exercises OUTPUT history DELETE and CLEAN. DELETE removes the selected job and associated frames/chunks; cleanup removes an expired terminal PNG job while retaining an interrupted/recoverable WebM job and its recorder chunk.
- Added `tests/browser/output_color_acceptance.py` and wired it into CI. It rasterizes a semi-transparent SVG and inspects real PNG pixels, verifies opaque PNG background output, records and decodes actual WebM video through Chromium MediaRecorder, checks requested/actual Canvas color-space settings, and probes transparent WebM alpha rather than assuming codec support.
- Measured with Playwright Chromium 141 and `video/webm;codecs=vp8`: transparent PNG shape alpha 128 and outside alpha 0; opaque PNG background `(16, 32, 48, 255)`; PNG and WebM contexts actually report `display-p3` when requested; opaque WebM decoded background `(19, 33, 46, 255)` within lossy tolerance; transparent WebM outside sample `(0, 0, 0, 0)`. The transparent WebM result is evidence for this tested browser/codec, not a cross-browser promise.
- CI run [#1088](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52390426815) on `0b8aeeb197450a06ff348e3103405c0f6f7f5c8d` completed successfully: Node unit tests, JavaScript syntax, existing asset-browser smoke, IndexedDB rollback/history acceptance, and PNG/WebM pixel/recorder acceptance all passed.
- The current product track is now H2 Motion. The next implementation must add native object-centric keyframes and deterministic property evaluation to the same `timeline`/ELIHK model and `renderProjectFrame` path. It must not add a parallel timeline store or renderer. See H2 in `docs/ROADMAP.md` and the workspace/project-format contracts before implementation.


## H2 implementation handoff — 2026-12-29 (native object keyframe foundation)

- Added version-1 object-property tracks under `project.timeline.animationTracks`, separate from `project.timeline.tracks` (EDIT media). ELIHK remains v2; projects without the optional field normalize to an empty array.
- Added pure interpolation, immutable track mutation and render-snapshot modules: `evaluate-animation-tracks.js`, `create-animation-track.js`, `apply-animation-to-scene.js`.
- `evaluateProjectFrame` now returns frame-specific immutable layer-property patches. `renderProjectFrame` applies them to an ephemeral scene snapshot and invokes the existing renderer; authored source-layer values remain unchanged.
- MOTION now provides object/property selection, add/update/delete keyframe controls and outgoing linear/hold/eased interpolation.
- Browser smoke now creates two keys for the nested sample `train-car` X position and checks the canonical SVG transform at the interpolated midpoint.
- Remaining: visible dope-sheet lanes, drag/multi-key selection, direct canvas auto-key, editable Bezier curves, procedural behaviours and MV Titler cue/ruby integration. No parallel timeline store or renderer is introduced.


## I0 audit handoff — historical snapshot (superseded by I1.1–I1.3)

I0 is complete. The source-level capability, dependency, ownership and test audit is recorded in `docs/INTEGRATION_CAPABILITY_MATRIX.md`. The exact audited companion commits and CI evidence are embedded there. Known open risks: SVG Composer's latest CI has one strict floating-point assertion failure (56/57 tests); its syntax/browser steps were skipped. Video Editor's latest CI passes 64 model/runtime tests and its existing M2.5 browser acceptance, but newly added M3 path-handle interactions do not yet have dedicated browser acceptance. None of the three audited repositories has a root LICENSE/COPYING file; record intended reuse terms and audit bundled resources before copying code/assets.

**Next atomic task:** I1.1 — define the versioned capability-manifest and fixture envelope for SVG Composer and Video Editor. Do not begin by importing app UI or project models.


## I1.4 transaction contract handoff — 2026-12-29

**Implementation commits:** transaction coordinator `31f577d98b995d28a539acba10e0bbc4c7c2cd1d`; session integration `9101fe982feee502b5aeba214b4d8d75418e0615`; coordinator hardening `996fad8f6e296bfc988cee97d4e21055e522fd9d`; transaction tests `d1fa605c47e37fcd5a32cd411b54f33a4ef39a1e` and `9e6170f381ea0148346c32990ccc42c8b3d1d83d`; contract/roadmap docs `456f55a5208810566a711d0eccc8592a91480a5d`, `79d806726c36b901c9b60e4ae328dedac375b531`, `383a9cdfbe417be279da9a6f2658b3224ed4d3ac`, `677b027f36843b9a479d3ab5fddd1529003ad310`.

- Added headless `createProjectTransactionCoordinator`, exposed as `session.beginTransaction`.
- Transactions capture a detached base project/revision, preview and validate a detached candidate with canonical `validateProject`, then commit once through existing `commitProject`.
- Cancellation leaves the session untouched; stale revisions conflict; committed IDs are idempotent within the live session; a reused ID with a different payload/base is rejected.
- One successful transaction produces one existing history entry; undo/redo remain session-owned. Observer failure after a completed commit is reported without allowing a duplicate retry.
- Added `tests/project-transaction.test.js` for preview, validation failure, cancellation, stale conflicts, idempotent retries, ID reuse, observer failure and stale-base rejection.
- No parallel project model, command bus, history, persistence layer or source-editor dependency was introduced.

**Verification:** HENKEI CI #1200 passed the full unit, syntax and browser acceptance workflow. I1.4 is closed.

**I2.1:** CI #1216 passed 488/488 unit tests, syntax checks, and all browser acceptance jobs including the dedicated SVG import/edit/save/reopen/undo/redo Chromium test.

**I2.2:** CI #1229 passed 491/491 unit tests, syntax checks, and all browser acceptance jobs. The dedicated Chromium test verified nested `translate` → `rotate` → `scale` transforms, three nested primitives, eight identity-map entries, source editing, save/reopen, undo and redo. Renderer v1 flat definitions remain readable; renderer v2 supports recursive groups and validated transforms.

**Next atomic task:** I2.3 — inspect SVG Composer's real gradient/definition schema and HENKEI SVG reference rendering before adding namespaced native gradient definitions. Do not claim clip-path, mask, symbol/use or filter support until each has a safe reference graph and tests. Do not import the SVG Composer shell, standalone project model or filter pipeline.

## I2.1–I2.2 native SVG VECTOR bridge handoff — 2026-12-29

- Source repo `main` was inspected at `f6809f09fae5a09add682a7265059a28b8a84a12`; fixtures pin the adapter implementation revision `ec622c5ef87c09a5499f3b0e4b47e633e83244ad` declared by `interchange/capabilities.json` (contract 1.2.0). HENKEI remains the only project/session/history owner.
- I2.1 adds a transactional importer for a transparent, zero-origin, full-artboard vector layer with allowlisted flat primitives. It creates a source-linked `svg-composer-vector` smart-object definition, a native `vector` instance, and a persisted identity map under `org.eli-lab.interchange.identity.v1`.
- I2.1 source elements are editable through the existing original-source inspector. Edits validate against the native definition contract and commit through the session transaction API.
- I2.2 renderer v2 adds recursive group elements and a strict transform grammar for translate, rotate, scale, matrix, skewX and skewY. Source node identities map recursively to vector groups/elements. Source-layer transforms remain identity-only.
- Existing renderer v1 flat definitions remain readable. Source definitions/references, text, filters, external resources, multi-layer import and non-identity source-layer transforms remain unsupported and must not be silently approximated.
- Fixtures: `interchange/fixtures/svg-composer-native-vector-basic-v1.json`, `interchange/fixtures/svg-composer-native-vector-nested-v1.json`.
- Tests: `tests/svg-composer-native-vector-import.test.js`, `tests/browser/svg_composer_vector_import_acceptance.py`.
- Verification: [CI #1216](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52423954226) and [CI #1229](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52424898481) both passed. #1229 reports 491/491 unit tests and browser acceptance for both flat and nested imports.

**Next:** I2.5 — inspect SVG Composer's mask definition schema and establish alpha versus luminance semantics, maskUnits and maskContentUnits before implementing. Preserve child geometry and source identity; never approximate masks with opacity or rasterization.

## I2.3 local gradient definitions handoff — 2026-12-29

- Renderer v3 adds validated `linearGradient` and `radialGradient` definitions, with local `fill`/`stroke` URL references.
- Gradient IDs are allocated once and recorded in the existing identity map. The canonical renderer prefixes each definition ID with the HENKEI vector instance ID and rewrites references at render time, preventing collisions when a source definition is instanced more than once.
- The existing original-source inspector edits gradient definitions; source updates pass `validateSvgComposerVectorSmartObject` before they can be committed.
- Validation restricts gradient attributes, units, spread method, transforms, stop offsets, stop colors/opacities and local reference targets. External/unknown references and unsupported definition families are rejected.
- Renderer v1 flat and v2 recursive definitions remain readable. v3 stores an explicit definitions array.
- Fixture: `interchange/fixtures/svg-composer-native-vector-gradient-v1.json`.
- Browser/unit coverage: `tests/svg-composer-native-vector-import.test.js`, `tests/browser/svg_composer_vector_import_acceptance.py`.
- Verification: [CI #1256](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52426213787) passed 496/496 unit tests, syntax checks and all browser acceptance jobs. Chromium verified unique namespaced gradient IDs and references for two instances of the same source-linked definition.

**Next:** I2.4 — clipPath definitions and local clip-path references. Inspect the exact source child-node representation before implementing; preserve original node identity and do not flatten clip geometry. Masks, patterns, markers and symbols/use remain separate compatibility gates.

## I2.4 clipPath handoff — 2026-12-29

- Renderer v4 supports native clipPath definitions with local clip-path references.
- ClipPath children use the same allowlisted recursive vector element model and preserve stable source node IDs in the identity ledger.
- The canonical renderer namespaces clipPath IDs per HENKEI vector instance and rewrites local references. External/unknown references and references inside clip geometry are rejected in this slice.
- The existing original-source inspector exposes clipPath definitions through the shared definitions JSON editor.
- Fixture: `interchange/fixtures/svg-composer-native-vector-clip-path-v1.json`.
- Verification: [CI #1277](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52427091623) passed 499/499 unit tests, syntax checks and all browser acceptance jobs. Chromium verified two independent clipPath IDs, correctly rewritten references, child geometry and ELIHK save/reopen.

**Next:** I2.5 — masks. Before coding, pin alpha/luminance semantics, maskUnits and maskContentUnits against SVG Composer's actual source model. Keep patterns, markers, symbols/use and filters separate.
