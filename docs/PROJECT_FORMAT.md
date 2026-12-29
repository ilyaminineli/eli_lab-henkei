# HENKEI — Native Project Format

## ELIHK v2

The native extension is `.elihk`. Like eli_lab MV TITLER's `.elimv`, it is a versioned UTF-8 JSON project document, not a ZIP container or opaque binary.

The root identifies the native envelope with `format: "ELIHK"` and `formatVersion: 2`. The creative project schema is separately versioned through `schemaVersion: 2`. This keeps the file envelope and project model independently evolvable.

The root model includes:

- `settings`: document dimensions, aspect ratio, frame rate and color space. The legacy numeric `settings.fps` remains available; optional `settings.frameRate: { numerator, denominator }` stores the exact rational project rate and is authoritative when present. Creation normalizes the rational and projects it to `fps` for existing consumers. Legacy documents without the pair continue to use the exact decimal rational implied by their stored numeric FPS; the system never guesses a broadcast ratio from a rounded display value.
- `assets`: preserved source records. Embedded image/vector sources use data URLs so a single `.elihk` file can remain portable. Asset identity (`asset.id`) is stable across relinking and is the value stored by placements. New assets also carry a nested `source` lifecycle record with its own stable `id`, `kind` (`embedded`, `external`, `generated`), `availability` (`available`, `missing`, `unresolved`), typed `locator`, MIME/size metadata, provenance and optional rational media `timebase`. Legacy records are normalized in memory with a deterministic `source:<assetId>` identity. The source record is metadata, not a second asset registry; placements continue to reference only `assetId`. Relinking preserves both identities and records a provenance revision. Runtime handles, decoded frames and object URLs are never persisted.
- `scenes`: ordered layer entries, including native groups with ordered nested `children`.
- `smartObjects`: existing project-persistent editable source definitions. The persisted name is retained for compatibility; the domain-level term is editable definition.
- `timeline`: project duration in frames, ordered tracks and an optional persisted work range.
- `outputProfiles`: versioned delivery profiles and encoder metadata.
- `extensions`: namespaced forward-compatible data.

Source assets and placed instances remain distinct. A layer may refer to an asset using `assetId`, or to a project-persistent editable definition using `smartObjectId`. The source record retains definition defaults and renderer/source identity; the instance retains transform, timing and local overrides.


### Media source lifecycle

The `assets[].source` field is the source-lifecycle contract. It separates durable project asset identity from the current representation or locator. Embedded locators use `type: embedded`; external locators may use `uri` (`http`/`https` only), `relative-path`, `absolute-path` or `browser-file`. Local path resolution is delegated to a host adapter, which is responsible for enforcing the selected project root and browser permission model. Relative paths containing `..` are rejected before the adapter is called. Unsupported locator types and schemes are reported explicitly.

External resolution is a runtime operation, not a project mutation. `resolveExternalAssetSource` and `resolveProjectExternalAssetSources` return structured outcomes (`available`, `missing`, `permission-denied`, `unsupported-locator`, `invalid-locator`, `unresolved` or `read-error`) with ephemeral resource references. Those resource references must never be serialized into ELIHK. The persisted source availability remains `available`, `missing` or `unresolved`; permission and resolver failures map to `unresolved` while retaining their more specific runtime reason.

A browser file-picker relink stores only a `browser-file` locator descriptor (name, size and last-modified metadata), not a `File` or handle. The selected `File` remains in session memory and is exposed to runtime consumers through the asset-management resolver accessor. After reopening a project, that locator requires the user to select the file again. Durable browser file-handle persistence is intentionally deferred; runtime permission handles and decoded media are never embedded in the project.

Video and audio source timebases use rational values rather than floating-point FPS. timebase.frameRate is { numerator, denominator }; source duration, when known, is represented as rational time. The pure mapProjectFrameToSourceFrame helper maps project frames to rational source-frame positions using rational project/source rates, source in-point and playback speed. It deliberately does not decode media, clamp to duration, round to an integer frame or create clip/timeline state.

The lifecycle contract supports embedded imports, legacy normalization, source availability reporting, in-place relinking and adapter-driven external resolution. Image sequences use `assets[].source.locator.type: image-sequence` plus a version-1 `source.imageSequence` manifest. The manifest stores a rational frame cadence, ordered frame numbers, typed per-frame locators, file metadata, and an explicit `preserve-gaps` policy. Missing frame numbers are retained as gaps rather than silently renumbered or duplicated. Runtime sequence resolution returns one ordered result per present frame plus the gap index; decoded image objects remain runtime-only.

Video, audio and font imports use a shared importer capability registry and external source records. `asset.mediaMetadata` is a version-1 JSON descriptor: video/audio duration is rational seconds; video dimensions and audio sample rate/channel count are optional observed fields; font family/style/weight are explicit. Browser-native video/audio metadata readers use temporary object URLs and revoke them after metadata extraction. FontFace activation is a session operation returning an idempotent release handle. SHA-256 fingerprinting and expected-vs-observed metadata comparison are adapter-driven; they do not persist runtime resources. Video frame rate is not guessed when browser metadata does not provide it.

### Timeline work range and transient transport

ELIHK v2 may persist timeline.workRange as a half-open frame interval: { startFrame, endFrameExclusive }. The start is inclusive and the end is exclusive. When present, validation requires safe integer bounds satisfying 0 <= startFrame < endFrameExclusive <= timeline.durationFrames.

Older v1 and v2 projects without this field remain importable; migration normalizes them to the full project range without changing duration or track data.

The interactive playhead and active playing/paused state are workspace/runtime state. They are not serialized as creative project state by the MOTION transport. Rendering receives an explicit integer frame through the existing canonical project-frame evaluator. Output-profile frame ranges remain separately owned by each output profile.

### Media timeline tracks and clip source time

ELIHK v2 timeline tracks may include version-1 `media-track` records. A media track owns ordered clip instances in `clips[]`, with persisted `muted`, `hidden` and `locked` state; each version-1 `media-clip` references the existing `assetId` and matching `sourceId`. Older v2 media-track records without `locked` are migrated to the default unlocked state. No clip embeds source bytes or creates a second asset registry.

A media clip stores its project `startFrame` and `durationFrames` separately from a rational, half-open `sourceRange` (`in` inclusive, `out` exclusive). The source unit is explicit: `frames`, `samples` or `seconds`, together with a rational `unitsPerSecond`. `playbackRate` is a positive rational multiplier; `reverse` selects reverse sampling from the exclusive source out-point. The `clamp-to-source` duration policy prevents a clip from sampling beyond its declared source range.

Image sequences use original numbered frame positions as source frames, including preserved gaps. Video uses rational source frames when a frame rate is known and rational seconds when it is not; audio uses samples when a sample rate is known and seconds otherwise. Project-frame mapping uses exact integer/rational arithmetic and returns no position outside the clip's half-open project interval. Runtime decoders and decoded media are not part of the persisted clip contract. The M1.6 media runtime is session-owned: it registers ephemeral resources by source ID, decodes image-sequence/video frames and audio buffers through browser-native adapters, derives waveform peak data, and maintains a byte/entry-bounded LRU cache. Cache eviction and source unregistration close decoded image resources and release browser video elements/object URLs. None of these runtime resources or caches are serialized into ELIHK.

### Group container record

ELIHK v2 introduces a native structural group layer. Its current persisted contract is:

- `type: "group"`, `groupVersion: 1`, stable `id` and non-empty `name`.
- Common frame/transform fields: `x`, `y`, `width`, `height`, `rotation`.
- Common interaction/appearance fields: `visible`, `locked`, `opacity`.
- Group compositing settings: `blendMode` and `isolation` (`isolated` or `pass-through`), applied as actual SVG blend/isolation semantics.
- Optional version-1 `clip` descriptor with a local `shape` (`rect`, `ellipse` or `path`), and optional version-1 `mask` descriptor with `mode: "alpha" | "luminance"` and the same shape contract. Shape coordinates are local to group content.
- Optional `effects` array using versioned render-effect descriptors. The SVG group backend supports ordered `blur` and `drop-shadow`; unsupported group effect types are rejected.
- Ordered `children: []`, whose entries may be ordinary layer records or nested groups.

The nested array is the parent/child ownership model: a child belongs to exactly the group array in which it is stored. Layer IDs must be unique within a scene hierarchy, group children must be arrays, group data must be JSON-compatible, and nesting is bounded to 32 levels. Existing layer-specific fields and source links are preserved when a leaf layer is placed under a group.

An optional `masterLayer` object can designate a group as a local Master Layer. Version 1 stores `version: 1`, `role: "scene-master"` and a versioned `variation` record containing a uint32 `seed` and typed slot descriptors (`id`, `generator`, `label`, `targetLayerId`, `enabled`, `locked`). The sample uses this descriptor for paper-grain and sleeper variation. It remains local group state: it is not yet a separate project-level Smart Scene definition or linked instance.

**Implementation boundary:** C1.2 established persistence, migration and validation; C1.3 added recursive rendering and parent-aware geometry/manipulation; C1.4 added the recursive layer tree and structural editing operations. Nested children are selectable, movable, resizable, reorderable and reparentable while preserving document-space transforms. C1.5's first integrated slice applies blend/isolation, local bounds clipping, vector alpha/luminance masks and ordered SVG blur/drop-shadow effects at the composed group boundary. Children remain editable, and selection outlines stay outside the mask/clip/effect boundary.

## v1 and legacy migration

ELIHK v1 files (`formatVersion: 1`, `schemaVersion: 1`) remain importable. Parsing migrates them in memory to `formatVersion: 2` / `schemaVersion: 2`:

- Existing `scene.layers[]` order is retained as the v2 root order; v1 layers are not flattened, regrouped or reordered.
- Project, scene, layer, asset and editable-definition IDs are preserved.
- Existing transforms, z-order, source references, `smartObjectId` links, instance overrides and renderer-specific data are retained.
- Existing v1 layer defaults that were already part of migration (for example `rotation: 0` and `assetId: null`) remain.
- Unknown layer fields, project extension namespaces and other forward-compatible JSON data are preserved.
- Migration and validation remain separate operations. The validator accepts current schema v2; parsers/migration entry points upgrade v1 before validation.
- Previously saved local browser projects are migrated when restored from IndexedDB, not only when imported from a file.

Legacy `.henkei.json` / JSON project data remains importable through the JSON parser and follows the same in-memory migration path. Importing never rewrites the original file; only an explicit export writes the current ELIHK v2 envelope.

Runtime-only resources (decoded images/video frames, DOM nodes, object URLs, workers, canvas contexts, Path2D/CanvasPattern objects and GPU handles) are never serialized.

SVG import strips scripts, foreign objects, event handlers and external references before the source is embedded. This is a security boundary, not a lossy vector conversion.

## Layer effect stacks

Scene-plate layers may carry an optional `effects` array. Each entry is a serializable, versioned descriptor containing a stable instance ID, effect type/version, enabled state, stage, order, optional seed and JSON-compatible parameters. Descriptors contain no renderer functions or runtime resources. The runtime registry resolves their effect types and backend implementations.

Older ELIHK files without an `effects` field remain valid. Newly created Test Hub scene plates store their source-matching analogue stack explicitly so its settings travel with the project and can be edited independently per layer. The Canvas grain texture remains a runtime cache and is never serialized.

## Native composition layers

Logo, Title, Text Insert and Countdown use one versioned native layer type rather than workspace-local state. A composition layer stores `compositionVersion`, `sourceLibrary`, `compositionType`, `rendererId`, `rendererVersion`, `parameters`, `effects`, `durationFrames` and `timebase` alongside common transform/visibility fields. The renderer identity is validated against the registered composition type.

`parameters` contain authored copy, track typography, layout, palette, motion and other JSON-compatible settings. They are independent per instance and survive v2 serialization. Canvas surfaces, Path2D objects, CanvasPattern instances, decoded artwork, DOM nodes and runtime renderer registries are never serialized. The native composition adapter resolves those runtime resources at the render boundary and emits the same SVG image-layer representation for SCENE preview and OUTPUT still export.

The composition effect array uses the same serializable descriptor contract as scene-plate effects. Renderer functions and decoded resources remain runtime-only.

## Output profiles

Projects may contain an `outputProfiles` array. Each profile is versioned and stores a named output target: format (`svg-still`, `png-sequence` or `webm-video`), dimensions, color space, FPS, a half-open frame range (`startFrame`, `endFrameExclusive`), exact derived `frameCount` and `durationSeconds`, alpha/audio flags and encoder metadata (id/version/status, container, MIME type, codecs and bitrates).

`frameCount` is always the difference between the exclusive frame range bounds; `durationSeconds` is `frameCount / fps`. Validation rejects inconsistent values and ranges outside the project timeline. SVG still metadata is marked available; PNG sequence and WebM encoder metadata are marked planned. These planned profiles are persistent specifications only—their sequence/video exporters are not implemented. Separately, OUTPUT now provides **Export SVG Frame** and **Export PNG Frame**. PNG still export evaluates the same canonical `renderProjectFrame`, serializes the resulting SVG, then rasterizes that SVG through the browser image/Canvas2D pipeline. It supports transparent output and 1×/2×/3× scale; it does not use a second scene renderer. Output-profile overrides are not yet applied to the still-export controls.

## Intrinsic image geometry

Image and vector asset records may include an optional `intrinsic` object containing positive finite `width` and `height` values in source display units. Sanitized SVG assets additionally retain their parsed `viewBox` as four finite values `[minX, minY, width, height]`. Raster dimensions are decoded from the imported source. These values are canonical source metadata, not runtime decoder objects, and are embedded with the asset through ELIHK v2 export/import. Legacy assets without `intrinsic` remain valid and use the conservative 640×360 placement fallback. New image instances fit within 80% of the active document bounds, never upscale beyond their intrinsic size, preserve aspect ratio and start centered.


## Native object animation tracks (H2)

ELIHK v2 stores authored object-property animation under `timeline.animationTracks`, separate from `timeline.tracks` (reserved for EDIT media tracks). Existing projects without this optional field normalize to an empty array; the schema version remains 2.

A version-1 track contains stable `id`, `sceneId`, `layerId`, a property (`x`, `y`, `width`, `height`, `rotation` or `opacity`) and ordered `keyframes`. Each keyframe stores a stable ID, integer project frame, finite numeric value and outgoing interpolation (`linear`, `hold`, `ease-in`, `ease-out`, `ease-in-out`). One track is allowed per scene/layer/property. Frames must be unique, ascending and inside project duration. Width/height values are positive; opacity is in [0, 1].

Keyframes are persistent creative state. Current frame, selected object/property/keyframe and playback state remain transient workspace state. Evaluation is deterministic from an explicit project frame and timebase; it creates an ephemeral evaluated scene snapshot for canonical `renderProjectFrame`. Stored layer transforms are not overwritten during playback or export.
