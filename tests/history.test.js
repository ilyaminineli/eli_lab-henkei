import test from "node:test";
import assert from "node:assert/strict";
import { createHistory } from "../js/core/history.js";

test("undo and redo restore immutable state snapshots", () => {
  const history = createHistory({ count: 0 });
  history.push({ count: 1 });
  history.push({ count: 2 });
  assert.deepEqual(history.undo(), { count: 1 });
  assert.deepEqual(history.undo(), { count: 0 });
  assert.deepEqual(history.redo(), { count: 1 });
  assert.deepEqual(history.redo(), { count: 2 });
});

test("new edits discard the redo branch and enforce the history limit", () => {
  const history = createHistory({ value: 0 }, { limit: 2 });
  history.push({ value: 1 });
  history.push({ value: 2 });
  history.undo();
  history.push({ value: 3 });
  assert.equal(history.canRedo(), false);
  history.push({ value: 4 });
  assert.deepEqual(history.undo(), { value: 3 });
  assert.deepEqual(history.undo(), { value: 2 });
  assert.equal(history.canUndo(), false);
});
