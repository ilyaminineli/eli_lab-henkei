# HENKEI — Future Foundation Track

**Branch:** `future/foundation-readiness`  
**Base:** `main` at `16c9d87fe51f8d4fd0de1864bfd37a7f5c241af3`  
**Status:** isolated foundation work; not merged into production.

This track contains additive modules and contracts that can be reviewed independently while the active HENKEI roadmap proceeds on `main`. It must not modify the live workspace shell, production render path, project schema, or active H1/RF tasks without a separate integration decision.

## Implemented groundwork

### Geometry contract

`js/scene/geometry/` introduces a pure geometry layer with four deliberately separate concepts:

- **Source bounds** — native asset or renderer coordinate space.
- **Frame bounds** — stable editable transform rectangle already stored on a layer.
- **Visual bounds** — visible painted region expressed in frame-local coordinates.
- **Effect bounds** — painted region plus optional non-destructive expansion.

The resolver returns transformed visual/effect axis-aligned bounds and rotated corner coordinates while leaving the persisted frame rectangle unchanged. It is not yet connected to selection, snapping, resize handles or renderers. Per-family measurement providers (SVG path bounds, font metrics, alpha trim, renderer content bounds and effect kernels) remain future adapters.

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

Node unit tests cover rotated bounds, frame/source separation, effect expansion, malformed geometry, asset size estimates, reference accounting, missing references, duplicate identities and project immutability.
