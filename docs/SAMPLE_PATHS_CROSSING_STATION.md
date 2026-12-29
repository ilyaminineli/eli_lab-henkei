# HENKEI Sample — Paths Crossing / Station

**Purpose:** editable nested-composition fixture for the current SCENE renderer, object model and ELIHK persistence.  
**Sample loader:** top-bar **SAMPLE** action.  
**Project:** `PATHS CROSSING / STATION — Eikyotan Study`  
**Document:** 1920 × 1080, 30 FPS, ELIHK v2.  
**Variation seed:** 240713.

## What it is

A constructed Eikyotan station/level-crossing scene made entirely from the native vector and SVG primitive capabilities already supported by HENKEI. It uses no imported raster image, no external asset and no flattened background plate.

Its top-level `MASTER / PATHS CROSSING — STATION` is now a version-1 local Master Layer over a native group. The group remains the structural/rendering primitive; the descriptor adds the sample seed and typed variation slots. It is not yet a reusable linked Smart Scene definition or a multi-instance source.

The master group contains six nested assemblies:

1. **PAPER & FIELD** — paper colour fields, registration frame, deterministic speckle and fibre marks.
2. **STATION & PLATFORM** — distant roofline, station building, windows, sign, supports and platform edge.
3. **TRACKS & CROSSING PATH** — perspective ballast bed, paired rails, seeded sleepers, editable local train carriage and crossing road markings.
4. **SIGNALS & OVERHEAD WIRES** — signal mast, warning lamps, barrier arm and suspended wires.
5. **WAITING FIGURE** — a constructed figure silhouette and ground shadow.
6. **EDITORIAL ANNOTATION** — title, station sign, Japanese crossing label and archival caption.

The scene is authored as nested groups and independent vector layers. The vectors use the current renderer's supported element types: `rect`, `line`, `polygon`, `circle`, `ellipse`, `path` and `text`.

## Deterministic variation

The sample uses the existing seeded random utility. Paper speckles/fibres and rail sleeper placement/weight are generated from independent named derived seeds. The Master Layer PROPERTIES exposes seed, REROLL and independent slot locks for paper grain and railway sleepers. With the same seed, generated geometry is identical; changing the seed regenerates only enabled/unlocked slots, preserving the hierarchy, stable object IDs, transforms and all other authored data. The seed is recorded both in the Master Layer descriptor and `project.extensions["henkei.sample"].variationSeed`.

This is the first sample-specific Master Layer variation prototype, not yet a general variation evaluator or curated asset-variation system. The generator is bounded to the paper and sleeper vector targets.

## Load and inspect

1. Open HENKEI locally.
2. Use **SAMPLE** in the top bar and confirm replacement of the current project.
3. Inspect the 1920 × 1080 stage.
4. Use **EXPORT** to save an editable `.elihk` project.
5. Reopen that file to test the native nested-group round trip.

The layer panel exposes the nested hierarchy with expand/collapse and independent parent/child selection. You can edit a nested child, group/ungroup siblings, drag an object into a group or reorder it, and use OUT to move it one level upward. Canvas drag/resize/rotation/snapping use the selected child's ancestry. The station-sign reparent test verifies its document-space SVG transform remains unchanged.

## What this fixture is testing

- Nested ELIHK v2 group persistence and validation.
- Deep SVG group rendering and sibling order.
- Vector layer placement inside nested parent coordinate spaces.
- Mixed SVG element rendering in one composition.
- Large repeated geometry and deterministic seeded decoration.
- Export/reopen of a fully native, image-free project.
- Nested layer tree, group/ungroup/reparent/reorder, undo/redo and canvas drag isolation.\n- Group blend/isolation, station group-bounds clipping, waiting-figure vector mask, and group drop-shadow through the SCENE inspector.
- Master Layer seed changes and independent variation-slot locks.
- SVG still export and transparent PNG still export at 1×/2×/3×.
- A practical master-scene composition boundary.

Automated coverage is in `tests/paths-crossing-station-sample.test.js` and `tests/browser/asset_browser_smoke.py`.

## Gaps exposed by the sample

| Observed limitation                                                                                                                                                                                            | Capability needed                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| First group compositing slice supports blend/isolation and SVG group boundaries; richer visual regression and performance checks are still open                                                                | C1.5 remaining acceptance: pixel fixtures, nested-scene profiling and preview/SVG/PNG parity |
| Master Layer is local to this project and cannot be reused as a linked source                                                                                                                                  | Smart Scene definition/instance adapter and propagation — C1.6/M2                            |
| A vector layer is selectable as a whole; individual paths, points and text spans are not                                                                                                                       | Vector-object sub-element inspector/editor and path editing — C2                             |
| The paper noise is a list of generated vector dots/lines, not a material                                                                                                                                       | Procedural texture/material layer, bounded grain parameters and render caching — C4          |
| The figure, station and barrier are manually assembled vector geometry                                                                                                                                         | Reusable semantic Eikyotan objects and authored object definitions — C2                      |
| Japanese annotation uses the basic SVG text path; font-family, glyph metrics and advanced vertical typography controls are absent in this renderer adapter                                                     | Typography/text-object model and MV TITLER integration — C2                                  |
| The two sample variation slots are fixed generator rules rather than general asset alternatives                                                                                                                | Generic rule editor, bounded properties and curated compatible asset slots — C1.6/M4–M5      |
| There is no linked reusable scene source around the whole group                                                                                                                                                | Smart Scene source definition, master editing mode and linked scene instances                |
| Group masks currently use one local vector shape and the first blur/drop-shadow SVG backend; source-layer/image masks, compound paths, richer effect controls and MATERIAL integration are not yet implemented | C1.5 remaining mask/effect work                                                              |
| There are no station, railway or train image/video assets in this construction                                                                                                                                 | External image, video and sequence asset workflow — C3                                       |

This should remain a debugging fixture as these capabilities are added. Keep its IDs and seed stable so rendering and save/reopen regressions can be compared over time.

## Master Layer direction

See [Master Layer and Variation Model](MASTER_LAYER_AND_VARIATION_MODEL.md). The top-level group here is only the visual/document placeholder. A real Master Layer should define the editable source of a Smart Scene, expose master properties and variation rules, and allow placed instances to inherit source edits while keeping local overrides.
