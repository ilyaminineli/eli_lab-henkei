# I1.1 capability manifest and fixture baseline

**Status:** contract baseline published.  
**Shared envelope:** v1, owned by HENKEI.  
**Source manifests:** SVG Composer 1.0.0 and Video Editor 1.0.0.

| Contract | Owner | Location |
|---|---|---|
| Fixture envelope definition | HENKEI | `docs/INTERCHANGE_FIXTURE_ENVELOPE.md` |
| JSON Schemas | HENKEI | `schemas/capability-manifest.v1.schema.json`, `schemas/cross-project-fixture-envelope.v1.schema.json` |
| SVG manifest + fixture | SVG Composer | `interchange/capabilities.json`, `interchange/fixtures/vector-tree-v1.json` |
| Video manifest + fixture | Video Editor | `interchange/capabilities.json`, `interchange/fixtures/temporal-remap-v1.json` |

Manifests use stable feature IDs and independent feature versions. A feature can be implemented in its source application yet remain excluded from HENKEI adoption. Unsupported semantics are classified explicitly. Fixtures pin source commits, use stable IDs and symbolic asset references, and do not require either application shell or HENKEI runtime.

## Current limits

SVG generator algorithms are seeded but generated IDs are not deterministic across runs. The fixture uses pinned IDs and does not claim deterministic generator identity. SVG optical/print stages remain outside I0-I4 due FILTERS ownership.

Video Editor uses 141,120,000 ticks/second. At 30000/1001 fps the exact frame duration is 4,708,704 ticks; this does not imply every rational frame rate is exactly representable. HENKEI conversion must use rational arithmetic and explicitly reject or preserve unrepresentable boundaries.

These fixtures are source-contract samples, not proof of an HENKEI import adapter. HENKEI mapping/round-trip tests remain later I1 work.

## Verification evidence

- **SVG Composer:** [CI run #52402839719](https://github.com/ilyaminineli/eli_lab-svg-composer/actions/runs/52402839719) passed the unit suite (64/64), syntax checks and Chromium browser acceptance. Browser acceptance corrections cover stroke-expanded nested arc bounds and reacquiring a node after the canvas rerenders.
- **Video Editor:** [CI run #52402804002](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52402804002) passed 68/68 model/runtime tests and script checks; M2.5 Chromium acceptance passed. M3.1 Bézier browser acceptance exposed hidden/collapsed Inspector panel interactions. Its test setup is being corrected incrementally: [rerun #52403320641](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52403320641) still failed because the VIEWER panel control was not visible to Playwright. A second correction uses the same programmatic panel activation as the Inspector; [rerun #52403594351](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52403594351) is pending. Do not treat M3.1 browser acceptance as passed until it completes successfully.
- **HENKEI:** I1.1 schema and documentation commits passed HENKEI checks; the latest handoff-only documentation update is a separate subsequent run.

The I1.1 contract tests are source-native and do not depend on browser UI. The outstanding Video Editor M3.1 browser acceptance is recorded as a companion product-quality issue, not as a failure of the manifest/envelope model tests.
