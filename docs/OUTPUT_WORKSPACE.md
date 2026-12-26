# OUTPUT workspace

OUTPUT is the project delivery configuration surface. It currently has two distinct responsibilities:

1. **Still-frame delivery:** render one selected scene/frame through the canonical `renderProjectFrame()` path and serialize the resulting SVG. Composition Canvas output is embedded as PNG imagery inside that SVG.
2. **Output profile metadata:** persist named delivery targets in `project.outputProfiles`. Profiles carry a versioned format, dimensions, color space, FPS, half-open frame range, derived frame count/duration, alpha/audio flags and encoder/container/MIME/codec/bitrate metadata.

## Profile contract

- `svg-still`: one frame, SVG container, `image/svg+xml`, available serializer metadata.
- `png-sequence`: a project frame range, PNG sequence container, `image/png`, planned exporter metadata.
- `webm-video`: a project frame range, WebM container, VP9 video metadata and optional Opus audio metadata, planned exporter metadata.

`frameCount = endFrameExclusive - startFrame` and `durationSeconds = frameCount / fps`. The end frame is exclusive. Validation rejects inconsistent derived values, unsupported formats/codecs, invalid dimensions/FPS, and ranges beyond the project timeline.

The profile editor writes through the canonical project session and survives ELIHK v1 serialization/migration. Profile metadata is descriptive at this stage: the current SVG still button uses project settings and the frame input, not profile overrides. PNG-sequence and WebM exporters, audio muxing and profile-driven output execution remain incomplete. Do not describe planned encoder metadata as implemented export capability.
