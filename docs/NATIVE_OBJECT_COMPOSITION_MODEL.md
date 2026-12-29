# HENKEI — Native Object and Composition Model

**Milestone:** C1 — Native Object & Composition Core  
**Document status:** Living implementation contract; C1.1–C1.4 are complete; C1.5 first integrated slice is implemented and verified; C1.5 remains active  
**Date:** 2026-12-27  
**Branch:** main  
**Research basis:** [Eikyotan Production System Research](EIKYOTAN_PRODUCTION_SYSTEM_RESEARCH.md)

This document converts the Eikyotan product research into an implementable HENKEI object model. It separates the verified current baseline from the proposed target so that existing functionality is not mistaken for completed nested composition support.

---

## 1. C1 objective

Establish a general, reusable, editable object system that can represent Eikyotan's vector graphics, editorial structures, external media, generated content and nested compositions.

The system must support:

- A reusable definition/source with stable identity and version.
- One or more placed instances of that definition.
- Per-instance transform, timing and property overrides.
- Linked source edits that propagate only to inheriting properties.
- Native group and nested composition containers.
- Parent/child coordinate spaces and deterministic rendering.
- Source preservation, undo/redo and ELIHK round-trip.
- One common model used by SCENE, MOTION, MATERIAL, EDIT and OUTPUT.

The core is not a Photoshop Smart Object clone. It is a source-linked native object and composition system designed around HENKEI's Eikyotan workflows.

## 2. Verified current baseline

The following are present in the repository at the time this contract was written:

| Concern                      | Current implementation                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| Project schema               | schemaVersion: 2                                                                        |
| Native file                  | ELIHK formatVersion: 2; v1 accepted and migrated                                        |
| Scene storage                | Ordered scene.layers[] root array; v2 group records may contain ordered nested children |
| Editable source records      | project.smartObjects[]                                                                  |
| Instance-to-source link      | layer.smartObjectId                                                                     |
| Source kinds                 | Test Hub scene, registered vector preset, native Test Hub composition                   |
| Source editing UI            | OPEN ORIGINAL / BACK TO INSTANCE for those supported kinds                              |
| Instance overrides           | Present for vector, scene-plate and composition source families                         |
| History                      | Deep-cloned project snapshots in createHistory, default capacity 100                    |
| Project session              | commitProject, replaceProject, undo/redo and revision counter                           |
| Rendering                    | renderScene walks the flat layer list and calls renderLayer                             |
| Layer tree UI                | Flat layer rows, no nesting                                                             |
| Group/container type         | Persisted and validated as groupVersion 1 with ordered children                         |
| Nested transform composition | Not implemented in renderer/interaction paths                                           |

| Typed command registry | Not implemented |
| Transaction grouping | Not implemented as a domain API |

Important files inspected:

- js/core/project/create-project.js
- js/core/project/migrate-project.js
- js/core/project/serialize-native-project.js
- js/core/project/validate-project.js
- js/app/project/create-project-session.js
- js/core/history/create-history.js
- js/scene/model/create-layer.js
- js/scene/model/update-layer.js
- js/scene/render/render-scene.js
- js/scene/render/render-layer.js
- js/scene/ui/find-layer.js
- js/scene/ui/render-layer-list.js

The current source/instance concept is real. ELIHK v2 now persists a nested group hierarchy, but recursive rendering, parent-aware transforms, hit testing, snapping and hierarchical UI are not implemented yet. The hierarchy is currently a persistence/validation capability.

## 3. Domain terminology

Use these terms in domain code and technical documentation.

### 3.1 Source asset

Preserved media input: raster image, SVG, video, image sequence, audio or font. It owns stable identity, provenance, technical metadata, external reference and relinking information. Source bytes are not changed by placement or post-production.

### 3.2 Editable definition

Reusable native description of a vector object, graphic object, composition recipe, typography object, generator or material. It owns a versioned schema, semantic parameters, renderer/source identity, defaults and dependencies.

The current persisted project.smartObjects[] collection is the first implementation of editable definitions. Do not rename the persisted field as part of the initial C1 work. Add type-independent access APIs first; consider a canonical objectDefinitions name only with a deliberate ELIHK migration and a proven compatibility story. “Smart Object” can be replaced in user-facing labels independently of persistent storage.

### 3.3 Instance

A placed use of an asset or editable definition. It owns placement, transform, time mapping, visibility, locking, instance-local properties and references to its source/definition. It must not duplicate or mutate the source definition.

An instance resolves as:

**effective state = source definition + inherited defaults + instance overrides**

Resetting a property removes the local override; it does not write a default value copied from the source into the instance.

### 3.4 Group

A structural container that owns child instances and/or nested groups. A group is not itself a flattened image. It supplies an ordered child scope and shared transform/compositing behaviour.

### 3.5 Composition

A reusable, editable creative structure that can contain native objects, external sources, groups, materials and other compositions. It may own a local timeline/time domain in a later C1/C5 step. Existing Test Hub type: composition layers are renderer-backed Logo/Title/Text/Countdown items; they are not yet general nested composition containers. Keep the two responsibilities distinct.

### 3.6 Realisation

An independently editable interpretation of shared source material. A realisation may own distinct composition, graph, timeline, material and provenance state while referencing the same project-level source assets. The video-editor repository's realisation/A-B approach is a future reference, not a current HENKEI capability.

---

## 4. Persistence strategy

### 4.1 Versioning

The current schemaVersion and native formatVersion are both 2. ELIHK v1 (formatVersion: 1, schemaVersion: 1) remains a supported input and is upgraded in memory by the explicit v1 → v2 migration. New projects and native exports use v2. The migration implementation must:

- Preserve all existing source assets, scene/layer IDs, transforms, z-order and smartObjects.
- Preserve unknown extensions and namespaced extension data.
- Keep existing flat layers as root-level entries.
- Add nested containers only in the new version.
- Keep validation separate from migration.
- Round-trip old v1 files through the new application without losing data.
- Reject invalid or cyclic hierarchy rather than silently repairing it.
- Apply the same migration when restoring existing projects from browser IndexedDB, not only when parsing file imports.

**Implemented:** new projects use schemaVersion 2; native exports use formatVersion 2; parseProject, parseNativeProject and restoreLastProject migrate v1 data before validation/session use. The migration preserves flat v1 root order and identity, assets, source definitions, instance links/overrides, existing defaults and unknown JSON extensions.

### 4.2 Native object tree (ELIHK v2 schema)

The target document should use a nested tree at the scene layer boundary. Existing scene.layers[] remains the ordered root list; a native group stores ordered children[] of layer/instance records. This is preferable to a separate parallel object registry or a UI-only tree because the hierarchy is the creative document itself.

Current v2 group shape (persisted and validated; recursive renderer support is not yet implemented):

```json
{
  "id": "group-001",
  "type": "group",
  "name": "Printed Page",
  "groupVersion": 1,
  "x": 0,
  "y": 0,
  "width": 1920,
  "height": 1080,
  "rotation": 0,
  "visible": true,
  "locked": false,
  "opacity": 1,
  "blendMode": "source-over",
  "isolation": "isolated",
  "children": [
    {
      "id": "paper-001",
      "type": "rect",
      "name": "Paper Surface",
      "x": 64,
      "y": 64,
      "width": 1792,
      "height": 952,
      "opacity": 1,
      "visible": true,
      "locked": false,
      "fill": "#d9d0bd"
    },
    {
      "id": "illustration-001",
      "type": "rect",
      "name": "Illustration Placeholder",
      "x": 220,
      "y": 160,
      "width": 900,
      "height": 620,
      "opacity": 1,
      "visible": true,
      "locked": false,
      "fill": "#777777"
    }
  ]
}
```

Every group also carries its stable `id`, `type: group`, `name`, `groupVersion: 1`, `x/y/width/height/rotation`, `visible`, `locked`, `opacity`, `blendMode`, `isolation` and ordered `children`. Validation requires JSON-compatible data, positive dimensions, finite transforms, supported blend/isolation values, unique IDs within a scene hierarchy and a maximum nesting depth of 32. Existing leaf-layer data (presetId, smartObjectId, renderer identity, timebase, effects and so on) remains intact when nested. The example above is illustrative of the shape only; rendering and local-coordinate interpretation are not implemented by C1.2.

### 4.3 Group semantics

- Child order is explicit and stable within its parent.
- Child frame coordinates are local to the parent group.
- Parent transforms compose with child transforms from the root toward the selected instance.
- A group's frame is a stable editable container rectangle, not automatically an alpha-tight union of child artwork.
- Group visibility and locking are inherited for interaction; visibility also affects rendering.
- Group opacity and blend mode are applied at the group compositing boundary, not independently multiplied into child source definitions.
- Group isolation/pass-through must be explicit and tested. Do not assume a generic SVG group provides equivalent blend semantics for all render backends.
- Group clipping/masks use explicit local coordinate ownership and a defined pre/post-effect order.
- Moving a group preserves all child-local transforms.
- Ungrouping preserves child document-space appearance.
- Reparenting preserves world-space appearance unless the user explicitly requests local-coordinate reinterpretation.
- Cycles, missing parents and duplicate IDs are invalid.

### 4.4 Coordinate spaces

C1 must distinguish object-local, group-local, composition-local, source-local and output/frame-local spaces. Conversion must be a pure domain operation, independent of DOM/SVG pointer events. All transform, snapping, hit-test, selection bounds and animation operations must use the same composed transform.

---

## 5. Definition and instance resolution API

C1.1 established the first type-independent read facade over the existing definition families. The current implemented entry points are:

- `getEditableDefinition(project, definitionId)`
- `resolveEditableDefinition(project, instance)`

`resolveEditableDefinition` currently adapts Test Hub scene plates, registered vector presets and native Test Hub compositions. It returns a normalized status (`resolved`, `missing`, `unsupported`, `incompatible`) plus definition identity/kind, instance identity, overrides, effective settings and effective layer. Unlinked instances return `null`. The facade is integrated into render-layer vector/composition reads, the Test Hub scene-plate renderer and the layer inspector. Family-specific edit controls and mutation handlers remain in place.

Still planned: reusable setters/resetters for overrides, definition updates and instance enumeration. The persisted `smartObjects` / `smartObjectId` field names are retained deliberately; a storage rename is not part of C1.

### 5.1 Update semantics

- Definition mutation is one validated project operation.
- Only linked instances without an override for a changed property inherit the new value.
- Local overrides are never erased by source edits.
- Resetting an override removes that override.
- Removing a definition requires either unlink/convert-to-independent or a deliberate cascade; it must never silently orphan instances.
- Renderer/schema version changes require explicit migration or a surfaced incompatibility state.
- Definitions are project-persistent data, not global mutable preset registry state.
- External assets remain project-level source records; definitions reference them by ID.

---

## 6. Command and transaction boundary

The current history is full-project snapshots. C1 should preserve the working undo/redo behaviour while introducing an explicit command boundary for object-tree operations.

A command should declare:

- Stable command ID and version.
- Typed JSON-compatible parameters.
- Target project/scene/instance/definition IDs.
- Validation and preconditions.
- A pure state transition or transaction plan.
- Invalidation targets (bounds, render cache, layout, timeline, source dependants).
- Reversible before/after state or an inverse operation.
- Provenance and user-facing description.

A transaction groups several commands into one user-visible undo step and is atomic: failure leaves the project unchanged. Initial operations should include Create Definition, Place Instance, Update Definition, Set/Reset Instance Override, Group Selection, Ungroup, Reparent, Reorder and Delete. UI panels call these operations; they do not mutate private copies of project state.

Do not replace the snapshot history implementation until command operations are proven against existing save/load, source-edit and undo/redo workflows.

---

## 7. Canonical composition and render plan

The project hierarchy is renderer-independent. Preview/export must not implement separate group, mask, blend or source-link semantics.

The evaluator should lower a project snapshot and explicit rational frame/time into an immutable sequence/tree of render operations. A useful conceptual plan includes:

1. Begin document / composition.
2. Begin group with local transform, opacity, blend and isolation.
3. Resolve source/definition and instance overrides.
4. Draw native vector, text, raster, video, image sequence or generated object.
5. Apply object-local masks/effects/materials.
6. Composite group children in stable order.
7. Apply group-level effects/masks and close group.
8. Apply composition-level treatment.
9. Apply output/frame-local finish.

Renderer adapters receive plain data and runtime resource resolvers. They do not mutate the project or redefine the semantics of the plan. The current renderProjectFrame remains the canonical frame entry point; C1 extends its evaluated structure without creating a second renderer.

Keep SVG/Canvas2D as current browser implementations. Future WebGL/WebGPU paths are capability-checked backends. A deterministic reference render and known Eikyotan fixture images should catch pixel changes before acceleration.

---

## 8. Implementation slices

C1 is split into testable atomic slices:

### C1.1 — Unified editable-definition resolution

- Define type-independent definition and instance access API.
- Adapt current scene-plate, vector-preset and composition source families.
- Route source lookup/effective-state resolution in renderer and inspectors through the shared API.
- Preserve ELIHK v1 fields and behaviour during this slice. **Complete:** implemented in `js/scene/model/resolve-editable-definition.js`.
- Test source propagation, local override isolation, missing/incompatible definitions and ELIHK round-trip.

### C1.2 — ELIHK v2 hierarchy and migration

- Implement explicit v1 → v2 project migration.
- Add native group/container records with nested children.
- Validate unique IDs, parent ownership, hierarchy cycles, sibling order and common transforms.
- Round-trip legacy v1 and new v2 examples. **Complete:** new files serialize as format/schema v2; native/JSON v1 imports and previously stored IndexedDB projects migrate before validation/session use.

### C1.3 — Nested rendering and transforms

- Build shared tree traversal and composed transform helpers. **Complete:** `resolveLayerContext`, affine matrix creation/composition, inversion, point/vector transformation and AABB transformation are implemented.
- Render groups recursively through renderProjectFrame. **Complete:** nested groups render through the canonical SVG layer renderer, preserving order, local coordinates, visibility, selection and group opacity.
- Make hit testing, drag, resize, snapping and bounds parent-aware. **Complete:** all operations accept/derive parent-to-document transforms; bounds stay local and return document AABBs.
- Verify browser renderer/geometry parity. **Complete:** Chromium `getCTM()` parity is covered by the browser smoke workflow.
- Preserve existing flat-root behaviour. **Complete:** identity transform is the default for existing callers.

Grouping/ungrouping/reparenting while preserving document-space appearance is moved to C1.4 because those are structural editing operations, not part of the render/transform foundation.

### C1.4 — Group/instance editing workflow

- Hierarchical layer panel and group selection.
- Group/ungroup/reparent/reorder operations while preserving document-space appearance and child-local transforms.
- Shared source inspector, local overrides, reset-to-source and nested OPEN ORIGINAL / BACK TO INSTANCE behaviour.
- Chromium workflow tests for nested groups, propagation, transforms, save/reopen and undo/redo.

### C1.5 — Masks and compositing

- Explicit vector/alpha mask model.
- Group isolation, blend/opacity boundaries and mask/effect order.
- Bounded cache invalidation and deterministic compositing fixtures.
- Extend the same render plan to OUTPUT only after parity fixtures exist.

C2 vector/editorial, C3 media, C4 materials, C5 motion, C6 multitrack/audio and C7 export should consume this shared object/composition contract; they must not invent incompatible parallel object models.

---

## 9. C1 acceptance projects

At minimum, C1 must demonstrate:

- **Printed Memory:** one group containing paper, a rough border, illustration frame and editable Japanese annotations. Moving the group preserves internal spacing.
- **Technical Archive:** one group containing technical frame, calibration marks, tracking frame, label and waveform. Child elements can still be edited individually.
- **Paths Crossing / Station:** the implemented image-free debug fixture in [SAMPLE_PATHS_CROSSING_STATION.md](SAMPLE_PATHS_CROSSING_STATION.md), with nested station/platform, railway, crossing, signal, figure and editorial groups. Use its fixed seed and stable IDs for renderer and serialization regression tests.
- **Linked definition:** two instances of the same graphic definition; source edit updates inherited properties while different instance overrides remain unchanged.
- **Nested composition:** a composition contains a group which contains another composition and media source. Selection, transform, save/reopen and rendering remain stable.

All examples must be native editable objects. A screenshot/flattened bitmap is not sufficient evidence of completion.

---

## 10. C1 non-goals

- Do not import PhotoCraft's Rust/egui or Photoshop file-format parity.
- Do not port the parallel video editor's separate schema, UI or runtime.
- Do not start full multitrack authoring before HENKEI's frame/time and nested composition model are adequate.
- Do not add a generic raster painting/brush subsystem.
- Do not create an independent workspace state store.
- Do not rename the persisted `smartObjects` field without a separate migration decision. ELIHK v2 is now implemented; do not treat persisted groups as a complete nested composition feature before C1.3/C1.4.
- Do not call C1.5 complete: the current implementation is a first integrated SVG slice, not the full multi-source mask, material/effect and pixel-regression contract.

---

## 11. Current milestone status

**C1.1, C1.2, C1.3 and C1.4 are complete; the first C1.5 implementation slice is also verified.**

- Geometry provider convergence passed GitHub Actions [#789](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52030870905).
- Vector-preset and native-composition OPEN ORIGINAL / BACK TO INSTANCE browser coverage passed GitHub Actions [#799](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52031456517).
- C1.1 unified editable-definition resolution passed full CI [#812](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52032202013) on `e83cc927d1af8a4e92ab1c073f6450b9996492a5`.
- C1.2 ELIHK v2 hierarchy/migration passed full CI [#837](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52032966131) on `15d3598ad7048067c66daac8adb34c3ea2b63e17`.
- C1.3 recursive nested SVG rendering, composed parent transforms, document-space bounds, inverse hit testing, parent-local drag/resize, document-space snapping and Chromium SVG `getCTM()` parity passed full CI [#874](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52082746462) on `b52b30781e1a87e742647add58d9b85015fb2817`.

**Current limitation:** C1.5 now applies real group blend/isolation, local group-bounds clipping, one vector mask shape (rect/ellipse/path, alpha or luminance) and ordered SVG blur/drop-shadow effects through the canonical `renderLayer` path. The group inspector exposes the first controls, and descriptors round-trip through ELIHK. The remaining C1.5 work is multi-shape and source-layer/image masks, richer effect/material integration and parameters/order authoring, deterministic pixel comparisons and performance/parity acceptance across representative scenes. The station sample's Master Layer remains local project state with two deterministic variation slots; reusable linked Smart Scene definitions, inherited source updates and general asset variation remain C1.6.

**Next implementation task: continue C1.5 — advanced masks and effect integration.** Add compound/source-layer masks, connect group effects to the shared MATERIAL/effect execution and parameter contracts, expose effect ordering and useful editable mask geometry, then add deterministic pixel fixtures that compare preview, SVG export and PNG still output. Profile filter/clip cost on nested scenes before closing the milestone. Only then move to C1.6 linked Smart Scene definitions and general parameter/variation evaluation.

### C1.5 implementation checkpoint — first group compositing slice (2026-12-27)

- The first C1.5 slice is implemented on `main`; C1.5 remains active, not complete.
- `js/scene/render/render-layer.js` now builds an explicit group composition boundary on the canonical `renderProjectFrame → renderScene → renderLayer` path. Group opacity, CSS blend mode and isolated/pass-through scope apply to the composed children; selection outlines remain outside the visual clip/mask/effect boundary.
- Groups may persist an optional version-1 local `clip` shape and version-1 vector `mask` shape. Supported geometry is rect, ellipse or path; mask interpretation is alpha or luminance. The first inspector authoring flow supplies group-bounds clipping and simple shape presets.
- Groups may persist ordered versioned render-effect descriptors. The SVG group backend currently compiles blur and drop-shadow into ordered SVG filter primitives. Unsupported group effect types are rejected by validation rather than silently ignored.
- The group inspector exposes blend mode, isolated/pass-through scope, bounds clipping, mask shape/mode and a first effect preset. Changes use the existing project update/history path and remain in ELIHK v2.
- Added `tests/group-compositing.test.js`; expanded Chromium coverage to author group blend/isolation, clip the station group, mask the waiting-figure group and apply a group drop shadow, then verify emitted SVG definitions.
- Verification: GitHub Actions [#969](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52093236341) passed Node unit tests, JavaScript syntax checks and Chromium browser smoke on `dc0b98a607aa7e98bb0c82b9b2f9067d611dab68`.
- Remaining before C1.5 closes: source/image and compound masks, editable mask geometry, fuller effect registry/MATERIAL integration, deterministic pixel fixtures (including SVG→PNG parity), and profiling/performance checks with deeper scenes.

### C1.4 implementation checkpoint — hierarchical layer workflow and Master Layer sample (2026-12-27)

- C1.4 is complete on `main`.
- Added a recursive accessible SCENE layer tree with expand/collapse, depth indicators, independent parent/child selection and inherited hidden/locked editability.
- Added group selected siblings, ungroup, drag into group, sibling reorder, OUT to parent/root and document-space preserving reparent operations. Structural operations retain stable IDs and child-local transforms.
- Integrated the C1.3 ancestry/transform context into pointer selection and canvas gesture paths. Nested canvas dragging, resize, rotation and snapping convert between document and parent-local coordinates.
- Group properties are distinct from vector/composition instances. The sample root now has a validated version-1 `masterLayer` descriptor and properties for variation seed, REROLL, paper-grain lock and sleeper lock. REROLL deterministically regenerates only unlocked sample targets.
- Paths Crossing / Station now includes a native vector train carriage in the railway assembly, in addition to station, platform, tracks, crossing, signals, waiting figure and editorial type.
- Chromium browser acceptance checks nested figure pointer-drag isolation (figure moves, station stays fixed), station-sign reparent matrix preservation, grouping/ungrouping, undo/redo, save/reopen, Master Layer seed/locks and SVG/PNG downloads. PNG download bytes are verified as PNG.
- OUTPUT still export: SVG remains the editable vector source; PNG still frames are rasterized from the same canonical `renderProjectFrame` SVG output at 1×/2×/3× with transparency by default. PNG sequences/video remain planned.
- Verification: GitHub Actions [#939](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52089143747) passed Node unit tests, JavaScript syntax checks and Chromium browser smoke on `8b138059eaa0320085a4a53074a30e64fa1bfead`.

### C1.3 implementation checkpoint — parent-aware geometry and manipulation (2026-12-27)

Implemented on `main`:

- Added affine helper APIs in `js/scene/transform/compose-layer-transform.js`: matrix multiplication, layer-local-to-parent transform creation, parent-to-child composition, point/vector transforms, inverse transforms, AABB transformation and `resolveLayerContext(scene, layerId)` for recovering a nested layer's ancestors and parent-to-document transform.
- `resolveLayerBounds` accepts `parentTransform`, preserves local `frame/visual/effect` rectangles, and returns parent-composed document AABBs plus `documentTransform`.
- `hitTestLayer` inverse maps document-space pointers through the complete layer transform before testing local visual/frame geometry.
- `dragLayer` converts document-space pointer deltas into parent-local movement; `resizeLayer` converts pointer vectors before local-axis resizing and preserves the fixed opposite anchor; `snapTransform` compares document-space AABBs and converts corrections back into the selected layer's parent-local axes. Snapping can resolve different parent transforms for each peer through `parentTransformForLayer`.
- Flat root-layer callers retain identity-matrix defaults. Existing root movement/resize/snap API behaviour is preserved.
- Added `tests/nested-transform-interaction.test.js` and extended `tests/compose-layer-transform.test.js` for nested AABBs, hit-test, drag, resize, snapping, inverse transforms and ancestry resolution.
- Extended Chromium smoke to render a two-level nested group and compare real SVG `getCTM()` output against the canonical geometry transform.

**C1.3 verification:** GitHub Actions [#874](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52082746462) passed Node tests, syntax checks and Chromium browser smoke on `b52b30781e1a87e742647add58d9b85015fb2817`. The browser fixture compares a two-level nested group's actual SVG `getCTM()` with the canonical composed matrix. C1.3 was complete at that checkpoint; the layer panel and gesture call sites were still flat _before C1.4_. C1.4 has since added the hierarchical editor. Group blend/isolation, clipping, masks and group-level effect ordering remain C1.5.
