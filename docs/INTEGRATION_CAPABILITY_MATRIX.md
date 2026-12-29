# I0 — Cross-Project Capability and Dependency Audit

**Status:** I0/I1 and I2.1–I2.3 are complete and browser-verified; I2.4 clip paths/masks is next.  
**Destination:** HENKEI / ELIHK  
**Audit date:** 2026-12-29  
**Scope:** current `main` source, project models, adapter surfaces, tests and latest push CI for HENKEI, SVG Composer and Video Editor.

## 1. Audited repository snapshots

| Repository | Audited `main` commit | Relevant implementation | Verification at audited commit |
|---|---|---|---|
| [HENKEI](https://github.com/ilyaminineli/eli_lab-henkei) | `c554e10e916b8092a643e2a5fba281093b3b2cb9` | ELIHK v2/session/history; I1.4 transaction coordinator; I2.1 source-linked vector definitions and inspector editing; I2.2 recursive group renderer v2; I2.3 namespaced local gradient definitions/references in renderer v3 | [CI #1256](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52426213787): 496/496 unit tests, syntax checks and all browser acceptance jobs passed on implementation commit `d07289e5fd4c80f8e85278eec9a7020aeb6be307`; later changes are documentation |
| [Video Editor](https://github.com/ilyaminineli/eli_lab-video_editor) | `a106f285cdda96ff340c07bc74cad6d827fd76eb` | `js/core.js`, automation/motion/time-remap evaluators, graph, realisations, browser viewer | [CI #403](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52417824516): passed |
| [SVG Composer](https://github.com/ilyaminineli/eli_lab-svg-composer) | `f6809f09fae5a09add682a7265059a28b8a84a12` | `js/engine.js`, `js/object-model.js`, `js/app.js`, adapter contract 1.2.0, subtree regeneration preflight/dispatch, compatibility report and portable fixtures | [CI #148](https://github.com/ilyaminineli/eli_lab-svg-composer/actions/runs/52418317383): passed |

The SVG Composer repository HEAD was inspected at `f6809f09fae5a09add682a7265059a28b8a84a12`; its capability manifest intentionally pins adapter implementation revision `ec622c5ef87c09a5499f3b0e4b47e633e83244ad`. HENKEI interchange fixtures use the manifest-declared adapter revision, while this table records repository HEAD. Recheck branch heads before every subsequent integration slice.

## 2. HENKEI destination baseline

HENKEI already owns the following capabilities. They are integration targets/contracts, not features to copy from the companions.

| Capability | Current HENKEI contract | Implication |
|---|---|---|
| Project persistence | ELIHK schema v2; migration and validation in `js/core/project/` | All imported capabilities must lower into ELIHK or explicit versioned extension data |
| Scene hierarchy | Recursive group layers, stable IDs, parent transforms, ordering, group compositing, clip/mask and bounded group effects; `js/scene/model/layer-tree.js`, `js/core/project/validate-project.js` | Do not import a second layer tree; vector objects need a native leaf/definition contract within this hierarchy |
| Smart objects / presets | Existing editable-definition and vector-preset references; group master-layer variation descriptor is recognized by validation | SVG scene recipes should be translated into native definitions/instances and the existing Master Layer direction |
| Media lifecycle | Stable assets/source IDs, relinking, image-sequence manifests, rational source timebases and media clip mapping | Video Editor's source and timeline records are not a replacement for HENKEI M1 |
| Animation | `timeline.animationTracks`; stable scene/layer/property target; integer project frames; x/y/width/height/rotation/opacity; linear, hold and easing modes | Video Editor automation needs a mapping layer, not a second timeline |
| Frame evaluation | `evaluateProjectFrame` → animation patches → `renderProjectFrame` → `renderScene` | All integrated behavior must feed this canonical path |
| History / commands | HENKEI session and history APIs | Adapters must submit validated HENKEI commands; no direct ELIHK mutation |
| Output | Existing OUTPUT frame/sequence/video delivery | Companion export is interchange or reference, not HENKEI's final renderer |

**Known gap:** I2.1–I2.3 provide source-linked native vector definitions and instances for a transparent full-artboard layer with allowlisted primitives, recursive groups, validated node-level transforms, linear/radial gradients and local fill/stroke references. Original source trees and recursive identity ledgers are retained in ELIHK. Gradient IDs are namespaced per instance. This is not yet a complete SVG implementation: clip paths, masks, patterns, markers, symbols/use, text, filters, external resources, multiple source layers, non-identity layer transforms and procedural scene grammar remain open I2 work. SVG Composer's editable geometry is a genuine I2 contribution, not a replacement for HENKEI's existing group hierarchy.

## 3. SVG Composer capability matrix

Source modules: `js/engine.js`, `js/object-model.js`, `js/app.js`; tests: `tests/engine.test.js`, `tests/object-model.test.js`; boundary: `docs/ADAPTER-CONTRACT.md`.

| Capability | Evidence in source | Classification | HENKEI destination / decision |
|---|---|---|---|
| Procedural vector generators | Five seeded generators: Geometry Field, Orbital System, Modular Grid, Organic Contours, Type Specimen | **ADAPT — high priority** | I2 / SCENE VECTOR. Port generator algorithms and parameter contracts as pure modules. Return native editable definitions/objects; replace Composer's random/time-based identity generation with HENKEI IDs. Geometry is seed-driven, but generated entity IDs are not deterministic. |
| Semantic scene builder | Five scene families; semantic slots, role dependencies, gap/anchor/contain/frame constraints, seeded rerolls, locked slots and editable extras | **ADAPT — high priority** | I2 / existing C1.6 Master Layer and Smart Scene direction. Reuse grammar and constraint behavior, but translate recipe/slot state into ELIHK definitions, instances, commands and provenance. Do not add a second scene recipe store. |
| SVG object/path geometry | Affine matrices, nested transform resolution, path parser for M/L/H/V/C/S/Q/T/A/Z, anchor/Bézier/arc handles, path bounds, stroke expansion and text estimates | **ADAPT — high priority** | I2 / native vector-definition model. Reuse tested geometry algorithms after separating them from the global `SVGComposerEngine` object. Preserve local geometry and parent transforms. Text bounds are estimates, not exact glyph metrics; stroke bounds are conservative. |
| Recursive SVG object tree | Nested SVG nodes with stable node IDs; groups, defs, gradients, patterns, markers, clipPath, mask, symbol/use and reference indexing/rename/guarded deletion | **ADAPT — staged** | I2. Define a versioned native ELIHK vector object contract and reference resolver. HENKEI's current group clip/mask shapes are narrower than full SVG semantics; unsupported nodes/references must be explicit, not flattened or silently dropped. |
| Object manipulation | Node/layer selection, multi-select, transform handles, grouping, ungrouping, reorder, duplicate, delete, lock/visibility, alignment/distribution and keyboard commands | **REFERENCE / selective adoption** | Reuse algorithms only for missing HENKEI interactions. HENKEI already has nested layer operations and parent-aware transforms; compare actual SCENE command coverage before porting. Keep Composer DOM handlers and app UI out of HENKEI. |
| Generator and document templates | Reusable `.elitemplate`-style composition template behavior within Composer's own project format | **INTERCHANGE / ADAPT** | I2. Translate a template into a native HENKEI definition/instance or Smart Scene. Never persist the Composer project as a parallel HENKEI document. |
| SVG import sanitation | Allowlisted SVG vocabulary; rejects event handlers, scripts and external references; import converts supported SVG elements into editable Composer nodes | **REFERENCE / INTERCHANGE** | Compare with HENKEI's existing SVG asset sanitizer and import pipeline. Share security test cases and explicit supported-element policy; do not bypass HENKEI asset import. |
| SVG/PNG export | Clean artboard snapshot; editor overlays removed; browser-backed PNG rasterization | **KEEP STANDALONE / INTERCHANGE** | SVG may be an explicit import/export boundary. HENKEI preview and delivery must still use the canonical HENKEI renderer and OUTPUT. |
| Optical/print preset pipeline | Seven versioned stages (halation, softness, grain, displacement, registration, contour, contrast) evaluated as SVG filter primitives | **KEEP IN COMPOSER; DEFER HENKEI PORT** | Overlaps the dedicated FILTERS process foundation and HENKEI effect boundaries. Do not port these operators during I0–I4 or create a parallel HENKEI effect registry. Preserve stage descriptors as explicit unsupported extensions where needed. |
| Standalone application/project model | Global classic-script engine, `.elisc` schema v1, localStorage recovery, independent history and app shell | **KEEP STANDALONE** | No application-shell merge, no Composer store in ELIHK. |
| Adapter facade | Contract 1.1.0; detached project/layer snapshots, validation, capability list, selection and dispatch for undo/redo/nudge/duplicate/delete/group/ungroup | **EXTEND IN I1/I2** | Contract 1.2.0 now provides stable portable feature manifests, regeneration preflight/dispatch, compatibility reporting and fixture envelopes; HENKEI adds a session transaction handshake and native VECTOR consumer. Change subscriptions and full consumer parity remain open. Do not call the overall cross-project adapter complete. |

### SVG test and risk assessment

- SVG Composer C0.23 contract 1.2.0 is verified by [CI #148](https://github.com/ilyaminineli/eli_lab-svg-composer/actions/runs/52418317383): 82 unit tests, syntax checks and browser acceptance passed.
- The C0.23 fixture set pins source revision `ec622c5ef87c09a5499f3b0e4b47e633e83244ad`; HENKEI's I2 fixtures use this pinned contract revision.
- The adapter contract and fixtures are a source boundary, not proof that every SVG feature is natively supported in HENKEI. Native support is gated by the I2 capability slices below.

## 4. Video Editor capability matrix

Source modules: `js/core.js` (2,545-line IIFE core), `docs/automation-model.md`, `docs/project-data-model.md`, `tests/core.test.mjs`, `tests/runtime.test.mjs`, `tests/browser.acceptance.mjs`.

| Capability | Evidence in source | Classification | HENKEI destination / decision |
|---|---|---|---|
| Automation target registry | Versioned registry; six clip visual targets (x/y/scaleX/scaleY/rotation/opacity), numeric ranges, clip ownership, project/clip time domains | **ADAPT — after H2 contract stabilizes** | I3 / MOTION. Map clip visual properties to native layer animation targets; scale may need conversion to width/height relative to base geometry. Do not copy the registry as a second HENKEI animation model. |
| Automation evaluation | Stable integer ticks, hold/linear interpolation, endpoint clamping and lane validation | **ADAPT — selective** | I3. HENKEI already has frame-based keyframes and more easing modes. Translate target/value/time-domain semantics; preserve unsupported curve metadata explicitly. |
| Motion paths | Clip-owned/project-or-clip-time paths, cubic Bézier anchors with incoming/outgoing control offsets, validation and evaluation | **ADAPT — high value** | I3 / MOTION. HENKEI has no equivalent path track yet. Add a typed ELIHK motion-path descriptor/evaluator and lower its evaluated x/y into the existing canonical frame pipeline. |
| Source time remapping | Piecewise local-to-source tick mapping with hold/linear segments; reverse and variable-rate behavior; point identities | **ADAPT — high value** | I3 / EDIT media clips. HENKEI already maps clip frames to rational source units and supports clip playback-rate/reverse semantics; the missing contribution is editable piecewise remap curves. Extend the existing mapper rather than add another clip timeline. |
| Exact timebase concepts | `TICKS_PER_SECOND = 141120000`; frame durations derived from rational frame rates; source time remap uses integer ticks | **ADAPT THE MAPPING, NOT THE CONSTANT BLINDLY** | I1/I3. HENKEI already uses rational source timebases/BigInt arithmetic in media mapping, while its animation timeline is integer project frames. Specify exact rational frame↔tick↔source conversion; avoid floating-point seconds and test non-integer frame rates. |
| Typed spatial graph | Spatial node/edge editor; typed ports, cycle/duplicate/occupancy checks; currently source, color-adjust and output node types, with clip-local color adjustment as the executable operation | **REFERENCE / DEFER** | Potential future EDIT/MATERIAL workflow reference only. It is not a mature general-purpose graph runtime. HENKEI already owns effect registries/stacks; do not import a second graph evaluator or assume broad color-management semantics. |
| Realisations / A-B candidates | Independent composition snapshots with shared source assets; identity remapping for tracks, clips, graph nodes, automation and motion/time-remap points | **ADAPT LATER — high strategic value** | I4. HENKEI does not yet have the same independent realisation/diff/adoption workflow. First define HENKEI's own composition-branching semantics; then adapt selective compare/adopt behavior without duplicating assets or project persistence. |
| Auto Montage / Auto Color | Seeded plans that produce editable source-linked clips or clip-local graph nodes with provenance | **KEEP STANDALONE; EVALUATE IN I4** | Useful workflow references, not mandatory ports. Adopt only when a concrete HENKEI/Eikyotan editorial workflow needs them. Do not port Auto Color into the FILTERS-owned process foundation. |
| Timeline and viewer interactions | Responsive panel strip, clip move/trim/reorder, placement at playhead, direct clip transform, snapping and undoable commands | **REFERENCE ONLY** | HENKEI M1.1–M1.12 already owns source lifecycle, timeline editing/playback and OUTPUT. Port only a demonstrably missing interaction, not the Video Editor timeline or viewer shell. |
| Audio and analysis | Audio track playback and optional future local beat/onset/phrase analysis; full mixer and analysis remain later roadmap work | **DEFER** | Keep on the Video Editor's M5+ roadmap. HENKEI can evaluate a later audio bridge when its own audio clock/routing goals are scheduled. |
| Standalone project/core | `ELIEditorCore` global IIFE, schema v2, own IndexedDB/localStorage persistence, provenance and undo/redo | **KEEP STANDALONE** | No project schema or app-shell merge. The 2,545-line core should not be copied wholesale into HENKEI's ES-module architecture. Extract narrow pure functions only after contract tests exist. |

### Video Editor test and risk assessment

- `npm test`: 64/64 model/runtime tests passed on the audited commit.
- `npm run check`: passed in the same CI run.
- Chromium browser acceptance: 1/1 passed, but it is specifically the M2.5 still/video transform, responsive/touch and JSON round-trip suite.
- The latest M3 direct motion-path anchor and Bézier-handle interactions are documented in the continuation guide, but the browser suite does not yet exercise those interactions. Treat their UI behavior as not yet independently browser-accepted.
- No HENKEI dependency is present or desired.

## 5. Cross-project ownership and dependency decisions

| Capability family | Owner | Integration rule |
|---|---|---|
| ELIHK, asset/source lifecycle, native scene graph, command/history, canonical renderer, OUTPUT | HENKEI | Single source of truth; no companion replacement |
| Editable SVG geometry, vector generators, semantic vector construction | SVG Composer | Develop and test here; translate selected outputs into HENKEI-native definitions/instances under I2 |
| Temporal automation, motion paths, source-time remapping, editorial experiments | Video Editor | Develop and test here; adapt semantics into ELIHK under I3/I4 |
| Physical media processes, material fields and print/optical process operators | ELI LAB FILTERS | Remains isolated; no integration in I0–I4; schedule its own final-stage adapter only after standalone validation |

## 6. Integration readiness and blockers

1. **SVG Composer adapter is a foundation, not a complete production adapter.** Contract 1.2.0 provides stable feature IDs, capability manifests, regeneration inspection/dispatch, compatibility reporting and portable fixtures. HENKEI I1.4 adds a session-scoped atomic transaction boundary; source-side change subscriptions and full consumer parity remain future work.
2. **SVG definitions/references are the next I2 dependency.** I2.1 and I2.2 establish native source-linked primitives, recursive groups and node-level transforms. I2.3 must define safe local gradient/reference semantics with per-instance ID namespacing; clip paths, masks, symbols/use and filters remain later gates.
3. **HENKEI I2.3 CI is green.** [CI #1256](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52426213787) passed 496/496 tests, syntax checks, asset browser smoke, SVG bridge browser acceptance and both OUTPUT browser acceptance jobs. Chromium verified gradient definition namespacing and reference rewriting across two instances. SVG Composer C0.23 CI #148 and I1.4 CI #1200 are also green.
4. **Video temporal contracts are more mature at the model layer than at the browser-acceptance layer.** Its M3 direct path-handle authoring still needs dedicated Chromium coverage.
5. **Rational time conversion is a cross-repository contract, not a convenience utility.** Specify it and test it before importing motion/time-remap data.
6. **No root LICENSE/COPYING file was found in any of the three audited repositories.** Before copying code or bundled resources, record authorship/provenance and confirm the intended reuse terms; separately audit fonts, sample artwork and third-party assets.
7. **No dependency on either companion runtime should enter HENKEI.** HENKEI remains browser-native ES modules; source editors remain independently runnable classic-script applications. The I2.1 importer consumes the pinned interchange fixture contract only.

## 7. I0 disposition

**I0 is complete as an architecture and source audit.** The matrix identifies the source modules, HENKEI destinations, reuse strategy, existing overlap, test evidence and blockers. It does not claim the companion applications are ready to merge or that every feature is ready to port.

I0 and I1.1–I1.4 are complete. I2.1–I2.3 are closed and browser-verified: native source-linked vector definitions, recursive groups/transforms, namespaced local linear/radial gradients, source identity maps, original-source editing, ELIHK save/reopen and undo/redo all pass in CI #1256.

**Next order:**
1. **I2.4 — clip paths:** inspect source child-node identity and add native clipPath definitions plus local clip-path references without flattening.
2. **I2.5 — masks:** define alpha/luminance semantics and reference behavior explicitly before implementation.
3. **I2.6 — patterns, markers and symbols/use:** separate semantic mappings and per-instance reference handling.
4. **I2.7 — native path editing and source/instance parity:** expose path anchors/handles and safe per-instance overrides without forking the source model.
5. Continue I3 Video temporal bridge independently after its adapter fixtures are pinned.

Do not import UI shells or copy either standalone project model.
