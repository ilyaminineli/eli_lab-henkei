# HENKEI — Workspace Contracts

| ID       | Workspace | Owns                                                                                                                             | Shared project inputs                                             |
| -------- | --------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| scene    | SCENE     | Composition, objects, arrangement and guides                                                                                     | Document, assets, scene graph                                     |
| scenes   | SCENES    | Test Hub scene-plate library and native scene instances                                                                          | Scene descriptors, scene layers, project frame                    |
| motion   | MOTION    | Frame transport, playhead/scrubbing and persisted work range; future keyframes/interpolation                                     | Canonical project timeline, scene objects and frame evaluator     |
| material | MATERIAL  | Source media, surfaces and processing                                                                                            | Asset registry and layer/scene effect descriptors                 |
| edit     | EDIT      | Source monitor for stills, sequences, video, audio and fonts; canonical media track/clip creation, source-range trim and preview | Shared assets, media runtime, timeline tracks and MOTION playhead |
| output   | OUTPUT    | Render settings, queue and delivery                                                                                              | Entire canonical project                                          |

| vector* | VECTOR / UNFIXED (internal SCENE mode, not a top-level workspace) | Procedural vector construction, generator authoring and typed preset recipes | Existing scene graph, definitions, assets, selection and command session |\n\n*VECTOR is a proposed internal workflow, not an additional project/workspace state or new top-level navigation item.*\n\nEvery workspace has a draft or active surface. Controls remain disabled where the engine is not implemented; the shell must not imply that a placeholder is operational. EDIT now has a functional source monitor and clip-authoring surface, including a visible frame ruler, track lanes, clip selection/splitting/duplication, snapping and track controls. It writes media tracks and clips directly into timeline.tracks and uses the shared media runtime; it does not own a private timeline or renderer.

Persistent creative state belongs to the project. Selection, panel layout, zoom, playback transport and the current playhead belong to the workspace. The work-range interval is persisted in timeline.workRange; active playback and playhead position are transient. Workspaces never keep private copies of the project.

## Porting policy

Independent source applications become capabilities within these workspaces, not new top-level workspaces by default. Test Hub Titles, Logo, Countdown, Scenes and Texts contribute renderers, presets and authoring panels to SCENE/MOTION/MATERIAL/EDIT/OUTPUT; they do not require five cloned application shells.

MV Titler's subtitle/cue workflow is a larger, coherent authoring domain. A dedicated TYPE workspace is a candidate, provided it edits the shared project cue model and frame timeline rather than keeping its own private project. Cue timing must remain interoperable with EDIT.

## EDIT source monitor and clip-authoring foundation

EDIT previews embedded still/vector assets, image-sequence frames, browser-decoded video frames, audio waveforms and session-activated fonts. Media clips are created and trimmed through the canonical rational source-time model. The active MOTION playhead selects the source frame/sample through the shared media runtime. PROGRAM MONITOR evaluates all visible tracks: the last active video clip in track/clip order is topmost, while active audio clips are mixed through the shared audio runtime. SOURCE MONITOR remains available for explicit source inspection. Sequence gaps are surfaced as explicit missing-frame states; no hold-frame is invented. Clip mutations are committed through the project session/history boundary. Timeline operations include multi-selection, split-at-playhead, adjacent duplication, frame/clip-edge snapping, track reorder, mute/visibility and lock state; keyboard commands are Delete, Ctrl/Cmd+D and S.

## MOTION transport foundation

MOTION currently provides integer-frame stepping, range-limited playback, scrubbing, pause and a persisted half-open work range. Each displayed frame is evaluated through the canonical renderProjectFrame entry point. The playhead and active playback state are transient; only timeline.workRange is stored in ELIHK. Keyframes, interpolation, animation curves, clip/source-time mapping and nested time domains are not implied by this transport foundation.

## Effect-stack persistence

Effect descriptors are creative project state, not workspace-local state. They are currently stored on native Test Hub scene-plate layers and evaluated by the shared render-effect registry. MATERIAL edits the selected layer's descriptors through the canonical project session and does not maintain a private copy. Runtime renderer resources remain outside ELIHK. The current effect UI and Canvas 2D execution are limited to Test Hub scene-plate layers; other source/backends are future integration work.

A separate scene-level post-processing stack is required for the source Test Hub finish that must affect the final composite above all layers. It must not be conflated with a selected layer's local effect stack.

## Native composition layers

SCENE's object library creates native Test Hub Logo, Title, Text Insert and Countdown layers. Each uses the shared `composition` layer contract, common transforms and canonical project session; per-type inspectors edit serializable parameters in place. The renderer adapters are injected into both SCENE preview and OUTPUT SVG still export. Composition layers do not create a separate workspace or duplicate project model. MATERIAL's current effect editor remains limited to scene-plate layers; composition effect descriptors can be stored and evaluated but are not yet exposed in that editor.

## OUTPUT profiles

OUTPUT stores named delivery profiles in the canonical project session. Profiles preserve frame range, FPS, exact frame count/duration, dimensions, color space and encoder metadata. It exports SVG stills, composed PNG stills, PNG sequence ZIPs and browser-native WebM. Sequence/video exports apply profile range, dimensions and FPS; the frame composer layers the canonical scene over the topmost active timeline video clip. WebM optionally mixes active audio tracks. PNG sequence rendering uses per-frame IndexedDB checkpoints with cancellation and resume; session-memory fallback is used when IndexedDB is unavailable.

## Geometry contract

`js/scene/transform/resolve-layer-bounds.js` is the shared, non-mutating geometry contract. It separates source bounds, stable transform frame, visual bounds and effect bounds, and exposes document-space AABBs after rotation. The stable frame remains authoritative for move/resize/rotation; content bounds never silently replace the authored transform frame.

The resolver reads canonical `asset.intrinsic` width/height/viewBox data, calculates aspect-fit image viewport bounds, handles primitive and supported vector geometry/strokes, accepts injected text metrics and renderer-provided composition content bounds, and keeps incomplete raster-alpha, path/curve, text and unknown-effect bounds explicitly marked. Image viewport bounds are not mislabeled as opaque-pixel bounds.

Selection outlines and all transform handles rotate with the layer. Resize deltas are inverse-rotated into local axes and preserve the opposite anchor in document space; snapping compares rotated document-space frame AABBs. SVG-native pointer targeting remains the fine shape test, with the shared resolver as a conservative content-bounds gate. Exact SVG path/curve bounds, browser-measured text, raster alpha bounds, clipping/masks and complete effect reach remain open.

## Typography integration

MV Titler's subtitle cues, generated ruby, font references and motion settings become shared project data. TYPE is a candidate authoring view; EDIT remains the canonical multitrack timeline. Original cue text must remain separate from generated ruby/furigana and rendered glyph output.

## Editable source and preset instances

“Open original” is a shared source-editing capability, not a scene-only button. Test Hub scene plates, registered vector/object presets and native Test Hub Logo/Title/Text/Countdown compositions now use project-persistent source records with linked instances. Vector source definitions retain parameter schemas/defaults, palette and element templates; composition source definitions retain renderer identity/version, parameter defaults and effect stacks. The Properties inspector exposes OPEN ORIGINAL / BACK TO INSTANCE and disables placement controls while the original is active.

Instance transforms and placement remain local. Vector parameter/palette/fill/element overrides stay on their vector instances. Composition parameters/effects and explicit duration overrides stay on each composition instance; effective duration is derived against that instance's own timebase. Source edits propagate to instances that inherit the edited defaults. Legacy unlinked vector presets and compositions are migrated while preserving existing appearance. Effective layer snapshots are refreshed for existing render/timeline readers, but the project source plus overrides remains the authority.

Source definitions must remain editable serializable project data. Do not flatten a preset into SVG/PNG or mutate a global registry as a replacement for project persistence. Keep ELIHK round-trip and legacy compatibility mandatory. Remaining work: browser-level coverage for source editors, nested scene-source editing, and renderer/source schema migration/versioning.

## H2 native object animation authoring

MOTION edits `timeline.animationTracks` in the shared ELIHK project session while EDIT media clips remain in `timeline.tracks`. The first authoring slice supports numeric X/Y position, width, height, rotation and opacity on nested SCENE objects/groups. Keyframes are frame-addressable and store outgoing linear/hold/eased interpolation. Evaluation feeds the canonical `renderProjectFrame` path as an ephemeral layer-property overlay; it does not mutate authored base geometry or create another renderer. MOTION provides object/property selection, add/update/delete keyframe controls and frame navigation. Graphical dope-sheet manipulation, canvas auto-key, Bezier curves and procedural behaviours remain follow-up work.
