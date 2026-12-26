# HENKEI — Future Foundation Track

**Branch:** `future/foundation-readiness`  
**Synced with:** `main` at `67d639af20f4095bd393308857751757ae98d121` (merged as second parent; production branch remains untouched by this track)  
**Status:** isolated foundation work; not merged into production.

This track contains additive modules and contracts that can be reviewed independently while the active HENKEI roadmap proceeds on `main`. It must not modify the live workspace shell, production render path, project schema, or active H1/RF tasks without a separate integration decision.

## Implemented groundwork

### Geometry contract

`js/scene/geometry/` introduces a pure geometry layer with four deliberately separate concepts:

- **Source bounds** — native asset or renderer coordinate space.
- **Frame bounds** — stable editable transform rectangle already stored on a layer.
- **Visual bounds** — visible painted region expressed in frame-local coordinates.
- **Effect bounds** — painted region plus optional non-destructive expansion.

The resolver returns transformed visual/effect axis-aligned bounds and rotated corner coordinates while leaving the persisted frame rectangle unchanged. It is not yet connected to selection, snapping, resize handles or renderers. The first provider set now lives beside the core resolver:

- `measureRasterAsset` reads intrinsic pixel dimensions through an injected asynchronous browser decoder; it never creates or stores browser handles itself.
- `measureSvgAsset` extracts the SVG `viewBox` source coordinate space and resolves common physical CSS units to CSS pixels. It intentionally does not claim painted-content bounds.
- `measureVectorElements` measures rectangles, lines, circles, ellipses, polygons, basic SVG path commands and text. Bézier path control-point hulls are conservative; unsupported path commands return incomplete geometry with no authoritative visual bounds. Text uses an injected Canvas/font-metrics adapter or explicitly marks its character-count fallback as approximate.
- `measurePresetBounds` evaluates an existing native vector preset before measuring its elements.
- `measureRendererContentBounds` validates content/effect bounds returned by a renderer adapter, without changing any production renderer.

Raster alpha bounds are now available when a decoder supplies RGBA pixels. The default browser decoder uses local asset data, ImageBitmap and canvas pixel reads; decoded bitmaps are closed after use. Alpha bounds are inclusive pixel rectangles and support a configurable alpha threshold. A browser adapter uses `createImageBitmap` and canvas pixel reads; alpha scanning is a separate pure function and supports a configurable threshold. SVG assets can use browser DOM measurement of the complete root geometry, including transformed descendants. Measurement uses a sanitized temporary clone: scripts, foreign objects, animation, event-handler attributes and external resource references are removed from the clone before it is attached for measurement; the stored asset is never modified. The measurement while clip paths, masks, filters, foreign objects and uncertain stroke extents are explicitly surfaced as unsupported/approximate conditions. In non-browser runtimes SVG measurement returns viewport-only metadata rather than pretending the viewport is the painted content.

Typography measurement now supports multiline text, line spacing, text anchors, dominant-baseline offsets, and grapheme counting (including Japanese) with per-line injected font metrics. Fallback metrics remain explicitly approximate.

A provider registry now resolves raster, SVG, native vector-element, native preset and renderer-content families by priority. Providers are additive and can be registered or removed without changing the project schema or editor runtime.

### Asset integrity diagnostics

`inspectProjectAssets(project)` is a read-only audit that reports embedded byte estimates, invalid data URLs, declared-size mismatches, unused assets, unresolved asset references and configurable size-limit warnings. It validates the project first, counts both direct image-layer references and composition artwork references, and never removes or rewrites source data.

The report is diagnostic groundwork, not an import-size gate or repair workflow. Browser decoding, image dimensions, duplicate-content hashing, SVG sanitization re-audit and missing-source recovery remain separate future work.

### Project diagnostics

`inspectProject(project)` provides a read-only structural report for future project-open, migration and recovery flows. It validates the current ELIHK model, counts scenes/layers/assets and detects duplicate scene/layer identities with stable issue codes. It does not repair, migrate, rewrite or reject projects on its own; callers decide how to present diagnostics.

## Integration boundaries

- No production UI is added.
- No project fields or ELIHK version change.
- No existing renderer/transform behavior is altered.
- No asset is deleted, resized or rewritten.
- Future adoption must provide source-family measurement adapters, visual browser acceptance and migration/backward-compatibility tests.

## Verification

Node unit tests cover rotated bounds, frame/source separation, effect expansion, malformed geometry, raster decoding and alpha bounds, SVG data URLs/viewBoxes/units and browser measurement adapters, primitive and Bézier path geometry, multiline Japanese typography, exact versus approximate text metrics, provider registration and priority, preset geometry, renderer bounds, asset size estimates, reference accounting, missing references, duplicate identities and project immutability.
