# HENKEI — Workspace Contracts

| ID | Workspace | Owns | Shared project inputs |
|---|---|---|---|
| scene | SCENE | Composition, objects, arrangement and guides | Document, assets, scene graph |
| motion | MOTION | Keyframes, interpolation and procedural movement | Scene objects and frame model |
| material | MATERIAL | Source media, surfaces and effect stacks | Asset registry and object materials |
| edit | EDIT | Clips, tracks, transitions and synchronization | Scenes, media and timeline |
| output | OUTPUT | Render settings, queue and delivery | Entire canonical project |

Every workspace now has a draft surface. Controls remain disabled where the engine is not implemented; the shell must not imply that a placeholder is operational.

Persistent creative state belongs to the project. Selection, panel layout, zoom, playback transport and other transient state belong to the workspace. Workspaces never keep private copies of the project.
