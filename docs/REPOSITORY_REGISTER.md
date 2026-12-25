# HENKEI — Repository Register

This register tracks projects explicitly identified as part of the HENKEI integration discussion. Listing a repository records provenance and a possible integration boundary; it does not authorize copying its entire implementation. Each port must be inspected, reduced to reusable behavior, and adapted to HENKEI's project model, renderer, module boundaries and licensing constraints.

## Named integration candidates

| Repository | Intended contribution / review target | Status |
|---|---|---|
| [jihanki-site](https://github.com/ilyaminineli/jihanki-site) | Archive-oriented composition, media handling, spatial presentation and interaction patterns. | Candidate — inspect modules before extraction |
| [eli_lab-test-hub](https://github.com/ilyaminineli/eli_lab-test-hub) | Test organization, validation workflows and reusable quality tooling. | Candidate — tooling review |
| [eli_lab-channel-cover-creator](https://github.com/ilyaminineli/eli_lab-channel-cover-creator) | Cover/layout composition, typography and export-oriented design controls. | Candidate — SCENE preset study |
| [eli_lab-mv-titler](https://github.com/ilyaminineli/eli_lab-mv-titler) | Motion-title construction, typography, timing and title animation. | Candidate — SCENE/MOTION study |
| [eli_lab-av-translator](https://github.com/ilyaminineli/eli_lab-av-translator) | Audio-visual signal processing, generators, palettes and performance-oriented visual behavior. | Candidate — MATERIAL/MOTION study |
| [eli_lab-unfixed](https://github.com/ilyaminineli/eli_lab-unfixed) | Visual language, identity system and editorial treatment. | Candidate — visual reference, not a code-port assumption |

## Porting contract

1. Inspect the source repository and identify the smallest stable capability worth integrating.
2. Record its original path, license, dependencies, browser/runtime assumptions and data format.
3. Translate the capability into HENKEI's shared project schema; do not create a parallel project state.
4. Route all visual output through the canonical scene/frame renderer.
5. Keep source media recoverable and processing non-destructive.
6. Add tests and a migration note before marking a port complete.

## Register maintenance

Add every newly named repository here when it becomes relevant to HENKEI. Keep candidate, inspected, adapted, integrated and deferred states distinct. Related repositories may be documented separately without implying that they are approved ports.
