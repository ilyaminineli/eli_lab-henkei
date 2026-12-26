# HENKEI — Theme Foundation

## Direction

The interface is a restrained production instrument, not a branded landing page. The default theme is dark graphite with muted sage accents. The light theme is archival paper with graphite text and subdued olive accents.

The two themes share semantic roles and interaction states. They do not share fixed RGB values.

## Semantic tokens

| Token                                 | Role                                     |
| ------------------------------------- | ---------------------------------------- |
| bg                                    | Application background                   |
| panel / panel-raised / panel-floating | Workspace surfaces and overlays          |
| line / line-strong                    | Dividers, borders and control outlines   |
| text / muted / quiet                  | Primary, secondary and low-priority text |
| accent / accent-strong                | Primary selection and active controls    |
| selection                             | Object selection and transform outlines  |
| focus                                 | Keyboard focus ring                      |
| danger                                | Destructive or error state               |
| stage                                 | Canvas surround                          |
| field                                 | Input surface                            |
| rail / topbar                         | Persistent application chrome            |

CSS tokens live in css/theme.css. Components consume semantic tokens; they must not depend on a specific theme's literal color values.

## Interaction states

Selection, hover, disabled, focus, error and unsaved states must remain distinguishable in both themes. Focus must not rely on color alone. Selection outlines should use a consistent non-scaling stroke.

## Typography and geometry

- Bahnschrift remains the UI typeface.
- Compact labels are functional, not decorative.
- Borders are thin and square; avoid excessive rounding and shadows.
- Panels use consistent spacing and restrained contrast.
- Theme selection is stored as an application preference and never serialized into .elihk project files.

## Future review

Before H0 closes, audit all CSS and SVG renderers for hardcoded interface colors. Canvas artwork colors are project data and are not theme tokens.
