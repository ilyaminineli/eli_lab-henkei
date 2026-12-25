# HENKEI — Workspace Contracts

| ID         | Workspace | Owns                                               | Milestone |
| ---------- | --------- | -------------------------------------------------- | --------- |
| `scene`    | SCENE     | Composition, layers, SVG elements and arrangement  | H1        |
| `motion`   | MOTION    | Keyframes, interpolation and procedural movement   | H2        |
| `material` | MATERIAL  | Source media, surface processing and effect stacks | H3        |
| `edit`     | EDIT      | Clips, tracks, transitions and synchronization     | H4        |
| `output`   | OUTPUT    | Render queue, encoding and delivery                | H5        |

## Registration contract

Workspace descriptors have a stable `id`, user-facing `label`, short `description`, icon token and implementation status. The registry is the source of navigation metadata; the shell must not infer behavior from display labels.

H0 exposes all five routes. SCENE is the initial available shell; the remaining routes display a reserved-workspace state rather than pretending their editing tools already exist.

## Cross-workspace rules

- A scene created in SCENE will be consumable by EDIT as a linked composition.
- MOTION and MATERIAL operate on scene objects and source records; they do not own independent project copies.
- OUTPUT evaluates the same canonical project and frame model as preview.
- Persistent creative state belongs to the project model; transient UI state belongs to its workspace.
