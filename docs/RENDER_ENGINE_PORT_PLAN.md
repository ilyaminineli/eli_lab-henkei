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

| Test Hub capability | What must be ported | HENKEI integration |
|---|---|---|
| Scenes | All 36 text-free scene architectures, scene transitions, backgrounds, loop timing and scene-specific motion | SCENES library and native scene-plate layers |
| Analogue transport | Grain, dust, scratches, gate weave, registration drift, exposure line, light leak, haze, vignette, paper veil and print finish | Reusable MATERIAL effects and render profiles |
| Palettes | Semantic roles and all source palette values | Shared palette registry and per-layer/project overrides |
| Titles | Five composition recipes, bilingual/date fields, responsive layout, title reveals and SVG artwork motion | Editable title layers and MOTION presets |
| Logo | Ten motion studies and six source SVG components, preserving vector source geometry | SVG asset + vector motion presets |
| Countdown | Eight display presets, analog clocks, date/timezone semantics, lead-in, zero/hold/outro and fireworks sequence | Time-driven native composition and MOTION behaviour |
| Texts | Three tracks, five layouts, six reveals, background synchronization, typography and analogue finish | Editable text tracks/layers and MATERIAL effects |
| Delivery | Deterministic frame stepping and supported browser encoders | OUTPUT adapters around the canonical frame evaluator |

## Execution phases

### RF0 — Source inventory and contracts
- [x] Inspect Test Hub source sections and HENKEI's current scene/output renderer.
- [ ] Create a source-to-native capability matrix with source function boundaries, inputs, dependencies, state and current HENKEI coverage.
- [ ] Define a shared render-input contract and effect descriptor contract before moving algorithms.
- [ ] Record source provenance and preserve original scene/preset identities.

### RF1 — Shared render core
- [ ] Generalize deterministic time/loop/easing/seed helpers without adding wall-clock or scheduler dependencies.
- [ ] Define a backend-neutral render context that can feed the current SVG scene composition and Canvas-based source renderers.
- [ ] Add deterministic renderer fixtures and test utilities.
- [ ] Prove the existing 36 scene frames remain unchanged for identical inputs.

### RF2 — Analogue effect pipeline (highest priority)
- [ ] Extract the analogue transport from the scene/title/logo/countdown/text render paths into reusable effect modules.
- [ ] Model each effect independently: enabled state, intensity, scale/speed, blend/placement, seed and time inputs as appropriate.
- [ ] Include grain, dust, scratches, gate weave, registration drift, exposure line, light leak, haze, vignette, paper veil and relevant CRT/scanline treatments.
- [ ] Support ordered effect stacks and palette-role inputs.
- [ ] Keep effects non-destructive and serializable; no baking into source assets or scene geometry.
- [ ] Verify preview and export evaluate identical effect parameters at the same project frame.

### RF3 — Composition and motion capabilities
- [ ] Port Titles composition recipes and motion behaviours as data-driven presets.
- [ ] Port Logo motion studies while retaining editable SVG source assets.
- [ ] Port Texts track/layout/reveal composition independently from scene backgrounds.
- [ ] Keep title/text data, typography, layout, palette and motion as separate editable concerns.
- [ ] Use MV Titler—not Kanji Animator—for Japanese line breaking, ruby/furigana and vertical typography implementation.

### RF4 — Countdown and render delivery
- [ ] Port countdown display presets and deterministic sequence semantics.
- [ ] Separate target timestamp/timezone configuration from deterministic render timeline.
- [ ] Route all desk outputs through the shared project-frame renderer and OUTPUT adapters.
- [ ] Preserve exact frame count, FPS, duration and encoder metadata in output profiles.
- [ ] Add cross-desk deterministic regression fixtures.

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
- Analogue effects are still coupled to the scene-frame renderer rather than a reusable MATERIAL/effect stack.
- Test Hub Titles, Logo, Countdown and Texts renderers have not been ported as native editable HENKEI capabilities.
