# HENKEI — Cross-Chat Continuation Protocol

**Canonical project:** https://github.com/ilyaminineli/eli_lab-henkei  
**Working branch:** `main` only  
**This file is the handoff entry point for every new ChatGPT conversation.**

## Mandatory start-of-session procedure

Before changing code, an assistant continuing this project must:

1. Read this file, `docs/ROADMAP.md`, `docs/REPOSITORY_REGISTER.md`, `docs/WORKSPACES.md`, `docs/FOUNDATION_STATUS.md`, and the relevant port plan.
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

## Current project state at last handoff

The exact current state must be re-read from `main`; this list is a navigation aid, not authority over the repository.

- H0 shared foundation exists: project model, ELIHK, scene graph, assets, transforms, snapping, workspace shell.
- Six workspaces exist: SCENE, SCENES, MOTION, MATERIAL, EDIT, OUTPUT.
- SCENES has a metadata/palette registry for the 36 original Test Hub scene identities. This is not the original renderer.
- Seven Test Hub semantic palettes are represented.
- Composition presets are sized from the active document at insertion using shared dimension parameters. This is an initial scaling pass, not yet intelligent layout adaptation for every aspect ratio.
- A visible frame-range readout was added to the SCENE workspace. It reports document start/end/total frames/FPS; editable in/out points and playhead remain future work.
- Alignment controls live in Properties; rotation snapping is configurable and Alt bypasses snapping.
- Test Hub's 36 original scene architectures and full text-free frame composition are extracted into `js/scene/render/test-hub-scene-architecture.js` and `js/scene/render/test-hub-scene-frame.js`. A versioned `scene-plate` layer factory and ELIHK v1 validation/round-trip contract now exist. The remaining integration is Canvas-backed SVG preview, SCENES insertion and preview/export frame parity.
- Subtitle styling, title animation, character rigs, procedural generators, multitrack edit and final video export are not complete merely because their source repos are registered.

## Active execution order

Work in small, integrated milestones. Each item must be implemented and verified before moving to the next.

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
- Add SCENES insertion, selection, parameter editing and multiple-instance support.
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

**H2.3 Japanese typography**

- Inspect `eli_lab-kanji-animator` and MV Titler's Japanese text/furigana implementation.
- Port glyph/vector assets only after license review.
- Support Japanese line breaking, ruby/furigana, glyph sequences and deterministic transparent sequence output.
- Ensure Japanese font fallback and glyph coverage are tested; do not silently substitute incompatible fonts.

**H2.4 Character and face rigs**

- Inspect `eli_lab-character-design` and `eli_lab-face-rig`.
- Port geometry contracts, modular components, facial elements, phoneme shapes and pose sequences as editable vector/rigger objects.
- Preserve the source's geometry standards and front/side/back/reference semantics where applicable.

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

- Test Hub: https://github.com/ilyaminineli/eli_lab-test-hub
- MV Titler: https://github.com/ilyaminineli/eli_lab-mv-titler
- Kanji Animator: https://github.com/ilyaminineli/eli_lab-kanji-animator
- Character Design: https://github.com/ilyaminineli/eli_lab-character-design
- Face Rig: https://github.com/ilyaminineli/eli_lab-face-rig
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
- Next exact task: add a Canvas-backed SVG `image` adapter for `scene-plate` in the existing `js/scene/render/render-layer.js` path. It must call `renderTestHubSceneFrame` with an explicit frame/time and the layer's palette, loop, and grain-seed fields; use the existing SVG scene composition and transforms; keep the canvas factory at the browser boundary; and add focused tests around the adapter with injected canvas/SVG dependencies. Then wire the existing `bindTestHubSceneLibrary` into the current project session so its selected scene can be inserted through `createScenePlateLayer` and `addLayer`. Do not create another editor, project state or canvas workspace.
