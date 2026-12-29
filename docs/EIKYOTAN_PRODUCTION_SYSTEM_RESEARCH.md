# HENKEI — Eikyotan Production System Research

**Date:** 2026-12-27  
**Status:** Product/architecture research baseline; implementation status is tracked separately in `ROADMAP.md` and `CONTINUATION.md`.  
**Canonical application:** [eli_lab-henkei](https://github.com/ilyaminineli/eli_lab-henkei)  
**Working branch:** `main` only

This document consolidates the research used to reinterpret HENKEI in light of the supplied Eikyotan reference frames, the Visual Language production bible, HENKEI's existing technical documents, the parallel ELI LAB video-editor prototype, and PhotoCraft's published architecture.

It distinguishes observed evidence, project-authored constraints, reference-project ideas and HENKEI-specific recommendations. It does not claim that planned functionality already exists.

---

## 1. Product definition

HENKEI is a local-first Eikyotan composition, motion and post-production environment. Its central purpose is to construct visual works from:

- Editable vector geometry and native graphic objects.
- Japanese and other typography, including editorial and subtitle treatments.
- External moving-image sources and image sequences.
- Layered compositions, groups, masks and clipping.
- Non-destructive materials and post-production operations.
- Deterministic motion, timeline assembly and final rendering.

The application combines selected construction capabilities commonly associated with layered image editors with selected editing, timing and delivery capabilities commonly associated with video editors. This is not a requirement to reproduce Photoshop or a conventional NLE feature-for-feature. The governing test is whether a capability helps construct, transform, animate or post-produce Eikyotan.

**Product thesis:** HENKEI should be object-centric, with a timeline and node graph controlling the same canonical creative document. The timeline must not be the foundation onto which object editing is retrofitted.

### 1.1 What the core is

The core is a reusable editable source/definition and instance system, plus the shared composition and rendering model that makes those instances useful across authoring workspaces.

“Smart Object” is a provisional interface term borrowed from Photoshop because it describes familiar source-linked, reusable editing behaviour. It is not the domain-model name and must not constrain schema design. A later product-language decision may rename it.

---

## 2. Evidence from the supplied Eikyotan frames

The supplied frames are production references, not proof of the original editing software or exact technical pipeline. They support the following observable visual requirements.

### 2.1 Printed Memory

Observed traits:

- Paper-like light surfaces with visible grain, fibres, speckles, wear and imperfect reproduction.
- Dark printed borders, inset frames, page-like margins and rough edges.
- Hand-drawn, inked or photocopy-like illustration, sometimes with restrained colour-pencil accents.
- Japanese editorial typography integrated into the page: vertical side text, large title text, captions and subtitles.
- Substantial negative space; the illustration and text do not need to fill the page.
- Different frames use different border and page treatments. The appearance is not one universal paper preset.

Implications:

- A page is an editable composition, not a flattened background image.
- Border, paper, artwork, annotation and print treatment must be independently selectable and adjustable.
- Text layout and text content remain editable and separate from any rendered glyph cache.
- Paper grain and edge wear need explicit spatial ownership so they remain fixed to the intended page or composition coordinate space.

### 2.2 Technical Archive

Observed traits:

- Dark, high-contrast plates with a rough photographic/film surface.
- Registration crosses, corner marks, ticks, measurement cues and repeated calibration marks.
- Solid, inset and dashed rectangular frames; tracking/crop regions.
- Technical labels and restrained annotations.
- Waveform/signal traces and small graphic measurement elements.
- Moving or illustrated subjects layered with the technical frame, sometimes overlapping it.
- Grain, dust, scratches, scan disturbance, flicker and imperfect edge treatment.

Implications:

- Visible technical frames and non-rendering editor guides must be distinct entities.
- A tracking rectangle or crop mask must be independently editable and may be animated.
- Signal graphics should be native procedural/vector objects, not pre-rendered decorations.
- Technical marks should be reusable objects with stable dimensions, anchors and style parameters.

### 2.3 Hybrid moving-image compositions

The frames imply a third production mode: footage or image sequences combined with independently authored vector/typographic structures and post-production passes.

Implications:

- Video and image sequences must be first-class source types, not merely rasterized stills.
- The moving subject, its crop/placement, the overlay frame, annotation, waveform and material passes must remain independent.
- Source time and project time must be explicit and accurately mapped.
- Post-production may target a source, object, group, composition or final output. These scopes cannot be conflated.

### 2.4 What cannot be inferred from still references

The frames do not establish the source application, plugin/filter, original frame rate, source resolution, colour-management settings, exact processing order, source texture provenance or whether an effect was generated or baked into the original image. HENKEI should reproduce the visible result through flexible controls and editable structure, not claim an unverified original pipeline.

---

## 3. Canonical domain vocabulary

Keep these concepts separate in code, persistence, UI and documentation.

| Concept                         | Meaning                                                                                                   | Persistent responsibility                                                                                    |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Source asset**                | Preserved external or embedded raster, SVG, video, image sequence, audio or font material.                | Stable identity, provenance, technical metadata, source reference and relink data.                           |
| **Editable definition**         | Reusable native vector, graphic object, typography, composition recipe, generator or material definition. | Versioned semantic structure, parameters, renderer/source identity and defaults.                             |
| **Instance**                    | A placed use of a source asset or editable definition.                                                    | Link to source/definition, transform, timing, visibility, lock state and local overrides.                    |
| **Composition/group**           | Ordered hierarchy of instances and nested groups.                                                         | Child order, parent/child relationships, local transforms, clipping, isolation, opacity and blend semantics. |
| **Realisation**                 | An independently editable interpretation of shared source materials.                                      | Its composition, graph, timeline, material state and provenance; sources remain shared.                      |
| **Material definition**         | Reusable description of paper, ink, film grain or another surface behaviour.                              | Versioned parameters, dependencies and deterministic seed/space behaviour.                                   |
| **Effect operation**            | A processing operation such as blur, photocopy, halftone, grain or registration drift.                    | Typed operation, parameters, stage and version.                                                              |
| **Effect/material application** | A use of an operation or material on a particular target.                                                 | Target identity, ordering, overrides and coordinate-space ownership.                                         |
| **Guide**                       | Editor-only aid such as safe area, crop guide or alignment line.                                          | Workspace/editor state unless explicitly promoted to visible artwork.                                        |

### 3.1 Source and instance semantics

- Editing a definition updates properties that linked instances inherit.
- Instance-local overrides remain local when the definition changes.
- The editor needs explicit reset-to-source and override inspection.
- Creating a linked instance and duplicating an independent definition are different operations.
- A source edit must never silently rewrite unrelated instances or a global immutable preset registry.
- Source and renderer schemas require versions and explicit migrations.

### 3.2 Realisations

The video-editor prototype's realisation model is valuable: multiple interpretations can share a project-level source registry while owning separate compositions, graphs and timelines. This allows safe experimentation and A/B comparison without copying all source files or overwriting the original interpretation.

HENKEI should adopt this concept within ELIHK, not copy the prototype's schema.

---

## 4. HENKEI's existing architecture: what is sound

The existing architecture and continuation specifications establish several important invariants:

- ELIHK is the sole canonical persistent project model.
- Workspaces are authoring views over one project, not independent applications.
- Source assets and placed instances are separate.
- Renderer code consumes project state and resources without mutating the project.
- SVG/Canvas are rendering backends, not the definition of the native format.
- Browser handles, decoded media, DOM nodes, Canvas/Path2D, object URLs, workers and GPU handles are runtime resources, never serialized.
- Project format extensions are namespaced/versioned; legacy projects must remain importable.
- SCENE preview, MOTION evaluation, EDIT playback and OUTPUT must consume the same canonical composition and explicit frame/time inputs.
- Procedural irregularity uses explicit stable seeds rather than global randomness or wall-clock time.
- Local-first browser delivery remains a constraint; advanced APIs are optional capability-enhancing paths.

The existing dependency direction `shared → core → domain → app` and fine-grained module policy should remain. A new subsystem must not create private workspace state or a second project/render pipeline.

---

## 5. Technical findings and architectural gaps

### 5.1 Object/definition model

HENKEI already has project-persistent editable source records for Test Hub scene plates, registered vector/object presets and native Test Hub compositions. The OPEN ORIGINAL / BACK TO INSTANCE workflow supports source defaults, linked propagation and local instance overrides.

This is a useful base, but it is not yet a general nested object system. Future work must cover arbitrary user-authored native vector definitions, group/composition containers, nested child instances, source version migration and a consistent inspector contract.

### 5.2 Geometry: one authority is mandatory

Four bounds must remain distinct:

1. **Source bounds** — intrinsic asset or renderer coordinate space.
2. **Frame bounds** — stable editable transform rectangle persisted on the instance.
3. **Visual bounds** — measured painted region inside the frame.
4. **Effect bounds** — visual geometry expanded by stroke, blur, shadow, glow or other effect reach.

Do not replace a stable user transform frame with alpha-tight bounds. Source bounds are not the same as visual bounds. Unknown geometry must be reported as incomplete instead of guessed.

The repository previously contained two competing bounds implementations:

- Production: `js/scene/transform/resolve-layer-bounds.js`, already used by selection, hit testing, resize and snapping.
- Experimental/provider package: `js/scene/geometry/resolve-layer-bounds.js`, with its own transformation and validation contract.

The required convergence is that the production transform resolver remains the only authority. Geometry providers measure content; the production resolver maps measurements into the stable frame and document coordinate space.

#### Provider integration policy

- Native vectors may be measured synchronously from their serializable element data. Supported primitives and supported SVG path commands can provide useful geometry. Conservative control-point hulls are usable but must be marked approximate.
- Unsupported path commands, transformed subtrees or unmeasurable text must not be represented as exact bounds.
- Browser text metrics and SVG DOM measurements are adapter-supplied and must not be repeatedly recomputed in pointer-move handlers.
- Raster decoding/alpha analysis is asynchronous. It belongs in an import/measurement/cache lifecycle; pointer hit testing consumes a previously measured plain-data rectangle.
- A raster viewport is not an alpha-tight visual bound. If alpha pixels are unavailable, preserve the aspect-fit viewport and report incomplete visual content measurement.
- SVG viewport/viewBox data is source geometry, not proof of the visible painted bounds. Sanitization or stripped unsupported paint must be reported.
- Renderer content bounds may be frame-dependent and may change with content, motion or explicit frame. Keep the full composition frame separate.
- Effect expansion must be based on registered effect semantics. Unknown effects make effect bounds incomplete.
- Measurements are plain serializable metadata only. Never put decoded DOM, Canvas, ImageBitmap or GPU objects in ELIHK.

### 5.3 Composition and grouping

The production bible requires native composition containers and independently editable children. A group should support parent-child transforms, z-order, visibility, opacity, blend mode, clipping/masks and isolation. Nested structures must survive ELIHK save/load and support selecting either a container or a child.

A composition preset should instantiate a native object tree or recipe, not a flattened bitmap or one opaque effect.

### 5.4 Vector and text

The current vector preset model is a useful base but does not replace a complete native vector model. Eikyotan work needs editable paths, primitives, fill/stroke, dash/caps/joins, geometry transforms, reusable symbols, masks and reliable bounds. The renderer may be SVG today, but native geometry must not be defined as SVG strings alone.

Text content, typography, layout and animation should be separate. MV Titler remains the primary reference for Japanese-aware line breaking, kinsoku, ruby/furigana, true vertical writing, cue data and deterministic motion. Approximate fallback metrics must be labelled approximate.

### 5.5 Media sources

External video and image sequences need source descriptors containing stable IDs, references, provenance, metadata, duration, rational frame rate/timebase, dimensions, audio stream information and relinking state. Frame decoding/seeking and cache lifecycle belong behind browser adapters. Missing media must not destroy edit decisions.

Image sequences deserve a native source type with manifest or filename-pattern import, frame numbering, gap detection and explicit frame rate.

### 5.6 Materials, effects and post-production

The production references contain distinct material phenomena, not one all-purpose “old film” look. Paper fibres, grain, photocopy threshold, halftone, ink spread, scratches, dust, gate weave, registration drift, exposure line and signal disturbance should be separate, reorderable and target-aware.

Coordinate-space ownership must be explicit:

- Object-local: follows an object.
- Group-local: shared by a group.
- Composition-local: fixed to the composition.
- Source-local: applied before source placement/transform.
- Output/frame-local: applied after all project layers are composited.

A final output finish pass is distinct from a background scene plate's own effects and from per-object effects.

### 5.7 Motion, editing and output

The project needs a rational timebase, integer-frame timeline positions, explicit frame evaluation, keyframes, interpolation/easing, procedural parameter automation and nested composition time domains.

The video-editor prototype contributes timeline authoring ideas, realisations, typed graph operations and command-based mutation. HENKEI should only adopt timeline concepts after its canonical frame/timebase and composition model are ready. The timeline and graph remain alternate authoring views over the same project semantics.

Output profiles are not exporters. HENKEI must separately implement and test PNG stills/sequences, video encoding, audio muxing, queue/cancel/recovery and preview/export parity.

---

## 6. Reference project research and adaptation

### 6.1 `eli_lab-video_editor`

Sources inspected:

- [README](https://github.com/ilyaminineli/eli_lab-video_editor/blob/main/README.md)
- [Architecture](https://github.com/ilyaminineli/eli_lab-video_editor/blob/main/docs/architecture.md)
- [Reference-project analysis](https://github.com/ilyaminineli/eli_lab-video_editor/blob/main/docs/reference-projects.md)
- [Generative workflows](https://github.com/ilyaminineli/eli_lab-video_editor/blob/main/docs/generative-workflows.md)

Useful existing concepts:

- One project model, multiple authoring views and multiple render backends.
- Shared immutable source asset registry with independent editable realisations.
- Stable IDs, command-based mutation, provenance and undo/redo.
- Typed graph inputs/outputs, route validation and graph evaluation based on actual connections rather than node position.
- Multiple video tracks, per-clip crop/transform/opacity/blend properties and a Canvas2D compositor.
- Deterministic procedural proposals that create editable project entities instead of baked replacements.
- Local source references and relinking, without uploading media.

Integration policy:

- Reuse behaviour and data-model lessons selectively.
- Do not copy its UI, schema, browser project store, compositor or independent runtime into HENKEI.
- Preserve the user's intent that multitrack and scene-workspace drafts remain a parallel prototype until HENKEI's sequencer is ready enough.
- Do not claim the prototype already has synchronized audio mixing or finished video export; its own README lists these as future work.

### 6.2 PhotoCraft

Sources inspected:

- [Repository](https://github.com/storytold/photocraft)
- [Architecture](https://github.com/storytold/photocraft/blob/main/docs/architecture.md)
- [Roadmap](https://github.com/storytold/photocraft/blob/main/docs/roadmap.md)

Useful architectural ideas:

- Engine-first/headless-first operation; the GUI is a client of the engine.
- Stable typed, serializable command IDs with schemas; multiple interfaces dispatch the same commands.
- UI overlay primitives and parameter schemas represented as data rather than bespoke UI logic.
- A CPU reference implementation and accelerated backend using the same parameter contracts.
- Immutable document snapshots, transaction-based history and copy-on-write large data.
- A document tree lowered to a backend-neutral DrawOp/render plan.
- Deterministic rendering and explicit CPU/GPU parity checks.
- Bounded caches, resource budgets and source-preserving file semantics.

HENKEI adaptation:

- Use an engine/core-first command and transaction model.
- Keep UI event wiring thin; persistent edits flow through project commands.
- Define renderer-neutral composition semantics and lower them into a render plan.
- Retain a deterministic reference render path and visual regression fixtures before acceleration.
- Use immutable snapshots for render jobs and bounded media/geometry caches.

Do not adopt:

- Rust/Cargo/egui/wgpu as a replacement runtime.
- PhotoCraft's Photoshop parity scope, PSD/PSB responsibilities, broad raster painting tools or proprietary assets.
- Any source code or artwork without separate license/provenance review.

### 6.3 Other references already governing HENKEI

- **Test Hub:** primary visual and deterministic scene-renderer reference. Keep scene plates text-free and separate titles/typography.
- **MV Titler:** primary Japanese typography, subtitle cue, ruby/furigana, vertical text and text-motion reference.
- **AVTranslator / Waveforming / Pattern Generator / Math Cover Generator:** future visual generator, modulation, scalar-field and waveform-driven composition references. Port algorithms and behaviours, not their Python/Qt application shells.
- **Reawarp / MIDI Sequencer:** later timing/event/modulation references.
- **JIHANKI / Archive:** provenance, source integrity and archival metadata references.

---

## 7. Eikyotan acceptance fixtures

A feature is only complete when it participates in at least one representative workflow, survives project round-trip and has the relevant interaction/render tests.

1. **Printed Memory page:** paper surface, dark rough border, illustration placement, vertical annotation, title/caption and independent print treatment.
2. **Technical Archive plate:** dark surface, outer/inner frame, registration marks, calibration ticks, tracking guide, technical label, waveform and controlled grain.
3. **Illustration + typography composition:** preserved illustration source, editable Japanese text, deliberate negative space and responsive layout.
4. **Moving-image post-production:** external video or sequence, frame-accurate source playback, independent vector frame, crop/mask, annotation and material passes.
5. **Hybrid Eikyotan cut:** multiple compositions and moving sources on a timeline, synchronized audio, titles/subtitles and final output treatment.

Visual regression should include landscape, 4:3, square and portrait documents where appropriate. Static frames cannot test temporal stability; motion/material fixtures need repeatable frame samples over time.

---

## 8. Milestones and dependencies

The full execution sequence is maintained in [`ROADMAP.md`](ROADMAP.md). The research-derived order is:

| Phase                               | Deliverable                                                                                      | Main acceptance                                           |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| RF5 / foundation convergence        | One geometry authority, complete renderer audit and source-editor browser acceptance             | Existing project tests + browser verification             |
| C1 — Native object/composition core | Reusable definitions, instances, nested groups, overrides, commands/transactions and render plan | Save/reopen, parent-child and source-propagation tests    |
| C2 — Vector/editorial construction  | Native vector paths, Eikyotan graphic families and editable text                                 | Geometry, typography and aspect-ratio acceptance fixtures |
| C3 — External media                 | Video/image-sequence sources, rational time mapping, decode/cache and relink                     | Frame-accurate source and missing-media tests             |
| C4 — Materials/post                 | Material definitions, effects, masks, coordinate-space ownership and final finish                | Non-destructive stack and stable temporal render tests    |
| C5 — Motion/nested time             | Keyframes, easing, behaviours and nested time domains                                            | Deterministic frame/time tests                            |
| C6 — Multitrack/audio               | HENKEI-native multitrack editing and synchronized sound                                          | Timeline interaction and audio render tests               |
| C7 — Output/integrity               | PNG sequence, video/audio export, queue/recovery and project package                             | Preview/export parity and reopen/recovery tests           |
| C8 — Production/performance         | Complete Eikyotan examples, visual regression and profiling                                      | End-to-end browser workflows and performance budgets      |

### Current execution order

The C1 group/composition implementation is not the next code task yet. The latest HENKEI continuation contract first requires:

1. Converge geometry providers behind `js/scene/transform/resolve-layer-bounds.js`.
2. Add browser-level vector-preset and composition OPEN ORIGINAL / BACK TO INSTANCE coverage.
3. Then begin the general nested group/composition model.

This ordering avoids building nested geometry on top of competing bounds authorities or unverified source-editor lifecycle behaviour.

---

## 9. Non-negotiable engineering guardrails

- Main branch only; no separate architecture or shadow editor.
- ELIHK remains the only persistent source of truth.
- Keep existing file format compatibility; schema extensions require explicit migration.
- Never mutate source bytes because of a placement, effect or render.
- Never flatten editable compositions as the primary representation.
- No separate timeline, graph, material or workspace project stores.
- All persistent edits use validated commands/transactions with undo/redo.
- Selection, viewport and panel state remain transient unless explicitly modelled as project data.
- Preview/playback/export use one canonical project evaluation and explicit rational time.
- Deterministic procedural seeds and reproducible frame evaluation.
- Browser APIs and renderer resources stay behind adapters; local HTML/CSS/JavaScript remains the shipped runtime.
- Advanced WebCodecs/WebGPU/worker/file-system APIs are optional capability-checked accelerators.
- Unknown/incomplete bounds, effects, fonts and media dependencies are surfaced rather than silently approximated.
- Source repository UI shells and private app state are not ported.
- Completion means actual project integration, ELIHK round-trip, unit tests, browser workflow checks and a relevant Eikyotan acceptance fixture—not merely schema/registry/UI presence.

---

## 10. Revision and implementation status

This document records research and intended architecture. It does not make implementation claims. Exact completed work, commit SHAs, test status and immediate next atomic task belong in `CONTINUATION.md`; planned versus implemented scope belongs in `ROADMAP.md`.

Research basis:

- User-supplied Eikyotan still frames in this conversation.
- HENKEI Visual Language production bible, Chapters 01–10.
- HENKEI `ARCHITECTURE.md`, `VISUAL_LANGUAGE.md`, `DESIGN_PHILOSOPHY.md`, `WORKSPACES.md`, `PROJECT_FORMAT.md`, `OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md`, `TEST_HUB_PORT_PLAN.md` and `TEST_HUB_COVERAGE_MATRIX.md`.
- Source repositories cited in §6.

## 11. Research-to-implementation checkpoint (2026-12-27)

The first research-derived foundation task is implemented on `main`:

- The production `js/scene/transform/resolve-layer-bounds.js` remains the sole authority for the bounds used by transforms, hit-testing and snapping.
- `js/scene/geometry/resolve-layer-bounds.js` delegates through that authority as a compatibility facade; it no longer maintains parallel rotation/frame calculations.
- Native vector measurements from `measureVectorElements` are consumed by the production resolver. Supported path commands and stroke extents participate in visible geometry; conservative control-point hulls are marked approximate; unsupported geometry remains incomplete and uses the stable frame fallback.
- Precomputed plain-data geometry measurements can be supplied for raster alpha, SVG DOM and renderer content. This keeps decoding/DOM measurement outside pointer-move/hit-test hot paths.
- Typography fallback metrics now report approximate quality unless all required glyph metrics are supplied.
- Regression tests exercise vector/stroke/path, raster-alpha, SVG source mapping, unknown-geometry fallback and the single-authority compatibility boundary.

GitHub Actions [#789](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52030870905) passed the full test suite, syntax checks and the then-current Chromium smoke test on `17a848634bb952a3d8c09fe53075422b6bc26f39`. The next browser verification extends that smoke test to vector-preset and native-composition OPEN ORIGINAL / BACK TO INSTANCE workflows.

### Browser acceptance follow-up — 2026-12-27

Vector-preset and native-composition source editing now have browser-level OPEN ORIGINAL / BACK TO INSTANCE coverage. The Chromium smoke test edits a vector definition's width and a native Logo composition's duration, then verifies that the effective placed instance inherits those source edits. GitHub Actions [#799](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52031456517) passed on `3f9372f0f22677150c107b196a8eb495ddb50542`.

The two foundation gates preceding C1 are complete. The proposed next implementation slice is C1.1 — type-independent editable-definition resolution, specified in [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md). The resolver should unify the existing scene-plate, vector-preset and composition adapters without changing ELIHK v1 storage in the first slice.

### C1.1 integration checkpoint — 2026-12-27

The type-independent editable-definition resolver has been implemented for the three existing linked-source families and integrated into vector/composition layer rendering, Test Hub scene-plate rendering and the SCENE inspector's effective-layer read path. It reports resolved, missing, unsupported and incompatible definitions; unlinked layers remain unlinked. Unit tests cover the three families, link failure cases, immutability and ELIHK v1 round-trip. GitHub Actions [#812](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52032202013) passed the full configured CI workflow on `e83cc927d1af8a4e92ab1c073f6450b9996492a5`.

The implementation intentionally retains the existing `smartObjects` and `smartObjectId` persistence fields. Next is C1.2 schema/migration work as specified in [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md); nested rendering is not yet implemented.

### C1.2 implementation checkpoint — ELIHK v2 hierarchy and migration (2026-12-27)

C1.2 has been implemented and verified:

- New projects use `schemaVersion: 2`; native `.elihk` exports use `formatVersion: 2`.
- ELIHK v1 files and legacy JSON projects migrate in memory to v2. Migration preserves flat root layer ordering, project/scene/layer/source IDs, transforms, asset references, `smartObjectId` links, instance overrides, legacy compatibility defaults and unknown extension data.
- Browser-restored projects from IndexedDB pass through the same v1→v2 migration before entering the live session.
- V2 adds a structural `group` layer with `groupVersion: 1`, stable identity/name, frame/rotation fields, visibility/lock, opacity, blend/isolation and ordered nested `children`.
- Validation recursively checks group records, child ordering, unique IDs, source-linked leaf contracts, JSON safety and a maximum nesting depth of 32.
- Tests cover v1 native and legacy JSON migration, v2 native format, group nested round-trip, invalid groups/duplicate IDs/cycles/depth, nested source-linked leaf validation and IndexedDB restore migration.

GitHub Actions [#837](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52032966131) passed the configured unit, syntax and Chromium browser smoke workflow on `15d3598ad7048067c66daac8adb34c3ea2b63e17`.

**Important limit:** C1.2 is a storage and validation milestone. Recursive rendering, parent-child transforms, parent-aware selection/hit testing/snapping, hierarchical layer UI, group/ungroup operations, masks and complete group compositing are not implemented by this schema change. The next milestone is C1.3 — recursive composition rendering and parent-aware transforms — followed by C1.4 editing workflow and C1.5 masks/compositing.
