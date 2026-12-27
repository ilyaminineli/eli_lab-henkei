# HENKEI — Native Object and Composition Model

**Milestone:** C1 — Native Object & Composition Core  
**Document status:** Proposed implementation contract; not yet implemented  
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

| Concern | Current implementation |
|---|---|
| Project schema | schemaVersion: 1 |
| Native file | ELIHK formatVersion: 1 |
| Scene storage | Flat ordered scene.layers[] array |
| Editable source records | project.smartObjects[] |
| Instance-to-source link | layer.smartObjectId |
| Source kinds | Test Hub scene, registered vector preset, native Test Hub composition |
| Source editing UI | OPEN ORIGINAL / BACK TO INSTANCE for those supported kinds |
| Instance overrides | Present for vector, scene-plate and composition source families |
| History | Deep-cloned project snapshots in createHistory, default capacity 100 |
| Project session | commitProject, replaceProject, undo/redo and revision counter |
| Rendering | renderScene walks the flat layer list and calls renderLayer |
| Layer tree UI | Flat layer rows, no nesting |
| Group/container type | Not implemented |
| Nested transform composition | Not implemented |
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

The current generic source/instance concept is therefore real but not yet a general native object hierarchy.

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

The existing schemaVersion: 1 and native formatVersion: 1 must remain valid for import. Nested groups and composition semantics require explicit, tested schema evolution; do not silently add complex nested data to v1 and claim compatibility with older HENKEI builds.

C1 should first define a new internal schema and native file version, then implement explicit v1 → v2 migration. The implementation must:

- Preserve all existing source assets, scene/layer IDs, transforms, z-order and smartObjects.
- Preserve unknown extensions and namespaced extension data.
- Keep existing flat layers as root-level entries.
- Add nested containers only in the new version.
- Keep validation separate from migration.
- Round-trip old v1 files through the new application without losing data.
- Reject invalid or cyclic hierarchy rather than silently repairing it.

Do not change createProject, migrateProject or serialization version fields until migration tests cover representative existing projects.

### 4.2 Proposed native object tree

The target document should use a nested tree at the scene layer boundary. Existing scene.layers[] remains the ordered root list; a native group stores ordered children[] of layer/instance records. This is preferable to a separate parallel object registry or a UI-only tree because the hierarchy is the creative document itself.

Illustrative v2 shape (conceptual; not yet an accepted schema):

~~~~json
{
  "id": "group-001",
  "type": "group",
  "name": "Printed Page",
  "frame": { "x": 0, "y": 0, "width": 1920, "height": 1080 },
  "transform": { "rotation": 0, "scaleX": 1, "scaleY": 1 },
  "visible": true,
  "locked": false,
  "opacity": 1,
  "blendMode": "normal",
  "isolation": "isolated",
  "children": [
    {
      "id": "paper-001",
      "type": "native-object",
      "definitionId": "definition-paper-surface",
      "frame": { "x": 64, "y": 64, "width": 1792, "height": 952 },
      "overrides": {}
    },
    {
      "id": "illustration-001",
      "type": "image",
      "assetId": "asset-illustration",
      "frame": { "x": 220, "y": 160, "width": 900, "height": 620 }
    }
  ]
}
~~~~

This is an explanatory shape, not the final field contract. Existing layer-specific data (presetId, smartObjectId, renderer identity, timebase, effects and so on) must not be discarded or moved into generic blobs merely to make the schema look uniform.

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

C1 should establish a type-independent access layer before adding more source kinds.

Proposed responsibilities:

- getEditableDefinition(project, definitionId)
- resolveObjectInstance(project, instance)
- getInstanceOverrides(instance)
- setInstanceOverride(instance, propertyPath, value)
- resetInstanceOverride(instance, propertyPath)
- updateEditableDefinition(project, definitionId, patch)
- listDefinitionInstances(project, definitionId)

The public API should return a normalized result containing definition identity/version, effective properties, source dependencies, instance overrides and completeness/error information. Existing Test Hub scene, vector preset and native composition adapters should register/implement the resolver contract without changing their source renderer semantics.

The old smartObjectId can be read as a compatibility link until a later format migration. Do not keep duplicating source-resolution logic across rendering, inspectors, validation and source-edit handlers.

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
- Preserve ELIHK v1 fields and behaviour during this slice.
- Test source propagation, local override isolation, missing/incompatible definitions and ELIHK round-trip.

### C1.2 — ELIHK v2 hierarchy and migration

- Implement explicit v1 → v2 project migration.
- Add native group/container records with nested children.
- Validate unique IDs, parent ownership, hierarchy cycles, sibling order and common transforms.
- Round-trip legacy v1 and new v2 examples.

### C1.3 — Nested rendering and transforms

- Build shared tree traversal and composed transform helpers.
- Render groups recursively through renderProjectFrame.
- Make selection, hit testing, resize, snapping, and bounds parent-aware.
- Preserve document-space appearance when grouping/ungrouping/reparenting.

### C1.4 — Group/instance editing workflow

- Hierarchical layer panel and group selection.
- Group/ungroup/reparent/reorder operations.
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
- Do not rename the persisted smartObjects field or bump ELIHK version before migration and compatibility tests exist.
- Do not call group masks, blend modes or nested composition rendering complete when only the schema exists.

---

## 11. Current milestone status

**C1.1 design is specified here; implementation has not started.** The foundation gates preceding C1 are verified:

- Geometry provider convergence passed GitHub Actions [#789](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52030870905).
- Vector-preset and native-composition OPEN ORIGINAL / BACK TO INSTANCE browser coverage passed GitHub Actions [#799](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52031456517).
- Exact source commit: 3f9372f0f22677150c107b196a8eb495ddb50542.

Next implementation task: C1.1 — implement the type-independent editable-definition/instance resolution facade and migrate one current source family at a time, beginning with the render and inspector read paths. Preserve the current project storage and ELIHK v1 compatibility in this first slice.
