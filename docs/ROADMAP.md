# HENKEI — Development Roadmap

**Project:** HENKEI / 変形 · **Status:** Active development · **Current milestone:** H1 — Scene Studio

H0 is treated as a usable baseline for parallel development, not a release-complete milestone. Remaining integrity, browser QA and theme cleanup tasks stay in the maintenance lane; they do not block H1–H5 work.

## H0 — Shared foundation

- [x] Six-workspace application shell and navigation (SCENE, SCENES, MOTION, MATERIAL, EDIT, OUTPUT).
- [x] ELIHK v1 native JSON identity and import/export path, retaining legacy JSON import.
- [x] Document aspect-ratio presets and dimension propagation to scene coordinate spaces.
- [x] Shared asset records and image/vector placed-object references.
- [x] PNG/JPEG/WebP/SVG insertion path into SCENE with SVG sanitization.
- [x] Transform validation, positional snapping, configurable angle snapping and reusable alignment math.
- [x] Dark/light theme tokens and persisted application theme.
- [x] Draft surfaces for MOTION, MATERIAL, EDIT and OUTPUT.
- [x] Direct manipulation: drag, eight resize handles, rotation handle and live preview.
- [x] Visible smart alignment guides during object movement.
- [ ] Configurable snap controls and theme token migration.
- [ ] Asset integrity, size limits, duplicate detection and missing-source recovery.
- [ ] Browser integration tests for import, theme, dimensions and .elihk round-trip.

## H1 — Scene Studio
- [ ] Unified searchable object/asset browser (presets, guides, vectors, images, materials and generated objects).
- [x] Dedicated SCENES workspace with the complete 36-entry Test Hub scene preset registry and original five groups.
- [ ] Port Test Hub's 36 scene renderers into native HENKEI scene-plate layers and insertion workflow.
- [x] Adapt composition presets to the active document dimensions and aspect ratio at insertion.
- [x] Display the document frame boundary, corner marks and 5% safe-area guide in the canvas.
- [ ] Grouping, clipping, masks and non-destructive effects.
- [x] Full transform UI with bounds, resize/rotation handles and frame alignment presets.
- [ ] Canvas zoom, pan and fit-to-document.
- [ ] Layer visibility and lock controls.
- [ ] Object metadata, lock/visibility and guide semantics.
- [ ] PNG and SVG export through the canonical renderer.

## H2 — Motion
- [ ] Frame model, keyframes, interpolation, easing, procedural transforms and deterministic playback.
## H3 — Material
- [ ] Video/image-sequence sources, non-destructive effect stack, masks, compositing and analogue treatments.
## H4 — Edit
- [ ] Multitrack timeline, clips, trim/split, transitions and synchronization.
## H5 — Output
- [ ] Deterministic render queue, frame sequences, WebCodecs video, audio muxing and recovery.

## Invariants
- Local-first; no hosted runtime or account required.
- Source assets remain recoverable and effects remain non-destructive.
- Every placed object has a source/type contract and shared transform contract.
- Preview and export evaluate the same canonical project.
- ELIHK is versioned, inspectable UTF-8 JSON; unknown extension fields survive.
- Runtime handles are never serialized.
