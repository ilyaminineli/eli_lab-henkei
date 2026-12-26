# HENKEI — Native Project Format

## ELIHK v1

The native extension is .elihk. Like eli_lab MV TITLER's .elimv, it is a versioned UTF-8 JSON project document, not a ZIP container or opaque binary.

The root identifies the native format with format: "ELIHK" and formatVersion: 1. The application schema remains separately versioned through schemaVersion. This keeps the file envelope and creative project model independently evolvable.

- settings: document dimensions, aspect ratio, frame rate and color space.
- assets: source records. Embedded image/vector sources use data URLs so one .elihk file is portable.
- scenes: placed objects reference assets by stable assetId; they do not duplicate source data.
- timeline: duration in frames and tracks.
- extensions: namespaced forward-compatible data.

Legacy .henkei.json project files remain importable. They are migrated in memory to ELIHK v1 conventions; the original file is not rewritten until explicit export.

Runtime-only resources (decoded images, DOM nodes, object URLs, workers, canvas contexts and GPU handles) are never serialized.

SVG import strips scripts, foreign objects, event handlers and external references before the source is embedded. This is a security boundary, not a lossy vector conversion.

## Layer effect stacks

Scene-plate layers may carry an optional `effects` array. Each entry is a serializable, versioned descriptor containing a stable instance ID, effect type/version, enabled state, stage, order, optional seed and JSON-compatible parameters. Descriptors contain no renderer functions or runtime resources. The runtime registry resolves their effect types and backend implementations.

ELIHK v1 projects without an `effects` field remain valid. On newly created Test Hub scene plates, the source-matching analogue stack is stored explicitly so its settings travel with the project and can be edited independently per layer. The Canvas grain texture remains a runtime cache and is never serialized.

## Native composition layers

Logo, Title and Text Insert compositions use one versioned native layer type rather than workspace-local state. A composition layer stores `compositionVersion`, `sourceLibrary`, `compositionType`, `rendererId`, `rendererVersion`, `parameters`, `effects`, `durationFrames` and `timebase` alongside the shared transform/visibility fields. The renderer identity is validated against the registered composition type.

`parameters` contain authored copy, track typography, layout, palette, motion and other JSON-compatible settings. They are independent per layer and survive ELIHK v1 serialization. Canvas surfaces, Path2D objects, CanvasPattern instances, decoded artwork, DOM nodes and runtime renderer registries are never serialized. The native composition adapter resolves those runtime resources at the render boundary and emits the same SVG image-layer representation for SCENE preview and OUTPUT still export.

The composition effect array uses the same serializable descriptor contract as scene-plate effects. Renderer functions and decoded resources remain runtime-only.

## Output profiles

Projects may contain an `outputProfiles` array. Each profile is versioned and stores a named output target: format (`svg-still`, `png-sequence` or `webm-video`), dimensions, color space, FPS, a half-open frame range (`startFrame`, `endFrameExclusive`), exact derived `frameCount` and `durationSeconds), alpha/audio flags and encoder metadata (id/version/status, container, MIME type, codecs and bitrates).

`frameCount` is always the difference between the exclusive frame range bounds; `durationSeconds` is `frameCount / fps`. Validation rejects inconsistent values and ranges outside the project timeline. SVG still metadata is marked available; PNG sequence and WebM encoder metadata are marked planned. These planned profiles are persistent specifications only—their exporters are not implemented. The current SVG still button continues to use project settings and the frame input; profile overrides are not yet applied to it.

## Intrinsic image geometry

Image and vector asset records may include an optional `intrinsic` object containing positive finite `width` and `height` values in source display units. Sanitized SVG assets additionally retain their parsed `viewBox` as four finite values `[minX, minY, width, height]`. Raster dimensions are decoded from the imported source. These values are canonical source metadata, not runtime decoder objects, and are embedded with the asset through ELIHK v1 export/import. Legacy assets without `intrinsic` remain valid and use the conservative 640×360 placement fallback. New image instances fit within 80% of the active document bounds, never upscale beyond their intrinsic size, preserve aspect ratio and start centered.
