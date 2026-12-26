# HENKEI — Architecture

## Shared project model

The project is the only persistent source of truth. Workspaces operate on the same project and do not keep private creative-state copies.

- Document settings define the composition coordinate space, frame rate and color space.
- Assets retain original source data and stable identity.
- Scenes contain placed objects that reference assets by ID.
- The timeline owns frame-based tracks and later keyframe/clip data.
- Extensions preserve namespaced data added by future modules.

A placed object separates its source from its transform. Native vector geometry, imported SVG, raster images and generated materials use the same placement contract: position, dimensions, rotation, opacity, visibility and lock state. Source-specific properties remain on the source/object definition.

## Dependency direction

`shared → core → domain → app`

- `shared`: IDs, cloning and DOM primitives.
- `core`: project validation/migration, native serialization, assets, storage, history, event bus and registries.
- `domain`: scene, object, transform, material, motion and timeline behavior.
- `app`: workspace composition, controls, persistence orchestration and shell.

Domain modules must not depend on workspace UI. Rendering consumes project data and asset records but does not mutate them.

## Native project

ELIHK v1 is versioned UTF-8 JSON with a dedicated file extension. Asset source data is embedded as data URLs for portability. Runtime resources (decoded images, DOM nodes, object URLs, workers and GPU handles) are reconstructed and never serialized.

Legacy .henkei.json files remain importable. Migration is explicit and separate from validation.

## Transform and snapping

Transform math is independent of pointer events and SVG. Dragging converts screen coordinates through the SVG transform matrix into document coordinates. Snapping evaluates canvas edges/center, peer object bounds/centers and an optional grid. The same transform operations must later serve numeric controls, handles, keyboard nudging and animation.

## Rendering

SCENE preview, MOTION evaluation, EDIT playback and OUTPUT rendering must consume the same canonical scene/object model. SVG is the current renderer, not the definition of the project format. Source objects should remain renderer-agnostic.

## Theme and UI state

Theme tokens are application presentation settings, not project settings. The project does not change when the user switches dark/light mode. Selection, zoom, panel arrangement and transport state are transient workspace state unless explicitly promoted to project data.

## Performance and integrity

- Preserve original sources; effects are non-destructive.
- Avoid repeated decoding of embedded assets; cache decoded runtime resources outside the project model.
- Validate import types and sanitize SVG before rendering.
- Bound source sizes and detect missing/corrupt assets before expanding the asset library.
- Keep preview and export evaluation deterministic for a given project and frame.


## Native composition rendering

Test Hub Logo, Titles, Text Insert and Countdown are native `composition` layers with one versioned project contract and per-type serializable parameters. Their Canvas renderers remain pure frame functions; a browser-bound adapter supplies Canvas/Path2D and decoded source resources, then places the raster result in the existing SVG scene graph. `renderLayer` dispatches the adapter through `renderProjectFrame`. SCENE preview and OUTPUT inject the same adapters, so they share frame evaluation and renderer behavior. No separate project state or Test Hub UI shell is introduced.

Composition parameters and effect descriptors are persistent; Canvas contexts, Path2D, CanvasPattern, decoded images and renderer registries are runtime resources. Text Insert's fallback line wrapper is intentionally not the Japanese typesetting system: MV Titler owns full kinsoku, ruby/furigana and vertical layout.


## Output profiles and delivery

The project root stores versioned output profiles separately from render-time state. Each profile records a half-open frame range, FPS, derived frame count/duration, dimensions/color space and explicit container/MIME/codec/bitrate metadata. Profiles are validated and serialized with the project. The SVG still serializer is available; PNG sequence and WebM profiles are currently planned metadata only, not executable exporters. Renderers remain independent of encoder orchestration.
