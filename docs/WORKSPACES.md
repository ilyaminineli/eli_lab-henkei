# HENKEI — Workspace Contracts

| ID       | Workspace | Owns                                             | Shared project inputs               |
| -------- | --------- | ------------------------------------------------ | ----------------------------------- |
| scene    | SCENE     | Composition, objects, arrangement and guides     | Document, assets, scene graph       |
| motion   | MOTION    | Keyframes, interpolation and procedural movement | Scene objects and frame model       |
| material | MATERIAL  | Source media, surfaces and effect stacks         | Asset registry and layer effect descriptors |
| edit     | EDIT      | Clips, tracks, transitions and synchronization   | Scenes, media and timeline          |
| output   | OUTPUT    | Render settings, queue and delivery              | Entire canonical project            |

Every workspace now has a draft surface. Controls remain disabled where the engine is not implemented; the shell must not imply that a placeholder is operational.

Persistent creative state belongs to the project. Selection, panel layout, zoom, playback transport and other transient state belong to the workspace. Workspaces never keep private copies of the project.

## Porting policy

Independent source applications become capabilities within these six workspaces, not new top-level workspaces by default. Title, subtitle and glyph tools share SCENE/MOTION/EDIT; procedural generators and film treatments share MATERIAL; source studios may contribute focused panels and presets. A new workspace is justified only when it owns a distinct persistent domain and user workflow.


## Effect-stack persistence

Effect descriptors are creative project state, not workspace-local state. They are currently stored on native Test Hub scene-plate layers and evaluated by the shared render-effect registry. MATERIAL edits the selected layer's descriptors through the canonical project session and does not maintain a private copy. Runtime renderer resources remain outside ELIHK. The current effect UI and Canvas 2D execution are limited to Test Hub scene plates; other source/backends are future integration work.
