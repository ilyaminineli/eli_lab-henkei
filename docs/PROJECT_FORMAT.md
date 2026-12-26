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
