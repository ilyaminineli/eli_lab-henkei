# HENKEI — Test Hub Integration Plan

**Source:** ilyaminineli/eli_lab-test-hub / main
**Target:** HENKEI shared project, scene graph and workspace architecture
**Rule:** port creative systems and rendering modules, not a second standalone application.

## Source audit

| Test Hub desk | Existing capability                                                                                            | HENKEI destination                                                         |
| ------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Titles        | Five composition recipes, palettes, title reveal, optional SVG artwork, aspect ratio and deterministic render  | SCENE composition presets + MOTION title animation + OUTPUT render profile |
| Logo          | Ten motion studies over six preserved SVG source components                                                    | MOTION vector animation presets; source SVG remains an asset               |
| Countdown     | Eight display presets, analog clocks, timezone-aware target, deterministic lead-in/zero/hold/outro             | MOTION time-driven scene object + OUTPUT timing/export controls            |
| Scenes        | 36 text-free animated background plates in five semantic groups                                                | Dedicated SCENES workspace and reusable native scene-plate presets         |
| Texts         | Three typographic tracks, five layouts, six reveal behaviours, material/ground and scene-plate synchronization | SCENE text objects + MOTION reveal behaviours + MATERIAL type treatments   |

## Shared systems worth porting

1. **Scene plate library** — 36 original plates, their 5 groupings, source kind identifiers, accent/ground palettes and original geometric scene construction.
2. **Analogue transport** — deterministic grain, dust, scratches, gate weave, registration drift, exposure line and light leak. Make this a reusable non-destructive material/effect stack, not a baked overlay.
3. **Palette registry** — shared semantic palette roles (ground, glow, shade, accent, paper, secondary, grid, registration, orbit). Keep palette identity separate from individual overrides.
4. **Composition recipes** — layout, display treatment, palette, title motion and SVG defaults remain independent parameters. A preset is a recipe, not a flattened render.
5. **Deterministic renderer** — preview and export must evaluate the same project state at explicit frame/time values. Do not port Test Hub's independent canvas/export state as a second project model.
6. **SVG security boundary** — retain the source sanitization rules for scripts, active content, event handlers and external references, and share the sanitization contract with asset import.

## Scene library baseline now in HENKEI

- Dedicated SCENES workspace registered in workspace navigation.
- All 36 scene identities, kinds, original group assignments and accent/ground colors are represented in js/scene/scenes/test-hub-scene-presets.js.
- The five source groups are preserved: 5 speech plates, 3 places, 10 personal environments, 8 atmospheric intercuts and 10 art/insert/pass-by plates.
- The seven semantic palettes are ported to js/material/palettes/test-hub-palettes.js with their original role names and values.
- The SCENES workspace inserts native `scene-plate` layers into the shared project. The existing SCENE SVG renderer displays a cached PNG frame produced by the deterministic Canvas renderer; instances retain independent IDs and shared transform/selection behaviour.
- Scene plates have native palette/loop/seed controls. `evaluateProjectFrame` resolves an immutable frame context from the shared project timebase and scene dimensions; `renderProjectFrame` is the canonical project-to-SVG composition entry point. SCENE and OUTPUT SVG still-frame export use it. The playhead defaults to frame 0 until MOTION implements transport.

## Revised execution priority — RF renderer foundation\n\nThe next phase is no longer another isolated scene/export feature. Complete the reusable rendering foundation described in [RENDER_ENGINE_PORT_PLAN.md](RENDER_ENGINE_PORT_PLAN.md): deterministic core, shared non-destructive analogue effects, then Titles/Logo/Texts/Countdown render capabilities. HENKEI remains the host application and shared ELIHK project; do not port Test Hub's standalone UI or Python/Playwright app-driving layer. After RF5, resume H1–H6.\n\n## Port sequence

### S1 — Scene plate renderer

- Extract Test Hub's scene drawing primitives and 36 scene-kind implementations into a pure, deterministic renderer module.
- Replace DOM-bound state with an explicit scene descriptor, dimensions, frame/time and palette inputs.
- Preserve text-free backgrounds; no names, captions or greetings become part of a scene plate.
- Add a HENKEI scene-plate layer type with native ELIHK serialization and shared transform/visibility/opacity semantics.
- Insert plates from SCENES into the active document and support multiple instances.

### S2 — Shared visual foundation

- Move palettes into a versioned HENKEI registry.
- Move analogue transport into reusable material effects with per-effect parameters and deterministic seeds.
- Ensure the preview renderer and export renderer use the same effect evaluation.

### S3 — Titles and Logo

- Convert the five title composition recipes and ten logo motion studies into data-driven presets.
- Keep SVG artwork as normal project assets and preserve original source geometry.
- Make title layout, screen treatment, palette, reveal and SVG motion independently overrideable.

### S4 — Text Studio

- Port kicker / primary / secondary tracks and five text compositions.
- Port six reveal behaviours as MOTION behaviours.
- Synchronize text backgrounds with SCENES through a shared scene-plate reference, not copied pixels.

### S5 — Countdown and output

- Port analog/digital countdown display presets and timezone-aware target semantics.
- Keep timeline timing and deterministic frame rendering in the project model.
- Integrate WebM/MP4 delivery into OUTPUT; audio muxing belongs to the shared export pipeline.

## Architecture boundaries

- SCENES owns scene-plate discovery, preview, insertion and scene-specific parameters.
- SCENE owns composition of all objects and layers in the active document.
- MATERIAL owns palette bindings, analogue transport and non-destructive effects.
- MOTION owns time-dependent transforms, title/logo reveals and countdown behaviour.
- EDIT owns multi-scene sequencing, clips and audio/video synchronization.
- OUTPUT owns deterministic rendering and delivery.
- The project and ELIHK remain the single source of truth. Workspace selection, zoom, playback and panel state remain transient.

## Acceptance gates

- Every original scene kind renders deterministically at 16:9, 4:3 and 9:16.
- Scene plates contain no text overlays and preserve original geometry.
- A scene plate can be inserted more than once and transformed without mutating its preset definition.
- Native save/load preserves scene source identity, parameters and asset dependencies.
- Preview and export produce the same frame for the same project and frame index.
- Existing HENKEI object, asset and transform tests remain green.

## Source extraction note — 2026-12-26

The live Test Hub scene script contains 36 scene descriptor objects. Its status label currently displays `SCENE 01 / 26`, which is stale and must not be treated as the authoritative scene count. The descriptor array is the source of truth; the port must preserve all 36 identities and inspect every drawing branch, not only the descriptor metadata. The HENKEI 36-entry registry is now connected to the native renderer and SCENES insertion flow; see the H1.2 adapter/insertion checkpoint below for current integration status.

The original renderer is embedded in `eli_lab-test-hub/index.html` rather than maintained as a separate JS source file. Extract it from that script into pure modules; do not copy the entire page or its DOM-bound studio controller.

For the full multi-chat execution protocol and next exact tasks, see [CONTINUATION.md](CONTINUATION.md).

## H1.1 extraction progress — 2026-12-26

- Extracted the original `drawArchitecture` implementation and its `polygon`, `line`, `circle` and `rect` drawing primitives from `eli_lab-test-hub/index.html` into `js/scene/render/test-hub-scene-architecture.js`.
- All 36 source `switch (s.kind)` branches are preserved verbatim in their geometric drawing logic and are checked against the existing 36-entry HENKEI descriptor registry.
- The extracted entry point accepts a Canvas 2D context, a scene descriptor, explicit width/height and explicit time/progress/gate inputs. It has no DOM, wall-clock, animation-frame, random or export dependencies. It deliberately draws architecture only: no background, title text, UI or baked film finish.
- Added tests covering all 36 kinds at 16:9, 4:3 and 9:16 dimensions, repeatability for identical inputs and invalid inputs. The first CI run exposed a context-capture bug and a test-double gradient comparison issue; both were corrected. Final CI run 237 passed all 45 tests and the JavaScript syntax check.
- Source provenance: `eli_lab-test-hub/index.html`, `drawArchitecture` (source lines around 4031–5910 on the inspected main revision). The source repository has no root `LICENSE` file; both repositories are under the same owner. Preserve this provenance and do not treat the extraction as a third-party permissive-license grant.

**Still incomplete:** this is the geometry core, not the complete scene renderer or a native `scene-plate` layer. The source's background/haze, time-cycle, scene transitions, gate movement, analogue finish and palette-role composition remain to be extracted and made deterministic. Native project insertion, ELIHK persistence and preview/export parity have not been implemented.

## H1.1 full-frame extraction — 2026-12-26

- Added `js/scene/render/test-hub-scene-frame.js`, composing the existing 36-kind geometry module with the source `draw(now)` frame path: background gradient, moving optical haze, registration drift, gate weave, scene-specific snow and fog, drifting dust, scratches, moving light leak, print-paper veil, vignette, frame edge and explicit previous-frame dissolve.
- Added `createTestHubGrainTexture(createCanvas, seed)`, preserving the source 320×180 LCG emulsion texture while injecting the canvas factory and exposing the seed. No DOM lookup, scheduler, wall clock, recording or hidden mutable transition state is used by the renderer.
- The frame renderer accepts explicit dimensions, `timeSeconds`, `loopSeconds`, palette role overrides or one of the seven shared Test Hub palette IDs, optional cached grain texture, and an explicit previous-frame transition/progress object. It returns frame evaluation metadata and does not render text.
- Palette roles are mapped from the existing shared registry: background/sky, glow/middle, shade and accent. The original descriptor accent/sky remain the fallback.
- Added tests for all 36 kinds across landscape/square/portrait dimensions, deterministic repeated evaluation, time-dependent output, transition compositing, seeded grain, palette resolution and invalid inputs.
- CI run [#248](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51875254645) passed: 54/54 tests and JavaScript syntax check.
- Source provenance includes `paperTexture`, dust setup, `drawArchitecture`, `draw(now)` and `selectScene` from `eli_lab-test-hub/index.html`. The previous-frame capture remains a caller responsibility by design; scene selection and scheduling are not part of the reusable renderer.

**H1.1 source extraction is complete.** The renderer is not yet integrated as a native layer: H1.2 must add a versioned `scene-plate` layer/source contract to the shared project model and ELIHK validation/round-trip, then connect rendering and SCENES insertion. Do not treat the renderer module alone as an end-user scene insertion feature.

## H1.2 model contract checkpoint — 2026-12-26

- Registered `scene-plate` as a native shared layer type and added `createScenePlateLayer(sceneId, options)` in `js/scene/model/create-scene-plate-layer.js`.
- Contract fields: `scenePlateVersion`, `sourceLibrary`, `sourceSceneId`, `sourceKind`, `rendererId`, `rendererVersion`, `parameters.loopSeconds`, `paletteId`, `paletteOverrides`, `grainSeed`, `durationFrames`, `timebase.fps/startFrame`, plus the standard layer transform, opacity, visibility and lock fields.
- Defaults derive dimensions from the active document, use a 24-second loop and calculate duration in the project frame rate. Source scene and palette IDs are checked against the current Test Hub registries by the factory.
- Project validation now validates the versioned contract without changing ELIHK format/schema version 1. The existing migration/serialization path preserves scene-plate fields and unknown future renderer fields.
- Added round-trip, legacy-project compatibility, invalid-field and factory tests. CI run after the final test correction passed 59/59 tests and syntax checking: [run #252](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51875602286).
- No preview adapter or SCENES insertion has been added yet; this checkpoint is model/persistence only. Multiple instances are independent because the factory returns a fresh layer and the existing `addLayer` clones it.

**State at this checkpoint:** the scene-plate model was persisted but not yet rendered or inserted. The following H1.2 integration checkpoint records those next steps as completed.


## H1.2 Canvas preview and SCENES insertion — 2026-12-26

- Added `js/scene/render/create-test-hub-scene-plate-renderer.js`, a browser-bound adapter that invokes the deterministic `renderTestHubSceneFrame` with an explicit frame, per-layer timebase, loop duration, resolved palette and seeded grain texture.
- The adapter converts the Canvas frame to a PNG data URL and returns an SVG `g/image` node, so scene plates remain in the existing `renderScene` / `renderLayer` stack and use the existing transform and selection path. Canvas creation remains injected from `start-application.js`.
- Added bounded in-memory caches for seeded grain tiles and identical rendered frames. The caches are runtime-only and are not serialized into ELIHK.
- Wired the existing SCENES selector to insert through `createScenePlateLayer`, `addLayer` and the current project session. Newly inserted instances are automatically selected; multiple insertions receive independent IDs and layer data.
- Added tests for SVG adaptation, explicit timebase evaluation, duration bounds, cache reuse, palette overrides, shared renderer dispatch and independent insertion. GitHub Actions run [#265](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51926804423) passed 67/67 unit tests and the JavaScript syntax check.
- No browser/manual visual QA was run. The preview currently evaluates `timeline.currentFrame` when present and otherwise frame 0; the MOTION playhead/playback model does not exist yet. No preview/export pixel parity is claimed.

**Next:** add scene-plate-specific editing controls for `paletteId`, `paletteOverrides`, `parameters.loopSeconds` and `grainSeed` in the existing layer inspector, with validation and ELIHK round-trip coverage. Keep the controls attached to the selected native layer; do not create private SCENES state or a separate editor.


## Rendering contract and source boundaries — confirmed 2026-12-26

### Test Hub: visual and rendering baseline

Use `eli_lab-test-hub` as the authoritative reference for HENKEI's scene and frame-rendering approach:

- Keep scene plates text-free; titles, captions and subtitles are independent editable objects/tracks.
- Treat a scene preset as a composition recipe/descriptor, not a flattened image or a colour-only preset.
- Evaluate frames from explicit frame/time inputs and deterministic project state. Do not use wall-clock playback time or real-time capture scheduling as the source of exported frames.
- Keep the same rendering function and parameters for preview and final output; export advances explicit frame timestamps and frame counts.
- Phase-lock scene motion to its configured loop duration. The source's selected scene duration is also its seamless loop period.
- Compose analogue transport as restrained, parameterized effects (grain, gate weave, dust, scratches, registration drift, exposure movement and light leak). Avoid a giant opaque full-frame noise layer.
- Keep composition, palette, motion and material treatment independently adjustable. Preserve source geometry and semantic palette roles.

The current HENKEI scene-plate adapter is an intermediate preview integration. It does not yet establish a shared export renderer or preview/export pixel parity. The next render milestones must converge on one canonical frame evaluator rather than adding a second export-only implementation.

### MV Titler: typography and Japanese text baseline

Use `eli_lab-mv-titler` as the authoritative typography reference:

- Keep subtitle/cue source text and timing data separate from generated styles, ruby/furigana and rendered glyphs.
- Separate parsing, cue/project data, text layout, procedural generation, motion evaluation, preview and final rendering.
- Use layout-aware line breaking and normalized/ratio-based positioning where responsive aspect ratios require it.
- Keep Japanese-capable font fallback, explicit ruby syntax and dictionary-generated furigana; preserve the original text.
- Treat vertical Japanese as a real top-to-bottom, right-to-left layout path, not rotated horizontal text.
- Use deterministic seeds for generated font/style/motion variation and record enough parameters to reproduce a frame.
- Use one target model for character, word, ruby-group and line choreography; keep layout metrics independent from animation.
- Preview and export must consume the same project state and deterministic frame evaluation.

Character/face rigs are not required in HENKEI. Kanji Animator is excluded as a source implementation because its final implementation was non-working.


## Canonical project-frame evaluation — 2026-12-26

- Added `js/core/timeline/evaluate-project-frame.js`. It validates the requested frame against the project duration, resolves project FPS and scene dimensions, and returns a frozen context containing project/scene identity, frame index, seconds, duration and aspect ratio.
- Added `js/scene/render/render-project-frame.js` as the single project-to-SVG composition entry point. It resolves the scene and calls the existing `renderScene` / `renderLayer` stack; it does not introduce a second layer renderer.
- SCENE preview now calls this entry point. The Test Hub scene-plate adapter consumes the canonical context while retaining legacy direct frame/FPS arguments for existing internal callers.
- OUTPUT can use the same entry point with an explicit scene ID and frame, then hand the SVG surface to a format-specific serializer/encoder. OUTPUT must not duplicate scene or layer evaluation.
- Added tests for default and explicit frame selection, custom scene dimensions, invalid timebases/ranges/references, immutable context and the shared rendering hand-off.

**Still incomplete:** OUTPUT does not yet have an SVG/still/video delivery adapter. Canonical preview/export pixel parity is therefore not established.


## OUTPUT — canonical SVG still-frame delivery — 2026-12-26

- Added `js/output/create-svg-frame-exporter.js`. It creates an offscreen SVG surface, calls `renderProjectFrame` with an explicit scene ID and frame, serializes the resulting SVG and hands it to an injected download adapter.
- Added `js/output/bind-output-workspace.js` and connected it to the shared project session. OUTPUT now offers scene selection, a project-frame index and an SVG still-frame export action.
- The canonical scene renderer now has explicit output flags to omit editor-only frame/safe-area guides and the empty-scene UI placeholder. Preview defaults remain unchanged.
- The export adapter does not draw layers or evaluate time independently. Scene plate layers, imported images, vectors and primitives all pass through the same existing `renderProjectFrame` → `renderScene` → `renderLayer` path.
- Added tests for explicit frame/time, dimensions, output filename/MIME, excluded editor guides, invalid frame ranges and injected delivery adapters.
- CI [#276](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51931570347) passed 78/78 tests and the JavaScript syntax check.

**Still incomplete:** PNG raster output, image sequences, video encoding, audio muxing and browser/manual download QA are not implemented. Do not claim pixel parity for any format other than the shared SVG composition path.
