# H0 Foundation Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Deliver a local-first HENKEI shell with versioned project data, persistence, history and modular workspace registration.

**Architecture:** Native ES modules separate project, history, persistence, event bus, registry and workspace metadata. A small DOM shell composes these services without owning their internal behavior.

**Tech Stack:** HTML, CSS, native JavaScript modules, IndexedDB, Node.js built-in test runner.

**Spec:** `docs/superpowers/specs/2026-12-26-h0-foundation-design.md`

## Global Constraints

- No build step or third-party runtime dependency.
- Main branch remains `main`.
- IndexedDB stores project content; localStorage stores only the last active project ID.
- JSON import/export preserves unknown extension fields.
- Runtime resources are excluded from project serialization.

## Review Focus

- IndexedDB unavailable or blocked: surface a readable save failure without losing in-memory state.
- Malformed JSON or unsupported schema version: reject import without replacing the current project.
- Empty or whitespace-only project names: normalize safely.
- History limit and edits after undo: do not expose stale redo snapshots.
- Unknown extension fields: retain through round-trip.

## Tasks

### Task 1 — Project contracts and persistence

Files: `js/core/project.js`, `js/core/storage.js`, `schemas/project.schema.json`, project/storage tests.

Interfaces: `createProject(options)`, `validateProject(project)`, `serializeProject(project)`, `parseProject(source)`, `createProjectStore({adapter})`.

- [x] Define project and storage tests first.
- [x] Verify missing modules cause the tests to fail.
- [x] Implement project model, validation, serialization and storage adapter.
- [x] Verify the core suite in the local Node test harness (10/10 passing).

### Task 2 — Shared core services

Files: `js/core/history.js`, `js/core/registry.js`, `js/core/event-bus.js`, `js/core/workspaces.js`, service tests.

Interfaces: `createHistory(initialState, {limit})`, `createRegistry(kind)`, `createEventBus()`, `workspaceRegistry`.

- [x] Define service tests first and observe expected missing-module failures.
- [x] Implement immutable bounded history, stable registries and event subscriptions.
- [x] Verify the core suite in the local Node test harness (10/10 passing).

### Task 3 — Workstation shell and documentation

Files: `index.html`, `css/core.css`, `js/app.js`, `README.md`, `docs/ROADMAP.md`, architecture/design/project/workspace docs.

- [x] Implement five-workspace navigation and reserved states.
- [x] Connect new/open/export, autosave, restore and undo/redo controls.
- [x] Register roadmap and architecture contracts.
- [x] Run the core test suite (10/10) and JavaScript syntax checks in the local verification harness.
- [ ] Perform browser smoke test against the live repository files.

## Completion criteria

All core tests pass, module imports resolve, project JSON round-trips, and the repository contains the registered roadmap and H0 architecture documents.
