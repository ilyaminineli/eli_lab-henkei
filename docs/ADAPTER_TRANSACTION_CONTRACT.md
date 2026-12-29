# HENKEI Adapter Transaction Contract

**Status:** I1.4 transaction boundary, version 1.0.0  
**Owner:** HENKEI project session / ELIHK  
**Implementation:** `js/app/project/create-project-transaction-coordinator.js`  
**Session integration:** `js/app/project/create-project-session.js`

This contract is the mutation boundary for future headless source adapters. It does not add a second project model, command registry, persistence layer or history stack. Adapters prepare a complete candidate ELIHK project snapshot; HENKEI validates and commits that snapshot through its existing project session.

## API

A session exposes:

```js
const transaction = session.beginTransaction({
  id: "source-operation-unique-id",
  expectedRevision: session.getRevision(),
});

const preview = transaction.preview(candidateProject);
if (preview.valid) {
  const result = transaction.commit();
} else {
  transaction.cancel();
}
```

- `id` is a non-empty, source-operation-scoped idempotency key.
- `expectedRevision` is optional. When supplied, it must match the current session revision when the transaction begins.
- `getBaseProject()` returns a detached snapshot captured at transaction start.
- `preview(candidateProject)` clones and validates a complete candidate using HENKEI's canonical `validateProject`; it does not mutate the session or history.
- `validate()` returns the latest detached validation result.
- `commit()` revalidates, checks the optimistic base revision and calls the existing session `commitProject` exactly once.
- `cancel()` discards the staged candidate. A cancelled transaction cannot later commit.
- `getStatus()` reports `open`, `committed`, `cancelled` or `conflict`.

## State and failure semantics

| Condition                                                       | Result                               | Project/history effect                     |
| --------------------------------------------------------------- | ------------------------------------ | ------------------------------------------ |
| Candidate validates and base revision is current                | `committed`                          | One session revision and one undo snapshot |
| Candidate fails canonical project validation                    | `invalid`                            | No mutation                                |
| Session revision changed after preview                          | `conflict`                           | No mutation; no automatic rebase           |
| Candidate has not been previewed                                | `not-prepared`                       | No mutation                                |
| Transaction is cancelled                                        | `cancelled`                          | Staged data discarded; no mutation         |
| Same committed transaction is retried with the same payload     | `committed`, `replayed: true`        | No additional revision/history entry       |
| Same transaction ID is reused with a different payload or base  | `TRANSACTION_ID_REUSED`              | Rejected                                   |
| Observer callback throws after the session has already advanced | `committed` with `notificationError` | Commit remains applied and retry-safe      |

A transaction is optimistic and atomic at the project-session boundary. It is not a multi-step database transaction: all fallible source decoding, asset acquisition, feature negotiation and candidate construction must happen before commit. A failed preflight or cancelled operation leaves ELIHK untouched.

Undo and redo remain the existing session/history operations. A successful adapter transaction creates one undo step regardless of how many source-side operations were used to prepare its candidate. Project replacement/import remains a separate destructive session operation and must not be used for ordinary adapter edits.

## Interchange and unsupported data

The I1 fixture envelope remains authoritative for source-side compatibility declarations:

- Unknown compatible fields are preserved by pass-through mapping and must not be stripped by adapters.
- Unsupported but safe semantics remain in versioned extension data and the fixture's `preserved` bucket.
- Lossy mappings require an explicit preview/confirmation and enumerate affected semantics.
- Missing assets remain representable with availability/provenance state; they do not invalidate unrelated editable content.
- Unsafe external references and active SVG content are rejected by the source safe-import boundary.
- Unsupported operators are never silently approximated or dropped.

Canonical `validateProject` is the final gate for the candidate ELIHK snapshot. It does not claim that every preserved source extension is natively editable or renderable.

## Retry and lifetime

Idempotency records are held in the live project-session coordinator. Repeating a transaction ID in that session returns the existing transaction/result and cannot create a second history entry. A different payload under the same ID is rejected.

This is deliberately session-scoped, not crash-persistent. Cross-reload delivery guarantees would require a separately versioned durable operation journal and are not claimed by I1.4. Source adapters must retain their own operation ID until they receive a terminal result.

## Boundary and non-goals

- No HENKEI UI or source-editor DOM dependency; the coordinator is headless.
- No direct mutation of the live project or history internals by adapters.
- No second undo stack, command bus, project store or persistence format.
- No automatic conflict merge/rebase.
- No cross-reload exactly-once guarantee.
- No promise that an SVG Composer or Video Editor payload is importable merely because its envelope validates.

The source adapter remains responsible for mapping a source operation into a candidate snapshot and reporting its preserved/lossy/rejected semantics. HENKEI owns validation, commit, revision advancement and undo/redo.
