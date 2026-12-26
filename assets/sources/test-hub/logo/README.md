# Test Hub logo source assets

These editable SVG files are retained from the Test Hub renderer source:

- Source: https://github.com/ilyaminineli/eli_lab-test-hub
- Audited source revision: `d80bde3a96b93b471aefdedfcf63a8e6f8550ee3`
- Original source logo: `assets/logo/source/eli_lab-logo.svg`
- Original component paths: `assets/logo/parts/0.svg` through `5.svg`

The runtime logo renderer uses the six source path strings in `js/render/sources/test-hub/logo-path-data.js` to construct injected `Path2D` objects. The SVG files remain the editable vector source of record. This port contains renderer capabilities only; it does not copy the Test Hub UI, scheduler or recording/export controller.
