# HENKEI — Test Hub Renderer Foundation Port

**Status:** Proposed execution track · **Target:** HENKEI shared renderer under `js/render/`  
**Source:** `ilyaminineli/eli_lab-test-hub` · **Branch:** `main`

## Purpose

Complete the reusable rendering-system port before resuming the ordinary HENKEI feature milestones. The current scene-plate work is a useful vertical slice, but Test Hub's rendering approach is still distributed across one large browser document and several Python/Playwright delivery scripts. HENKEI needs the reusable engine, not another embedded studio.

The intended result is a renderer foundation that every HENKEI workspace can use: scene plates, titles, logo motion, countdown compositions, typographic inserts and analogue finishing. Once this foundation is stable, return to H1–H6 and implement the product workflows on top of it.

## Port boundary

**Port**

- Rendering algorithms, composition recipes, scene geometry, motion/easing behaviours, palettes, temporal sequencing, deterministic analogue treatments, SVG handling rules and export/render contracts.
- All five Test Hub render desks as reusable rendering capabilities: Scenes, Titles, Logo, Countdown and Texts.
- Shared render effects as first-class non-destructive, serializable parameters rather than baked decoration.
- Deterministic frame evaluation and repeatable preview/export behaviour.

**Do not port**

- Test Hub HTML application shell, tab navigation, DOM selectors, forms, local UI state, preview scheduling or storage.
- Its standalone Python/Playwright application-driving renderers as a second HENKEI runtime.
- Duplicate project/document state, private timeline state or a second asset library.
- Face/character rigs. Kanji Animator is not a source.

All ported capabilities must operate on HENKEI's one ELIHK project and canonical project-frame context. Workspace UI remains native HENKEI UI.

## Source-to-native extraction map

**Audited source revision:** `eli_lab-test-hub/main` at `d80bde3a96b93b471aefdedfcf63a8e6f8550ee3`. The renderer code is embedded in `index.html`; line ranges below are from that revision and should be refreshed if the source changes.

| Desk / module |                                                                                                                                                            Source boundaries | Render functions / reusable algorithms                                                                                                                                                                                   | App-bound responsibilities to exclude                                                                  | HENKEI status                                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Scenes        |                                                                                                                                                       `index.html:3704–6290` | `polygon`, `line`, `circle`, `rect` (3954–3992); `paperTexture` (4003); `drawArchitecture` (4031); full composition `draw` (5916); transition capture in `selectScene` (6096)                                            | scene selector, wall-clock `draw(now)`, RAF loop, tab visibility, MediaRecorder export (6116 onward)   | 36 architectures + full deterministic scene frame already in HENKEI; analogue finish still coupled to this renderer |
| Logo          |                                                                                                                                                       `index.html:6291–6933` | `draw` (6360), `drawSolid` (6409), ten-mode selector `setMode` (6600); WebM EBML mux helpers (6665–6804) are delivery, not visual composition                                                                            | DOM controls, elapsed-time controller, pause/replay, WebCodecs/MediaRecorder and mux orchestration     | Not ported                                                                                                          |
| Titles        |                                                                                                                                                       `index.html:6934–8030` | Reiwa date formatter (6984); easing (7078–7084); text fit (7096); SVG sanitization/loading (7105–7201); aspect/layout (7241, 7489); background (7251); SVG motion (7306); screen finish (7523); full frame `draw` (7634) | title form bindings, upload controls, live clock, RAF and WebM recording                               | Not ported as native editable title capability; SVG sanitization exists in HENKEI asset import                      |
| Countdown     |                                                                                                                                                       `index.html:8031–9622` | duration/date parsing (8145–8330); background/frame (8334–8408); analog (8417), digital (8552), CRT (8648), progress (8677), analog finish (8725), fireworks (8818), sequence/finale (8936–9019)                         | target/date form state, localStorage saved ranges, command-string UI, wall-clock preview and recording | Not ported                                                                                                          |
| Texts         |                                                                                                                                                      `index.html:9623–10430` | easing (9652–9657); line wrapping/tracking (9712–9778); ground/frame (9779–9863); track layout/reveals (9864); ink treatments (9979–9984); full frame `draw` (9985)                                                      | speech-sample buttons, DOM controls, scene selector synchronization via UI, RAF and WebM recording     | Not ported                                                                                                          |
| Shared data   | `render/studio_themes.py`, `render/svg_presets.py`, `render/title_presets.json`, `render/title_scenes.json`, `render/countdown_presets.json`, `render/countdown_scenes.json` | Seven semantic palettes; nine SVG motion names; five title recipes; eight countdown recipes; scene/config payloads                                                                                                       | Python import layer and CLI parsing                                                                    | HENKEI already has seven scene palettes; remaining data registries not ported                                       |
| Artwork       |                                                                                                       `assets/logo/source/eli_lab-logo.svg`, `assets/logo/parts/0.svg–5.svg` | Original editable vector paths and six components                                                                                                                                                                        | Standalone logo desk file selection                                                                    | Not yet registered as HENKEI project assets                                                                         |

### Cross-cutting runtime dependencies found

- Scenes, Logo, Titles and Texts use `performance.now()` and `requestAnimationFrame()` for interactive preview. Countdown additionally uses `Date.now()` for its live target preview.
- Countdown persists saved ranges through `localStorage`.
- Scene/Text backgrounds are synchronized through UI controls, not a shared project reference contract.
- Multiple desks repeat grain/noise generation, dust/scratch movement, gate weave, registration, light leak, vignette and/or CRT finishing. Their parameters and compositing order are not yet unified.
- Browser exports use different combinations of `canvas.captureStream`, `MediaRecorder` and `VideoEncoder`; these belong in OUTPUT adapters, not renderer modules.
- The scene renderer is already deterministic in HENKEI. Other desks need explicit frame/time inputs and seeded variation before they can be registered as canonical renderers.

**Data inventory:** five title composition presets (`broadcast-slate`, `jihanki-terminal`, `archive-plate`, `identity-signal`, `new-year-jihanki`); eight countdown presets (`signal-digital`, `jihanki-terminal`, `new-year-jihanki`, `split-flap`, `archive-timecode`, `analog-broadcast`, `analog-classic`, `new-year-jihanki-clock`); one configured title scene and one configured countdown scene in the source data files. Logo has ten motion studies; Texts has five layouts and six primary-track reveal behaviours.

## Target architecture

Keep the existing SVG object editor and shared project model. Build a reusable renderer/effect foundation alongside it:

- `js/render/core/` — frame context contracts, deterministic clock/loop helpers, seeded random/noise, renderer registry and common render inputs.
- `js/render/composition/` — background/matte composition, scene graph composition, shared layout primitives and aspect-ratio strategies.
- `js/render/effects/` — independently parameterized analogue and screen treatments, evaluated from explicit frame/time/seed inputs.
- `js/render/palettes/` — semantic palette registry and role resolution.
- `js/render/presets/` — data-driven composition, motion, title, logo and countdown recipes.
- `js/render/sources/test-hub/` — source-specific algorithms that remain identifiable and replaceable; no source-app DOM.
- Existing `js/scene/render/` remains the HENKEI scene/layer integration boundary. Migrate modules only when their shared ownership is clear; avoid a risky bulk move.

The existing `evaluateProjectFrame()` remains the project timebase authority. The existing `renderProjectFrame()` remains the composition entry point while its backend responsibilities are generalized deliberately. Do not create another frame clock or parallel output renderer.

## Full capability inventory

| Test Hub capability | What must be ported                                                                                                            | HENKEI integration                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Scenes              | All 36 text-free scene architectures, scene transitions, backgrounds, loop timing and scene-specific motion                    | SCENES library and native scene-plate layers            |
| Analogue transport  | Grain, dust, scratches, gate weave, registration drift, exposure line, light leak, haze, vignette, paper veil and print finish | Reusable MATERIAL effects and render profiles           |
| Palettes            | Semantic roles and all source palette values                                                                                   | Shared palette registry and per-layer/project overrides |
| Titles              | Five composition recipes, bilingual/date fields, responsive layout, title reveals and SVG artwork motion                       | Editable title layers and MOTION presets                |
| Logo                | Ten motion studies and six source SVG components, preserving vector source geometry                                            | SVG asset + vector motion presets                       |
| Countdown           | Eight display presets, analog clocks, date/timezone semantics, lead-in, zero/hold/outro and fireworks sequence                 | Time-driven native composition and MOTION behaviour     |
| Texts               | Three tracks, five layouts, six reveals, background synchronization, typography and analogue finish                            | Editable text tracks/layers and MATERIAL effects        |
| Delivery            | Deterministic frame stepping and supported browser encoders                                                                    | OUTPUT adapters around the canonical frame evaluator    |

## Execution phases

### RF0 — Source inventory and contracts

- [x] Inspect Test Hub source sections and HENKEI's current scene/output renderer.
- [x] Create a source-to-native capability matrix with source function boundaries, inputs, dependencies, state and current HENKEI coverage.
- [x] Define a shared render-input contract and effect descriptor contract before moving algorithms.
- [x] Record source provenance and preserve original scene/preset identities.

### RF1 — Shared render core

- [x] Generalize deterministic loop phase, loop time and easing helpers without wall-clock or scheduler dependencies.
- [x] Add isolated seeded-random streams and deterministic seed derivation.
- [x] Define an immutable backend-aware render context wrapping canonical project-frame identity, timing, dimensions, palette and seed.
- [x] Add a runtime effect registry and stable-order synchronous effect-stack executor; project files retain descriptors, not executable functions.
- [x] Add golden deterministic renderer fixtures and reusable test utilities.
- [x] Capture a stable baseline proving the current 36 scene frame command traces remain unchanged at four ratios.

### RF2 — Analogue effect pipeline (highest priority)

- [x] Define explicit stages — pre-composition, underlay, post-composition, finish and transition — with deterministic stage ordering and local effect order.
- [x] Extract the Test Hub scene finish into six registered Canvas 2D effects: dust/scratches, light leak, grain, paper veil, vignette and frame edge.
- [x] Extract gate weave, optical haze and registration drift into pre-composition and underlay stages.
- [x] Keep runtime-only render resources (such as the cached grain texture) injected separately from serializable effect descriptors.
- [x] Preserve the original composition order and all 144 scene/ratio command traces.
- [x] Extract remaining reusable source treatments: CRT scanlines, screen reflection, travelling exposure line and warm halation.
- [x] Persist versioned effect descriptors on native Test Hub scene-plate layers and include them in render-cache identity.
- [x] Validate effect-stack shape, unique IDs, stages and JSON-compatible parameters; round-trip them through ELIHK v1.
- [x] Expose scene-plate effect-stack editing through MATERIAL with enable/disable and validated parameters for all thirteen registered effects.
- [ ] Extend effect execution to additional source/backends as those renderer integrations are ported in RF3.
- [ ] Verify preview and export evaluate identical effect parameters at the same project frame.

### RF3 — Composition and motion capabilities (complete)

- [x] Port Titles composition recipes, five presets, seven semantic palettes and SVG/title motion behaviours as data-driven modules.
- [x] Port the ten-mode Logo motion renderer and retain its editable SVG source assets.
- [x] Port Texts with three independent tracks, five layouts, five semantic ink palettes and six reveal behaviours.
- [x] Integrate Logo, Titles and Texts through one versioned native `composition` layer contract, ELIHK v1 validation/round-trip and per-type SCENE inspectors.
- [x] Route composition layers through the canonical `renderLayer` → `renderProjectFrame` path and share the Canvas-to-SVG adapter with OUTPUT.
- [x] Keep authored content, typography, layout, palette, motion, timing and effect descriptors separate from runtime Canvas/Path2D/decoded-image resources.
- [x] Keep the Japanese typography boundary on MV Titler (not Kanji Animator); Texts exposes an injectable line-layout adapter, while full kinsoku/ruby/vertical typography remains MV Titler's responsibility.

### RF4 — Countdown and render delivery (complete)

- [x] Port eight Countdown display presets, seven palettes, digital/timecode, split-flap and analogue clock rendering, CRT finish, JIHANKI intro/fireworks/finale and three source aspect ratios.
- [x] Store an absolute UTC target epoch and explicit IANA timezone separately from deterministic intro/countdown/zero-hold/outro frame timing; no local timezone or live clock is consulted.
- [x] Integrate Countdown as a native `composition` layer and route it through the shared SCENE/OUTPUT composition adapter and canonical project-frame renderer.
- [x] Add persistent output profiles with exact half-open frame ranges, FPS, derived frame count/duration, dimensions/color space and encoder/container/MIME/codec/bitrate metadata.
- [x] Add cross-desk deterministic fixtures for all Countdown presets/ratios, Japanese era/timezone labels, sequence boundaries, native ELIHK round-trip, output profile validation and renderer dispatch.

### RF5 — Close port and return to HENKEI milestones

- [ ] Complete source-to-native coverage matrix and document deliberate omissions.
- [ ] Verify all source renderer families can be evaluated from explicit frame inputs.
- [ ] Verify all effects are reusable outside the scene-plate renderer.
- [ ] Update H1–H6 roadmap from actual completed capability, then resume the first incomplete HENKEI milestone item.

## Non-negotiable acceptance criteria

1. No Test Hub app shell, DOM-bound controller or duplicate project model is introduced.
2. No effect reads wall-clock time, calls an animation scheduler or uses unseeded randomness.
3. Scene/title/logo/countdown/text rendering consumes one canonical frame context.
4. Every ported visual treatment is independently parameterized and can be disabled or overridden.
5. Source assets remain editable/recoverable; effect rendering does not flatten project data.
6. Preview and output use the same evaluation code and parameters.
7. All 36 scene identities remain covered by deterministic tests at 16:9, 4:3, 1:1 and 9:16.
8. Tests cover each renderer family, effect isolation/order, invalid inputs and serialization round-trips.
9. The port plan records exact source function boundaries and provenance. The source repository has no root LICENSE file; do not imply a third-party permissive grant.

## Known architectural risk

Test Hub currently repeats related analogue finishing logic in several independent Canvas renderers. A mechanical extraction could change the visual result or create an over-generalized effect API. Port one effect at a time, keep source-equivalence fixtures, and only unify code after the shared parameters are understood. The current scene-frame renderer already contains a complete scene-specific finish; use it as the baseline when extracting generic effects.

## Current baseline

- HENKEI has the 36 scene architecture module and a deterministic full scene-frame renderer.
- Scene plates are native ELIHK layers with independent palette/loop/seed controls.
- SCENE preview and OUTPUT SVG still-frame export call the canonical project-frame renderer.
- OUTPUT currently supports SVG stills only; PNG, sequences and video remain open.
- The scene's six finish treatments now run through the shared registered effect stack. Effect descriptors are reusable and serializable, but project-layer persistence and MATERIAL editing are not implemented yet.
- Test Hub Titles, Logo, Countdown and Texts renderers have not been ported as native editable HENKEI capabilities.

## RF0 completion — 2026-12-26

- Added `js/render/core/create-render-context.js`: immutable backend-aware context wrapping the canonical project frame, explicit dimensions/time/FPS, semantic palette roles, output scale, seed and source identity. It rejects invalid timing/dimensions and non-JSON palette values.
- Added `js/render/effects/create-render-effect-descriptor.js`: versioned, serializable, immutable effect instances with stable instance IDs, type, enabled state, stack order, optional deterministic seed and JSON-compatible parameters.
- Added `js/render/effects/normalize-render-effect-stack.js`: validates unique instance IDs and produces stable order while preserving authored order for equal-order effects.
- Added `tests/render-foundation-contracts.test.js` for context validation/freezing, effect descriptor cloning/validation, duplicate detection and stable ordering.
- GitHub Actions [#281](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932299942) passed 83/83 tests and JavaScript syntax checks.
- These are contracts only; no generic effect has been extracted or applied yet. Existing scene rendering is unchanged.

**RF1 next:** add deterministic phase/easing/seed utilities and a renderer/effect registry/executor. Integrate the new render context into the canonical render entry point without changing existing scene-frame output.

## RF1 implementation checkpoint — 2026-12-26

- Added `js/render/core/deterministic-time.js` with wrapped loop phase/time and named easing functions (linear, smoothstep, ease-in, ease-out, ease-in-out and back-out).
- Added `js/render/core/seeded-random.js` with isolated Mulberry32 streams and FNV-1a seed derivation for independent effect instances.
- Added `js/render/effects/create-render-effect-registry.js` and `render-effect-stack.js`. Runtime definitions declare version, supported backends, parameter validation and synchronous render functions. Disabled effects are skipped; enabled effects are validated and executed by stable stack order.
- Integrated `createRenderContext` into `renderProjectFrame` and pass it through the existing scene/layer render path. Existing scene-frame drawing code is unchanged.
- CI [#284](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932486840) passed 88/88 tests and JavaScript syntax checks. A follow-up assertion verifying the render context reaches the layer renderer is in CI [#285](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932556672), which was still queued at this checkpoint.
- No Test Hub visual effect has been extracted into the generic registry yet.

**RF1 remaining:** add golden source-equivalence fixtures for the 36 scene frames and confirm the follow-up context hand-off test. Then RF2 begins with extracting the shared analogue treatments as independent effect implementations, preserving source draw order and frame appearance.

## RF1 completion — 2026-12-26

- Added a golden Canvas command-trace fixture for all 36 current HENKEI scene renderers at 16:9, 4:3, 1:1 and 9:16 (144 scene/ratio combinations), with fixed time, loop and Nonbinary palette inputs.
- Fixture: `tests/fixtures/test-hub-scene-frame-baseline.js`. Test: `tests/test-hub-scene-frame.test.js`.
- CI [#288](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51932757053) passed 90/90 tests and JavaScript syntax checks.
- The fixture locks the current HENKEI Canvas command traces against accidental changes during extraction. It is not a pixel snapshot and does not claim pixel-level comparison against the original Test Hub browser output.
- RF1 is complete. Next is RF2: extract the analogue treatments into independent, reusable registered effects while preserving their current ordering and scene-frame output.

## RF2.1 completion — 2026-12-26

- Added explicit render-effect stages in `js/render/effects/create-render-effect-descriptor.js`: `underlay`, `pre-composition`, `post-composition`, `finish` and `transition`. Normalization orders by stage, then authored order, preserving stable ties.
- Extended `renderEffectStack` with stage filtering and an injected runtime-resource object. Runtime objects such as Canvas grain textures are passed to renderer functions but are not part of serializable descriptors.
- Added `js/render/effects/canvas2d/test-hub-analogue-effects.js`. Six independently registered Canvas 2D effects now own the source finish pass: `dust-scratches`, `light-leak`, `film-grain`, `paper-veil`, `vignette` and `frame-edge`. Each has validated parameters with source-matching defaults.
- Routed the scene-frame finish through the shared registry. Scene architecture, environmental snow/fog and the transition dissolve remain in the scene compositor; the extracted effect order matches the original.
- GitHub Actions [#298](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51933569857) passed 95/95 tests and all JavaScript syntax checks. The 144 scene/ratio command-trace fixture remained unchanged.
- This is command-trace equivalence against the captured HENKEI baseline, not a pixel comparison against the original Test Hub browser renderer. No browser visual QA was run.
- Effect stacks are not yet persisted on project layers or exposed in MATERIAL.

**RF2.2 next:** extract gate weave and the reusable background treatments (optical haze and registration drift) into the `pre-composition` and `underlay` stages. Keep scene-specific snow/fog and scene architecture in the scene compositor; preserve all 144 frame traces.

## RF2.2 completion — 2026-12-26

- Extracted `gate-weave` as a `pre-composition` transform effect. The existing outer scene save/restore boundary owns the transform lifetime; the effect itself does not leave hidden canvas state.
- Extracted `optical-haze` and `registration-drift` as ordered `underlay` effects. Scene-specific snow and fog remain in the scene compositor.
- Stage order is now explicitly `pre-composition` → `underlay` → `post-composition` → `finish` → `transition`, matching the actual frame pipeline.
- HENKEI [CI #306](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51937365486) passed unit tests and JavaScript syntax checks. The 144 scene/ratio command-trace baseline remains unchanged.
- No browser visual QA or pixel comparison against the original Test Hub renderer was performed.

**RF2.3 next:** design the native effect-stack data contract and persistence path. Inspect project/layer validation, ELIHK migration/round-trip and the MATERIAL workspace before deciding whether effects belong on individual layers, shared adjustment layers, or both. Do not add a second project state or renderer path.

## RF2.3 completion — 2026-12-26

- Added `js/render/presets/test-hub-scene-effects.js`, separating serializable source-matching effect presets from Canvas 2D renderer implementations.
- Newly created Test Hub scene-plate layers now persist their own nine-effect descriptor stack. Callers can supply a custom stack; descriptors are normalized, cloned and immutable.
- Scene-plate rendering now evaluates the layer's stack through the shared registry. The frame cache key includes the full effect descriptor data, preventing stale pixels after toggles or parameter edits.
- Project validation checks optional scene-plate effect stacks for descriptor validity and duplicate IDs. ELIHK v1 serialization retains all descriptors; older scene plates without the field remain valid and render with the source default stack.
- Added JSON Schema documentation for effect descriptors and updated the native format/workspace contracts.
- HENKEI [CI #319](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51937772157) passed unit tests and JavaScript syntax checks, including the 144 scene/ratio baseline.
- Effects are currently persisted and evaluated on Test Hub scene plates. MATERIAL editing UI and additional layer/backend integrations remain outstanding. Shared adjustment layers are not introduced until there is a real compositing path for them.

**RF2.4 next:** implement the first MATERIAL effect-stack editor for a selected scene-plate layer. It must edit the canonical layer data, expose enable/disable and validated parameters for the nine registered effects, invalidate preview caches through the existing descriptor-based cache key, and round-trip through ELIHK. Do not add shared adjustment layers yet.

## RF2.4 completion — 2026-12-26

- Replaced the MATERIAL placeholder with a functional analogue effect-stack editor for the selected Test Hub scene-plate layer.
- Added `js/material/effects/update-scene-plate-effect.js` as the pure update boundary. It creates new layer state, validates changes through the registered effect definition and re-normalizes the descriptor stack; invalid edits do not mutate project data.
- Added `js/material/ui/bind-material-workspace.js`. The editor exposes enable/disable and all registered parameters for gate weave, optical haze, registration drift, dust/scratches, light leak, film grain, paper veil, vignette and frame edge.
- Connected MATERIAL to the existing project session and SCENE selection. There is no second state store. Project updates refresh the SCENE preview; the descriptor-based frame cache key invalidates stale frames.
- Added responsive two-column/one-column effect panels and model tests for toggle, parameter validation and immutable updates.
- HENKEI [CI #333](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51938101870) passed unit tests and JavaScript syntax checks. No browser interaction/visual QA was run.
- Scope: MATERIAL currently edits effects on scene-plate layers only. SVG/vector/image backend effects and shared adjustment layers remain out of scope until their compositing paths exist.

**RF2.5 next:** audit the Test Hub Titles, Countdown and Texts renderers for reusable exposure-line, CRT and scanline treatments. Extract only effects with stable semantics and clear stage placement; keep text-specific ink and composition treatments with their owning renderers.

## RF2.5 completion — 2026-12-26

- Audited Test Hub Titles, Countdown and Texts finish passes. Reusable treatments were separated from title-specific film transport marks and text-specific ink/composition styling.
- Added registered Canvas 2D effects: `scanlines`, `screen-reflection`, `exposure-line` and `halation`.
- Added these four descriptors to the scene-plate preset disabled by default. This exposes them to MATERIAL without changing the established scene look or the 144 command-trace baseline.
- Added MATERIAL controls for every new parameter and stage-specific execution tests.
- HENKEI [CI #343](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51938397873) passed unit tests and JavaScript syntax checks. No browser visual QA was run.
- Title film-gate perforations, calibration marks and typography-specific composition remain with their owning renderers; they are not generic effects.

**RF2 complete. RF3.1 next:** port the Test Hub Titles, Logo and Texts composition renderers as native HENKEI rendering capabilities. Reuse the deterministic frame context, effect registry and editable project descriptors; exclude DOM forms, RAF/live-clock controllers, recorder/encoder orchestration and app-local storage. Keep Japanese typography semantics and MV Titler interoperability explicit.

## RF3.1 completion — 2026-12-26 (Logo renderer foundation)

- Retained the original Test Hub logo SVG and all six component SVGs under `assets/sources/test-hub/logo/`, with provenance recorded in the asset README.
- Added source-derived path data and an injectable `Path2D` factory in `js/render/sources/test-hub/logo-path-data.js`.
- Ported all ten motion modes — lock, trace, phase, drift, orbit, comet, raster, fragment, cascade and identity — into deterministic `renderTestHubLogoFrame()`.
- Ported the three source palettes and original composition/transport drawing. Time, dimensions, mode, palette, speed and power are explicit inputs; there is no RAF, wall-clock read or DOM state.
- The logo renderer accepts the shared analogue effect registry and stage pipeline.
- Added deterministic tests across all ten modes and four aspect ratios. HENKEI [CI #357](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51938785768) passed unit tests and JavaScript syntax checks.
- The renderer is currently a reusable composition module; native project-layer dispatch and editing controls are still outstanding.

**RF3.2 next:** port the Test Hub Titles composition renderer and its five title presets as a deterministic Canvas 2D renderer. Keep title copy, Reiwa date formatting, SVG source asset, typography/layout, palette, title motion and SVG motion independently editable. Use HENKEI's asset registry for source SVGs; do not bring over the source UI's custom-file controllers or recording code.

## RF3.2 completion — 2026-12-26 (Titles renderer)

- Added `js/render/composition/test-hub-title-frame.js`, a deterministic Canvas 2D renderer with explicit frame dimensions, time/duration, title/subtitle/year/date text, preset/palette, title motion, SVG motion, SVG artwork source, typography families, optional film pattern and shared staged effects.
- Ported all five source presets: Broadcast / Center, JIHANKI CRT / Terminal, Archive Plate, Identity Signal and New Year / JIHANKI.
- Retained the seven semantic palettes: signal, paper, oxide, mono, cobalt, amber and nonbinary.
- Ported the four title motion behaviours (signal reveal, raster, trace and orbit) and all nine SVG motion behaviours (lock, trace, phase, drift, orbit, comet, raster, fragment and cascade).
- Ported background/grid/register composition, terminal/archive layout frames, Reiwa date label, title/subtitle/year hierarchy, CRT finish, film-gate registration, perforations, travelling exposure line, light leak and deterministic screen speckles.
- Kept SVG decoding and sanitization outside the renderer. HENKEI's asset pipeline remains responsible for safe source ingestion; the renderer receives an already-decoded CanvasImageSource. This also permits the original Test Hub logo or a user asset to be passed without embedding a loader/controller in the render core.
- Kept source JSON in `assets/sources/test-hub/title-presets.json`; the runtime immutable registry is `js/render/presets/test-hub-title-presets.js`.
- Reiwa date formatting explicitly validates Gregorian dates and the Reiwa era start (2019-05-01); the first year uses 元年.
- Japanese strings are accepted as authored text and font families are injectable. Ruby/furigana, vertical layout and Japanese line breaking remain the responsibility of MV Titler integration; this Canvas renderer does not claim to replace that typography system.
- Added tests for all five presets across 16:9, 4:3, 1:1 and 9:16; all title/SVG motion combinations; Reiwa date edge cases; deterministic frame traces; effect-stage integration and input validation.
- HENKEI [CI #368](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51939317414) passed **117/117 tests** and JavaScript syntax checks.
- Scope: this is a reusable renderer module, not yet a native HENKEI project layer, timeline object or UI editor. Native composition-layer integration remains part of RF3.

## RF3.3 completion — 2026-12-26 (Texts renderer)

- Added `js/render/composition/test-hub-text-frame.js`, a deterministic Canvas 2D renderer with explicit dimensions, time/duration, three authored tracks (kicker, primary, secondary), five layouts, palette, backdrop, alignment, position, scale, frame and grain inputs.
- Added immutable layout and palette data in `js/render/presets/test-hub-text-layouts.js` and `js/render/palettes/test-hub-text-palettes.js`. Preserved the five source layouts (`center`, `terminal`, `caption`, `lower`, `archive`) and five source inks (`paper`, `signal`, `oxide`, `amber`, `mono`).
- Ported six primary-track reveals: registration echo, raster wipe, type-on, mechanical wipe, slide and dissolve. Track content, font family/weight, tracking, line spacing, opacity and color can be overridden independently.
- Ported the source ground/grid/register treatment, layout-specific framing, three-track hierarchy, gate movement and deterministic analogue finish. Scene background is an injected decoded CanvasImageSource; optional film pattern and shared staged effects remain runtime resources.
- Added a conservative whitespace/CJK fallback line wrapper and an injectable `wrapText` adapter. This preserves authored Japanese strings and explicit paragraphs but is not a full Japanese typesetting engine; MV Titler remains responsible for complete kinsoku, ruby/furigana and vertical typography.
- Retained source provenance in `assets/sources/test-hub/texts/README.md`. No DOM, live clock, RAF, scene-picker mirror, localStorage, MediaRecorder or WebM orchestration was ported.
- Tests cover all five layouts × six reveals × four ratios (120 deterministic combinations), independent track typography, Japanese unspaced wrapping, MV Titler adapter injection, scene background injection, effect stages and invalid inputs.
- HENKEI [CI #378](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51939943338) passed **127/127 tests** and JavaScript syntax checks.
- Limitations: no browser visual QA; renderer is a reusable composition module and is not yet a native project layer or editable workspace surface.

**RF3.4 next:** introduce one versioned native composition-layer contract for Logo, Titles and Texts, then route all three through the existing `renderLayer` → `renderProjectFrame` path. Persist only serializable content/configuration/assets/effect descriptors; keep Canvas surfaces, Path2D objects, decoded artwork and renderer registries outside ELIHK. Add per-type inspectors and round-trip/preview tests without creating a parallel project model.

## RF3.4 completion — 2026-12-26 (Native composition integration)

- Added the versioned native `composition` layer factory and ELIHK validation. Logo, Title and Text layers carry `compositionVersion`, `sourceLibrary`, `compositionType`, `rendererId`/`rendererVersion`, JSON-compatible `parameters`, serializable `effects`, `durationFrames` and explicit `timebase` alongside common transform fields.
- ELIHK v1 round-trip tests cover independent track copy, presets, renderer identity, effects, timing and forward-compatible fields. Canvas contexts, Path2D, CanvasPattern, decoded artwork and renderer registries remain runtime-only.
- Added a Canvas-to-SVG composition adapter. It dispatches all three frame renderers, creates the built-in Logo artwork for Title compositions from retained source path data, accepts an injectable decoded-artwork/resource resolver, caches deterministic frame images and emits SVG image layers.
- Added SCENE object-library insertion and per-type inspectors. Parameter edits update the canonical project session; Text tracks expose content, font family/weight, tracking, line spacing, opacity and reveal. Logo and Title expose their motion/preset/palette/copy settings.
- Routed the same composition and scene-plate render adapters into SCENE preview and OUTPUT SVG still export. No second renderer or project-state copy was introduced.
- Added tests for native model validation, ELIHK round-trip, insertion, nested inspector edits, Canvas adapter dispatch/cache/timebase, SCENE frame rendering and OUTPUT rendering.
- HENKEI [CI #450](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51941857824) passed **140/140 tests** and all JavaScript syntax checks.
- Limitations: no browser visual QA. Composition output in SVG is rasterized PNG imagery; PNG sequence and video/audio delivery remain open. Imported external artwork decoding is an injectable runtime resolver, not yet an asynchronous UI asset workflow. MATERIAL effect editing remains scene-plate-only. Japanese full kinsoku/ruby/vertical layout remains MV Titler's scope.

**RF4 next:** port Countdown display presets and deterministic sequence semantics. Keep target timestamp/timezone configuration separate from deterministic frame timeline, use the shared effect registry and frame context, and route still output through the existing OUTPUT adapter. Do not port the source live clock, DOM, RAF, recorder or WebM controller.

## RF4 completion — 2026-12-26 (Countdown and output profile metadata)

- Retained the source Countdown preset registry and palettes. Eight presets cover digital, terminal, split-flap, archive/timecode, analogue and New Year/JIHANKI variants; seven palettes include nonbinary; 16:9, 4:3 and 9:16 are regression-tested.
- Ported the analogue clock, deterministic split-flap/digital displays, CRT treatment, gate/perforation finish, Reiwa/Japanese date labels, JIHANKI intro and fireworks/finale. The 192×108 grain tile uses source-style XorShift seeded from explicit sequence time in the Canvas adapter.
- Native Countdown composition stores `targetEpochMs` and `timeZone` separately. The inspector accepts ISO-8601 target timestamps with explicit Z/offset and an IANA timezone. Start time is derived from target and countdown duration; sequence timing is intro + countdown + zero hold + outro. The renderer consumes only explicit `timeSeconds`, target epoch and timezone—no Date.now, machine timezone, RAF, DOM or recorder.
- Added versioned `project.outputProfiles` with `svg-still`, `png-sequence` and `webm-video` metadata. Frame ranges are half-open; frame count and duration are derived and validated. WebM metadata retains VP9/optional Opus/bitrate targets; planned encoders are explicitly marked planned.
- Added OUTPUT profile editor and ELIHK v1 migration/round-trip. The still export remains a direct project-settings/frame-input action; profile overrides are not yet applied to that button. PNG sequence, WebM and audio muxing remain unimplemented.
- HENKEI [CI #501](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51944223551) passed **159/159 tests** and all JavaScript syntax checks.
- No browser visual QA was run. No claim of rendered browser parity or executable PNG/WebM delivery is made.

**RF5 next:** complete the source-to-native coverage matrix, verify all renderer families and effect portability from explicit frame inputs, document all deliberate omissions, then reconcile H1–H6 and resume the first incomplete HENKEI milestone.

### RF5 — Source coverage audit and handoff (complete)

- [x] Build a source-to-native coverage matrix for Scene Plates, Logo, Titles, Texts, Countdown, analogue effects, project composition and OUTPUT.
- [x] Retain source Title and Countdown scene JSON and add immutable runtime scene templates; expose the 10-minute source New Year Countdown scene alongside the JIHANKI clock template.
- [x] Verify renderer modules/adapters/effect executor contain no Date.now, Math.random, performance.now, RAF, DOM, localStorage, MediaRecorder or timer dependencies. Add a static regression test for this boundary.
- [x] Verify all five renderer families consume explicit frame/time inputs and use the shared staged effect executor; document MATERIAL's scene-plate-only effect inspector.
- [x] Document known omissions: pixel/browser visual QA, source application shell, imported artwork UI, advanced Japanese typography, profile-driven export, PNG/WebM/audio delivery and source CLI orchestration.
- [x] Reconcile H1–H5 roadmap status. The current roadmap has no H6 definition; do not invent one.

**Audit result:** RF0–RF5 are complete. This closes the Test Hub renderer port at the shared renderer/native layer level, not the full HENKEI product roadmap. The first incomplete H1 item is the unified searchable object/asset browser. H1 still also contains preview/export parity and aspect-ratio audit work; H5 still lacks executable sequence/video/audio delivery.
