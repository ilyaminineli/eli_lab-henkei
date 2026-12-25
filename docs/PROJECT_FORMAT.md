# HENKEI — Project Format

## Version 1

Portable projects are UTF-8 JSON files with the `.henkei.json` suffix.

- `schemaVersion`: format version; H0 uses 1.
- `id`: stable project identifier.
- `name`: editable title.
- `createdAt`, `updatedAt`: ISO 8601 timestamps.
- `settings`: composition dimensions and frame rate.
- `assets`: source asset records (empty in the H0 shell).
- `scenes`: scene graph roots (empty in the H0 shell).
- `timeline`: duration in frames and ordered tracks.
- `extensions`: namespace for forward-compatible extensions.

Unknown fields survive JSON import/export. Runtime-only resources such as decoded images, DOM elements, workers, object URLs, canvas contexts and GPU handles are excluded.

## Defaults

- Canvas: 1920 × 1080.
- Frame rate: 30 FPS.
- Initial timeline duration: 300 frames.
- Schema version: 1.

## Persistence and portability

IndexedDB stores snapshots locally in the current browser profile. localStorage stores only the last active project ID. Explicit export downloads project JSON. Import validates before replacing the active project. H0 exports do not embed binary source assets; asset bundling is a later milestone.
