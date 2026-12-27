# HENKEI — Object Geometry, Scene Editability and Port Gap Audit

**Date:** 2026-12-26  
**Audited HENKEI revision:** `12fb3e9304afaa3eeeae57bd0f14bdaa3767084c`  
**Sources inspected directly:** `eli_lab-test-hub` and `eli_lab-mv-titler`, main.

This audit reprioritizes H1. Canvas zoom/pan is deferred until geometry and drop-coordinate handling share a stable contract.

## 1. Object boundary audit

HENKEI currently treats `x`, `y`, `width`, and `height` as a universal transform rectangle. `renderTransformControls` draws an unrotated rectangle from those values; `resizeLayer` edits those axes directly; `snapTransform` compares the same unrotated rectangles. This is a useful frame model, but not a complete description of what is visibly painted.

| Family                             | Current boundary source                          | Finding                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Rectangle / ellipse                | Explicit layer width/height                      | Frame is defined, but selection outline/handles do not rotate with the object.                                                              |
| Text primitive                     | Default 400×80 box; SVG baseline at y + fontSize | Not content-aware. Font, string length, tracking and glyph metrics can underfill or exceed the box.                                         |
| Preset vectors (10 definitions)    | Preset width/height and sourceWidth/sourceHeight | Uses the preset artboard, not calculated visible geometry. Strokes may extend beyond paths; empty artboard margins may be intentional.      |
| Imported PNG/JPEG/WebP             | Hard-coded 640×360 placement frame               | Asset records have no intrinsic pixel dimensions. Non-16:9 images are contained in an arbitrary frame; transparent margins remain included. |
| Imported SVG                       | Same 640×360 image-layer frame                   | Sanitized SVG is retained, but viewBox/intrinsic dimensions are not extracted. It is placed as an image, not an editable path graph.        |
| Test Hub scene plate               | Full active document dimensions                  | Correct logical background frame. Internal architecture is not independently selectable.                                                    |
| Test Hub Logo/Title/Text/Countdown | Full active document dimensions                  | Correct composition surface, but misleading as visible-content bounds for transparent Logo/Title/Text.                                      |
| Rotated objects                    | Original unrotated frame                         | Rendered content rotates, but selection controls and snapping do not. Resize deltas remain in document axes.                                |

### Bounds contract

Keep four distinct concepts; do not replace a useful transform frame with one auto-trimmed rectangle:

1. **Source bounds:** intrinsic asset/viewBox or renderer coordinate space.
2. **Frame bounds:** stable editable transform box stored on the layer; anchor for scale, rotation and placement.
3. **Visual bounds:** actual painted region inside the frame (vector geometry, measured glyphs, raster alpha bounds or renderer-provided content bounds); use for selection/hit testing where appropriate.
4. **Effect bounds:** visual bounds expanded by stroke, blur, glow, shadow or other effect reach; use for clipping/collision feedback, not as a replacement for frame bounds.

Add one tested resolver that returns local and transformed document-space bounds. Rotate selection handles with the frame; resize in local axes. Make snapping use a consistent frame/visual-bound policy.

Per-family requirements:

- **Raster:** decode and persist intrinsic width/height. Fit initial placement to a sensible maximum while preserving aspect. Keep source pixels; optional alpha-content bounds are metadata, not destructive cropping.
- **SVG:** extract width/height and viewBox during import. Preserve sanitized source and source bounds. Do not claim SVG image placement is editable paths.
- **Vector presets:** calculate content bounds from rect/ellipse/circle/line/polygon/text elements and stroke widths. Preserve artboard frame where margins are intentional.
- **Text:** use font metrics and multiline/ruby layout. MV Titler's renderer already returns a rotated text region; reuse the algorithmic approach, not its DOM/private app state.
- **Compositions:** retain full composition frame, but have each renderer expose content bounds for selection; these may vary with text, artwork, motion and frame.
- **Scene plates:** retain full-document frame; add editable pass/component metadata rather than inferring bounds from a flattened raster.

## 2. Object library: overlay and drag/drop

The current `#asset-browser` is a `details` element in normal document flow between the workspace heading and studio layout. Opening it pushes the canvas and inspector down.

Target:

- Non-modal floating panel anchored to a Library toggle; it reserves no layout space and does not resize/reflow the canvas.
- Outside the panel, pointer events reach the canvas normally.
- Preserve search, categories, counts, keyboard navigation and click-to-add/apply.
- Placeable entries are draggable with a stable HENKEI item ID in the drag payload, not DOM text or serialized object snapshots.
- Canvas drops convert screen coordinates through SVG `getScreenCTM().inverse()` and call existing add handlers/project-session paths.
- OS file drops use the existing import/sanitization/asset pipeline.
- Palette/effect entries are selected-layer actions, not objects; keep them non-draggable and compatibility-checked.
- Scene plates and full-frame compositions remain full-document insertions; ordinary shapes, presets and imported media use the drop point as placement anchor.
- A drag beginning in the panel must not initiate canvas transform/pan. Closing the panel must not change project data or canvas geometry.

## 3. Test Hub Scenes: source composition and editability

The source Scenes section is not a set of independent SVG objects. Its 36 scene identities dispatch to 36 branches of one Canvas 2D `drawArchitecture` function. The shared source `draw(now)` loop composites these passes in order:

1. Gate weave / small global transform.
2. Background gradient, moving optical haze and registration lines.
3. Scene-specific architecture branch.
4. Conditional snow / airborne flecks.
5. Conditional low fog.
6. Drifting dust and fine scratch.
7. Moving edge light leak.
8. Film grain and paper veil.
9. Vignette and frame edge.
10. Previous-frame dissolve on scene selection (a UI transition, not a steady-state scene component).

HENKEI extracted the architecture and shared frame renderer, but each insertion is still one native full-frame `scene-plate` layer. The inspector edits palette, loop duration, grain seed, palette-role overrides and effects; it does not expose architecture objects or individual source passes. It is editable as a preset instance, not deeply editable as a scene construction.

Required native direction:

- Separate stable passes for background/optical underlay, architecture, environment and film finish.
- Persist pass visibility, opacity, blend mode and supported parameters per instance.
- Refactor architecture branches into stable named components where practical (room shell, objects/furniture, lighting, landscape/foreground), retaining source geometry and IDs.
- Keep source preset as reproducible recipe; instance edits are overrides and never mutate global registries.
- Keep scene content text-free; titles/captions remain independent project layers/tracks.
- Preserve explicit-frame determinism and ELIHK round-trip.
- Do not flatten scenes to imported PNGs or claim full editability from palette/loop controls alone.

## 4. Post-production above the whole composition

In the source, the finish pass is drawn after architecture, weather, dust and light leak; grain, paper veil, vignette and frame edge affect the whole scene canvas.

In HENKEI, finish effects execute inside the `scene-plate` renderer before that layer is appended. Other project layers (titles, text, images, vectors) are rendered above it and are not affected. The effect registry defines a `post-composition` stage, but `test-hub-scene-frame.js` does not invoke it.

This is a real gap. Add a **scene-level final post-processing stack** after all visible scene layers are composited. Persist it in the canonical scene/project model, evaluate it at an explicit frame, and share it between preview and OUTPUT. Keep per-layer material effects separate. Do not attach the final finish only to the background plate.

## 5. Test Hub: renderer ports versus authoring workflows

The source exposes Titles, Logo, Countdown, Scenes and Texts sections. HENKEI has renderer/data ports as native layers, not all source workflow/UI ports. This is intentional at the application-shell level, but authoring capability still needs native homes.

Gaps:

- Test Hub Title Studio's custom SVG upload/selection is not a normal asynchronous HENKEI asset workflow.
- Logo/Title/Text/Countdown have basic inspectors, not equivalent source studio authoring flows.
- MATERIAL edits scene-plate effects only; composition effects can be stored/rendered but lack a unified inspector.
- Scene architecture remains monolithic.
- Source live preview/recording UI is intentionally not ported; HENKEI should use its shared timeline and OUTPUT pipeline.
- Browser visual/pixel parity is not established; command-trace hashes are not pixel comparisons.

## 6. MV Titler: separate and incomplete integration

MV Titler is not the same as Test Hub's event-title renderer. It is a subtitle-first cue authoring system. Inspected capabilities include:

- SRT/SBV parsing; preserved Unicode, spaces and line breaks.
- Per-cue text/timing, editable cue list, playback/jump and per-cue transforms.
- Seeded style generation, font strategy/pool/placement, per-cue overrides and diagnostic manifests.
- Character/word/line motion targets, stagger directions, motion profiles, easing and spring controls.
- Japanese ruby syntax and dictionary furigana; original cue text remains separate from generated `rubyText`.
- Horizontal and true vertical Japanese rendering, fit modes, CJK line layout and Japanese-capable font fallback.
- Imported fonts, background/palette, intensity and layout controls.
- PNG still per cue, ZIP of cue PNGs, deterministic WebM/MP4 delivery.

HENKEI currently lacks the native cue/timeline model, SRT/SBV import, ruby/furigana workflow, vertical Japanese editor, imported-font manager, per-cue motion controls and cue PNG delivery. The Test Hub Text composition's three tracks/five layouts are not a replacement.

Native direction: port parser, cue model, generator, layout/bounds and deterministic renderer into the shared HENKEI project. Keep source text, timing, ruby markup/generated readings, style, font references and motion independently editable. Connect cue timing to the canonical frame engine. Do not port the standalone shell or private `window.ELI*` state. A dedicated TYPE authoring workspace is worth considering, provided it is a view over the shared project/timeline.

## 7. PNG still output

OUTPUT currently has an SVG still exporter and profile metadata for SVG still, PNG sequence and WebM. It has no dedicated PNG still exporter. Add a PNG still profile/action that rasterizes the canonical project frame at chosen dimensions and preserves alpha where requested. Keep SVG SOURCE as an optional separate deliverable.

## 8. Revised execution order

1. H1 geometry contract and intrinsic raster/SVG dimensions; then rotated controls/local-axis resize/snap.
2. H1 floating object library and canvas/OS drag/drop.
3. H1 editable Test Hub passes/components and scene-level final post-processing.
4. H2 MV Titler cue/ruby/font/motion model and TYPE authoring surface.
5. H5 PNG still output; SVG SOURCE optional.
6. Resume canvas zoom/pan/fit after geometry and drop-coordinate conversion share the same transform model.

This audit changes documentation only; implementation begins with the geometry resolver.

## Implementation update — integrated geometry and source-editing scope

The shared geometry contract has moved beyond its foundation stage: the resolver is now connected to transform controls, local-axis resize, pointer hit-testing and rotated-frame snapping. Intrinsic raster/SVG metadata is read from the canonical asset record and image aspect-fit viewports are calculated without claiming alpha-tight content bounds. The outstanding limits remain: exact path/curve geometry, measured text, alpha trim, clipping/masks and full effect reach.

The “Open original” requirement is now defined across preset-backed source types. Test Hub scenes, native compositions and vector presets must share one editable-source model with linked instances and per-instance overrides. The current scene-only smart-object implementation is the first source adapter, not the final architecture.



## 9. Geometry-provider convergence — implementation update (2026-12-27)

The competing geometry contracts have now been reconciled:

- `js/scene/transform/resolve-layer-bounds.js` remains the only production authority used by transform controls, resize, hit testing and snapping.
- `js/scene/geometry/resolve-layer-bounds.js` is now a compatibility facade. It maps its earlier options into the production resolver instead of performing a second transform/bounds calculation.
- The production resolver consumes native vector geometry from `measureVectorElements` and accepts precomputed plain-data `geometryMeasurement` records (source, visual and effect bounds plus completeness metadata) for browser-measured SVG, raster alpha and renderer content.
- Native vector paths supported by the current path parser are usable by hit-testing/selection; control-point hull results are explicitly approximate. Unsupported commands such as SVG elliptical arc (`A`) remain incomplete and fall back to the stable frame instead of asserting false precision.
- SVG-style `stroke-width` is included in geometry measurement even when a source element omits a separate `stroke` field, preserving existing HENKEI preset semantics.
- Typography is approximate unless usable width, ascent and descent metrics are all supplied. Grapheme-aware estimates remain available for fallback but are not labelled exact.
- Raster decoding and SVG DOM measurement remain outside pointer-move/hit-test operations. The resolver consumes previously computed plain-data measurements; it does not decode source assets on the interaction hot path.
- Provider-to-production integration tests now cover native vector strokes, conservative curves, raster alpha mapping, SVG source/viewBox mapping, unsupported geometry fallback and compatibility facade behaviour.

**Verification:** the geometry convergence commit family culminated at `17a848634bb952a3d8c09fe53075422b6bc26f39`; GitHub Actions run [#789](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52030870905) passed the full unit suite, JavaScript syntax checks and the Chromium object-library smoke test. The subsequent browser test extension for vector and composition source editors is tracked separately in the continuation handoff.

Remaining geometry limits: arc commands and more complex SVG transforms/filter/clip/mask interactions are not exact; provider measurement for imported SVG/raster must be scheduled/cached by the asset lifecycle before use; registered effect-specific expansion still needs a complete per-effect contract; nested group geometry is part of the upcoming C1 composition system.


## 10. Source-editor browser acceptance — complete (2026-12-27)

The Chromium browser smoke workflow now covers the two source-editor families that previously had model/source tests but no browser-level acceptance:

- **Vector preset:** insert Registration Frame from the SCENE library, open its original definition, change a source default width, return to the instance and verify the effective instance width reflects the new inherited default.
- **Native composition:** insert Logo / Motion, open the original composition definition, change the shared duration parameter, return to the placed instance and verify the effective instance duration reflects the updated source definition.
- The workflow verifies source/instance mode transitions through the actual browser UI and runs alongside the existing scene-plate source editor, material palette, imported asset, keyboard interaction and responsive library checks.
- A test-harness issue was resolved by explicitly switching the library back to ALL after the material-palette interaction and asserting the active category before looking up the next entry. The underlying hidden option registry contained the entries; the browser had retained the prior active category.

**Verification:** GitHub Actions [#799](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52031456517) passed on `3f9372f0f22677150c107b196a8eb495ddb50542`, including Node tests, syntax checks and the Chromium smoke test. Both the geometry convergence card and this browser-acceptance item are marked complete on the HENKEI Trello board.

The next work is no longer a foundation acceptance task: proceed to C1.1 in [Native Object and Composition Model](NATIVE_OBJECT_COMPOSITION_MODEL.md).
