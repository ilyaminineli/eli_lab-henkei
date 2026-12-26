# HENKEI — Foundation Status

This document records the usable H0 baseline. Remaining foundation hardening is tracked as maintenance and does not block parallel H1–H5 development.

## Implemented

- Native .elihk export and import. The file is inspectable UTF-8 JSON with format identity ELIHK and format version 1, following the versioned JSON approach used by .elimv.
- Legacy .json project import remains available.
- Document aspect presets and custom dimensions update project settings and scene coordinate spaces without scaling existing placed objects. Composition presets adapt to the active document width/height and proportionally scale numeric composition parameters when inserted.
- Assets are stored separately from placements. Raster and SVG imports create asset records; placements reference those records.
- Imported visual assets are available from the scene insertion dropdown alongside vector presets and reusable objects.
- SVG import removes active elements, event handlers and external references before embedding.
- Placed image/vector/primitive objects share position, dimensions and rotation fields.
- Canvas dragging uses document coordinates and snaps to canvas and peer-object bounds/centers, with live smart alignment guides.
- The canvas now draws an explicit document boundary, corner marks and a 5% safe-area guide, independent of the surrounding editor viewport.
- Selection exposes eight resize handles and a rotation handle with live preview; Shift locks aspect ratio during corner resizing.
- Frame alignment presets live in PROPERTIES and position the selected object at left, horizontal center, right, top, vertical center, bottom or full center.
- Rotation snapping is configurable in PROPERTIES (off, 5°, 15°, 30°, 45° or 90°); Alt temporarily bypasses it.
- Object insertion is consolidated into one type-grouped selector instead of separate shape buttons.
- Dark and light themes use semantic token sets and a persisted application preference.
- SCENES is a dedicated workspace containing all 36 Test Hub scene identities, original five groups, kind IDs and palette metadata. Selecting a preset inserts a native, ELIHK-persistent scene-plate layer into the active project; the existing SVG canvas previews its deterministic Canvas render, and normal layer selection/transforms apply. Live playback, scene-specific parameter controls and preview/export parity remain open.
- MOTION, MATERIAL, EDIT and OUTPUT have visible draft layouts; unfinished engine controls are intentionally inert.

## Still open

- User-configurable positional snap/grid settings.
- Asset management: thumbnails, duplicate detection, size limits, integrity checks and missing-source recovery.
- Complete audit of hardcoded UI colors.
- Browser-level smoke tests for import, drag/snap, theme switching, dimension changes and native file round trips.
- More complete functional draft interactions in MOTION, MATERIAL, EDIT and OUTPUT.

## Exit criteria

H0 closes only when the open items above are verified and the same project can move between all five workspaces without format-specific or workspace-specific copies of creative state.
