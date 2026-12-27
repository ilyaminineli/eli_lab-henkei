# OUTPUT workspace

OUTPUT is the project delivery and recovery surface. Editable output profiles live in ELIHK; render checkpoints, recorder chunks, quota diagnostics and browser capabilities remain in browser-managed runtime storage.

## Delivery

- SVG still and PNG still use the canonical project-frame renderer.
- PNG sequences render the half-open project frame range through the composed project-frame renderer and package frames with a `render-manifest.json` containing project/scene identity, profile snapshot, resolution, scale, frame rate, color/background settings and per-frame names.
- WebM uses browser `MediaRecorder`, Canvas capture and optional mixed timeline audio. Browser codec support is probed at runtime. Recording chunks are checkpointed outside ELIHK while recording.
- Output profiles carry dimensions, FPS, frame range, color space, alpha/background choice, audio choice, encoder metadata and a tokenized filename template. Supported tokens: `{project}`, `{profile}`, `{scene}`, `{start}`, `{end}`, `{fps}`, `{width}`, `{height}`, `{date}`.
- Background is either `transparent` or a six-digit hex color. Alpha-off profiles default to black; alpha-on profiles default to transparent. PNG and WebM pass the selected profile settings to their Canvas backends.

## Queue recovery and storage

- The IndexedDB queue stores job history, per-frame PNG checkpoints and WebM recorder chunks. A session-memory fallback remains available when IndexedDB is unavailable or a write fails.
- On startup, jobs left in `rendering` or `recording` are marked interrupted. PNG sequence jobs can resume using their frame checkpoints. An interrupted WebM may be recovered as a partial recording when recorder chunks exist; recovery does not claim the missing tail frames were rendered.
- Cleanup removes only terminal history by retention age/count. It does not delete active jobs, paused PNG work or recoverable interrupted recordings.
- OUTPUT exposes browser capability, storage quota and persistent-storage status. Requesting persistent storage is user-initiated and may be declined by the browser.

## Profile contract

`frameCount = endFrameExclusive - startFrame` and `durationSeconds = frameCount / fps`. The end frame is exclusive. Profile validation rejects inconsistent derived values, unsupported formats/codecs, invalid dimensions/FPS, invalid backgrounds and ranges beyond the project timeline.

WebM remains browser-capability dependent. PNG sequence is the portable frame-delivery fallback. Canvas color-space support depends on the browser; unsupported requested color spaces may fall back to the browser default.
