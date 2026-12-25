# HENKEI — Architecture

## Runtime

Static HTML/CSS/JavaScript using native ES modules. No application server, build step or remote runtime dependency is required.

## Dependency direction

`shared → core → domain → app`. Lower layers never import higher layers. DOM access belongs to UI adapters. Project/domain logic remains pure and independently testable.

## Module granularity

- One exported function or one cohesive class per implementation module.
- Micro-operations with independent meaning, reuse or tests live in their own files (for example ID creation, DOM querying, project validation and SVG node creation).
- No catch-all `utils.js` or monolithic service files.
- Barrel files are compatibility/public entry points only; implementation stays in focused leaf modules.
- Tests mirror module ownership and test behavior at the smallest useful boundary.
- Do not split meaningless private expressions merely to increase file count; the boundary must have a stable responsibility and contract.

## Ownership boundaries

- `shared`: generic clone, ID and isolated DOM primitives.
- `core/project`: project factory, validation, parsing and serialization.
- `core/history`: bounded immutable history.
- `core/storage`: IndexedDB adapter and project-store facade.
- `core/events`, `core/registry`: event subscriptions and descriptor registration.
- `scene/model`: scene/layer factories and immutable layer operations.
- `scene/render`: SVG node creation and deterministic scene rendering.
- `scene/ui`: DOM bindings and transient selection state.
- `app`: startup, project controls and workspace routing.

A module must not reach into another module's private DOM or state. Prefer direct calls within a domain; use named events only for genuinely decoupled cross-domain notifications.

## Project and runtime state

Serializable state includes identity, settings, source asset records, scenes, timeline data and extension namespaces. Runtime-only state includes DOM nodes, decoded media, object URLs, workers, animation clocks, caches, canvas contexts and GPU resources. Runtime resources are reconstructed after project load.

## Scene and rendering contract

A scene owns dimensions and an ordered layer array. Layer data contains stable IDs, type, transform and source-specific properties. The SVG renderer evaluates the ordered model into SVG nodes; it does not mutate the project. The same scene model will later feed the canonical frame renderer used by preview and export.

Canonical future interface: `renderFrame(project, timestamp, renderContext)`. A frame is evaluated from project data and timestamp without depending on previously rendered frames. Playback optimization must not change export interpretation.

## Persistence

IndexedDB is the primary browser-local project store. Portable project JSON is the interchange format. Binary asset bundling is deferred. Runtime handles are never serialized.

## Performance and integrity

Effects remain non-destructive. Source assets remain recoverable. Migrations are explicit and versioned. Expensive raster, decode and export work must not block UI interaction. Later workers use bounded queues and latest-request-wins revision checks.
