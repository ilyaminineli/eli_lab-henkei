# Test Hub Texts renderer source

The Texts composition is ported from the Text Insert renderer in
`eli_lab-test-hub/index.html` (source drawing helpers and frame compositor,
approximately lines 9652–10000 in the inspected revision).

The source defines three authored text tracks (kicker, primary, secondary),
five layouts (center, terminal, caption, lower, archive), five ink palettes
(paper, signal, oxide, amber, mono), and six primary-track reveal treatments
(register, raster, type, mechanical, slide, dissolve).

HENKEI retains the composition and timing semantics as data-driven Canvas 2D
rendering. DOM controls, scene-picker mirroring, live RAF clock, readout,
localStorage, MediaRecorder and WebM delivery are deliberately excluded.
Scene backgrounds are injected as decoded CanvasImageSource resources. HENKEI native Text layers default to a transparent backdrop so they can composite over lower project layers; archive, paper and oxide grounds remain selectable.
Japanese copy is preserved as authored text. The renderer provides a
replaceable line-layout callback; MV Titler remains responsible for full
Japanese line breaking, ruby/furigana and vertical typography.

The source repository has no root LICENSE file. This record documents
provenance and does not assert a third-party permissive license.
