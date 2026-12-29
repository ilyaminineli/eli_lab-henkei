# HENKEI — Architecture & Production Compliance Audit

**Audit date:** 2026-12-27  
**Audited repository:** https://github.com/ilyaminineli/eli_lab-henkei  
**Audited branch:** main  
**Audited HEAD:** abce83ffe0593ee50ec652f9460dd70cd1e0dfed  
**Latest verified CI at audit time:** GitHub Actions run #1005, successful on the audited HEAD  
**Specification baseline:** ELI LAB Visual Language, Chapters 01–10; Eikyotan Production System Research; HENKEI architecture, project-format, workspace, material-process and continuation documents  
**Document role:** Repository-level compliance register and execution-boundary clarification  
**Status:** Initial baseline; update after material architecture or ownership changes

---

## 1. Executive determination

HENKEI is a local-first, object-centric Eikyotan composition, motion, editing and post-production workstation. Its purpose is to construct and preserve complete creative productions—not merely to apply effects, arrange flattened templates or render individual graphics.

The current repository has a sound foundation in several important areas:

- ELIHK is the canonical, versioned project format.
- The project holds assets, scenes, native layers, nested groups, linked editable definitions, timeline data, output profiles and extensions.
- The SCENE workflow has recursive group editing, parent-aware manipulation and source/instance editing for the currently supported definition families.
- Test Hub renderers have been substantially ported into HENKEI-native layers and adapters.
- SCENE preview and still-frame OUTPUT use a shared project-frame and scene-rendering path.
- SVG and transparent PNG still-frame export exist.
- Asset integrity, source relinking and missing-source recovery have received meaningful implementation and browser-smoke coverage.

These achievements establish a credible base, but they do not amount to implementation of the ten-chapter production bible.

The current product is best described as:

> A local-first native composition editor with a growing deterministic rendering foundation, source-linked object capabilities and partial still-output delivery.

It is not yet the complete Eikyotan production workstation specified by Chapters 01–10. In particular, the temporal editing workflow, external moving-media lifecycle, Japanese editorial typography, narrative montage, general responsive composition and complete output pipeline remain incomplete.

The central architectural direction is correct: one ELIHK project, one shared document model, workspaces as authoring views, and one canonical evaluation path. The primary risk is now scope fragmentation and capability duplication—not a need to replace the architecture.

### 1.1 Overall compliance

| Area                                     | Status                                           | Determination                                                                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visual grammar and Eikyotan construction | Partial                                          | The visual references and sample work are represented, but semantic object families and complete production recipes are not.                                                     |
| Native object and composition model      | Partial / strong foundation                      | Versioned persistence, groups, linked definitions and nested manipulation exist. General composition-source semantics and full command/transaction boundaries remain incomplete. |
| Physical material processing             | External foundation / HENKEI integration pending | Existing analogue effects are not the physical-process graph described in the material specifications.                                                                           |
| Typography and Japanese layout           | Partial                                          | Test Hub text compositions exist; the complete native text/cue and Japanese typesetting workflow does not.                                                                       |
| Motion and narrative time                | Early / partial                                  | Explicit project-frame evaluation exists; full keyframe, playback, nested-time and narrative-motion authoring do not.                                                            |
| Responsive composition                   | Partial                                          | Some insertion-time scaling and multi-ratio rendering tests exist; relationship-aware layout adaptation does not.                                                                |
| Transitions and montage                  | Not implemented as a production workflow         | A source-renderer dissolve is not equivalent to editable transitions between timeline shots or scenes.                                                                           |
| Rendering and output                     | Partial / strong foundation                      | Canonical still evaluation and SVG/PNG still exports exist; full render planning, sequence/video delivery and demonstrated pixel parity do not.                                  |
| Reusable visual-language toolkit         | Partial                                          | Several preset families and linked definitions exist; the complete object, assembly, material, typography, motion, transition and layout toolkit does not.                       |
| End-to-end production acceptance         | Early                                            | Paths Crossing / Station is a valuable foundation fixture; the ten reference builds are not yet a complete acceptance suite.                                                     |

A status of Partial does not mean the implementation is poor. It means that a useful slice exists but the complete normative requirement is not satisfied. A renderer, registry, data contract or draft workspace is not counted as an end-to-end capability by itself.

---

## 2. Product purpose and binding principles

### 2.1 Product definition

HENKEI is a local-first production environment for Eikyotan: mixed-media visual works built from designed graphic structures, Japanese and other typography, illustration, photographs, moving image, image sequences and carefully controlled material treatments.

Its central production task is to preserve the relationships among:

- source media and its provenance;
- editable definitions and placed instances;
- native objects and nested compositions;
- typography, layout and subtitle content;
- material profiles, operations and their applications;
- project time, source time, animation and edit structure;
- output profiles and reproducible rendered results.

The governing visual proposition is the tension between controlled graphic systems and imperfect physical imagery. Technical frames, registration marks, editorial grids and carefully placed Japanese text coexist with paper, ink, photocopy, film and recording imperfections.

The application must therefore prioritize meaningful construction and editability before material decoration. A capability is valuable when it supports an actual production decision, not merely because it produces an attractive effect.

### 2.2 Binding architecture principles

1. **One canonical project:** ELIHK is the only persistent creative source of truth.
2. **Native structure first:** presets and compositions instantiate editable object trees or linked editable sources, not flattened pictures by default.
3. **Preserve identity:** source assets, definitions, instances and provenance remain distinguishable and recoverable.
4. **Non-destructive processing:** operations do not replace the original source unless the user explicitly bakes an output.
5. **Explicit ownership:** every persistent value belongs to the project, a source definition, an instance, a timeline/clip, a material application, an output profile or an explicitly transient workspace state.
6. **Explicit coordinate and time domains:** transforms, effect spaces, project time and source time are not inferred from incidental UI state.
7. **Deterministic evaluation:** the same versioned project snapshot, source revisions, parameters, seed and rational frame/time must evaluate consistently.
8. **One renderer interpretation:** preview, comparison, still export and video-frame output share rendering semantics. Quality may differ; meaning may not.
9. **Workspace separation:** workspaces are views and authoring tools over shared project state, not separate applications with duplicate stores.
10. **Graceful failure:** missing, unsupported or incompatible sources, fonts, operators and versions must be reported explicitly. They must not be silently dropped.
11. **Local-first runtime:** browser-native HTML/CSS/JavaScript remains the runtime baseline. Hosted services, accounts and mandatory backend rendering are not requirements.
12. **Evidence-based completion:** a capability is complete only after integration, persistence, deterministic evaluation, meaningful workflow acceptance and documented verification.

### 2.3 What HENKEI is not

HENKEI is not intended to become a feature-for-feature Photoshop clone, a conventional NLE clone, a generic effects catalogue, a standalone SVG application embedded inside another application, or a collection of source-project application shells.

The FILTERS and SVG Composer repositories are specialized development environments. Their complete application shells and private project models must not be imported into HENKEI.

---

## 3. Current authoritative architecture

This section describes the implementation observed on the audited main revision. It is not a target architecture diagram or a claim that planned systems already exist.

### 3.1 Runtime and dependency direction

The application is built from static HTML, CSS and native JavaScript ES modules. There is no required application server or build pipeline. The documented local launch is opening index.html, with a static Python HTTP server available only where browser file-module restrictions require it. Node.js 20 or newer is used for the test suite.

The documented dependency direction is:

    shared → core → domain → app

The current source responsibilities map as follows:

| Area               | Current responsibility                                                                                                       | Key source locations                                                                                             |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Application shell  | Startup, project session orchestration, workspace navigation, UI bindings and save/restore flows                             | js/app.js; js/app/start-application.js; js/app/project/; js/app/persistence/; js/app/bind-*.js                   |
| Shared primitives  | Cloning, IDs and small DOM operations                                                                                        | js/shared/                                                                                                       |
| Project/core       | Project creation, parsing, migration, validation, serialization, storage, history, event bus, registries and asset records   | js/core/project/; js/core/assets/; js/core/storage/; js/core/history/; js/core/event-bus.js; js/core/registry.js |
| Scene/domain       | Scene and layer models, linked definitions, layer tree, transforms, geometry, presets, scene plates and composition adapters | js/scene/                                                                                                        |
| Rendering          | Deterministic context/time/random helpers, composition renderers, effect descriptors/execution, palettes and source data     | js/render/                                                                                                       |
| Material UI/domain | Material catalog, palette references, scene-plate effect updates and MATERIAL binding                                        | js/material/                                                                                                     |
| Output             | Output-profile records, workspace binding and still-frame serializers/exporters                                              | js/output/                                                                                                       |
| Schemas            | Native project schema support                                                                                                | schemas/                                                                                                         |
| Tests              | Unit tests plus a Chromium browser-smoke workflow                                                                            | tests/; tests/browser/                                                                                           |

The directory js/rendering/ also exists with a renderer registry. It is not, on the audited evidence, the authoritative replacement for the established js/render/ and js/scene/render/ path. Do not migrate consumers to it or create a second renderer registry without a dedicated reconciliation decision and tests.

### 3.2 ELIHK project model

The root project created by js/core/project/create-project.js includes:

- schemaVersion;
- project identity and timestamps;
- settings (dimensions, aspect ratio, FPS and color space);
- assets;
- scenes;
- smartObjects;
- outputProfiles;
- timeline (durationFrames and tracks);
- extension namespaces.

The native envelope is ELIHK formatVersion 2; the project model is schemaVersion 2. ELIHK v1 and legacy JSON imports migrate in memory to v2. Migration and validation are separate. Unknown compatible extension data is intended to survive round-trip.

The persisted field name smartObjects is retained for compatibility. The domain concept is an editable definition, not a promise to reproduce any particular external application's Smart Object implementation.

Assets and placements are distinct. Existing embedded image/vector sources use data URLs; layers refer to assets by stable assetId. Editable definition instances use smartObjectId. Source definitions and effective instance properties are resolved separately.

Important implementation locations:

- js/core/project/create-project.js
- js/core/project/migrate-project.js
- js/core/project/validate-project.js
- js/core/project/native-format.js
- js/core/project/parse-native-project.js
- js/core/project/serialize-native-project.js
- js/scene/model/resolve-editable-definition.js
- schemas/project.schema.json

Current ELIHK v2 group records persist ordered nested children and versioned group descriptors. The implementation supports a nesting-depth limit and unique layer IDs within a scene hierarchy.

### 3.3 Project editing, history and transactions

The application has a shared project session in js/app/project/create-project-session.js, project commit/replace operations, revision tracking and snapshot-oriented history in js/core/history/create-history.js.

This is a useful centralized mutation and undo/redo foundation. It must not be described as a complete typed command/atomic transaction/provenance architecture.

The research and architecture documents call for validated commands, coherent transactions, immutable project revisions and provenance. The audited codebase does not yet establish a complete public domain-command registry, general transaction grouping and per-operation provenance model. This is a distinct gap to resolve without replacing the existing project session or history.

### 3.4 Scene, object and source/instance model

Current responsibilities include:

- scene and layer factories;
- native vector/primitive and imported image layers;
- nested group records and recursive layer-tree operations;
- parent-aware affine transforms;
- hit testing, drag, resize, rotation and snapping;
- source-linked definitions for Test Hub scene plates, registered vector presets and native Test Hub compositions;
- definition-to-instance resolution with explicit resolved/missing/unsupported/incompatible states;
- original-source editing and return-to-instance flows for supported definition families.

Key modules include:

- js/scene/model/
- js/scene/transform/
- js/scene/geometry/
- js/scene/presets/
- js/scene/ui/
- js/scene/render/

The current composition layer is a renderer-backed Test Hub Logo, Title, Text or Countdown element. It is not yet a general nested composition container with an independent local timeline and arbitrary child scene graph.

The current Paths Crossing / Station Master Layer is a local group descriptor with bounded seeded variation slots. It is not yet a reusable linked Smart Scene definition. The proposed Smart Scene model must extend the existing editable-definition pattern; it must not create a second source database.

### 3.5 Canonical frame/render path

The observed common still-frame path is:

    ELIHK project snapshot
        → evaluateProjectFrame
        → renderProjectFrame
        → renderScene
        → renderLayer
        → source-specific renderer adapter
        → SVG composition
        → SVG or PNG still serializer/exporter

Primary modules:

- js/core/timeline/evaluate-project-frame.js
- js/scene/render/render-project-frame.js
- js/scene/render/render-scene.js
- js/scene/render/render-layer.js
- js/scene/render/create-test-hub-scene-plate-renderer.js
- js/scene/render/create-test-hub-composition-renderer.js
- js/output/create-svg-frame-exporter.js
- js/output/create-png-frame-exporter.js

Test Hub scene plates use a deterministic Canvas 2D renderer adapted into the SVG scene graph. Native Test Hub compositions use Canvas-backed adapters. The project frame evaluator accepts explicit frame selection and produces immutable frame context.

This is a canonical project-to-SVG composition path, not yet the full backend-neutral render-plan compiler described in Chapter 08. Do not claim the latter exists merely because there is a shared renderer entry point.

SCENE preview and OUTPUT use the same project composition path. SVG and PNG still exporters exist. PNG image sequences, executable WebM/video encoding, audio muxing, render queue recovery and full profile-driven delivery remain incomplete.

### 3.6 Time and timeline

The project stores durationFrames and tracks, and the frame evaluator resolves explicit project frames. Rational-time helpers are present in js/core/time/. These foundations are not equivalent to a working timeline editor.

The current application does not yet provide the complete combination of:

- interactive playhead and transport;
- editable in/out/work ranges;
- keyframes, interpolation and easing authoring;
- nested composition time domains;
- clip/source-time mapping;
- video and image-sequence decoding;
- multitrack shot/scene assembly;
- narrative transitions;
- subtitle cue tracks and synchronization.

The visible frame-range readout must not be described as a complete timeline.

### 3.7 Material and effect path

The current render-effect implementation includes versioned descriptors, a registry, staged execution and thirteen registered Test Hub analogue/CRT effects. Persistent effect descriptors can be represented on supported native layers and composition records. MATERIAL currently exposes editing for scene-plate layer effect stacks.

Relevant modules include:

- js/render/effects/
- js/render/core/
- js/render/presets/test-hub-scene-effects.js
- js/render/effects/canvas2d/test-hub-analogue-effects.js
- js/material/effects/
- js/material/ui/

This is a useful non-destructive effect foundation, but it is not the typed physical-process graph in docs/MATERIAL_PROCESS_GRAPH.md or docs/HYBRID_MATERIAL_GRAPH.md. The latter distinguish material/device profiles, physical operators, typed intermediate fields, recipes, vector-native processing and raster-field operations.

Those documents are architecture proposals and integration requirements, not evidence of an implemented material microscope or process graph.

### 3.8 Media and asset lifecycle

The existing canonical asset model and ASSETS workflow provide image/vector source inventory, embedded-data integrity checks, nested reference counting, duplicate reporting, unused-source cleanup, identity-preserving image relinking and missing asset-record recovery.

Current source recovery coverage is principally PNG/JPEG/WebP/SVG. The current asset workflows do not constitute complete external-footage, image-sequence, audio or font lifecycle management.

Infrastructure in js/core/media/ and project/media inspection APIs must be reconciled with actual import, persistence, relinking and decoding consumers before being treated as a production media system. Do not introduce a parallel media store or assume a media registry is a functioning importer.

### 3.9 Typography

The current Test Hub Text composition renderer and its layout/reveal controls provide a renderer-backed composition capability. The project also has basic text/vector paths.

They do not fulfill the MV Titler production specification. Complete Japanese typography needs retained source text and cue data, proper layout metrics, Japanese line breaking/kinsoku, ruby/furigana, vertical writing, font readiness/fallback, responsive layout and deterministic motion/evaluation. The cue model must be shared with EDIT and the renderer; generated glyph output must not become the only persistent text representation.

### 3.10 UI/workspace state

The six documented top-level workspaces are SCENE, SCENES, MOTION, MATERIAL, EDIT and OUTPUT. Workspaces are intended to use a shared project/session. MOTION and EDIT remain development surfaces rather than complete engines. MATERIAL is functional only for its currently integrated effect target families. OUTPUT has still delivery, not the full delivery queue.

VECTOR / UNFIXED is specified as an internal SCENE workflow, not a seventh top-level workspace. TYPE may be considered as an authoring view for subtitles only if its content remains in the shared project cue/time model; it must not create a second project or timeline.

---

## 4. Ten-chapter compliance register

This register assesses the production bible as requirements, not as a list of renderer ports. A partial implementation may be reused, but its current contract and limitations must be preserved.

### Chapter 01 — Visual grammar, materials, composition and motion

**Status: Partial.**

Implemented evidence:

- Test Hub scene identities and visual renderers are represented in HENKEI.
- Native vector, group, composition and scene-plate building blocks exist.
- Paths Crossing / Station is a native, nested, editable sample.
- The application separates scene structure, renderer adapters, material controls and output.

Gaps:

- Eikyotan semantic families such as ArchiveFrame, PrintedPage, IllustrationFrame, RegistrationMark, CalibrationMarks, AnnotationText, EditorialCard and SignalVisualizer are not a complete native object library.
- Technical Archive, Printed Memory and hybrid footage workflows are not represented by the ten complete reference builds.
- Material character cannot be reduced to a distressed global overlay. Surface and process ownership still needs to be established through the external FILTERS foundation and a later HENKEI adapter.
- Visual acceptance needs comparison to actual supplied reference frames, with uncertainty about original production methods kept explicit.

Acceptance:

- Construct a technical archive plate and a printed-memory page from editable native structures.
- Replace the subject/source without reconstructing the frame or annotation hierarchy.
- Demonstrate that materials attach to the intended object, group or page space.
- Preserve source identity and round-trip both projects through ELIHK.

### Chapter 02 — Native object architecture, property contracts and composition data

**Status: Partial; strongest completed foundation area.**

Implemented evidence:

- ELIHK v2 persistence and v1/legacy migration.
- Ordered nested groups, recursive layer tree and parent-aware transforms.
- Linked editable definitions for Test Hub scene plates, registered vector presets and native Test Hub compositions.
- Per-instance overrides and OPEN ORIGINAL / BACK TO INSTANCE for supported families.
- Recursive selection, reparenting, ordering, grouping and save/reopen test coverage.
- Asset identity and provenance/recovery paths for supported image families.

Gaps:

- General-purpose composition definitions with arbitrary child trees and local time domains are not yet the same thing as the current renderer-backed composition layers.
- The Master Layer is not a general Smart Scene source/instance implementation.
- A complete typed command/atomic transaction/provenance layer is not established by the current session and snapshot-history implementation.
- Definition and instance semantics need continued consistency as media, typography, material and scene sources are added.
- Persistent editor-facing metadata and dependency validation need to expand with new source types.

Acceptance:

- Create a linked reusable composition from a native group, reuse it in more than one scene, edit the original and verify inherited changes while preserving local overrides.
- Verify stable identity, dependency recovery, undo/redo and ELIHK round-trip.
- Demonstrate one coherent domain mutation boundary across source edits and instance edits.

### Chapter 03 — Material engine

**Status: External foundation; HENKEI integration pending.**

Implemented evidence:

- Versioned render-effect descriptors and staged effect execution.
- Thirteen registered Test Hub analogue/CRT effects.
- Seeded deterministic rendering foundations.
- Scene-plate MATERIAL controls and persistence.

Gaps:

- Effects are not a physical material-transfer graph.
- Profiles, operators and recipes are not fully distinct reusable data concepts in HENKEI.
- Typed intermediate representations such as linear-radiance, negative-density, paper-reflectance, ink-coverage, registration-field and defect-field are not an integrated HENKEI material runtime.
- The material microscope and real-graph thumbnails are not implemented.
- Numerical-health and physical-process regression acceptance remains required.
- Source-, layer-, group-, composition- and scene/output-level process scopes must be distinct.

Ownership:

- The foundational physical-process graph, material fields, microscope and optical/photochemical/print/reprography operators are owned by ELI LAB FILTERS during its foundation phase.
- Do not implement a competing physical-process engine or integrate intermediate pieces into HENKEI. HENKEI integration is a final-stage task after FILTERS foundation is coherent and validated.
- The current HENKEI effect descriptors remain an integration baseline, not permission to grow a duplicate FILTERS subsystem.

Acceptance after the external foundation is complete:

- Import validated, versioned recipe/process descriptors through an explicit adapter.
- Report unsupported operators and profiles without silently dropping them.
- Persist compatible applications in ELIHK and evaluate the same graph in preview and OUTPUT.
- Inspect actual intermediate fields and pass-level output; verify finite samples, alpha behaviour, expected numerical range and deterministic rerendering.

### Chapter 04 — Typography, Japanese typesetting and editorial design

**Status: Partial renderer; native editorial workflow incomplete.**

Implemented evidence:

- Test Hub Text composition renderer, track-style parameters, layouts, palettes and reveal modes.
- Basic text representation within the scene/vector rendering path.
- Some Japanese text can be displayed in existing composition paths.

Gaps:

- No complete native text-object and subtitle-cue editing system.
- No complete Japanese-aware kinsoku and line-breaking implementation.
- No complete ruby/furigana data and rendering pipeline.
- True vertical Japanese layout is not established as a production feature.
- Font reference, loading/fallback, glyph metrics and text-bound contracts need full integration.
- Content, cue timing, generated ruby, style, layout, motion and rendered glyph cache must remain separate.
- Text must participate in the shared timeline and canonical renderer.

Ownership:

- HENKEI owns the persistent project/cue integration and workspace workflow.
- MV Titler is the authoritative implementation reference for Japanese typography, parsing, cues, layout and deterministic text motion. Port compatible algorithms and contracts; do not embed its application shell or private project state.
- Kanji Animator is explicitly excluded as an implementation reference by the continuation protocol.

Acceptance:

- Create and edit Japanese horizontal and vertical text, ruby/furigana and timed subtitles.
- Change typography/material styling without changing the original text/cue data.
- Test line breaks, metrics, font fallback, responsive formats and deterministic frame output.
- Export sidecar cues and rendered subtitles from the shared project.

### Chapter 05 — Motion, narrative timing and subtitle choreography

**Status: Partial — integrated frame-transport foundation.**

Implemented evidence:

- Project duration/FPS, rational-time helpers and explicit project-frame evaluation with immutable frame context.
- A pure integer-frame transport with stepping, scrubbing, range-limited playback and reconfiguration.
- MOTION play/pause controls and frame-time display driven by project FPS.
- A validated half-open timeline.workRange persisted in ELIHK v2; older projects are normalized to the full range.
- A transient playhead and active playback state; canvas refresh passes an explicit frame through the existing canonical renderProjectFrame path.
- Application Preferences stored separately from ELIHK, covering theme, startup workspace, new-project defaults and replacement confirmation.

Gaps:

- No full multitrack timeline, clip editor or shot/sequence authoring.
- No keyframe, interpolation, easing or animation-curve authoring yet.
- No nested composition/source/project time-domain contract in production.
- No fully integrated subtitle choreography or cue timing.
- No narrative edit workflow for holds, shot duration, framing and continuity.
- Source time cannot yet be treated as first-class footage mapping through a complete media/timeline system.

Binding direction:

- Narrative timing is the default. Stillness, holds, reading rhythm, framing and scene continuity are first-class.
- Audio may be ordinary timeline media for playback, scrubbing, synchronization and muxing. Audio-reactive visual mapping is not a core requirement and must not shape the default architecture.
- Any future audio-reactive feature must be optional and separately scoped.

Acceptance:

- Animate an object and a subtitle over explicit project frames.
- Use holds, timing offsets and deliberate pauses.
- Save/reopen and reproduce the same frame sequence.
- Verify project time, source time and nested composition time without wall-clock evaluation.

### Chapter 06 — Responsive composition and aspect-ratio adaptation

**Status: Partial.**

Implemented evidence:

- Document dimensions and aspect-ratio settings.
- Insertion-time sizing/scaling for some composition presets.
- Test Hub renderer fixtures at landscape, 4:3, square and portrait formats.
- Transform and frame-bound geometry services.

Gaps:

- Insertion-time proportional scaling is not a general responsive layout engine.
- No complete per-object policy for anchors, pins, margins, safe areas, subject reframing, typographic reflow and format-specific overrides.
- No profile-driven alternate composition state or responsive layout validation.
- Material/texture scale and coordinate-space adaptation need explicit contracts.
- Custom dimensions and composition intent need more than non-uniform or proportional scaling.

Acceptance:

- Use one master composition to derive landscape, 4:3, square and portrait profiles.
- Preserve subject framing, text hierarchy, border weight, annotations and material scale.
- Make every automatic change inspectable and editable.
- Report layout conflicts instead of silently clipping or distorting important elements.

### Chapter 07 — Transitions, montage and editing grammar

**Status: Not implemented as an integrated editing workflow.**

Implemented evidence:

- Test Hub scene-frame rendering has explicit previous-frame transition input for its source scene switching.
- Project scenes and layer compositions exist.
- Timeline data is reserved in ELIHK.

Gaps:

- No complete scene/shot/clip assembly workflow.
- No editable timeline transitions between shots or scene instances.
- No persistent transition relationships, transition presets or duration/easing/overlap contracts.
- No persistent sequence-level graphic continuity across shots.
- No complete trim, split, reorder, overlap, audio synchronization or montage editing workflow.
- A renderer-internal scene dissolve must not be counted as a Chapter 07 transition editor.

Acceptance:

- Build a sequence containing at least three distinct shots/scenes.
- Add a transition and change its duration without flattening either source.
- Preserve persistent frame/annotation/subtitle elements across cuts.
- Support deliberate holds and direct cuts as first-class options.
- Save/reopen and render the same sequence deterministically.

### Chapter 08 — Rendering pipeline, compositing and export architecture

**Status: Partial; canonical still-render foundation exists.**

Implemented evidence:

- Explicit deterministic render context/time and seeded random utilities.
- Shared project-frame evaluator and project-to-SVG composition entry point.
- Shared SCENE preview and OUTPUT still-render path.
- Source-specific renderer adapters.
- Group compositing first slice, blend/isolation, local vector clipping/masks and ordered blur/drop-shadow boundaries.
- SVG and transparent PNG still-frame export.
- Output profile metadata.
- Source renderers and a coverage matrix with command-trace baselines.

Gaps:

- The backend-neutral render-plan architecture described in Chapter 08 is not fully implemented.
- Complete asset/dependency/font/source-frame resolution is not present.
- Video/image-sequence decoding and deterministic source-time evaluation are missing.
- Richer source-layer/image/compound masks and complete effect bounds remain limited.
- Scene/output-level finishing is not equivalent to layer-local MATERIAL effects.
- The profile model is not yet fully applied by still export.
- PNG sequence, video encoding, audio mux, queue/cancel/recovery and delivery packaging are incomplete.
- Existing command-trace hashes are not pixel snapshots. Browser workflow smoke is not visual parity.
- No full visual/pixel comparison establishes equivalence among preview, SVG and PNG at all target ratios.

Acceptance:

- Establish deterministic reference outputs for representative RB projects.
- Compare preview and export pixel output at explicit frames and dimensions.
- Verify source/definition identity, font readiness, mask/effect order and profile overrides.
- Add PNG sequence delivery before video delivery, followed by audio mux and recovery.
- Report unsupported backend/operator behaviour precisely.

### Chapter 09 — Native preset library and visual-language toolkit

**Status: Partial.**

Implemented evidence:

- Registered vector/object presets and source definitions.
- Test Hub scene-plate registry and reusable composition renderer families.
- Linked source definitions and local instance overrides.
- Categorized/searchable object library.
- Local sample variation seed and per-slot locks.

Gaps:

- The complete toolkit spans object, assembly, material, typography, motion, transition, layout/profile and scene presets; the current library is not all of these.
- No general-purpose semantic Eikyotan object and assembly library.
- No general variation-rule authoring system and linked Smart Scene implementation.
- No complete cross-target asset compatibility, drag/drop and source editing flow for future media and material definitions.
- Preset dependency/version/migration and provenance rules must be consistently applied across companion integrations.

Acceptance:

- Each preset inserts editable native structure or a linked editable source.
- OPEN ORIGINAL / BACK TO INSTANCE preserves parent editing context.
- Source updates propagate only to inheriting properties.
- Instance overrides, variation seeds and provenance survive ELIHK round-trip.

### Chapter 10 — Production recipes and reference builds

**Status: Early.**

Implemented evidence:

- Paths Crossing / Station provides a stable nested-vector, Master Layer and rendering/persistence fixture.
- Test Hub renderer tests cover scene/composition variants and deterministic inputs.
- Project asset integrity, source editing, layer operations and still exporters have focused tests.

Gaps:

- The complete RB-01 to RB-10 project suite is not present as identified inspectable HENKEI acceptance projects.
- Current fixtures do not cover the full printed-memory, technical-archive, subtitle-led, multi-shot, responsive, material-transfer and final-delivery workflows.
- Tests need a deliberate division between unit, project round-trip, browser workflow, visual/pixel regression and performance acceptance.
- A large showcase cannot replace small, focused reference fixtures.

Acceptance:

- Maintain all ten reference builds with purpose, dependencies, output profile, variant(s), expected output and acceptance checklist.
- Keep each build editable and reproducible.
- Use fixtures to drive capability acceptance rather than retroactively declaring a feature complete because a sample looks plausible.

---

## 5. Ownership and integration boundaries

The following ownership rules resolve current and historical ambiguity. A repository can provide a capability or algorithm without becoming the owner of HENKEI's document model.

| System / repository             | Owns                                                                                                                                                   | HENKEI relationship                                  | Boundary                                                                                                                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HENKEI                          | ELIHK, project/session, scene graph, source/instance semantics, workspace workflow, canonical evaluation, edit/timeline integration and final delivery | Host production environment                          | Remains the sole production project and application shell.                                                                                                                        |
| ELI LAB FILTERS                 | Physical-process graph, material fields, microscope, optical/photochemical/print/reprography operators and recipe foundation                           | Future final-stage adapter integration               | Keep foundational development isolated in FILTERS until coherent and validated. Do not port partial foundations or build duplicate process operators in HENKEI during this phase. |
| SVG Composer / VECTOR / UNFIXED | Native vector authoring workflow, generators and typed preset pipeline in its own repository                                                           | Later adapt reusable engine capabilities into HENKEI | No second HENKEI project model, asset system, renderer or app shell. HENKEI integration remains deferred until its scheduled boundary.                                            |
| MV Titler                       | Japanese typography, text parsing/layout, cues, ruby/furigana and deterministic text motion reference                                                  | Selective algorithm/contract adaptation              | HENKEI owns persistent cue data and integration with its shared timeline. Do not copy its private app state.                                                                      |
| Test Hub                        | Visual composition and deterministic rendering source/reference                                                                                        | Substantially ported renderer families               | Port reusable renderer/data capability only; do not port the Test Hub UI or independent timeline/export app.                                                                      |
| AVTranslator                    | Experimental audiovisual/visual generator reference                                                                                                    | Selective future algorithm adaptation                | Do not port Python/Qt shell or make audio-reactivity a default Eikyotan requirement.                                                                                              |
| eli_lab-video_editor            | Editing workflow and selected source/realisation, timeline, typed graph and transaction ideas                                                          | Architectural reference                              | Do not copy its project schema, asset model or application shell.                                                                                                                 |
| PhotoCraft                      | Engine-first document/command architecture, render-plan and reference compositing ideas                                                                | Architectural reference                              | Do not import its Rust/egui implementation, Photoshop parity scope or unrelated pixel-painting features.                                                                          |

### 5.1 HENKEI-owned near-term work

Given the latest continuation correction, HENKEI work should prioritize its independent integration responsibilities:

1. Media/source lifecycle, metadata, missing-source recovery and relinking beyond the current image-only workflow.
2. Rational project/source time and narrative motion architecture.
3. Native typography/cue data and its integration with the shared project and timeline.
4. Editing and montage workflows over existing ELIHK scenes and sources.
5. Output delivery and acceptance infrastructure.

This is a prioritization direction, not authorization to implement all five in parallel. Each next milestone still requires inspection of current main, relevant source repositories and existing tests.

### 5.2 Explicitly deferred work

- Do not continue expanding HENKEI's physical effect catalogue or material-field engine while FILTERS owns its foundational implementation.
- Do not continue expanding HENKEI's vector/geometry authoring engine while SVG Composer owns that workflow.
- Do not integrate an unfinished FILTERS foundation into HENKEI before the external foundation is coherent and validated.
- Do not add VECTOR as a new top-level HENKEI workspace. It is specified as an internal SCENE workflow when integration is scheduled.
- Do not add a TYPE workspace by default. A future focused typography view is acceptable only if it edits the same shared text/cue and time model.
- Do not start another renderer, scene graph, asset registry, project format, timeline or application shell.

Existing code remains an integration baseline and must not be removed simply because development ownership has moved to a companion repository.

---

## 6. Cross-cutting compliance gaps

These concerns cross several chapters and should be resolved through shared contracts rather than duplicated per-workspace fixes.

### 6.1 Canonical mutation and transaction boundary

The current project session and snapshot history provide a starting point. The target architecture needs validated typed operations, atomic grouped changes, predictable undo/redo and provenance. Define the smallest extension to the existing session/history contract that satisfies real editing cases. Do not introduce a speculative command framework disconnected from current consumers.

### 6.2 Media identity and dependency health

Expand the existing asset model deliberately for external video, image sequences, audio and fonts. Define source URI/reference, durable identity, technical metadata, source timebase, relink hints, availability state, decode requirements and dependency diagnostics. Keep decoded frames, DOM/media elements, object URLs, workers and caches runtime-only.

Missing media must not destroy dependent edits. A recovered source should reconnect through stable identity without rewriting unrelated layers.

### 6.3 Project time and source time

Use explicit rational frame/time values. Distinguish project time, scene/composition local time, clip time and source-media time. Define start offsets, playback rate, duration, source in/out and frame rounding. Avoid floating-point drift and wall-clock evaluation in deterministic rendering.

### 6.4 Coordinate-space and bounds ownership

Keep one authoritative production bounds/transform path. The existing provider/geometry infrastructure must be reconciled with js/scene/transform/resolve-layer-bounds.js before adoption. Preserve source bounds, stable transform frame, visible painted bounds and effect-expanded bounds as separate outputs. Unknown bounds must be marked incomplete rather than guessed.

Effects and materials must declare object-local, group-local, composition-local, source-local or output/frame-local ownership. Responsive transforms must not silently alter the intended material scale.

### 6.5 Text as structured content

Persist original text/cues and semantic layout. Treat fonts, glyph metrics, ruby/furigana, vertical writing and rendered glyph surfaces as distinct concerns. Rendering or caching glyphs must not replace editable text as the source of truth.

### 6.6 Rendering and caching

Keep the existing canonical still path as the integration baseline. Introduce a backend-neutral render plan only when a concrete need is demonstrated by the new time/media/process requirements. The plan must lower the existing ELIHK hierarchy rather than create a parallel document tree.

Cache identity must include all semantic inputs: project/source revision, definition and renderer versions, effective parameters, profile overrides, material/process graph, seed, coordinate space, frame/time, dimensions and quality/backend where applicable. Cache resources remain runtime-only.

### 6.7 Capability and compatibility diagnostics

Every imported definition, media source, font, material operation, renderer and output profile needs an explicit supported/unsupported/incompatible/missing result. New adapters must never silently discard unknown operations or reinterpret incompatible parameters as valid equivalents.

---

## 7. Requirements-to-code traceability register

This table identifies the current integration points to inspect before implementation. It is a navigation aid; the ten-chapter register above defines compliance.

| Requirement family                       | Existing integration points                                                                                                                                                                                                                                                     | Current evidence / limitation                                                                                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ELIHK persistence and migration          | js/core/project/; schemas/project.schema.json; tests/project-schema-v2.test.js; tests/project.test.js                                                                                                                                                                           | v2 envelope/schema, v1 migration, validation and native round-trip exist.                                                                                         |
| Project session and history              | js/app/project/create-project-session.js; js/core/history/; tests/project-session.test.js; tests/history.test.js                                                                                                                                                                | Shared commit/replace and snapshot history exist; typed transaction/provenance system remains incomplete.                                                         |
| Asset identity and integrity             | js/core/assets/; js/scene/ui/handle-import-image.js; tests/project-asset-integrity.test.js; tests/project-asset-inspection.test.js; tests/asset-browser-catalog.test.js                                                                                                         | Strong image/vector integrity and recovery baseline; not complete external media lifecycle.                                                                       |
| Media infrastructure                     | js/core/media/; js/core/time/; js/core/project/inspect-project-media-assets.js; tests/project-media-inspection.test.js                                                                                                                                                          | Registry/time/inspection primitives exist; verify actual consumers before extending.                                                                              |
| Editable definitions                     | js/scene/model/resolve-editable-definition.js; js/scene/model/create-*-smart-object.js; tests/editable-definition-resolution.test.js; tests/scene-smart-object.test.js; tests/composition-smart-object.test.js                                                                  | Three supported linked source families; general linked Smart Scene still missing.                                                                                 |
| Nested groups and transforms             | js/scene/model/layer-tree.js; js/scene/transform/; js/scene/render/render-layer.js; tests/layer-tree-operations.test.js; tests/nested-transform-interaction.test.js                                                                                                             | Recursive model, manipulation and first group-compositing slice exist.                                                                                            |
| Bounds and geometry                      | js/scene/transform/resolve-layer-bounds.js; js/scene/geometry/; tests/geometry-providers.test.js; tests/layer-bounds.test.js                                                                                                                                                    | One production resolver exists; keep optional provider infrastructure reconciled and do not add a competing authority.                                            |
| Canonical frame evaluation and transport | js/core/timeline/evaluate-project-frame.js; js/core/timeline/create-timeline-transport.js; js/app/bind-motion-workspace.js; js/scene/render/render-project-frame.js; tests/project-frame-evaluation.test.js; tests/timeline-transport.test.js; tests/project-work-range.test.js | Explicit project frame context, work-range transport and canonical canvas refresh exist; keyframes, clips and source-time mapping remain incomplete.              |
| Application Preferences                  | js/app/preferences/create-preferences-store.js; js/app/bind-preferences.js; js/app/bind-theme.js; tests/preferences.test.js; tests/browser/asset_browser_smoke.py                                                                                                               | Versioned application-local preferences remain separate from ELIHK; theme, startup workspace, new-project defaults and replacement confirmation are configurable. |
| Test Hub renderer families               | js/scene/render/; js/render/composition/; js/render/presets/; tests/test-hub-*.test.js; tests/paths-crossing-station-sample.test.js                                                                                                                                             | Scene/Logo/Title/Text/Countdown renderer coverage exists; source UI and media encoders are not ported.                                                            |
| Material/effect descriptors              | js/render/effects/; js/material/; tests/render-foundation-contracts.test.js; tests/material-effect-workspace.test.js                                                                                                                                                            | Test Hub effects and scene-plate editor exist; typed physical-process graph and microscope do not.                                                                |
| Output profiles and still export         | js/output/; tests/output-profile.test.js; tests/svg-frame-export.test.js; tests/png-frame-export.test.js                                                                                                                                                                        | Profiles and SVG/PNG still exporters exist; image sequence/video/audio delivery does not.                                                                         |
| Responsive composition                   | js/core/project/aspect-ratios.js; scene/render and preset modules; multi-ratio Test Hub tests                                                                                                                                                                                   | Basic dimension support and fixtures exist; no general relationship-aware layout engine.                                                                          |
| Browser acceptance                       | tests/browser/asset_browser_smoke.py; .github/workflows/ci.yml                                                                                                                                                                                                                  | Chromium smoke covers selected object-library/asset/source flows; it is not full visual/pixel acceptance.                                                         |

### 7.1 Test interpretation rules

- A unit test for a pure helper does not prove the UI workflow is integrated.
- A schema validation test does not prove source resolution or rendering.
- A command-trace/hash baseline does not prove pixel equality.
- A browser smoke test does not automatically prove visual fidelity, accessibility or full responsive behaviour.
- A successful CI run proves only the checks actually executed by that workflow.
- A project sample is an acceptance fixture only for the capabilities it deliberately exercises.

---

## 8. Production acceptance suite

Chapter 10's ten reference builds should become a managed suite of small, inspectable ELIHK projects. Paths Crossing / Station remains a technical regression fixture; it does not replace these projects.

| ID    | Reference build                               | Primary acceptance responsibility                                                      | Current status                                                     |
| ----- | --------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| RB-01 | Technical Archive — Character Plate           | Frame, subject/source placement, annotation, calibration and material ownership        | Not yet a complete acceptance project                              |
| RB-02 | Technical Archive — Persistent Frame Sequence | Source-linked reuse, sequence continuity and instance overrides                        | Not yet a complete acceptance project                              |
| RB-03 | Printed Memory — Single Page                  | Paper, border, illustration, editable Japanese typography and print treatment          | Not yet a complete acceptance project                              |
| RB-04 | Printed Memory — Sequential Pages             | Page-to-page continuity, montage and persistent editorial elements                     | Not yet a complete acceptance project                              |
| RB-05 | Subtitle-led Narrative                        | Cue content, Japanese typography, reading rhythm, holds and restrained motion          | Not yet a complete acceptance project                              |
| RB-06 | Subtitle Bridge Montage                       | Cue continuity and subtitle timing across cuts                                         | Not yet a complete acceptance project                              |
| RB-07 | Multi-format Composition                      | 4:3, 16:9, 9:16 and square adaptation with editable overrides                          | Not yet a complete acceptance project                              |
| RB-08 | Material Comparison Sheet                     | Deterministic physical-process recipes and intermediate-field inspection               | External FILTERS foundation required                               |
| RB-09 | Editable Scene Preset                         | Linked definition, OPEN ORIGINAL, local overrides and return-to-instance               | Partial building blocks exist; full Smart Scene acceptance missing |
| RB-10 | Final Delivery Package                        | Reproducible project handoff, profiles, stills, sequence/video and dependency recovery | Not yet a complete acceptance project                              |

Each project should include:

- purpose and visual intent;
- starting sources and dependency manifest;
- output profile and target frame/time range;
- source definitions and linked instances where relevant;
- at least one deliberate variant;
- known manual workarounds for unsupported features;
- expected structural, visual and delivery checks;
- a saved ELIHK project and deterministic reference outputs.

Acceptance projects should be introduced incrementally as their required systems become available. Do not create misleading mock examples that imply missing features work.

---

## 9. Recommended execution sequence

This sequence resolves the conflict between the older milestone wording and the latest companion-repository ownership correction. It is a priority order, not a demand to run multiple parallel implementation tracks.

### Phase A — Stabilize the audit and architecture baseline

1. Keep this audit linked from README and the continuation protocol.
2. Correct stale roadmap wording that presents C1.5 effect/geometry expansion as the current next implementation task.
3. Preserve the existing C1.5 implementation and tests as a partial integration baseline.
4. Reconcile source-of-truth documents so the latest implementation ownership correction is not contradicted by older milestone checklists.
5. Maintain the current main branch and mandatory inspection/test/handoff protocol.

### Phase B — Media and source lifecycle

1. Inspect actual current asset, media-registry and project-inspection consumers.
2. Define external media source records for footage, image sequences, audio and fonts without creating a second asset database.
3. Establish metadata, source identity, relinking and missing-source diagnostics.
4. Define source timebase and frame mapping using rational-time primitives.
5. Add one integrated import/relink/reopen/render acceptance flow before expanding media types further.

### Phase C — Temporal and motion model

1. Reinspect current project timeline, frame evaluation and rational-time contracts.
2. Define project, clip, scene and source time ownership.
3. Implement an interactive playhead/transport and editable work range against the existing project.
4. Add keyframe/interpolation/easing data and deterministic evaluation.
5. Add nested composition time only after a real source/instance workflow demonstrates its requirements.
6. Prove stillness, holds and narrative timing in a small Eikyotan acceptance project.

### Phase D — Typography and cues

1. Inspect MV Titler source algorithms and fixtures directly before porting.
2. Map text/cue requirements to the existing HENKEI project, layer and timebase model.
3. Establish editable text/cue data, font references, layout metrics and renderer contracts.
4. Implement Japanese line breaking, ruby/furigana and true vertical layout.
5. Add subtitle choreography, responsive layout and cue import/export.
6. Verify shared preview/output evaluation.

### Phase E — Montage and editing

1. Define sequence/shot/clip relationships using the existing scene, source and timeline models.
2. Add trim, split, reorder, holds, direct cuts and persistent overlays.
3. Add editable transition relationships between shot/scene instances.
4. Connect audio as ordinary timeline media for playback/scrubbing/synchronization; do not add default audio-reactive visuals.
5. Validate subtitle continuity and multi-shot production recipes.

### Phase F — Output and final companion integration

1. Finish render-plan lowering only where needed by actual new source/time/material responsibilities.
2. Establish visual regression fixtures and preview/SVG/PNG pixel comparison.
3. Implement PNG sequences.
4. Implement capability-checked video encoding, audio mux, queue/cancel/recovery and final package/dependency checks.
5. Only after ELI LAB FILTERS foundation is coherent and validated, integrate its compatible process contracts through a versioned adapter.
6. Integrate reusable SVG Composer capabilities at the scheduled VECTOR boundary, using ELIHK, existing selection/history and the canonical renderer.

### Phase G — Production acceptance and performance

1. Complete RB-01 through RB-10 as real projects.
2. Add visual/pixel regressions, browser workflow coverage and project round-trip tests.
3. Profile media decode, frame evaluation, nested composition, material intermediates and export memory.
4. Validate recovery from missing assets, unavailable fonts, unsupported operators and interrupted delivery.
5. Update the compliance register with evidence, not optimistic estimates.

---

## 10. Document reconciliation and change control

The following documents remain the detailed specifications or implementation records. This audit summarizes compliance; it does not replace them.

| Document                                                                                            | Authority                                                                                       |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| docs/CONTINUATION.md                                                                                | Mandatory start-of-session inspection, main-branch rule, acceptance gates and handoff procedure |
| docs/ROADMAP.md                                                                                     | Milestone records, completed work and implementation sequencing                                 |
| docs/ARCHITECTURE.md                                                                                | Core dependency direction, project model, rendering invariants and product principles           |
| docs/PROJECT_FORMAT.md                                                                              | ELIHK serialization, migration and persistence contract                                         |
| docs/WORKSPACES.md                                                                                  | Workspace ownership and shared-state boundaries                                                 |
| docs/NATIVE_OBJECT_COMPOSITION_MODEL.md                                                             | Native source/definition/instance/group and composition implementation contract                 |
| docs/EIKYOTAN_PRODUCTION_SYSTEM_RESEARCH.md                                                         | Product research, evidence and domain vocabulary                                                |
| docs/MATERIAL_PROCESS_GRAPH.md                                                                      | Physical-process graph target and FILTERS boundary                                              |
| docs/HYBRID_MATERIAL_GRAPH.md                                                                       | Vector/raster/hybrid process representation architecture                                        |
| docs/MASTER_LAYER_AND_VARIATION_MODEL.md                                                            | Master Layer and linked Smart Scene target                                                      |
| docs/RENDER_ENGINE_PORT_PLAN.md                                                                     | Test Hub source-to-native extraction history                                                    |
| docs/TEST_HUB_COVERAGE_MATRIX.md                                                                    | Test Hub source coverage and omissions                                                          |
| docs/OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md                                                          | Geometry, editability and source-port findings                                                  |
| docs/eli_lab comprehensive guide/HENKEI_ELI_LAB_Visual_Language_Chapter_01.md through Chapter_10.md | Binding visual-language and production requirements                                             |

### 10.1 Required corrections to older status language

When updating the roadmap and continuation protocol:

- C1.1–C1.4 remain complete.
- C1.5 remains partially implemented at its first integrated group-compositing/mask/effect-boundary slice.
- The remaining C1.5 effect/geometry implementation must not be scheduled inside HENKEI during the current FILTERS/VECTOR companion-foundation phase unless the user explicitly changes that boundary.
- Do not mark C1.5 complete. Preserve its remaining technical findings as known integration debt.
- HENKEI's next implementation milestone should be explicitly selected after inspecting current main and the exact media/time/motion/typography implementation state. The latest continuation note suggests media/source lifecycle or motion/time as appropriate independent areas; it does not establish that both should begin simultaneously.
- H1–H6 historical plans remain useful source-port records, but their older generic effect/geometry tasks do not override the newer companion ownership decision.

### 10.2 Updating this audit

Revise this document when:

- a chapter requirement becomes implemented or is explicitly descoped;
- module ownership moves between HENKEI and a companion repository;
- a persistent project contract or renderer boundary changes;
- an acceptance project demonstrates a complete workflow;
- tests or browser/visual evidence materially change the compliance result.

For every status improvement, record the evidence: exact modules, persistent contract, tests, browser workflow and limitations. Never upgrade a status based solely on a registry entry, draft panel or passing unit test.

---

## 11. Audit conclusion

HENKEI should continue as one integrated Eikyotan production workstation with ELIHK as its canonical project format. The current source/instance, nested composition and deterministic still-render foundations are worth preserving.

The next stage is not to keep adding isolated effects, geometry algorithms or copied source-app interfaces. It is to complete the independent production systems that make the existing composition core useful across an entire work: recoverable media, explicit time, narrative motion, Japanese typography, montage/editing and final delivery.

The companion repositories should deepen specialized capabilities without dividing the production document. FILTERS and SVG Composer remain capability laboratories with explicit integration gates. HENKEI remains the place where the final creative structure, timeline, provenance and output are assembled.

**The governing measure of progress is an editable, recoverable, deterministic Eikyotan production from source material to final delivery—not the number of features ported.**

## 12. Implementation update — T0 temporal transport and Preferences (2026-12-27)

The first temporal implementation slice is now present in HENKEI:

- createTimelineTransport owns bounded integer-frame transport logic and a half-open work range.
- MOTION exposes frame stepping, numeric frame entry, scrubbing, play/pause and work-range controls.
- Each displayed frame uses the existing renderProjectFrame entry point. No second project/session or renderer was introduced.
- timeline.workRange is persisted and validated in ELIHK v2. Migration supplies the full range for older documents that do not have the field.
- Playhead position and active playback state remain transient; current frame is not silently serialized as project creative data.
- Preferences are kept separately in local browser storage and currently cover theme, startup workspace, new-project dimensions/FPS/duration and replacement confirmation.

This advances Chapter 05 but does not satisfy the complete requirement. Keyframes, interpolation/easing, object-property animation, nested time domains, source-time mapping, subtitles and multitrack edits remain open. Media/source lifecycle is the next candidate after this temporal foundation.

Verification update (2026-12-27): GitHub Actions run #1035 on e2d22f2b2a14c5ad7edbd8c7be477b0ba9ef5794 passed 355/355 Node tests, JavaScript syntax validation and Chromium browser smoke. The browser test now exercises Preferences storage/reset and MOTION frame/work-range controls. Startup-workspace reload and full browser-level ELIHK work-range save/reopen remain open.
