# Cross-project fixture envelope v1

**Owner:** HENKEI integration contract  
**Format:** `ELI-LAB-CROSS-PROJECT-FIXTURE`  
**Version:** `1`  
**Schema:** [cross-project-fixture-envelope.v1.schema.json](../schemas/cross-project-fixture-envelope.v1.schema.json)


This is a portable test/interchange envelope, not a replacement project format. The payload remains native to its source editor. A consumer must negotiate manifest and envelope versions before interpreting it.

## Required fields

- `format`, `formatVersion`: identify the envelope independently of the source project schema.
- `fixtureId`: stable lowercase fixture identity.
- `source`: canonical repository URL, 40-character source revision, native project format/schema and optional adapter contract version.
- `capabilities[]`: stable feature IDs and feature contract versions required to interpret the payload.
- `entities[]`: source-owned stable identities and optional parent/owner relationships. Never synthesize replacement IDs during fixture loading.
- `assets[]`: source identity, availability and optional typed locator/provenance. Shared fixtures use symbolic references, not machine-specific paths.
- `unsupported`: `preserved`, `lossy` and `rejected` buckets, each with a feature ID and reason.
- `payload`: source-native document or smallest complete native domain snapshot.
- `expected`: optional deterministic assertions, expected mappings and evaluator checkpoints.

## Identity and extension rules

1. Source IDs are opaque strings. Preserve the original value and namespace; HENKEI IDs are assigned only during explicit import and retain a source-to-native mapping.
2. `ownerSourceId` identifies a parent/owner without changing the original `sourceId`.
3. Unknown envelope and payload fields must be preserved by pass-through consumers.
4. Asset locators in shared fixtures must be symbolic or relative. No absolute local paths, browser object URLs, credentials or machine-specific handles.
5. A missing asset is representable and must not invalidate unrelated geometry or temporal data.
6. Only a negotiated manifest feature ID/version establishes declared semantics; field presence alone does not imply support.

## Loss and rejection policy

- Never silently flatten editable vector trees, discard definitions/references, bake motion paths, drop provenance or convert rational time to floating-point seconds.
- Unsupported but structurally safe fields go in `preserved` and remain attached to the imported entity/extension.
- Lossy mappings require explicit preview/confirmation and list every affected feature.
- Unsafe SVG, invalid ownership, invalid time domains or unrepresentable numeric ranges are rejected with a machine-readable reason.

## Determinism

Fixtures use fixed IDs, fixed seeds, explicit versions, integer/rational time and no runtime-generated timestamps. Tests compare semantic payloads and identity mappings, not object key order or volatile metadata.

## Versioning

- Optional additive fields may remain v1 when semantics are unchanged.
- Changes to required fields, identity semantics or unsupported-data behavior require a new envelope major version.
- Source feature versions evolve independently from the envelope version.
- Every fixture pins the source commit whose semantics it describes.
