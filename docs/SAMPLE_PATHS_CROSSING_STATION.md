# HENKEI Sample — Paths Crossing / Station

**Purpose:** editable nested-composition fixture for the current SCENE renderer, object model and ELIHK persistence.  
**Sample loader:** top-bar **SAMPLE** action.  
**Project:** `PATHS CROSSING / STATION — Eikyotan Study`  
**Document:** 1920 × 1080, 30 FPS, ELIHK v2.  
**Variation seed:** 240713.

## What it is

A constructed Eikyotan station/level-crossing scene made entirely from the native vector and SVG primitive capabilities already supported by HENKEI. It uses no imported raster image, no external asset and no flattened background plate.

Its top-level `MASTER / PATHS CROSSING — STATION` is currently an ordinary native group. It demonstrates a useful master composition boundary, but it is not yet a Smart Scene or a special Master Layer object.

The master group contains six nested assemblies:

1. **PAPER & FIELD** — paper colour fields, registration frame, deterministic speckle and fibre marks.
2. **STATION & PLATFORM** — distant roofline, station building, windows, sign, supports and platform edge.
3. **TRACKS & CROSSING PATH** — perspective ballast bed, paired rails, sleepers and crossing road markings.
4. **SIGNALS & OVERHEAD WIRES** — signal mast, warning lamps, barrier arm and suspended wires.
5. **WAITING FIGURE** — a constructed figure silhouette and ground shadow.
6. **EDITORIAL ANNOTATION** — title, station sign, Japanese crossing label and archival caption.

The scene is authored as nested groups and independent vector layers. The vectors use the current renderer's supported element types: `rect`, `line`, `polygon`, `circle`, `ellipse`, `path` and `text`.

## Deterministic variation

The sample uses the existing seeded random utility. Paper speckles/fibres and rail sleeper placement/weight are generated from named derived seeds. With the same seed the layer data is identical; changing the seed produces another stable arrangement.

This is intentionally a *baked sample-generation* technique, not the final interactive variation system. The seed is recorded in `project.extensions["henkei.sample"].variationSeed`. The current UI does not yet expose a seed field or a REROLL action.

## Load and inspect

1. Open HENKEI locally.
2. Use **SAMPLE** in the top bar and confirm replacement of the current project.
3. Inspect the 1920 × 1080 stage.
4. Use **EXPORT** to save an editable `.elihk` project.
5. Reopen that file to test the native nested-group round trip.

The layer panel currently displays the top-level master group only. This is expected until C1.4 implements hierarchical layer selection. Do not interpret the absence of child rows as missing sample data: the child graph is stored in the group `children[]` arrays and rendered recursively.

## What this fixture is testing

- Nested ELIHK v2 group persistence and validation.
- Deep SVG group rendering and sibling order.
- Vector layer placement inside nested parent coordinate spaces.
- Mixed SVG element rendering in one composition.
- Large repeated geometry and deterministic seeded decoration.
- Export/reopen of a fully native, image-free project.
- A practical master-scene composition boundary.

Automated coverage is in `tests/paths-crossing-station-sample.test.js` and `tests/browser/asset_browser_smoke.py`.

## Gaps exposed by the sample

| Observed limitation | Capability needed |
|---|---|
| Only the master group appears in the current layer list | Recursive layer tree, expand/collapse and child selection — C1.4 |
| Group/child selection cannot route editor gestures through ancestry yet | Hierarchical selection/gesture context using `resolveLayerContext` — C1.4 |
| A vector layer is selectable as a whole; individual paths, points and text spans are not | Vector-object sub-element inspector/editor and path editing — C2 |
| The paper noise is a list of generated vector dots/lines, not a material | Procedural texture/material layer, bounded grain parameters and render caching — C4 |
| The figure, station and barrier are manually assembled vector geometry | Reusable semantic Eikyotan objects and authored object definitions — C2 |
| Japanese annotation uses the basic SVG text path; font-family, glyph metrics and advanced vertical typography controls are absent in this renderer adapter | Typography/text-object model and MV TITLER integration — C2 |
| Changing the sample seed requires rebuilding the sample project | Master Layer variation controls with deterministic seed and explicit variation rules |
| There is no linked reusable scene source around the whole group | Smart Scene source definition, master editing mode and linked scene instances |
| Group opacity renders, but blend/isolation/mask/clipping/effect boundaries are not implemented | C1.5 |
| There are no station, railway or train image/video assets in this construction | External image, video and sequence asset workflow — C3 |

This should remain a debugging fixture as these capabilities are added. Keep its IDs and seed stable so rendering and save/reopen regressions can be compared over time.

## Master Layer direction

See [Master Layer and Variation Model](MASTER_LAYER_AND_VARIATION_MODEL.md). The top-level group here is only the visual/document placeholder. A real Master Layer should define the editable source of a Smart Scene, expose master properties and variation rules, and allow placed instances to inherit source edits while keeping local overrides.
