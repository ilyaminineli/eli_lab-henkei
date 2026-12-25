# HENKEI — Architecture

## Runtime

Static HTML/CSS/JavaScript using native ES modules. It runs locally in a modern browser. No application server or remote service is required. Browser security restrictions may require an optional localhost launcher for selected file APIs; the app must not depend on a hosted backend.

## Ownership boundaries

- `core/project`: versioned serializable project model and validation.
- `core/history`: immutable undo/redo snapshots.
- `core/storage`: local persistence adapters and project storage.
- `core/event-bus`: domain events without direct module coupling.
- `core/registry`: stable registration and lookup for pluggable modules.
- `core/workspaces`: five workflow descriptors.
- `scene`, `motion`, `materials`, `editing`, `export`: future domain modules.

Modules communicate through explicit functions, descriptors and named events. A module must not reach into another module's private DOM or state.

## Project and runtime state

Serializable state includes identity, settings, source asset records, scenes, timeline data and extension namespaces. Runtime-only state includes DOM nodes, decoded media, object URLs, workers, animation clocks, caches, canvas contexts and GPU resources. Runtime resources are reconstructed after project load.

## Rendering contract

Canonical future interface: `renderFrame(project, timestamp, renderContext)`. It evaluates a frame from project data and timestamp without depending on previously rendered frames. Playback may optimize work but cannot introduce a different visual interpretation from export. Canvas 2D is the initial renderer; WebGL is optional for effects that benefit from GPU execution.

## Persistence

IndexedDB is the primary browser-local project store. Portable project JSON is the H0 interchange format. Binary asset bundling is deferred. Autosave writes local snapshots; explicit export downloads JSON.

## Extension and performance policy

Unknown project fields and extension namespaces survive parse/serialize. Migrations are explicit and versioned; they never rewrite source material. Expensive raster, decode and export work must not block UI interaction. Later workers use bounded queues and latest-request-wins revision checks. H0 introduces no worker without a concrete workload.
