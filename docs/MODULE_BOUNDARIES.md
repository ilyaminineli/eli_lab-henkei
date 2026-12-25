# Module Boundaries

HENKEI uses deliberately fine-grained native ES modules.

## File contract

1. One exported operation per implementation file wherever that operation has its own responsibility, lifecycle or test boundary.
2. Pure functions stay pure. DOM operations stay in UI adapters. Browser APIs stay behind adapters.
3. Avoid catch-all utility modules. A helper belongs in a named file that describes exactly what it does.
4. Compatibility barrels may re-export focused modules but must not implement behavior.
5. Tests should sit beside the responsibility they verify, grouped under `tests/` with names matching the domain.

## Dependency direction

`shared → core → domain → app`.

- `shared` cannot depend on project or UI code.
- `core` cannot depend on a particular workspace.
- A domain can depend on shared/core contracts, not on another domain's UI.
- App code composes domains and binds UI events.

## State boundaries

- Persistent state belongs to the project model.
- Selection, focus, open panels and active workspace are transient UI state.
- Rendering reads models and creates output; it does not mutate source data.
- Storage adapters own browser persistence details; domain code does not call IndexedDB directly.

## When to split a microfunction

Split it when it is independently meaningful, reused, requires a dedicated test, hides a browser side effect, or has a contract worth preserving. Keep tightly coupled implementation details private only when exposing them would create a false public API. The goal is inspectability and replaceability, not arbitrary fragmentation.
