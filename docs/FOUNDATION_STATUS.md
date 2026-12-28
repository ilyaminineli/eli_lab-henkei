# HENKEI — Foundation Status

This document records the usable H0 baseline. Remaining foundation hardening is tracked as maintenance and does not block parallel H1–H5 development.

## Implemented

- Native .elihk export and import. Current files use inspectable UTF-8 JSON with format identity ELIHK, native formatVersion 2 and project schemaVersion 2. ELIHK v1 and legacy JSON projects migrate in memory to v2 while retaining IDs, order, sources and unknown extensions. ELIHK v2 supports validated nested groups; C1.3 recursive rendering/parent-aware transforms and C1.4 hierarchical editing/group operations are implemented. Full group blend/isolation/mask compositing remains C1.5.
- Legacy .json project import remains available through the same v1-to-v2 migration path.
- Document aspect presets and custom dimensions update project settings and scene coordinate spaces without scaling existing placed objects. Composition presets adapt to the active document width/height and proportionally scale numeric composition parameters when inserted.
- Assets are stored separately from placements. Raster and SVG imports create asset records; placements reference those records.
- The SCENE **ASSETS** manager audits embedded source integrity, exact duplicate data URLs, duplicate IDs, nested placement usage, recorded/embedded size and missing references. PNG/JPEG/WebP/SVG imports are capped at 64 MiB; source relinking preserves asset IDs and existing placements, missing records can be restored under orphaned asset IDs, and unused source records can be removed safely.
- Imported visual assets are available from the scene insertion dropdown alongside vector presets and reusable objects.
- SVG import removes active elements, event handlers and external references before embedding.
- Placed image/vector/primitive objects share position, dimensions and rotation fields.
- Canvas dragging uses document coordinates and snaps to canvas and peer-object bounds/centers, with live smart alignment guides.
- The canvas now draws an explicit document boundary, corner marks and a 5% safe-area guide, independent of the surrounding editor viewport.
- The SCENE layer inspector exposes a recursive accessible layer tree, expand/collapse, independent nested selection, group/ungroup, drag reparent/reorder and OUT. Per-layer visibility and lock controls operate on the existing native flags; inherited group state is surfaced in the tree, and hidden/locked ancestry suppresses transform handles. Canvas hit testing, drag, resize, rotation and snapping resolve the selected layer's ancestor transform. Grouping/ungrouping/reparenting preserve document-space transforms.
- The sample Master Layer inspector exposes a seed, REROLL and independently lockable paper-grain/rail-sleeper variation slots. Generic Smart Scene linking and general asset variation rules remain future work.
- OUTPUT exports editable SVG stills and PNG stills at 1×/2×/3× from the canonical frame renderer, plus PNG sequence ZIPs and browser-native WebM recordings through an IndexedDB-backed resumable queue. WebM codecs/audio capture remain browser-capability dependent; OUTPUT exposes capability and storage diagnostics.
- Selection exposes eight resize handles and a rotation handle with live preview; Shift locks aspect ratio during corner resizing.
- Frame alignment presets live in PROPERTIES and position the selected object at left, horizontal center, right, top, vertical center, bottom or full center.
- Rotation snapping is configurable in PROPERTIES (off, 5°, 15°, 30°, 45° or 90°); Alt temporarily bypasses it.
- Object insertion is consolidated into one type-grouped selector instead of separate shape buttons.
- Dark and light themes use semantic token sets. The Preferences dialog stores theme, startup workspace, new-project defaults and replacement confirmations in a versioned application-local preference record, separate from ELIHK.
- The top-bar SAMPLE action loads the native-vector Paths Crossing / Station debug project, with nested groups, station/platform, a native local train carriage, perspective rails, crossing signals, figure silhouette and archival typography. Its root is a local versioned Master Layer exposing deterministic paper-grain and sleeper variation seed/locks. It contains no imported media and is documented in `docs/SAMPLE_PATHS_CROSSING_STATION.md`.
- SCENES is a dedicated workspace containing all 36 Test Hub scene identities, original five groups, kind IDs and palette metadata. Selecting a preset inserts a native, ELIHK-persistent scene-plate layer into the active project; the existing SVG canvas previews its deterministic Canvas render, normal layer selection/transforms apply, and palette/loop/grain-seed controls are persisted per instance. Live playback and preview/export parity remain open.
- MOTION now has frame stepping, scrubbing, requestAnimationFrame playback at project FPS, pause and a persisted half-open work range. Frame changes refresh the canvas through the canonical project renderer. Keyframe authoring, interpolation/curves and object animation tracks remain future work. EDIT now has a dedicated source/program monitor and clip inspector above a full-width media timeline, with a responsive stacked layout. It includes canonical video/audio media tracks, clip selection, direct clip dragging, snapping, exact source-range trim, split, duplicate, delete and track mute/visibility/lock/reorder controls. The media timeline is still separate from native SCENE object animation; the next major production gap is a unified object-centric motion timeline. MATERIAL has a functional non-destructive Test Hub scene-plate effect-stack editor; broader physical-process foundations remain deferred under the companion-repository boundary.

## Still open

- User-configurable positional snap/grid settings.
- Asset thumbnails/previews, batch import and relinking for non-image media types.
- Complete audit of hardcoded UI colors.
- Broader browser-level smoke tests for import, theme switching, dimension changes, responsive layout and native file round trips.
- Keyframe/interpolation authoring and deeper MOTION acceptance beyond transport; complete external video/audio/sequence/font source lifecycle and relinking; broader EDIT integration; dedicated startup-workspace reload acceptance and browser-level work-range save/reopen; wider responsive/settings QA.

## Exit criteria

H0 closes only when the open items above are verified and the same project can move between all six workspaces without format-specific or workspace-specific copies of creative state.


- OUTPUT M1.12 acceptance is now closed: browser tests cover native IndexedDB rollback across jobs/frames/recordingChunks, UI history DELETE/CLEAN, PNG alpha/opaque pixels and real Chromium VP8 WebM output with alpha and color-space probes. See CI [#1088](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52390426815).
- Next active product foundation: H2 Motion, native object-centric keyframes/interpolation and deterministic evaluation through the canonical ELIHK project/frame-rendering path.
