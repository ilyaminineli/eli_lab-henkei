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

Video Editor uses 141,120,000 ticks/second. At 30000/1001 fps the exact frame duration is 4,704,704 ticks; this does not imply every rational frame rate is exactly representable. HENKEI conversion must use rational arithmetic and explicitly reject or preserve unrepresentable boundaries.

These fixtures are source-contract samples, not proof of an HENKEI import adapter. HENKEI mapping/round-trip tests remain later I1 work.
