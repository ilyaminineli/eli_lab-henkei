# I1.2 — Source identity and object mapping v1

**Status:** identity contract and two source-pinned mapping fixtures defined.  
**Owner:** HENKEI.  
**Storage contract:** `ELIHK.extensions["org.eli-lab.interchange.identity.v1"] = { format: "ELI-LAB-IDENTITY-REGISTRY", version: 1, maps: [...] }`.  
**Schema:** [source-identity-map.v1.schema.json](../schemas/source-identity-map.v1.schema.json).

This is an identity ledger, not a second document model and not an import implementation. It records the relationship between a source entity and the HENKEI identity allocated or selected for it. ELIHK remains the only persistent HENKEI document. The ledger is namespaced extension metadata and must be saved in the same atomic project command as imported content.

## Identity key and reversibility

A source key is the tuple:

`(repository, source project ID, scope kind, scope ID, entity kind, source ID)`

If the source has no durable ID, the key uses an explicit structural locator and is marked `structural-locator`; it must never be represented as a stable source ID.

A target key is:

`(target project ID, target scope kind, target scope ID, target entity kind, target ID)`

Every target key is unique within a map. Every source key appears once and resolves to one target identity. Target-side reverse lookup returns the exact source key, source revision and owner/reference relationships. A source entity may have additional target-side related identities (for example, HENKEI's `asset.source.id`) recorded on the same entry; they are not silently conflated with the source asset ID.

The map pins the exact source repository revision and native project schema. Reopening or re-exporting must use the recorded target IDs; random/time-based ID generators are only allocation mechanisms for a new import, never a regeneration policy.

## Mapping dispositions

| Disposition | Meaning                                                                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `native`    | Maps to an existing HENKEI entity contract, such as project, asset, media-track or media-clip.                                            |
| `extension` | Identity and payload remain editable/inspectable opaque data under the namespaced extension; no unsupported native semantics are claimed. |
| `deferred`  | Identity is reserved for a later bridge, but current HENKEI has no matching native entity or complete semantic contract.                  |
| `rejected`  | The source entity is unsafe or cannot be represented/preserved; rejection must be explicit.                                               |

`identityPolicy: preserve` is used only when the target ID is byte-for-byte the source ID; `allocate` means a new target ID is assigned once and recorded; `shared` means one target identity is reused across source branches; `clone` means a distinct target identity with explicit `cloneOf` lineage; `structural` means the source has no stable ID and is addressed only by a revision-pinned locator. `materialization` distinguishes an existing native entity, a future native identity reservation, a namespaced extension record and a not-yet-materialized target. The registry is persisted alongside the imported content in the same ELIHK document. Multiple source projects may have separate maps under one namespace. The map alone never creates a scene, layer, track, clip, graph or animation.

## Ownership and references

- `ownerEntryId` points to the source parent/owner mapping. Nested SVG nodes retain their source-tree owner; Video Editor points and lanes retain their lane/path/clip owners.
- `references[]` records semantic links independently of ownership. SVG `url(#id)` and `href="#id"` references resolve to definition/instance map entries. Video clip `assetId`, graph edges and automation/path owner references resolve to the corresponding entries.
- A missing owner or reference is a hard mapping error, not a reason to invent an ID.
- IDs are opaque strings. Do not strip prefixes, normalize case, derive identity from display names, or use array positions as stable identity.

## SVG Composer rules

- Source project ID maps to the destination HENKEI project ID. Each SVG layer currently maps to a namespaced extension identity; I2 may promote it to a native scene/layer only after the SVG transform and ownership semantics are proven representable.
- Nodes with persisted `nodeId` map individually and preserve the full nested tree and parent relationship. `g` does not automatically become a HENKEI group: SVG transforms/attributes may exceed the current group transform contract.
- Definitions retain their SVG `id`; references are links to definition entries, never rewritten by string substitution alone.
- `use` instances remain distinct node identities and reference their source definition. Never duplicate the definition merely because it is instantiated more than once.
- Definition children without `nodeId` (for example SVG gradient stops in the I1.1 fixture) are structural-locator entries. They remain inside the opaque definition payload. Before promoting them to individually editable HENKEI objects, the source must acquire stable IDs or the bridge must explicitly persist a durable locator/reconciliation policy. Array indexes are not durable identity.
- The current HENKEI vector-preset smart object is not a general SVG tree container. Arbitrary paths, gradients, masks, patterns, markers and `use` remain extension-preserved until I2 validates a native representation.

## Video Editor rules

- Project asset IDs map once to HENKEI `assets[].id`; references from every realisation resolve to that one shared asset. HENKEI `assets[].source.id` is a separate identity. If the source editor has no separate source ID, allocate it once and record it as a related target identity on the asset entry.
- Composition, realisation, graph node/edge, track, clip, automation lane, motion path and point identities are separately mapped. A cloned realisation gets new target identities for every composition-owned entity and point; `cloneOf` records the source lineage. Never clone project-level assets or their source IDs.
- Tracks and clips may reserve native HENKEI media-track/media-clip identities, but I1.2 does not perform time or semantic conversion. I1.3 must map ticks/ranges exactly before materialization.
- Automation lanes and cubic motion paths are deferred/extension-preserved until HENKEI's canonical animation-track and media-clip contracts can express the exact owner, target, interpolation, handles and time domain. Do not flatten a lane to keyframes or bake a path.
- Piecewise time-remap points remain separate source identities. HENKEI's current linear/reverse media-clip mapping is not equivalent to arbitrary piecewise remapping.
- Video Editor realisations are composition snapshots; HENKEI does not currently have an equivalent realisation registry. Keep the realisation identity and clone lineage in the extension until I4 defines a native multi-interpretation model. Do not silently reinterpret them as scenes.

## Clone and shared identity invariants

1. Project-level assets and their HENKEI source records are shared across all realisations.
2. Each realisation owns independent composition, graph, track, clip, lane, path and point identities.
3. Clone maps must include every cloned descendant and internal owner/reference remap. An internal reference to a cloned entity points to its clone; a reference to a project-shared asset continues to point to the original shared asset.
4. `cloneOf` points to the original source identity and is lineage metadata; it does not mean the target IDs are equal.
5. Two distinct source identities must never collapse onto one target identity. Repeated references to the same source identity must resolve to the same target identity.
6. If the source changes structure and a structural locator no longer resolves uniquely, stop and request reconciliation; do not guess based on array order or regenerate target IDs.

## Provenance and lifecycle

Each map carries fixture provenance (`mappingMethod`, exact source revision, source project ID and fixture ID); each entry is scoped to that pinned source snapshot. At real import time, the enclosing import operation must also create one HENKEI provenance record containing the map ID/version, source repository/project/revision, import command ID, timestamp, source-to-target mapping digest and explicit loss/rejection summary. Entity-level provenance references that operation/map entry. Editing or relinking the native target does not rewrite source IDs; re-import is a new reconciliation operation.

The identity map and imported entities must be committed atomically through HENKEI command/history. Undo removes the import and its map as one operation; redo restores the same IDs. Cancellation before commit leaves no project mutation. These transaction details are specified in I1.4, but the atomicity requirement is already binding.

## I1.2 exit criteria

- [x] One versioned source identity map schema with explicit source/target scopes, owners, references, disposition and clone lineage.
- [x] SVG fixture covers nested nodes, gradients, a reusable `symbol`/`use` instance, definition references and structural-locator handling for anonymous definition children.
- [x] Video fixture covers shared asset identity, distinct realisation snapshots, cloned composition-owned IDs and owner/reference remapping.
- [x] Tests prove source-to-target and target-to-source lookup, uniqueness, clone separation, shared-asset reuse and stable IDs across JSON round-trip, including persistence inside the canonical ELIHK extension.
- [ ] HENKEI import command materializes these mappings. This is intentionally outside I1.2; I2/I3 bridge implementation follows I1.4.
