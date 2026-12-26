# HENKEI — Future Foundation Track

**Origin branch:** `future/foundation-readiness` (deleted after merge)  
**Merged into `main`:** `8237fc81e338a64f7ba8f03517fbff026a676fe2` via PR [#1](https://github.com/ilyaminineli/eli_lab-henkei/pull/1)  
**Status:** merged and verified. The diagnostics, measurement providers and infrastructure APIs remain opt-in until their consumers are deliberately adopted.

This track packages reusable foundation APIs plus a narrowly scoped Smart Object Inspector restoration. Diagnostics, geometry providers and infrastructure remain opt-in; they do not replace the production transform-bounds resolver or silently change ELIHK persistence. The inspector restoration is an intentional targeted UI/render-order fix.

## Implemented groundwork

### Geometry contract

`js/scene/geometry/` introduces a pure geometry layer with four deliberately separate concepts:

- **Source bounds** — native asset or renderer coordinate space.
- **Frame bounds** — stable editable transform rectangle already stored on a layer.
- **Visual bounds** — visible painted region expressed in frame-local coordinates.
- **Effect bounds** — painted region plus optional non-destructive expansion.

The resolver returns transformed visual/effect axis-aligned bounds and rotated corner coordinates while leaving the persisted frame rectangle unchanged. It is not yet the production selection/snapping resolver; `js/scene/transform/resolve-layer-bounds.js` remains authoritative until an explicit provider integration replaces or extends it. The first provider set now lives beside the core resolver:

- `measureRasterAsset` reads intrinsic pixel dimensions through an injected asynchronous browser decoder; it never creates or stores browser handles itself.
- `measureSvgAsset` extracts the SVG `viewBox` source coordinate space and resolves common physical CSS units to CSS pixels. In browsers, `measureSvgDom` measures the root SVG geometry including transformed descendants on a sanitized temporary clone; unsupported paint effects are reported rather than silently treated as exact.
- `measureVectorElements` measures rectangles, lines, circles, ellipses, polygons, basic SVG path commands and text. Bézier path control-point hulls are conservative; unsupported path commands return incomplete geometry with no authoritative visual bounds. Text uses an injected Canvas/font-metrics adapter or explicitly marks its character-count fallback as approximate.
- `measurePresetBounds` evaluates an existing native vector preset before measuring its elements.
- `measureRendererContentBounds` validates content/effect bounds returned by a renderer adapter, without changing any production renderer.

Raster alpha bounds are available when a decoder supplies RGBA pixels. The default browser decoder uses local asset data, ImageBitmap and canvas pixel reads; decoded bitmaps are closed after use. Alpha bounds are inclusive pixel rectangles and support a configurable threshold. SVG DOM measurement uses a sanitized temporary clone: scripts, foreign objects, animation, stylesheet/link nodes, inline style attributes, event handlers, external hrefs, xml:base and non-local CSS URL references are removed before measurement; the stored asset is never modified. URL-capable presentation attributes retain only simple same-document fragment references, and embedded raster data images remain allowed. Sanitized features are surfaced as unsupported so the report does not claim complete painted bounds after styling or resources have been stripped. Clip paths, masks, filters and uncertain stroke extents are explicitly surfaced as unsupported or approximate. In non-browser runtimes SVG measurement returns viewport-only metadata rather than pretending the viewport is painted content.

Typography measurement now supports multiline text, line spacing, text anchors, dominant-baseline offsets, and grapheme counting (including Japanese) with per-line injected font metrics. Fallback metrics remain explicitly approximate.

A provider registry now resolves raster, SVG, native vector-element, native preset and renderer-content families by priority. Providers are additive and can be registered or removed without changing the project schema or editor runtime.

### Asset integrity diagnostics

`inspectProjectAssets(project)` is a read-only audit that reports embedded byte estimates, invalid data URLs, declared-size mismatches, unused assets, unresolved asset references and configurable size-limit warnings. It validates the project first, counts both direct image-layer references and composition artwork references, and never removes or rewrites source data.

The report is diagnostic groundwork, not an import-size gate or repair workflow. Browser decoding, image dimensions, duplicate-content hashing, SVG sanitization re-audit and missing-source recovery remain separate future work.

### Project diagnostics

`inspectProject(project)` provides a read-only structural report for future project-open, migration and recovery flows. It validates the current ELIHK model, counts scenes/layers/assets and detects duplicate scene/layer identities with stable issue codes. It does not repair, migrate, rewrite or reject projects on its own; callers decide how to present diagnostics.

## Integration boundaries

- No new product workspace or project-open UI is added; Smart Object Inspector restoration is the one targeted UI integration.
- No project fields or ELIHK version change.
- Inspector/render ordering is changed only to preserve the source-editor return path; shared color-alpha handling is normalized.
- No asset is deleted, resized or rewritten.
- Future adoption must provide source-family measurement adapters, visual browser acceptance and migration/backward-compatibility tests.

## Verification

Node unit tests cover rotated bounds, frame/source separation, effect expansion, malformed geometry, raster decoding and alpha bounds, SVG data URLs/viewBoxes/units and browser measurement adapters, primitive and Bézier path geometry, multiline Japanese typography, exact versus approximate text metrics, provider registration and priority, preset geometry, renderer bounds, asset size estimates, reference accounting, missing references, duplicate identities and project immutability.

### Media and composition infrastructure

- `createMediaRegistry` provides extensible media-family descriptors for raster images, SVG, video, audio and fonts. It identifies assets from MIME type or extension, reports ambiguous/unknown cases without guessing, and allows additional generated or custom families to be registered. It does not own binary storage or mutate project assets.
- `rational-time.js` represents time and frame rates as reduced integer fractions. Frame/time conversion supports explicit nearest, floor and ceil rounding, including fractional rates such as 30000/1001. Timeline positions should remain integer frames or rational seconds until a renderer boundary requires floating-point seconds.
- `createCoordinateSpace` defines explicit composition/document/preview spaces and converts points and rectangles through normalized coordinates. `fitCoordinateSpace` supplies contain/cover/stretch mapping with alignment. It does not alter persisted layer frames.
- `createEffectStack` keeps ordered effect descriptors and parameters separate from renderer execution. An effect registry provides optional parameter normalization and visual-bound expansion. Missing effects remain visible as unavailable entries; the stack is non-destructive and does not bake pixels.
- `createRendererRegistry` discovers compatible renderers by capability predicate and priority, and can explain when a fallback is required. It does not select or replace any production renderer.
- `createJobRunner` provides a bounded-concurrency asynchronous job queue with priority, progress, cancellation, external AbortSignal support and disposal. Tasks receive an AbortSignal and should cooperate with cancellation; a non-cooperative running task retains its concurrency slot until it settles.

These media, time, coordinate, effect-stack, renderer-registry, job-runner, diagnostics and geometry-provider modules remain opt-in contracts. The production integrations in this package are limited to the targeted Smart Object Inspector lifecycle fix and the Test Hub Texts alpha correction. No ELIHK schema version or asset lifecycle was changed.

## Verification additions

`tests/future-foundation.test.js` covers MIME/extension identification, exact fractional frame arithmetic, coordinate conversion and fit modes, immutable effect-stack updates and ordering, renderer priority/fallback diagnostics, and job concurrency/priority/cancellation.


## Project readiness report — isolated foundation milestone

Added `inspectProjectReadiness(project, options)` in `js/core/project/inspect-project-readiness.js`.

- Composes schema validation, stable structural identity checks and asset integrity findings into one read-only report.
- Normalizes issue codes with explicit scopes (`project`, `scene`, `layer`, `asset`) and severity counts.
- Reports project totals, embedded asset bytes, referenced/unused assets and per-asset findings in a single immutable snapshot.
- The report is deterministic: it does not include wall-clock timestamps or runtime handles.
- Structural identity defects remain visible while asset inspection still runs when the underlying ELIHK schema is valid. Invalid schema skips asset inspection and returns structured validation diagnostics.
- Does not mutate projects, persist diagnostics, change ELIHK v1, add UI, or alter the production render/workspace path.

Tests: `tests/project-readiness.test.js` covers deterministic snapshots, immutability, combined issue scopes/severities, unresolved references, byte limits, schema failures and duplicate identities.

### Project media and geometry inspection

Added inspectProjectMediaAssets(project, options) in js/core/assets/inspect-project-media-assets.js.

- Joins createMediaRegistry identity results with the existing createDefaultGeometryProviderRegistry for every project asset.
- Identifies media by MIME type and filename extension, retaining mime+extension, mime, extension, mismatch and unknown outcomes instead of guessing when identity conflicts.
- Reports source bounds separately from visible-content and effect bounds, plus viewport dimensions and aspect ratio where supplied by a provider.
- Reports source and visual confidence independently. Geometry status distinguishes measured, partial, approximate, incomplete, failed and not-applicable.
- Handles raster and SVG through injected decoders/measurement adapters. Decoder errors are captured per asset and do not stop inspection of the remaining project assets.
- Audio/video and other assets without geometry providers are reported as not-applicable; no synthetic geometry is invented.
- The report is deterministic and read-only. It excludes asset bytes, runtime handles and timestamps, and does not persist measurements or rewrite project asset records.

Tests: tests/project-media-inspection.test.js covers raster alpha bounds, SVG viewport/content separation, non-geometric audio/video, unknown and mismatched media identity, per-asset adapter failure isolation, custom provider injection and input validation.

### SVG measurement resource-isolation hardening

- Removed SVG stylesheet/link nodes and inline style attributes from the temporary measurement clone rather than evaluating arbitrary CSS in the live document.
- Removed event handlers, active content, animations, external hrefs and `xml:base`. URL-capable presentation attributes retain only a simple same-document fragment URL; CSS-escaped URL tokens are rejected. Raster data-image references are permitted, while nested SVG data-image references are not.
- The original asset is never modified. Removed styles/resources are reported as unsupported so the geometry report marks measurement incomplete instead of claiming exact paint bounds.
- Added regression coverage for external and local URL references, CSS escapes, stylesheet/style removal, external hrefs and safe raster data URLs.
- Verification: GitHub Actions [#51968765415](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51968765415) passed on a6c49c8999fb93bb2d3eebd91d2c4893be073235: **274/274 Node tests**, JavaScript syntax checks and Chromium browser smoke.

### Smart Object Inspector Restoration

Completed and merged into `main` via PR #1.

- SCENE layer list and inspector refresh before canonical frame preview, so a rendering failure cannot strand the source inspector in the UI.
- During an inspector-field commit, the existing inspector DOM is preserved while project state, layer list and preview update. This prevents the focused input's blur lifecycle from colliding with a synchronous `replaceChildren` rerender.
- A scoped change-handler guard prevents nested inspector commits. Explicit source-editor actions still trigger a full inspector render, including Back to Instance.
- Reused the existing render-core `withAlpha` utility at `js/render/color/with-alpha.js` to compose an additional hex opacity multiplier with CSS hex, RGB(A), HSL(A) and accepted named colors. The foundation branch's duplicate helper was removed during base reconciliation.
- The production scene architecture and analogue effects already use this helper; the foundation change also applies it to the Test Hub Texts renderer, which previously concatenated alpha suffixes directly.
- Regression coverage includes CSS color alpha composition and a full scene-frame render with a translucent RGBA accent.

Initial post-merge verification: HENKEI CI [#51967606655](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/51967606655) passed on merge commit `8237fc81e338a64f7ba8f03517fbff026a676fe2`: **273/273 Node tests**, JavaScript syntax checks and Chromium browser smoke.

### Remaining adoption goals

1. **Unify geometry measurement without a second authority.** `js/scene/transform/resolve-layer-bounds.js` remains the production transform/hit-test/snapping bounds resolver. The new `js/scene/geometry/resolve-layer-bounds.js` and provider registry are measurement contracts only; they are not wired into selection, snapping or resize. Reconcile their data shapes and capabilities before migrating any consumer.
2. **Complete browser source-editor coverage.** Extend `tests/browser/asset_browser_smoke.py` to exercise OPEN ORIGINAL / BACK TO INSTANCE for vector-preset and composition instances, including instance override preservation.
3. **Choose a diagnostics entry point.** `inspectProject`, `inspectProjectAssets`, `inspectProjectMediaAssets` and `inspectProjectReadiness` are read-only APIs. There is no project-open readiness UI, repair flow, or persisted report yet.
4. **Avoid parallel infrastructure contracts.** The new `scene/effects/effect-stack.js`, renderer registry, media registry and rational-time helpers remain opt-in. Before adoption, reconcile them with the existing render-effect, media, timeline and renderer paths rather than adding competing registries or state models.
