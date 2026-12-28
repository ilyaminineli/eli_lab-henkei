# HENKEI — Editor UI Contract

## Default visual mode

HENKEI uses a dark, low-glare workstation interface. The UI should stay visually quiet so the composition remains the brightest and most important object.

- Background: near-black graphite, not absolute black.
- Panels: distinct but closely related charcoal surfaces.
- Borders: low-contrast neutral lines; stronger only for active boundaries.
- Text: warm-neutral high-contrast primary text and subdued secondary labels.
- Accent: muted sage/olive, reserved for active selection, focus, progress and primary actions.
- Error: restrained red, used only for destructive or failed states.
- No decorative gradients, glowing controls or oversized headings in the editor chrome.

All colors, spacing and control radii come from tokens. Future themes may replace tokens without rewriting components. The initial release is dark-first; light mode is not a priority until the dark system is stable.

## Layout invariants

1. The application shell occupies the viewport and owns its scroll behavior.
2. Top bar and workspace rail remain stable while the active workspace changes.
3. The stage viewport has a bounded, stable rectangle. Inspector content must never determine its height.
4. The canvas uses contain; changing the scene aspect ratio changes the drawing fit, not the surrounding panel geometry.
5. Inspector panels scroll internally. Opening a property group, changing a parameter or scrolling the inspector must not cause the stage to jump.
6. Responsive layouts may stack panels, but the stage receives an explicit row rather than deriving its size from the inspector's content.
7. Dialogs, popovers and future docks must overlay or occupy reserved layout space; they must not unexpectedly resize the stage.

## Save behavior

- Editing marks the project UNSAVED.
- SAVE writes the current project to local IndexedDB and updates the last-opened project pointer.
- No scene or project is silently autosaved during ordinary editing.
- OPEN imports a project without overwriting the last saved project until SAVE is invoked.
- EXPORT produces a portable project file and remains distinct from local SAVE.
- A save that completes after further edits must not incorrectly mark the newer project state as saved.

## Control behavior

- Every control has default, hover, focus-visible, active, disabled and error states where applicable.
- Keyboard focus must remain visible without relying on color alone.
- Inputs commit on deliberate change; sliders and continuous gestures should update previews without repeatedly rebuilding unrelated panels.
- Selection, visibility, lock state and guide state are different concepts and must not be conflated.
- Labels remain short and functional. Detailed explanations belong in documentation and contextual help.

## Panel and workspace architecture

- Panels own their own scroll containers and internal state.
- The stage is the persistent visual anchor of SCENE.
- Layer list, properties, object library and future asset browser are independent panel modules.
- MOTION, MATERIAL, EDIT and OUTPUT should reuse the same shell and project context, not mount separate applications.
- Preview and export must continue to use the same scene/frame interpretation.


## EDIT workstation layout

- The source/program monitor and selected-clip inspector occupy the upper work area as independent panels.
- The media timeline occupies the full workspace width below them; track lanes must not be constrained to a half-width column beside the monitor.
- Track and clip text should remain readable at ordinary desktop viewing distance. Avoid micro-labels below 9px for primary timeline content.
- At narrower widths, stack monitor, timeline and inspector in that order. Keep the timeline in its own scroll region and do not make clip properties determine track-lane height.
- Monitor, timeline, clip inspector and track controls continue to read and mutate the same canonical project/session state.
