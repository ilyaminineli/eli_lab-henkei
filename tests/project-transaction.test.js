import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createProjectSession } from "../js/app/project/create-project-session.js";

function createSession(onChange) {
  return createProjectSession(createProject(), onChange);
}

test("adapter transaction previews without mutation and commits one undoable revision", () => {
  const session = createSession();
  const before = session.getProject();
  const transaction = session.beginTransaction({ id: "svg-import-001" });
  const candidate = { ...before, name: "Imported vector study" };

  const preview = transaction.preview(candidate);
  assert.equal(preview.status, "previewed");
  assert.equal(preview.valid, true);
  assert.equal(session.getRevision(), 0);
  assert.deepEqual(session.getProject(), before);

  const committed = transaction.commit();
  assert.equal(committed.status, "committed");
  assert.equal(committed.revision, 1);
  assert.equal(session.getProject().name, "Imported vector study");
  assert.equal(session.getRevision(), 1);
  assert.equal(session.getHistory().canUndo(), true);

  session.undo();
  assert.equal(session.getProject().name, before.name);
  session.redo();
  assert.equal(session.getProject().name, "Imported vector study");
});

test("invalid candidates are rejected before the session or history changes", () => {
  const session = createSession();
  const transaction = session.beginTransaction({ id: "invalid-import-001" });
  const candidate = {
    ...session.getProject(),
    settings: { ...session.getProject().settings, fps: 0 },
  };

  const preview = transaction.preview(candidate);
  assert.equal(preview.valid, false);
  assert.equal(preview.errors[0].code, "project-validation-failed");
  const result = transaction.commit();

  assert.equal(result.status, "invalid");
  assert.equal(session.getRevision(), 0);
  assert.equal(session.getHistory().canUndo(), false);
});

test("cancellation discards the staged snapshot and cannot be committed", () => {
  const session = createSession();
  const transaction = session.beginTransaction({ id: "cancel-import-001" });
  transaction.preview({ ...session.getProject(), name: "Must not persist" });

  assert.equal(transaction.cancel(), true);
  assert.equal(transaction.getStatus(), "cancelled");
  assert.equal(transaction.commit().status, "cancelled");
  assert.equal(session.getRevision(), 0);
  assert.notEqual(session.getProject().name, "Must not persist");
});

test("optimistic revision conflict prevents a stale transaction from overwriting newer edits", () => {
  const session = createSession();
  const transaction = session.beginTransaction({ id: "stale-import-001" });
  transaction.preview({ ...session.getProject(), name: "Stale candidate" });
  session.commitProject({ ...session.getProject(), name: "Newer local edit" });

  const result = transaction.commit();
  assert.equal(result.status, "conflict");
  assert.equal(result.expectedRevision, 0);
  assert.equal(result.actualRevision, 1);
  assert.equal(session.getProject().name, "Newer local edit");
});

test("committed transaction retries are idempotent within the session", () => {
  const session = createSession();
  const transaction = session.beginTransaction({ id: "retry-import-001" });
  const candidate = { ...session.getProject(), name: "Committed once" };
  transaction.preview(candidate);

  const first = transaction.commit();
  const second = transaction.commit();
  assert.equal(first.revision, 1);
  assert.equal(second.replayed, true);
  assert.equal(session.getRevision(), 1);

  const retry = session.beginTransaction({ id: "retry-import-001" });
  retry.preview(candidate);
  assert.equal(retry.commit().replayed, true);
  assert.equal(session.getRevision(), 1);
  assert.throws(
    () => retry.preview({ ...candidate, name: "Different payload" }),
    /TRANSACTION_ID_REUSED/,
  );
});

test("transaction IDs cannot be rebound to another base revision", () => {
  const session = createSession();
  session.beginTransaction({ id: "identity-import-001" });
  assert.throws(
    () =>
      session.beginTransaction({
        id: "identity-import-001",
        expectedRevision: 7,
      }),
    /TRANSACTION_ID_REUSED/,
  );
});

test("observer failure after the session commit is reported as committed and remains retry-safe", () => {
  let fail = false;
  const session = createSession(() => {
    if (fail) throw new Error("observer failed");
  });
  const transaction = session.beginTransaction({ id: "observer-import-001" });
  const candidate = {
    ...session.getProject(),
    name: "Committed despite observer",
  };
  transaction.preview(candidate);
  fail = true;

  const result = transaction.commit();
  assert.equal(result.status, "committed");
  assert.equal(result.notificationError, "observer failed");
  assert.equal(session.getRevision(), 1);
  assert.equal(transaction.commit().replayed, true);
});

test("transactions reject a stale base revision at creation", () => {
  const session = createSession();
  session.commitProject({ ...session.getProject(), name: "Advanced revision" });
  assert.throws(
    () =>
      session.beginTransaction({ id: "stale-base-001", expectedRevision: 0 }),
    /TRANSACTION_BASE_STALE/,
  );
});

test("a null preview is treated as an invalid candidate rather than an absent preview", () => {
  const session = createSession();
  const transaction = session.beginTransaction({ id: "null-candidate-001" });
  assert.equal(transaction.preview(null).valid, false);
  assert.equal(transaction.commit().status, "invalid");
  assert.equal(session.getRevision(), 0);
});
