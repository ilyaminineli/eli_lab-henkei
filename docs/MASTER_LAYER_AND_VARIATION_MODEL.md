# HENKEI — Master Layer, Smart Scene and Variation Model

**Status:** Proposed architecture; not implemented  
**Depends on:** C1.4 hierarchical layer workflow, C1.5 group compositing, C1.1 editable-definition resolution  
**Research fixture:** [Paths Crossing / Station](SAMPLE_PATHS_CROSSING_STATION.md)

## 1. Product intent

A Master Layer should let an artist build one complete Eikyotan scene from native objects, then use that scene as a reusable, editable Smart Scene. It should expose high-level controls without flattening or hiding the underlying object tree.

The artist should be able to:

- Edit the scene as one master composition.
- Expand it and edit any individual child object.
- Reuse it in another scene as a linked Smart Scene instance.
- Open the original master definition, edit it once and propagate inherited changes to all linked instances.
- Give each placed instance its own palette, layout, parameter and variation overrides.
- Generate controlled, repeatable alternatives without losing the authored composition.

A Master Layer is therefore more than a group name or a global transform. It is the authored source and control surface for a reusable creative composition.

## 2. Keep four concepts distinct

### Group

A structural parent in the scene tree. It contains ordered children and supplies hierarchy, transforms and eventual compositing boundaries. Not every group is a Master Layer.

### Master Layer

A semantic role applied to an authored top-level composition. It exposes the complete child tree plus master-level parameters and variation rules. A master remains natively editable; it is not a rendered image or a precomposed video.

The first implementation should reuse the existing `group` node and renderer. Do not invent another rendering primitive just to distinguish a master. Add an explicitly versioned master descriptor/role to the group only when its schema and validation contract are defined.

### Smart Scene definition

A project-persistent reusable source created from a Master Layer. It owns the source tree, master parameters, variation-rule schema, dependency references, version and source identity. It should be a new adapter in the existing editable-definition system, not a parallel asset database.

### Smart Scene instance

A placed use of a Smart Scene definition. It owns its transform, timing, visibility, lock state and local overrides. It references the master source; it must not duplicate its source tree. The editor can enter **OPEN ORIGINAL / BACK TO INSTANCE** mode just like current linked vector and composition objects.

## 3. Proposed data contract

This is a design sketch, not accepted persistence schema. Field names/version need to be fixed alongside migration and tests.

A project-persistent source definition should conceptually contain:

- Stable definition ID, kind and version.
- Source renderer/schema identity.
- Master name and native dimensions.
- The editable nested object tree, preserving all child IDs.
- High-level master parameters and their typed schema.
- Curated asset slots/dependencies.
- Variation profile and version.
- Provenance and compatibility metadata.

A placed instance should contain:

- Definition link and stable instance ID.
- Document-space placement transform and time mapping.
- Local property overrides keyed by stable child IDs/property paths.
- Variation seed and optional variation-profile override.
- Explicit locked/hidden state for the instance and its descendants.

The existing `project.smartObjects[]` and `layer.smartObjectId` fields should be extended through the current resolver/adapter pattern only after compatibility tests exist. Do not rename those persisted fields as part of introducing Smart Scenes.

## 4. Master properties panel

When a Master Layer is selected, PROPERTIES should expose semantic controls in addition to the ordinary transform fields.

### Master

- Name and stable source identity.
- Master dimensions/aspect.
- Global visibility, lock and opacity.
- Source status/version and number of linked instances.
- OPEN ORIGINAL / BACK TO INSTANCE.
- Promote group to Master / convert Master back to ordinary group, with explicit dependency/instance handling.

### Parameters

High-level parameters should drive child properties through semantic bindings rather than hard-coded object indexes. Examples for the station sample:

- Station building variant.
- Time of day / atmosphere.
- Platform width and station-sign content.
- Crossing barrier state.
- Figure visibility and position slot.
- Ink/paper palette.
- Texture/grain strength.

Changing a master parameter should update only the properties bound to that parameter. Manual child edits should become explicit local overrides or edit the master source, depending on editor mode.

### Variations

- Variation profile.
- Seed.
- Variation strength.
- REROLL action.
- Lock/unlock individual variation slots.
- Reset variation to source.
- Show effective values and overridden values.

Avoid presenting raw random-number controls. The panel should expose meaningful art-direction choices.

## 5. Deterministic variation system

HENKEI already has a seeded random utility in `js/render/core/seeded-random.js`. The sample uses it to generate repeatable paper speckles and railway sleepers. The final system should reuse that deterministic foundation, not introduce `Math.random()` into rendering.

### Seed derivation

Derive each slot's random stream from stable semantic identifiers:

`deriveSeed(masterSeed, definitionId + instanceId + variationId + ruleId)`

Do not derive seeds from array indexes or transient render order. Reordering layers must not change their variations.

The same definition, instance, seed and rule version must produce the same result in SCENE preview, OUTPUT render, save/reopen and another machine.

### Rule descriptor

Each variation rule should declare:

- Stable rule ID and schema version.
- Target child object ID and property path.
- Supported distribution: curated choice, weighted choice, bounded uniform value or bounded normal-like value.
- Allowed values/range and unit.
- Strength/amount.
- Constraints and validation.
- Whether the rule is enabled by default.
- Dependency/slot compatibility for asset variants.

Only explicitly declared properties may vary. A seed alone must never mutate arbitrary object fields.

### Inheritance and precedence

Resolve an effective property in this order:

1. Definition/master base value.
2. Deterministic variation output for the active seed.
3. Smart Scene instance override.
4. Explicit child-level override.

An explicit override takes precedence over the variation rule. Resetting an override restores the varied or source value; it must not bake the current random result into the definition.

Changing the seed re-rolls only unlocked variation slots. Locked slots remain stable.

### Safe variation targets

Good candidates:

- Select among curated compatible station/building/sign/figure variants.
- Adjust paper grain density, scratch count and opacity within bounded limits.
- Shift selected object positions within a declared region.
- Adjust scale/rotation within explicit bounds.
- Choose from compatible palette roles or ink treatments.
- Change non-essential repeated-object spacing and count within layout constraints.

Unsafe defaults:

- Unbounded transforms that can move objects off-canvas.
- Arbitrary asset substitution without a compatible slot contract.
- Randomising text content, important labels or source identities.
- Reordering the scene tree or changing stable IDs.
- Randomising parent transforms independently of child constraints.
- Applying a different random result per rendered frame unless the rule explicitly describes animation.

### Variation as authored project state

The seed, profile and locked slots are persistent project data. The evaluated variation output is derived data. A user action to REROLL changes the seed as a normal project edit and is undoable. Preview and output must share the same variation evaluator.

## 6. Editing modes

The UI should clearly distinguish:

- **Master edit:** changes the source definition. Linked instances inherit the change unless overridden.
- **Instance edit:** changes the selected instance or creates a local override.
- **Child edit:** opens a specific child object while retaining the master/instance context.
- **Variation edit:** changes the rule/profile/seed, not the child's authored source geometry.

Avoid the ambiguity where moving a child in the master editor unexpectedly changes only one placed instance.

## 7. Implementation sequence

### M1 — Master Layer semantic model

- Promote an existing group to Master without flattening its contents.
- Validate the master descriptor/version.
- Add master-specific properties panel section.
- Preserve the current group renderer and nested object IDs.
- Test grouping/ungrouping and conversion round-trip.

### M2 — Smart Scene source definition

- Add a `scene-master` editable-definition adapter to `resolveEditableDefinition`.
- Store the source tree once in the project definition.
- Support linked placed instances, OPEN ORIGINAL / BACK TO INSTANCE and definition propagation.
- Preserve instance overrides and ELIHK round-trip.
- Handle missing/incompatible master definitions explicitly.

### M3 — Parameter binding

- Define typed master parameters and stable child-property bindings.
- Resolve effective child properties through one pure evaluator.
- Add master/instance/child inspector states and reset-to-source behaviour.

### M4 — Deterministic variation

- Add versioned variation-rule descriptors and validation.
- Derive per-slot seeds from stable IDs.
- Add seed/profile/strength and per-slot lock controls.
- Add deterministic tests for same-seed equality, changed-seed variation, stable identities, override precedence and cross-frame determinism.

### M5 — Curated asset variation slots

- Add typed slots with compatible candidate assets and declared property mappings.
- Let the artist create/edit a variation set from selected objects.
- Validate asset compatibility and preserve source provenance.
- Add sample variations that remain compositionally coherent.

### M6 — Browser acceptance

- Build a Master Layer, convert it to a Smart Scene, place multiple instances.
- Edit source and verify inherited updates.
- Override one instance and verify isolation from the other.
- Reroll one instance and verify deterministic repeatability.
- Save/reopen/export and verify exact same result.

## 8. Paths Crossing / Station as the first Master Layer fixture

The sample project already has a single top-level group called `MASTER / PATHS CROSSING — STATION`. That is an ordinary group today, deliberately without a fake master behaviour.

It provides candidate parameter/variation slots:

- Station architecture: choose from curated roof/window/entry arrangements.
- Crossing: barrier angle/state and signal palette.
- Railway: sleeper density, spacing and controlled wear.
- Figure: presence, position slot and silhouette variant.
- Paper: speckle seed/density and print wear.
- Editorial: Japanese station label, index and time mark.

The sample currently bakes seed-based paper speckle and sleeper variation into native vector element data. It does not yet offer an interactive seed control, variation profile, source definition or linked Smart Scene instance. Those are the target outcomes of M1–M6.

## 9. Architecture constraints

- Keep one canonical project model and one canonical frame renderer.
- Preserve native editable vectors and external media sources; never require flattening to create a Smart Scene.
- Reuse the existing editable-definition resolver, history/session, ELIHK serializer and render-context seed path.
- Do not introduce a second project store or a workspace-only scene representation.
- Keep all random evaluation deterministic and serializable inputs JSON-compatible.
- Preserve stable IDs and source provenance through conversion, variation and undo/redo.
- Keep group compositing semantics in C1.5; a Master Layer must not invent a competing blend/mask pipeline.
