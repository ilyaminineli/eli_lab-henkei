# HENKEI — Architecture

## Shared project model

The project is the only persistent source of truth. Workspaces operate on the same project and do not keep private creative-state copies.

- Document settings define the composition coordinate space, frame rate and color space.
- Assets retain original source data and stable identity.
- Scenes contain placed objects that reference assets by ID.
- The timeline owns project duration, ordered frame-based tracks and an optional half-open workRange. Interactive playhead and playing state remain transient workspace state; keyframes, clips and nested time domains are future timeline data.
- Extensions preserve namespaced data added by future modules.

A placed object separates its source from its transform. Native vector geometry, imported SVG, raster images and generated materials use the same placement contract: position, dimensions, rotation, opacity, visibility and lock state. Source-specific properties remain on the source/object definition.

## Dependency direction

`shared → core → domain → app`

- `shared`: IDs, cloning and DOM primitives.
- `core`: project validation/migration, native serialization, assets, storage, history, event bus and registries.
- `domain`: scene, object, transform, material, motion and timeline behavior.
- `app`: workspace composition, controls, persistence orchestration and shell.

Domain modules must not depend on workspace UI. Rendering consumes project data and asset records but does not mutate them.

## Native project

ELIHK v2 is versioned UTF-8 JSON with a dedicated file extension. The native envelope uses `formatVersion: 2`; the project model uses `schemaVersion: 2`. Asset source data is embedded as data URLs for portability. Runtime resources (decoded images, DOM nodes, object URLs, workers and GPU handles) are reconstructed and never serialized.

ELIHK v1 (`formatVersion: 1`, `schemaVersion: 1`) and legacy .henkei.json files remain importable through explicit in-memory migration. Migration is separate from validation. New exports use v2; the original source file is not rewritten by import. See [Native Project Format](PROJECT_FORMAT.md) for the persisted hierarchy and migration rules.

The v2 scene layer list remains an ordered root array. A `group` record stores `groupVersion: 1` and ordered nested `children`. The schema validates stable IDs, children arrays, JSON compatibility, blend/isolation fields and bounded nesting. C1.3 adds recursive rendering and parent-aware transforms; C1.4 adds the hierarchical layer tree, nested selection, group/ungroup/reparent/reorder and parent-aware canvas gestures. The first C1.5 slice applies group opacity, CSS blend/isolation, local group clipping, vector alpha/luminance masks and ordered SVG blur/drop-shadow filters on an explicit group composition boundary in the canonical render path. Richer masks, shared MATERIAL effect integration and deterministic pixel/performance acceptance remain open.

## Transform and snapping

Transform math is independent of pointer events and SVG. Dragging converts screen coordinates through the SVG transform matrix into document coordinates. Snapping evaluates canvas edges/center, peer object bounds/centers and an optional grid. The same transform operations must later serve numeric controls, handles, keyboard nudging and animation.

## Rendering

SCENE preview, MOTION frame transport, EDIT playback and OUTPUT rendering must consume the same canonical scene/object model. MOTION refreshes the canvas by supplying an explicit frame to the existing renderProjectFrame path; it must not maintain a private scene or rendering model. SVG is the current renderer, not the definition of the project format. Source objects should remain renderer-agnostic.

## Theme and UI state

Theme tokens are application presentation settings, not project settings. The project does not change when the user switches dark/light mode. Selection, zoom, panel arrangement and transport state are transient workspace state unless explicitly promoted to project data.

## Performance and integrity

- Preserve original sources; effects are non-destructive.
- Avoid repeated decoding of embedded assets; cache decoded runtime resources outside the project model.
- Validate import types and sanitize SVG before rendering.
- Bound source sizes and detect missing/corrupt assets before expanding the asset library.
- Keep preview and export evaluation deterministic for a given project and frame.

## Native composition rendering

Test Hub Logo, Titles, Text Insert and Countdown are native `composition` layers with one versioned project contract and per-type serializable parameters. Their Canvas renderers remain pure frame functions; a browser-bound adapter supplies Canvas/Path2D and decoded source resources, then places the raster result in the existing SVG scene graph. `renderLayer` dispatches the adapter through `renderProjectFrame`. SCENE preview and OUTPUT inject the same adapters, so they share frame evaluation and renderer behavior. No separate project state or Test Hub UI shell is introduced.

Composition parameters and effect descriptors are persistent; Canvas contexts, Path2D, CanvasPattern, decoded images and renderer registries are runtime resources. Text Insert's fallback line wrapper is intentionally not the Japanese typesetting system: MV Titler owns full kinsoku, ruby/furigana and vertical layout.

## Output profiles and delivery

The project root stores versioned output profiles separately from render-time state. Each profile records a half-open frame range, FPS, derived frame count/duration, dimensions/color space and explicit container/MIME/codec/bitrate metadata. Profiles are validated and serialized with the project. The SVG still serializer is available; PNG sequence and WebM profiles are currently planned metadata only, not executable exporters. Renderers remain independent of encoder orchestration.


## Eikyotan production model — source, definition, instance and composition

HENKEI's central abstraction is a reusable, editable creative source placed into one or more independent instances. “Smart Object” is a provisional UI name borrowed from familiar image-editing terminology; it is not a constraint on the domain model.

Keep these concepts distinct:

- **Source asset:** preserved external or embedded material (raster, SVG, video, image sequence, audio or font) with stable identity, provenance and relink metadata. Runtime handles and decoded resources are never serialized.
- **Editable definition:** a reusable native object or composition recipe (vector, typography, frame, material, generator or nested composition) with a versioned schema and renderer/source identity.
- **Instance:** a placement/use of an asset or definition. It owns transforms, timing, visibility, local parameter overrides and links to its source/definition. Source edits propagate only to inheriting properties; local overrides remain local.
- **Composition/group:** an ordered hierarchy of child instances and groups with explicit parent-child transforms, clipping, isolation, opacity and blend semantics. A composition is editable structure, not a flattened template.
- **Realisation:** an independently editable interpretation of shared source material. Realisations share preserved sources but can carry distinct compositions, graphs, timelines, materials and provenance.
- **Material definition / application:** reusable procedural surface or treatment definitions (paper, ink, film grain, print/photocopy, dust/scratches) are separate from effect operations and from their application to an object/group/composition/output.

ELIHK remains the sole persistent source of truth. These concepts extend the existing project model; they do not create a second project store or a parallel editor application. Persistent schema changes must be versioned and migrated explicitly, retaining unknown extension fields.

## Canonical edit and render pipeline

All persistent changes enter through validated commands and atomic transactions. A user gesture is translated into a domain operation; the command validates inputs and targets, commits one coherent state change, records undo/redo history and provenance, and publishes a new immutable project revision. UI selection, viewport zoom/pan, panel arrangement and pointer previews remain transient unless deliberately promoted to project data.

The renderer lowers the canonical document hierarchy into a backend-neutral render plan. The plan expresses ordered group boundaries, child composition, clipping/masks, blend/opacity, source draws, material/effect operations and output stages. SVG/Canvas2D remain current browser implementations; future WebGL/WebGPU/encoder paths consume the same evaluated semantics rather than reimplementing layer rules. A deterministic CPU/reference path and known-scene regression fixtures should be retained where practical before optimizing an accelerated path.

Preview, playback, comparison and export evaluate the same immutable project snapshot at an explicit rational frame/time and the same canonical scene/composition model. Cache keys include source revision, parameters, frame/time, coordinate-space ownership, effect descriptors and renderer versions. Runtime handles, decoded video frames, Canvas objects, Path2D, GPU resources and object URLs are reconstructed and never serialized.

## Eikyotan production scope

HENKEI is a local-first Eikyotan composition, motion and post-production workstation. Its primary material is editable vector/typographic structures plus external moving-image and image-sequence sources, then non-destructive post-production over those materials. It is not a generic image editor or a conventional NLE clone.

Representative native families include ArchiveFrame, PrintedPage, IllustrationFrame, RegistrationMark, CalibrationMarks, AnnotationText, EditorialCard, SignalVisualizer, FrameMask, HatchingPattern, PrintedBorder, PaperSurface, FilmTexture and PrintTreatment. These are semantic families with different controls and geometry contracts, not merely preset thumbnails.

Materials/effects must declare their target and coordinate space: object-local, group-local, composition-local, source-local or output/frame-local. Preserve the distinction between source bounds, stable transform frame bounds, visible painted bounds and effect-expanded bounds. Unknown measurement must be reported as incomplete rather than guessed. Guides remain non-rendering editor aids; visible frames and graphic marks are separate native artwork.

External media remains external and recoverable. Project records store identity, provenance, technical metadata, source references and relink information; browser runtime handles are transient. Video/image-sequence time mapping uses rational frame/time values and bounded decode caches. Missing media must not destroy dependent edits.

## Product principles

- Construct first: templates instantiate editable object trees; they do not replace them with flattened pictures.
- Preserve source identity: edits are reversible and originals remain recoverable.
- One semantic model: timeline, graph, viewer, inspector, SCENE and OUTPUT are authoring/evaluation views over the same project.
- Deterministic interpretation: procedural variation uses explicit versioned seeds; frame evaluation does not read wall-clock time or global randomness.
- Progressive browser capability: Canvas2D/native media elements are the baseline; WebCodecs, WebGPU, workers and file APIs are capability-checked accelerators, not hidden runtime requirements.
- Eikyotan acceptance governs feature value: a capability is complete only when it improves construction, motion or post-production of representative Eikyotan work and passes project round-trip and render/interaction checks.

## References and boundaries

The parallel `eli_lab-video_editor` repository is a workflow/model reference for editable realisations, shared immutable source assets, command/transaction history, typed processing graphs and multitrack authoring. Its UI, schema, local asset model and render implementation are not to be copied wholesale; HENKEI's ELIHK model and browser runtime remain canonical. Timeline authoring drafts may be ported only after the HENKEI frame/timebase and canonical composition graph are adequate.

PhotoCraft is an architectural reference for engine-first pure-data documents, typed commands, transaction history, backend-neutral render planning, reference compositing and bounded caching. Do not import its Rust/egui architecture, Photoshop parity scope, proprietary assets or unnecessary pixel-painting feature surface. Adapt principles to HENKEI's HTML/CSS/JavaScript local runtime and Eikyotan vector/video/post-production scope.


## Research and acceptance reference

See [Eikyotan Production System Research](EIKYOTAN_PRODUCTION_SYSTEM_RESEARCH.md) for the evidence-based product definition, domain vocabulary, geometry/provider contract, media/material requirements, reference-project adaptation policy and representative production acceptance fixtures.


## Native object implementation contract

The detailed C1 implementation boundary, current code audit, proposed definition/instance resolution API, ELIHK v2 hierarchy/migration, group semantics, command/transaction boundary and canonical composition render plan are specified in [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md). Treat it as a proposed contract until each implementation slice is verified; do not interpret its illustrative schema as already persisted data.


## Shared editable-definition resolution

C1.1 adds `js/scene/model/resolve-editable-definition.js` as the type-independent read facade over existing ELIHK v1 `project.smartObjects[]` and `layer.smartObjectId` records. It currently adapts Test Hub scene plates, registered vector presets and native Test Hub compositions, returning definition identity/kind, instance identity, local overrides, effective settings/layer and explicit missing/unsupported/incompatible status. Renderer and inspector read paths use this facade; family-specific source editing and mutation handlers remain adapters. This is not yet a generic definition authoring system or command registry. See [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md) for the C1 contract and next migration slice.


## Parent-aware nested transforms

C1.3 defines one SVG-convention affine matrix contract in `js/scene/transform/compose-layer-transform.js`. Matrices map each layer's own frame-local coordinates into its parent coordinate space; group matrices compose from the scene root toward the selected child. `resolveLayerContext(scene, layerId)` returns the selected node, ancestor group chain and parent-to-document matrix. `resolveLayerBounds` preserves local source/frame/visual/effect bounds and separately returns document-space AABBs and the complete document transform. Pointer hit tests invert the complete matrix; drag/resize deltas are converted from document space to parent-local axes; snapping measures AABBs in document space and converts the final correction back to parent-local translation. Omitted parent transforms default to identity, preserving flat root-layer callers.

The SCENE layer list is now recursive. Each selected node resolves through `resolveLayerContext`; parent/child selection, group/ungroup, reparent, sibling reorder, OUT, document-space preserving structural changes and nested canvas gestures are integrated. The C1.4 browser acceptance checks figure drag isolation, station-sign reparent matrix preservation, undo/redo, save/reopen and SVG/PNG still downloads. Group opacity currently follows SVG group opacity semantics; actual blend/isolation and mask/effect boundary behaviour remains C1.5. See [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md) for implementation and limits.


## Still-image output

OUTPUT retains SVG still export as the vector source export and now also exposes PNG still export. PNG uses the same canonical `renderProjectFrame` evaluation and converts its SVG result to a transparent PNG through the browser image and Canvas2D APIs. Scale is bounded to 1×/2×/3× in the UI (the rasterizer validates safe pixel limits). This does not introduce a second scene renderer; PNG sequence and video remain planned output backends.

## Master Layer prototype

ELIHK v2 groups may carry an optional versioned `masterLayer` descriptor. The sample uses `version: 1`, role `scene-master`, a deterministic variation seed and two typed sample variation slots. The inspector exposes seed, REROLL, per-slot locks, promotion and demotion. This is local authored Master Layer state over a group. Reusable linked Smart Scene definitions and instance propagation still belong to the later C1.6/M2 work; do not confuse the local descriptor with the existing `smartObjects` source-definition registry.
