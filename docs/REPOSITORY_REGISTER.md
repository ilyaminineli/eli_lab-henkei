# HENKEI — Repository Register

This register tracks projects explicitly identified as part of the HENKEI integration discussion. Listing a repository records provenance and a possible integration boundary; it does not authorize copying its entire implementation. Each port must be inspected, reduced to reusable behavior, and adapted to HENKEI's project model, renderer, module boundaries and licensing constraints.

## Named integration candidates

| Repository | Intended contribution / review target | Status |
|---|---|---|
| [jihanki-site](https://github.com/ilyaminineli/jihanki-site) | Archive-oriented composition, media handling, spatial presentation and interaction patterns. | Candidate — inspect modules before extraction |
| [eli_lab-test-hub](https://github.com/ilyaminineli/eli_lab-test-hub) | Visual language and rendering approach: scene plates, independent visual studios, deterministic frame evaluation, analogue film transport, gate weave, grain, dust, scratches, registration drift and shared preview/export rendering. | Candidate — visual/render architecture review |
| [eli_lab-channel-cover-creator](https://github.com/ilyaminineli/eli_lab-channel-cover-creator) | Cover/layout composition, typography and export-oriented design controls. | Candidate — SCENE preset study |
| [eli_lab-mv-titler](https://github.com/ilyaminineli/eli_lab-mv-titler) | Motion-title construction, typography, timing and title animation. | Candidate — SCENE/MOTION study |
| [eli_lab-av-translator](https://github.com/ilyaminineli/eli_lab-av-translator) | Audio-visual signal processing, generators, palettes and performance-oriented visual behavior. | Candidate — MATERIAL/MOTION study |
| [eli_lab-unfixed](https://github.com/ilyaminineli/eli_lab-unfixed) | Visual language, identity system and editorial treatment. | Candidate — visual reference, not a code-port assumption |

## Related repository ecosystem

These repositories are known parts of the wider ELI LAB toolchain. They are recorded so future integration work has provenance, but are not yet approved as HENKEI ports.

| Repository | Relationship to HENKEI | Status |
|---|---|---|
| [eli_lab-multimedia-framework](https://github.com/ilyaminineli/eli_lab-multimedia-framework) | Shared multimedia concepts and possible media/rendering primitives. | Review later |
| [eli_lab-waveforming](https://github.com/ilyaminineli/eli_lab-waveforming) | Generative visual systems and waveform-driven composition. | Review later |
| [eli_lab-reawarp](https://github.com/ilyaminineli/eli_lab-reawarp) | Algorithmic music and reactive audio/visual relationships. | Review later |
| [eli_lab-character-design](https://github.com/ilyaminineli/eli_lab-character-design) | Modular vector anatomy and component-based character construction. | Review later |
| [eli_lab-face-rig](https://github.com/ilyaminineli/eli_lab-face-rig) | Editable facial vector rig and animation components. | Review later |
| [eli_lab-kanji-animator](https://github.com/ilyaminineli/eli_lab-kanji-animator) | Japanese typography and character animation. | Review later |
| [eli_lab-midi-sequencer](https://github.com/ilyaminineli/eli_lab-midi-sequencer) | MIDI timing and sequencer concepts for MOTION/EDIT synchronization. | Review later |
| [eli_lab-math-cover-generator](https://github.com/ilyaminineli/eli_lab-math-cover-generator) | Mathematical cover composition and generative layout. | Review later |
| [eli_lab-pattern-generator](https://github.com/ilyaminineli/eli_lab-pattern-generator) | Procedural pattern generation. | Review later |
| [eli_lab-archive](https://github.com/ilyaminineli/eli_lab-archive) | Archive presentation, media metadata and preservation patterns. | Review later |
| [eli_lab-davinci-mv-tools](https://github.com/ilyaminineli/eli_lab-davinci-mv-tools) | Existing video-editing workflow utilities. | Review later |
| [eli_lab-blender-scripts](https://github.com/ilyaminineli/eli_lab-blender-scripts) | 3D and pseudo-3D production utilities. | Review later |
| [eli_lab-audio-tools](https://github.com/ilyaminineli/eli_lab-audio-tools) | Audio analysis and processing utilities. | Review later |
| [sonicpi_eli_lab](https://github.com/ilyaminineli/sonicpi_eli_lab) | Generative audio and OSC-driven performance systems. | Review later |
| [eli_lab-mv-autocutter](https://github.com/ilyaminineli/eli_lab-mv-autocutter) | Automated video cutting and timing workflows. | Review later |
| [eli_lab-new_year-site](https://github.com/ilyaminineli/eli_lab-new_year-site) | Interactive web composition and animation patterns. | Review later |
| [eli_lab-youtube](https://github.com/ilyaminineli/eli_lab-youtube) | Archive-oriented publishing metadata and output workflows. | Review later |
| [eli_lab-image-reconciler](https://github.com/ilyaminineli/eli_lab-image-reconciler) | Media integrity and source reconciliation patterns. | Review later |
| [eli_lab-mv-titler](https://github.com/ilyaminineli/eli_lab-mv-titler) | Video title authoring and motion graphics. | Review later |
| [eli_lab-av-translator](https://github.com/ilyaminineli/eli_lab-av-translator) | Live audiovisual transformation and visual generators. | Review later |
| [eli_lab-official](https://github.com/ilyaminineli/eli_lab-official) | Portfolio/site presentation patterns. | Review later |
| [eli_lab-math-cover-generator](https://github.com/ilyaminineli/eli_lab-math-cover-generator) | Mathematical cover composition and generative layout. | Review later |
| [eli_lab-mv-titler](https://github.com/ilyaminineli/eli_lab-mv-titler) | Video title authoring and motion graphics. | Review later |
| [text-to-ust](https://github.com/ilyaminineli/text-to-ust) | Text-to-music event conversion; possible timing interchange research. | Review later |

## Porting contract

1. Inspect the source repository and identify the smallest stable capability worth integrating.
2. Record its original path, license, dependencies, browser/runtime assumptions and data format.
3. Translate the capability into HENKEI's shared project schema; do not create a parallel project state.
4. Route all visual output through the canonical scene/frame renderer.
5. Keep source media recoverable and processing non-destructive.
6. Add tests and a migration note before marking a port complete.

## Register maintenance

Add every newly named repository here when it becomes relevant to HENKEI. Keep candidate, inspected, adapted, integrated and deferred states distinct. Related repositories may be documented separately without implying that they are approved ports.
