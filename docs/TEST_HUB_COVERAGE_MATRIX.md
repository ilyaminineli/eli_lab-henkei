# Test Hub → HENKEI source coverage matrix

Audit date: 2026-12-26. Source: `ilyaminineli/eli_lab-test-hub` on `main`. HENKEI target: `ilyaminineli/eli_lab-henkei` on `main`.

This matrix separates renderer parity from delivery parity. A renderer being ported does not mean the source browser UI, Python CLI, recorder or final media encoders have been ported.

## Renderer coverage

| Source family       | Source inventory                                                                                                                       | HENKEI implementation                                                                                               | Integration / status                                                                                                                                                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Scene plates        | 36 source scenes and source Canvas draw paths                                                                                          | `js/scene/render/render-scene-plate.js` plus shared scene renderer modules                                          | Native scene-plate layers; explicit project frame/time; 144 command-trace baselines across 36 scenes × 4 ratios. This is command-trace stability, not pixel parity.                                                 |
| Analogue effects    | 13 analogue/CRT effects                                                                                                                | `js/render/effects/canvas2d/test-hub-analogue-effects.js`, effect registry and staged executor                      | 13 registered effects; underlay, pre-composition, post-composition and finish stages. Descriptors serialize on scene-plate and composition layers. MATERIAL currently edits scene-plate effect stacks only.         |
| Logo                | 10 motion modes; 3 palettes; six source SVG path components                                                                            | `js/render/composition/test-hub-logo-frame.js`, `js/render/sources/test-hub/logo-path-data.js`, retained SVG assets | Native Logo composition layer; Canvas2D explicit frame input; tested at 16:9, 4:3, 1:1 and 9:16.                                                                                                                    |
| Titles              | 5 presets; 7 palettes; title motions signal/raster/trace/orbit; 9 SVG motions                                                          | `js/render/composition/test-hub-title-frame.js`, preset/palette registries                                          | Native Title composition layer; source New Year Address scene data retained and used for factory defaults; shared renderer/effect path.                                                                             |
| Texts               | 3 independent tracks; 5 layouts; 5 palettes; 6 reveal modes                                                                            | `js/render/composition/test-hub-text-frame.js`, layout/palette data                                                 | Native Text composition layer; per-track inspector; 120 layout/reveal/aspect regression combinations. Conservative CJK wrapping is provided; advanced Japanese typography is not replaced.                          |
| Countdown           | 8 presets; 7 palettes; digital, terminal, archive/timecode, split-flap and analogue displays; 3 ratios; JIHANKI intro/fireworks/finale | `js/render/composition/test-hub-countdown-frame.js`, countdown preset/palette/scene registries                      | Native Countdown composition layer; explicit UTC epoch + IANA timezone; deterministic intro/countdown/zero-hold/outro sequence; source 10-minute New Year scene is selectable alongside the JIHANKI clock template. |
| Project composition | Source families were originally separate page renderers                                                                                | `js/scene/render/create-test-hub-composition-renderer.js` and native `composition` layer                            | Logo, Title, Text and Countdown use one versioned ELIHK v1 layer contract and shared Canvas-to-SVG adapter. SCENE preview and OUTPUT still export use the canonical project-frame renderer.                         |

## Source data retained

- Logo master SVG and six component SVGs.
- Title preset registry and source `title_scenes.json`.
- Countdown preset registry and source `countdown_scenes.json`.
- Runtime immutable registries for Title and Countdown presets, palettes and scene templates.
- Source scene JSON is kept under `assets/sources/test-hub/`; runtime data is separated under `js/render/presets/` and `js/render/palettes/`.

The source Countdown scene has a 600-second countdown and five-second zero hold. Its `target_utc` is null in the source JSON; HENKEI's runtime template resolves that to an explicit 2027-01-01 UTC epoch and `UTC` timezone so rendering is deterministic. The HENKEI Countdown layer defaults to the New Year/JIHANKI analogue-clock template (30-second countdown, six-second intro, five-second hold and 25-second outro); the source 10-minute signal-digital scene remains selectable in the inspector. The Title layer defaults to the source `new-year-address-2027` scene data.

## Deliberate omissions and remaining gaps

1. **Media encoders:** PNG sequence, WebM/MP4, audio capture/muxing and source Python/FFmpeg/MediaRecorder orchestration are not ported. Output profiles currently preserve metadata only for planned PNG/WebM encoders.
2. **Profile-driven export:** the SVG still exporter does not yet apply output-profile overrides; it uses project settings and the explicit frame input.
3. **Visual parity:** no browser visual QA has been completed. The 144 scene baselines are command-trace hashes, not screenshot/pixel comparisons. Do not claim pixel parity.
4. **Imported artwork workflow:** Title accepts an injectable already-decoded artwork resolver; the inspector does not yet provide an asynchronous external SVG/image import workflow. The built-in retained Logo path data is the default Title artwork.
5. **Effect editing UI:** effect descriptors and execution are shared across all composition types, but MATERIAL currently exposes effect-stack editing only for scene plates. Logo/Title/Text/Countdown effects can be represented and rendered but lack a dedicated inspector editor.
6. **Japanese typography:** basic Japanese text and Reiwa date labels work. The Texts fallback wrapper uses conservative CJK line-break rules; ruby/furigana, vertical layout and complete kinsoku remain MV Titler's responsibility.
7. **Source application shell:** source DOM controls, live RAF preview clock, localStorage saved-range tray, recording buttons and command-line orchestration are intentionally omitted. HENKEI's project session and timeline are authoritative.
8. **Per-family output controls:** source aspect/FPS settings are retained as source metadata where available; HENKEI composition layers inherit project dimensions and timebase. Per-layer encoder/FPS controls are not duplicated in renderer parameters.

## Verification evidence

- RF0/RF1: deterministic render context, time and seeded random; 144 scene command-trace baselines.
- RF2: 13 registered effects and staged execution.
- RF3: Logo, Titles and Texts native composition renderers/layers.
- RF4: Countdown native composition renderer and persistent output profiles.
- HENKEI [CI #528](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51945227963) passed **163/163 tests** and all JavaScript syntax checks, including the source-scene-template and renderer-purity regressions.
- Browser visual QA is still outstanding.


## Follow-up audit — editable scenes and missing authoring workflows (2026-12-26)

- The 36 source scenes are 36 architecture branches in one shared Canvas 2D draw loop, not independent vector scene graphs. HENKEI currently renders each complete scene into one native full-frame `scene-plate`. Preset, palette, loop, grain seed and effects are editable; internal architecture objects are not.
- Source order: gate transform; background/haze/registration; architecture; snow; fog; dust/scratch; light leak; grain/paper veil; vignette/frame; scene-switch dissolve.
- HENKEI executes local `pre-composition`, `underlay` and `finish` stages inside the scene-plate. The registered `post-composition` stage is not invoked by `test-hub-scene-frame.js`. Local finish cannot affect title/image/vector layers above the scene plate. A scene-level final stack after the full composite is required.
- The categorized object library is in normal document flow; opening it pushes the canvas. Target: non-modal overlay with drag/drop.
- Geometry audit: imported assets lack intrinsic dimensions and default to 640×360; text/composition bounds are not content-aware; vector presets use artboard bounds without calculated geometry/stroke bounds; rotation is not reflected in selection controls or snapping.
- Test Hub has renderer/data ports, not full authoring-workflow ports. MV Titler's cue parser/generator/ruby/font/motion/editor workflow is a distinct, largely unimplemented integration. See `docs/OBJECT_GEOMETRY_AND_PORT_GAP_AUDIT.md`.
- OUTPUT has SVG still but no PNG still action/profile; add a separate PNG deliverable and retain SVG SOURCE as optional.
