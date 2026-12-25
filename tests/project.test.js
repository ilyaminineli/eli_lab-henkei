import test from "node:test";
import assert from "node:assert/strict";
import {
  createProject,
  validateProject,
  serializeProject,
  parseProject,
} from "../js/core/project.js";

test("creates a versioned project with stable empty collections", () => {
  const project = createProject({ name: "First Eikyotan" });
  assert.equal(project.schemaVersion, 1);
  assert.equal(project.name, "First Eikyotan");
  assert.ok(project.id);
  assert.deepEqual(project.assets, []);
  assert.deepEqual(project.scenes, []);
  assert.deepEqual(project.timeline.tracks, []);
});

test("rejects unsupported schema versions and malformed projects", () => {
  assert.throws(
    () => validateProject({ schemaVersion: 99 }),
    /schema version/i,
  );
  assert.throws(() => validateProject({ schemaVersion: 1, id: "" }), /id/i);
});

test("round-trips project JSON without dropping unknown extension fields", () => {
  const project = createProject();
  project.extensions = { "future.module": { enabled: true } };
  const restored = parseProject(serializeProject(project));
  assert.deepEqual(restored.extensions, project.extensions);
  assert.equal(restored.id, project.id);
});
