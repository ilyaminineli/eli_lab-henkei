# HENKEI — Workspace Contracts

| ID | Workspace | Owns | Shared project inputs |
| --- | --- | --- | --- |
| scene | SCENE | Composition, objects, arrangement and guides | Document, assets, scene graph |
| scenes | SCENES | Test Hub scene-plate library and native scene instances | Scene descriptors, scene layers, project frame |
| motion | MOTION | Keyframes, interpolation and procedural movement | Scene objects and frame model |
| material | MATERIAL | Source media, surfaces and processing | Asset registry and layer/scene effect descriptors |
| edit | EDIT | Multitrack video/audio assembly, clips, transitions and synchronization | Scenes, media, timeline and subtitle cues |
| output | OUTPUT | Render settings, queue and delivery | Entire canonical project |

Every workspace has a draft or active surface. Controls remain disabled where the engine is not implemented; the shell must not imply that a placeholder is operational.

Persistent creative state belongs to the project. Selection, panel layout, zoom, playback transport and other transient state belong to the workspace. Workspaces never keep private copies of the project.

## Porting policy

Independent source applications become capabilities within these workspaces, not new top-level workspaces by default. Test Hub Titles, Logo, Countdown, Scenes and Texts contribute renderers, presets and authoring panels to SCENE/MOTION/MATERIAL/EDIT/OUTPUT; they do not require five cloned application shells.

MV Titler's subtitle/cue workflow is a larger, coherent authoring domain. A dedicated TYPE workspace is a candidate, provided it edits the shared project cue model and frame timeline rather than keeping its own private project. Cue timing must remain interoperable with EDIT.

## Effect-stack persistence

Effect descriptors are creative project state, not workspace-local state. They are currently stored on native Test Hub scene-plate layers and evaluated by the shared render-effect registry. MATERIAL edits the selected layer's descriptors through the canonical project session and does not maintain a private copy. Runtime renderer resources remain outside ELIHK. The current effect UI and Canvas 2D execution are limited to Test Hub scene-plate layers; other source/backends are future integration work.

A separate scene-level post-processing stack is required for the source Test Hub finish that must affect the final composite above all layers. It must not be conflated with a selected layer's local effect stack.

## Native composition layers

SCENE's object library creates native Test Hub Logo, Title, Text Insert and Countdown layers. Each uses the shared `composition` layer contract, common transforms and canonical project session; per-type inspectors edit serializable parameters in place. The renderer adapters are injected into both SCENE preview and OUTPUT SVG still export. Composition layers do not create a separate workspace or duplicate project model. MATERIAL's current effect editor remains limited to scene-plate layers; composition effect descriptors can be stored and evaluated but are not yet exposed in that editor.

## OUTPUT profiles

OUTPUT stores named delivery profiles in the canonical project session. Profiles preserve frame range, FPS, exact frame count/duration, dimensions, color space and encoder metadata. The editor distinguishes the available SVG still serializer from planned PNG-sequence and WebM encoders. The existing SVG still button remains a direct single-frame export using project settings; it does not yet apply profile overrides.

## Geometry contract (next implementation)

Every layer exposes a stable frame bound and a separately derived visual bound. Source bounds describe asset/renderer coordinates; effect bounds include paint expansion such as strokes and blur. Selection/hit testing may use visual bounds, while transforms continue to use the stable frame. Rotated handles and local-axis resize must follow the layer transform. Imported assets persist intrinsic dimensions; optional alpha trim is metadata, never destructive source cropping.

## Typography integration

MV Titler's subtitle cues, generated ruby, font references and motion settings become shared project data. TYPE is a candidate authoring view; EDIT remains the canonical multitrack timeline. Original cue text must remain separate from generated ruby/furigana and rendered glyph output.
