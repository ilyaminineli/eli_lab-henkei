# H0 — Foundation and Architecture Design

## Intent

Establish the local-first foundation for HENKEI, a modular HTML/CSS/JavaScript workstation for Eikyotan mixed-media video art. H0 creates a real application shell and durable project contracts without prematurely implementing scene editing or video processing.

## Goals

- Launch from a local static application.
- Register SCENE, MOTION, MATERIAL, EDIT and OUTPUT as distinct workflows.
- Create, validate, serialize, import and locally persist a versioned project.
- Provide bounded undo/redo snapshots and stable module/event registration.
- Separate project data from transient runtime resources.
- Document architecture, project format, visual principles and roadmap.

## Non-goals

Scene object editing, SVG preset editing, video decoding, multitrack editing, audio mixing, encoding, effects catalog, keyframe engine, cloud sync, telemetry and binary asset bundling.

## Approaches considered

1. **Static native ES modules (selected):** no bundler or runtime dependency; easy to inspect, run locally and keep offline. Browser APIs are isolated behind adapters.
2. **Bundled application:** stronger build tooling but introduces a toolchain before it is needed.
3. **Desktop wrapper:** stronger filesystem integration but conflicts with the requested browser-native editor and adds packaging overhead.

## Constraints and design

Runtime is HTML, CSS and native JavaScript ES modules. No mandatory server, hosting, account or CDN. IndexedDB is the primary local project store; JSON is the portable interchange format. Main development branch remains `main`. Project schema version 1 preserves unknown extension fields. A thin shell delegates to focused project, history, storage, event bus, registry and workspace modules. All five workspace routes are visible; future routes clearly indicate their milestone status.

## Acceptance criteria

- Static application loads with all five workspace routes.
- New projects receive a stable ID, version, timestamps and 1920×1080/30 FPS defaults.
- JSON import validates before replacing the active project; export preserves unknown fields.
- Autosave persists to IndexedDB and restores the last project on reload.
- Undo/redo is bounded, immutable and discards redo after a new edit.
- Registry rejects invalid/duplicate IDs; event bus supports unsubscribe.
- Core automated tests pass with Node's built-in test runner.
