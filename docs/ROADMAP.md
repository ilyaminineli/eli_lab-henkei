# HENKEI — Development Roadmap

**Project:** HENKEI / 変形 · **Status:** Active development · **Current milestone:** H1 — Scene Studio

## Product direction

HENKEI is a standalone local-first creative workstation for Eikyotan mixed-media video art. Scene construction, motion, material processing, video editing and rendering are distinct workflows sharing one project model and one canonical rendering engine.

1. **SCENE** — composition, layers, SVG elements and visual arrangement.
2. **MOTION** — keyframes, procedural animation, deformation and transitions.
3. **MATERIAL** — footage, image sequences, SVGs, textures and analogue processing.
4. **EDIT** — multitrack video/audio editing, cuts, transitions and synchronization.
5. **OUTPUT** — frame rendering, video encoding, export presets and delivery.

## Milestones

### H0 — Foundation and architecture

- [x] Versioned project schema and validation.
- [x] Application shell and five-workspace navigation.
- [x] IndexedDB local persistence and portable JSON project files.
- [x] Bounded undo/redo history.
- [x] Event bus and module/workspace registries.
- [x] Architecture, project-format, workspace and philosophy documentation.
- [x] Automated foundation, scene, preset, parameter-editing and explicit-save tests (latest CI run pending).
- [ ] Browser smoke test for local launch, explicit save/restore and JSON import/export.
- [x] Explicit project save; editing marks the project unsaved instead of writing automatically.

**Exit:** Local launch; create/restore/import/export a project; five workspace routes; core tests pass. Browser smoke test remains outstanding. Projects are saved only on explicit request; no scene is silently persisted while editing.

### H1 — Scene Studio

- [x] Composition canvas and coordinate system (SVG viewBox and project dimensions).
- [x] Layer model, selection and basic property inspector.
- [x] SVG primitive rendering (rectangle, ellipse and text).
- [x] Immutable layer add, update, remove and reorder operations.
- [x] SVG preset registry and parameterized vector layers (registration frame, geometric plate, title plate).
- [x] Editable preset parameters and palette controls.
- [x] Initial reusable object library: crop marks, double frame, center target, modular grid, film frame, paper label, perspective grid, rounded frame, notched frame and torn paper.
- [x] Arithmetic-safe geometry expressions for parameterized SVG assets.
- [x] Separate composition preset registry from the reusable object registry.
- [ ] Expand object browser with searchable categories, thumbnails, favorites and user-defined objects.
- [x] Add SVG path-based objects, rounded/clipped/torn frames from the reference sheets.
- [ ] Add non-destructive distress masks and texture passes.
- [ ] Add guide/overlay layer semantics so measurement aids can be toggled independently of visible artwork.
- [ ] External image import and source records.
- [ ] Composition dimensions and aspect-ratio presets.
- [ ] PNG export through the canonical renderer.

### H2 — Transformation Engine

- [ ] Frame/time model and keyframes.
- [ ] Interpolation and easing.
- [ ] Motion presets and procedural transforms.
- [ ] SVG animation.
- [ ] Deterministic frame evaluation and playback.

### H3 — Analog Material Engine

- [ ] Video and image-sequence sources.
- [ ] Non-destructive effect stack.
- [ ] Source-specific grain, photocopy and surface treatments.
- [ ] Transport, exposure, signal and geometric effects.
- [ ] Masks, mattes and compositing.

### H4 — Video Editor

- [ ] Multitrack timeline.
- [ ] Video, image, image-sequence and audio clips.
- [ ] Frame-accurate trim, split and placement.
- [ ] Linked and nested scene compositions.
- [ ] Transitions, markers and synchronization.

### H5 — Rendering and Delivery

- [ ] Deterministic render queue and frame-sequence export.
- [ ] WebCodecs video export where supported.
- [ ] Tested fallback encoding path.
- [ ] Audio/video muxing and synchronization.
- [ ] Render cancellation, recovery and diagnostics.

### H6 — Eikyotan Production Environment

- [ ] Integrated visual-family presets.
- [ ] Expanded SVG and Japanese typography systems.
- [ ] Advanced experimental compositing.
- [ ] Procedural scene generation.
- [ ] End-to-end Eikyotan production workflows.

## Architectural invariants

- Local-first: no account, cloud storage or hosted runtime is required.
- Source assets remain recoverable; effects are non-destructive.
- Workspaces remain modular and operate on shared project data.
- Preview and export evaluate the same canonical project model.
- Frame evaluation is deterministic for a given project, timestamp and seed.
- Project files are versioned and preserve unknown extension fields.
- UI state, project data, rendering and persistence have separate ownership.
- Runtime handles, decoded media, workers and GPU resources are never serialized.

Milestones are delivered in order. H0 establishes contracts; it does not prematurely implement the scene editor, video decoder, effects catalog or encoder.
