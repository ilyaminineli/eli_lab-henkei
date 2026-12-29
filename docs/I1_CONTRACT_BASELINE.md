# I1.1 capability manifest and fixture baseline

**Status:** contract baseline published.  
**Shared envelope:** v1, owned by HENKEI.  
**Source manifests:** SVG Composer 1.0.0 and Video Editor 1.0.0.

| Contract                    | Owner        | Location                                                                                              |
| --------------------------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| Fixture envelope definition | HENKEI       | `docs/INTERCHANGE_FIXTURE_ENVELOPE.md`                                                                |
| JSON Schemas                | HENKEI       | `schemas/capability-manifest.v1.schema.json`, `schemas/cross-project-fixture-envelope.v1.schema.json` |
| SVG manifest + fixture      | SVG Composer | `interchange/capabilities.json`, `interchange/fixtures/vector-tree-v1.json`                           |
| Video manifest + fixture    | Video Editor | `interchange/capabilities.json`, `interchange/fixtures/temporal-remap-v1.json`                        |

Manifests use stable feature IDs and independent feature versions. A feature can be implemented in its source application yet remain excluded from HENKEI adoption. Unsupported semantics are classified explicitly. Fixtures pin source commits, use stable IDs and symbolic asset references, and do not require either application shell or HENKEI runtime.

## Current limits

SVG generator algorithms are seeded but generated IDs are not deterministic across runs. The fixture uses pinned IDs and does not claim deterministic generator identity. SVG optical/print stages remain outside I0-I4 due FILTERS ownership.

Video Editor uses 141,120,000 ticks/second. At 30000/1001 fps the exact frame duration is 4,708,704 ticks; this does not imply every rational frame rate is exactly representable. HENKEI conversion must use rational arithmetic and explicitly reject or preserve unrepresentable boundaries.

These fixtures are source-contract samples, not proof of an HENKEI import adapter. HENKEI mapping/round-trip tests remain later I1 work.

## Verification evidence

- **SVG Composer:** [CI run #52403409720](https://github.com/ilyaminineli/eli_lab-svg-composer/actions/runs/52403409720) passed the unit suite (71/71), syntax checks and Chromium browser acceptance. Browser acceptance corrections cover stroke-expanded nested arc bounds and reacquiring a node after the canvas rerenders.
- **Video Editor:** [CI run #52402804002](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52402804002) passed 68/68 model/runtime tests and script checks; M2.5 Chromium acceptance passed. M3.1 Bézier browser acceptance exposed hidden/collapsed Inspector panel interactions. Its test setup is being corrected incrementally: earlier reruns exposed the collapsed Inspector details and a hidden VIEWER panel control. The latest correction targets the M3.1 VIEWER control specifically; [rerun #52403815073](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52403815073) is pending. Do not treat M3.1 browser acceptance as passed until it completes successfully.
- **HENKEI:** I1.1 schema and documentation commits passed HENKEI checks; the latest handoff-only documentation update is a separate subsequent run.

The I1.1 contract tests are source-native and do not depend on browser UI. The outstanding Video Editor M3.1 browser acceptance is recorded as a companion product-quality issue, not as a failure of the manifest/envelope model tests.

## I1.2 — Reversible source identity mapping

**Status:** complete.  
**Contract:** [SOURCE_IDENTITY_MAPPING.md](SOURCE_IDENTITY_MAPPING.md)  
**Schema:** `schemas/source-identity-map.v1.schema.json`  
**Fixtures:** `interchange/identity-maps/svg-composer-v1.json`, `interchange/identity-maps/video-editor-v1.json`  
**Tests:** `tests/interchange-identity-map.test.js`

The mapping ledger uses scoped source and target identity tuples, owner links, semantic references, explicit mapping dispositions, stable/structural identity strength, shared asset groups and clone lineage. Anonymous SVG definition children are retained with revision-pinned structural locators and are not misrepresented as stable IDs. SVG `symbol`/ `use` relationships are represented as definition and instance identities. Video realisation clones receive distinct target identities for composition-owned entities and points, while both branches reference one project-level asset mapping.

The registry is stored as `ELIHK.extensions["org.eli-lab.interchange.identity.v1"] = { format: "ELI-LAB-IDENTITY-REGISTRY", version: 1, maps: [...] }`. The test serializes and reopens this extension through the canonical ELIHK serializer/parser and verifies IDs remain unchanged. This is a mapping contract, not an import command; source-to-native materialization remains in I2/I3 after I1.4.

### Verification

- **HENKEI:** [CI #52408873325](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52408873325) passed 459/459 unit tests, JavaScript syntax checks, object-library browser smoke and both OUTPUT browser acceptance suites.
- **SVG Composer:** [CI #52408912357](https://github.com/ilyaminineli/eli_lab-svg-composer/actions/runs/52408912357) passed 77/77 tests, syntax checks and Chromium browser acceptance with the symbol/use fixture.
- **Video Editor source:** no source code was changed for I1.2. Its I1.1 pinned temporal fixture is consumed by HENKEI's map tests. The separate M3.1 direct Bézier browser acceptance issue remains tracked in the companion project and is not an I1.2 identity-contract failure.

**Next:** I1.3 — exact rational conversion among Video Editor ticks, HENKEI project frames and source-local media time.

## I1.3 — Exact rational time conversion

**Status:** complete.  
**Contract:** [INTERCHANGE_TIME_CONVERSION.md](INTERCHANGE_TIME_CONVERSION.md)  
**Schema:** `schemas/rational-time-conversion.v1.schema.json`  
**Fixture:** `interchange/fixtures/rational-time-conversion-v1.json`  
**Implementation:** `js/core/media/rational-time-conversion.js`  
**Tests:** `tests/rational-time-conversion.test.js`

The conversion uses Video Editor's 141,120,000 ticks/second clock and BigInt intermediates. It maps tick positions to exact rational HENKEI project-frame positions and source-local frames/samples/seconds; reverse conversion accepts only integral tick boundaries. Non-integral frame durations (e.g. 29/1 fps in this tick clock) and sub-frame requests are not rounded. HENKEI v2 now accepts optional `settings.frameRate` as the authoritative rational project rate while preserving `settings.fps` for compatibility. Legacy FPS is interpreted as its exact decimal spelling rather than guessed as a broadcast rate.

The exact setting now flows through media-track validation, clip creation, editing/splitting, timeline evaluation, preview, video-frame access and audio position requests. Video Editor piecewise remap point IDs/interpolation remain point data with rational target coordinates and an explicit extension-required disposition; they are not flattened into the current affine HENKEI media-clip model.

### Verification

- **HENKEI:** [CI #52418519066](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52418519066) passed 471/471 tests, JavaScript syntax checks, object-library browser smoke and both OUTPUT browser acceptance suites.
- **Video Editor:** [CI #52417824516](https://github.com/ilyaminineli/eli_lab-video_editor/actions/runs/52417824516) passed standalone script/model checks and viewer browser acceptance, including the new integral-frame-tick and 29 fps rejection assertions.

**Next:** I1.4 — transaction/command boundaries for future adapters. I2/I3 remain blocked until the complete I1 contract is closed.

## I1.4 — Adapter transaction boundaries

**Status:** complete; verified by HENKEI [CI #1200](https://github.com/ilyaminineli/eli_lab-henkei/actions/runs/52422555594) on `848ccfcc576a637bb46fffb03639c56b2695a9a1`.  
**Contract:** [ADAPTER_TRANSACTION_CONTRACT.md](ADAPTER_TRANSACTION_CONTRACT.md)  
**Coordinator:** `js/app/project/create-project-transaction-coordinator.js`  
**Session integration:** `js/app/project/create-project-session.js`  
**Tests:** `tests/project-transaction.test.js`

The project session now exposes `beginTransaction({ id, expectedRevision? })`. A transaction captures a detached base snapshot and revision, previews a detached candidate through canonical `validateProject`, then commits once through the existing `commitProject` history path. Cancellation discards the candidate. A changed session revision causes an explicit conflict rather than overwrite or implicit rebase. Committed transaction IDs are idempotent within the live session; a repeated ID with different content/base is rejected. A callback error after the project has advanced is reported as a committed operation with a notification error, preventing duplicate commits on retry.

The transaction coordinator is headless and does not introduce a second project model, command bus, history stack or persistence store. Undo/redo remain owned by the session. The shared fixture envelope continues to define pass-through handling for unknown compatible fields, preserved/lossy/rejected semantics, missing assets and unsafe external content. Cross-reload exactly-once guarantees are explicitly out of scope.

**Verification:** CI #1200 passed the full unit suite, JavaScript syntax checks, object-library browser smoke and both OUTPUT browser acceptance jobs. The transaction contract is closed.

**Next:** I2.1 — basic native primitive import from the pinned SVG Composer 1.2.0 source contract; see the I2 section in `docs/CROSS_PROJECT_INTEGRATION.md`.
