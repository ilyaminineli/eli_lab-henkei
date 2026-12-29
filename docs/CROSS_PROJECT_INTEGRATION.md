# HENKEI — Cross-Project Integration Roadmap

**Destination:** HENKEI / ELIHK  
**Source projects:** [SVG Composer](https://github.com/ilyaminineli/eli_lab-svg-composer) and [Video Editor](https://github.com/ilyaminineli/eli_lab-video_editor)  
**Policy:** selective capability integration; no repository or application-shell merge.  
**Status:** I0 and I1.1–I1.4 complete; I2 (SVG Composer → HENKEI VECTOR bridge) is in progress. See [I0 Capability Matrix](INTEGRATION_CAPABILITY_MATRIX.md). This plan is additive to HENKEI's native H2 Motion work and does not freeze either source project.

## 1. Product ownership

HENKEI is the destination workstation and owns the canonical project, scene graph, timeline, command/history system, render evaluation and OUTPUT delivery. The companion repositories remain independent creative tools and are the primary development homes for their respective specialist workflows.

| Area                                                                                                                                | Primary development home | HENKEI destination                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| Editable vector construction, paths, SVG hierarchy, procedural vector generators and vector presets                                 | SVG Composer             | SCENE / internal VECTOR workflow, represented as native editable definitions and instances                     |
| Timeline, multitrack editorial interaction, realisations, typed graph workflows, automation, motion paths and source-time remapping | Video Editor             | EDIT / MOTION, translated into ELIHK's canonical timeline and evaluation model                                 |
| Media/source lifecycle, shared project persistence, canonical scene graph, frame renderer and delivery                              | HENKEI                   | HENKEI only                                                                                                    |
| Physical material processes, field operators and print/optical process foundation                                                   | ELI LAB FILTERS          | FILTERS remains isolated; HENKEI adapter is a final-stage task after that foundation is coherent and validated |

The source repositories may keep their own project formats, UI state, local persistence and application shells. Those are legitimate standalone-product concerns, not things to transplant into HENKEI.

## 2. Non-negotiable integration rules

1. **No Git merge of the applications.** Reuse algorithms, model concepts, interaction patterns and tested modules selectively. Keep each repository independently runnable.
2. **ELIHK is the only persistent source of truth inside HENKEI.** An adapter may translate/import/export; it must not establish a second long-lived HENKEI document store.
3. **HENKEI owns rendering and delivery.** Imported/translated content must use the canonical HENKEI render-plan/frame-renderer/OUTPUT path. No parallel renderer in HENKEI.
4. **Preserve editability and identity.** Keep source assets, definitions, instances, nested relationships, IDs, provenance and unsupported extension data. Never silently flatten vector content or bake editable automation.
5. **All mutations use HENKEI commands and history.** No direct writes into ELIHK state from companion UI or adapters.
6. **Time domains remain explicit.** HENKEI's frame-oriented project timeline and Video Editor's rational tick domains must be mapped with exact rational conversion; never round source time through floating-point seconds.
7. **Version and capability negotiation precede conversion.** Unsupported features must be reported as preserved extensions, skipped with explicit loss warnings, or rejected—not silently approximated.
8. **Respect licenses and runtime constraints.** Port only audited code/assets; HENKEI remains local-first browser-native HTML/CSS/JS without requiring Node/npm at runtime.
9. **FILTERS is excluded from early integration.** Do not port its process engine, fields, operators or presets during I0–I4. Its HENKEI adapter is a separate final-stage gate after standalone validation.
10. **Companion development continues.** HENKEI integration must consume stable contracts and release snapshots; it must not dictate or stall each source repository's main product roadmap.

## 3. Integration milestones

### I0 — Capability and dependency audit

**Status: complete — source and test audit committed in [INTEGRATION_CAPABILITY_MATRIX.md](INTEGRATION_CAPABILITY_MATRIX.md)**

- [x] Inspect current main source, tests and runtime behavior in both companion repositories.
- [x] Inventory reusable capabilities by module, dependency, license status, maturity, test coverage and current limitations.
- [x] Map each capability to HENKEI ownership and an existing ELIHK/session/render/history contract.
- [x] Classify each item: adopt as-is, adapt, reimplement from tested behavior, interchange only, defer, or reject.
- [x] Record exact source commit SHAs and the test commands/results used for the audit.
- [x] Identify overlap with HENKEI's M1.1–M1.12 and H2 work so completed functionality is not rebuilt.

**Exit achieved:** the capability matrix records source modules, ownership, reuse decisions, exact commits, CI evidence, limitations and open blockers. No source code was copied. The SVG CI issue recorded at the audit snapshot has since been corrected in the source repository and its full CI sequence is green; the missing license declarations remain a code/asset reuse gate.

### I1 — Shared adapter and interchange contract

**Status: I1.4 complete.**
**Depends on:** I0

- [x] Define versioned capability manifests for both source editors: contract version, stable feature IDs, schema versions and declared limitations.
- [x] Define stable identity/provenance mapping for source assets, editable definitions, instances, clips, tracks, automation lanes and nested objects.
- [x] Define command/transaction boundaries: preview, validate, one atomic session commit, undo/redo and cancellation behavior. Contract: [ADAPTER_TRANSACTION_CONTRACT.md](ADAPTER_TRANSACTION_CONTRACT.md).
- [x] Define explicit handling for unknown fields, unsupported operators, missing assets, fonts and external references through the shared fixture envelope, source compatibility buckets and canonical ELIHK validation.
- [x] Specify exact rational time conversion between Video Editor ticks, HENKEI project frames and source-local time.
- [x] Define the shared v1 fixture envelope and JSON Schema in HENKEI; add pinned source fixtures and standalone contract tests in both source repositories. HENKEI import/adapter tests remain future work.
- [x] Keep the transaction coordinator pure/headless; UI integration is a later consumer of the contract.

**I1.1 exit achieved:** both source manifests and deterministic fixtures validate against the shared envelope contract and their source-native validators/evaluators. The fixtures pin source revisions, expose unsupported-data buckets and use symbolic asset references. This establishes the interchange envelope, not yet a HENKEI import/round-trip adapter.

**I1.2 exit achieved:** [SOURCE_IDENTITY_MAPPING.md](SOURCE_IDENTITY_MAPPING.md) defines the versioned identity ledger. Source-pinned maps cover SVG layers/nested nodes, gradients, `symbol`/`use` references, structural-locator children, Video Editor project assets, realisations, tracks, clips, automation, motion paths, remap points and cloned descendants. The registry is stored in `ELIHK.extensions["org.eli-lab.interchange.identity.v1"]`; tests verify scoped source/target uniqueness, reverse lookup, owner/reference integrity, shared asset reuse, clone lineage and canonical ELIHK serialization/reopen without ID regeneration.

**Verification:** HENKEI [CI #52408873325](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52408873325) passed 459/459 tests, syntax checks and all three browser acceptance jobs. SVG Composer [CI #52408912357](https://github.com/ilyaminineli/eli_lab-svg-composer/actions/runs/52408912357) passed 77/77 tests, syntax checks and Chromium browser acceptance. See [I1 contract baseline](I1_CONTRACT_BASELINE.md).

**I1.3 exit achieved:** [INTERCHANGE_TIME_CONVERSION.md](INTERCHANGE_TIME_CONVERSION.md) defines exact BigInt/rational conversions from Video Editor's 141,120,000 ticks/second to HENKEI project frames and source-local frame/sample/second units. ELIHK v2 now accepts optional exact `settings.frameRate` while retaining numeric `settings.fps` for compatibility; legacy FPS is interpreted by its decimal spelling, never guessed as a broadcast ratio. Sub-frame tick positions remain rational; exact frame requests reject non-integral boundaries. Piecewise remap points remain point-based extension data because current HENKEI media clips are affine, not piecewise.

**Verification:** HENKEI [CI #52418519066](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52418519066) passed 471/471 tests, syntax checks, object-library browser smoke and both OUTPUT browser acceptance suites. Video Editor [CI #52417824516](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52417824516) passed its standalone script/model checks and viewer browser acceptance, including the additional exact frame-boundary/rejection test.

**I1.4 exit achieved:** [ADAPTER_TRANSACTION_CONTRACT.md](ADAPTER_TRANSACTION_CONTRACT.md) defines session-scoped optimistic transactions. The headless coordinator stages detached candidate ELIHK snapshots, validates them with the canonical project validator, commits once through `commitProject`, and leaves undo/redo with the existing session history. Cancellation discards staged data; stale revisions conflict without overwrite; repeated transaction IDs are idempotent within the live session and reject payload/base reuse. The shared fixture envelope and compatibility buckets remain authoritative for unknown fields, missing assets, fonts, unsupported operators and external references. No source-editor shell or parallel command/history/project system is introduced.

**Verification:** HENKEI [CI #1200](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52422555594) passed the complete unit, syntax and browser acceptance workflow on `848ccfcc576a637bb46fffb03639c56b2695a9a1`. I1.4 is closed; I2 may proceed. Earlier browser runs #1192/#1196 exposed unrelated OUTPUT color/asset-browser acceptance failures, but the final #1200 run is green.

### I2 — SVG Composer → HENKEI VECTOR bridge

**Status:** I2.1–I2.4 are closed and browser-verified; I2.5 masks is the next integration slice.  
**Depends on:** I1 and HENKEI native object/definition contracts

**I2.1 — Basic native primitive import (closed):** a headless importer maps one transparent, full-artboard SVG Composer vector layer with flat `rect`, `circle`, `ellipse`, `line`, `path` and `polygon` primitives into a source-linked HENKEI `smartObjects[]` definition and native `vector` instance. The original source tree remains attached to the definition; source IDs receive a persisted identity map in the existing ELIHK extension registry. The existing original-source inspector edits the native element data; preview/validation/commit uses the I1.4 transaction API and canonical renderer. ELIHK save/reopen, undo/redo and Chromium rendering are covered. [CI #1216](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52423954226) passed 488/488 unit tests, syntax checks and all browser acceptance jobs, including the dedicated SVG bridge browser test. Fixture: `interchange/fixtures/svg-composer-native-vector-basic-v1.json`.

**I2.2 — Recursive groups and transforms (closed):** renderer contract v2 extends the existing HENKEI vector renderer to recursively render native `group` elements and validated SVG transforms (`translate`, `rotate`, `scale`, `matrix`, `skewX`, `skewY`) without flattening the source hierarchy. Source-node IDs are mapped recursively to native group/element IDs in the existing identity ledger. Renderer v1 flat definitions remain readable. The source layer transform itself remains constrained to identity. [CI #1229](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52424898481) passed 491/491 unit tests, syntax checks, and all browser acceptance jobs; the dedicated Chromium run verified nested transform order, three primitives, eight identity entries, save/reopen, and undo/redo.

**I2.3 — Local gradients and references (closed):** renderer v3 adds validated `linearGradient` and `radialGradient` definitions with local `fill`/`stroke` URL references. The existing original-source inspector exposes gradient definitions for editing; ELIHK validation enforces stop/attribute constraints and reference integrity. The canonical renderer namespaces each definition ID per HENKEI vector instance and rewrites local references, so duplicated instances cannot collide. Source-definition identity is persisted in the existing identity ledger. Renderer v1 flat and v2 recursive definitions remain readable. [CI #1256](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52426213787) passed 496/496 unit tests, syntax checks and all browser acceptance jobs; Chromium verified two instances with unique gradient IDs and correctly rewritten references.

**I2.4 — Clip paths (closed):** renderer v4 adds native `clipPath` definitions with allowlisted child geometry, stable child-node identities and local `clip-path` references. The existing SVG `<defs>` renderer namespaces clip IDs per vector instance and rewrites references. External/unknown references, unsupported definition families and references inside clip geometry are rejected. [CI #1277](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52427091623) passed 499/499 unit tests, syntax checks and all browser acceptance jobs; Chromium verified clip geometry, unique IDs and correctly rewritten references across two instances.

**I2.5 — Masks (next):** define alpha versus luminance behavior and the default maskUnits/maskContentUnits contract before mapping. Preserve mask child geometry and source identity; namespace IDs per vector instance. Do not approximate masks with opacity or flatten them into raster assets.

- [ ] Map supported SVG tree nodes, nested groups, transforms, definitions and references into HENKEI's native editable object/definition/instance model.
- [ ] Adapt procedural generator outputs into editable native objects or versioned definitions—not opaque SVG strings or flattened images.
- [ ] Map selection, grouping, ordering, visibility, lock and transform operations through HENKEI commands/history.
- [ ] Map supported vector preset stages only where an existing HENKEI operator contract owns the behavior; keep unsupported stages explicitly SVG-specific.
- [ ] Open-original / return-to-instance must preserve source identity and instance overrides.
- [ ] Render through HENKEI's canonical renderer and export through OUTPUT; SVG remains explicit interchange.
- [ ] Add representative fixtures for primitive/path/group/defs/mask/clip/use, seeded generator output and nested transformed groups.

**Exit:** a real SVG Composer composition can be inserted, edited natively, saved/reopened as ELIHK and rendered/exported deterministically without the SVG Composer shell.

### I3 — Video Editor → HENKEI temporal bridge

**Depends on:** I1 and HENKEI H2 frame/keyframe foundation

- [ ] Reconcile automation target/value contracts with HENKEI's object/property animation tracks.
- [ ] Adopt motion-path, interpolation/easing and time-remap behavior selectively, preserving explicit project/clip/source time domains.
- [ ] Convert exact rational time using integer/rational arithmetic; prove boundary behavior at non-integer frame rates and reverse/variable speed.
- [ ] Map automation and path identities, owner references, provenance and undo/redo into ELIHK.
- [ ] Preserve Video Editor's richer data as versioned extensions when HENKEI has no equivalent; do not discard it.
- [ ] Add deterministic evaluator tests comparing representative source fixtures with HENKEI evaluation.

**Exit:** representative automation, motion-path and time-remap fixtures evaluate identically within declared supported semantics after import/save/reopen.

### I4 — Video Editor → HENKEI editorial workflow bridge

**Depends on:** I1, I3 and HENKEI M1 EDIT foundation

- [ ] Compare source/clip/track/realisation contracts against HENKEI M1.1–M1.12 before adopting anything.
- [ ] Integrate only missing, proven capabilities: selective realisation adoption/diff, advanced graph authoring patterns, timeline gestures or editorial planning.
- [ ] Reuse HENKEI media assets, track/clip records, source-time mapper, session/history and program monitor; do not introduce a second timeline.
- [ ] Keep source analysis local and optional; generated montage plans remain editable, deterministic and provenance-bearing.
- [ ] Add end-to-end ELIHK tests for overlapping video/audio, automation, source relinking, save/reopen and OUTPUT.

**Exit:** one HENKEI project supports the selected editorial workflow from source import through edit and deterministic output, with no duplicated media/timeline model.

### I5 — Unified workflow acceptance and release

**Depends on:** I2–I4

- [ ] Run representative vector-only, motion-only, editorial and hybrid Eikyotan projects through the unified HENKEI workflow.
- [ ] Verify ELIHK migration/round-trip, deterministic frame evaluation, preview/export parity, provenance and missing-source recovery.
- [ ] Verify both companion repositories still run and pass their own test suites independently.
- [ ] Profile large nested SVG documents, long timelines, keyframe-heavy scenes and repeated render/export.
- [ ] Publish adapter compatibility versions and a source-to-HENKEI capability matrix.
- [ ] Only after FILTERS standalone foundation validation, schedule its separate final-stage adapter milestone; do not fold it into I5 by assumption.

**Exit:** the integrated capabilities are native HENKEI workflows, while both source editors remain independently useful and independently releasable.

## 4. Parallel development lanes

These are not integration gates and must continue according to each repository's own priorities:

- **SVG Composer:** continue its vector-editor roadmap—geometry accuracy, object authoring, generator/preset quality, document workflow and browser acceptance. Keep SVGComposerAdapter stable and add compatibility fixtures when its public capability surface changes.
- **Video Editor:** continue M3 advanced temporal authoring, variation tooling and later audio/editorial milestones. Keep the rational timebase and versioned automation contracts explicit; publish fixture updates when those contracts change.
- **HENKEI:** continue H2 native motion authoring and independent ELIHK/render/output work while I0/I1 establish integration boundaries. Do not pause HENKEI product development waiting for companion milestones.
- **FILTERS:** continue independently. No intermediate HENKEI integration, imports or shared runtime dependency.

## 5. Definition of a valid integration

A feature is integrated only when it is represented in HENKEI's canonical project/session, editable through HENKEI commands, persisted in ELIHK with backward-compatible migration, evaluated by the canonical renderer, covered by deterministic tests and exercised in a browser workflow. A copied UI, SVG export, screenshot, or schema-only adapter does not satisfy this definition.

## 6. Session handoff

At the start of an integration session: read this file, fetch current main SHAs for all repositories, inspect the actual source modules and tests, and resume the first incomplete item in the active I milestone. Never assume a source capability is ready based only on its README or an earlier conversation.
