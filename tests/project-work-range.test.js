import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { migrateProject } from "../js/core/project/migrate-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";

test("new project derives frame duration and full work range from its defaults", () => {
  const project = createProject({
    settings: { width: 1080, height: 1920, fps: 24 },
    durationSeconds: 8,
  });
  assert.equal(project.settings.aspectRatio, "9:16");
  assert.equal(project.timeline.durationFrames, 192);
  assert.deepEqual(project.timeline.workRange, {
    startFrame: 0,
    endFrameExclusive: 192,
  });
  assert.doesNotThrow(() => validateProject(project));
});

test("older ELIHK v2 projects gain a default work range without losing timeline fields", () => {
  const project = createProject();
  delete project.timeline.workRange;
  project.timeline.tracks.push({ id: "track-keep" });
  const migrated = migrateProject(project);
  assert.deepEqual(migrated.timeline.workRange, {
    startFrame: 0,
    endFrameExclusive: 300,
  });
  assert.deepEqual(migrated.timeline.tracks, [{ id: "track-keep" }]);
});

test("v1 migration and ELIHK round trip preserve a valid work range", () => {
  const project = createProject();
  project.schemaVersion = 1;
  delete project.format;
  delete project.formatVersion;
  delete project.timeline.workRange;
  const migrated = migrateProject(project);
  assert.deepEqual(migrated.timeline.workRange, {
    startFrame: 0,
    endFrameExclusive: 300,
  });
  const restored = parseNativeProject(serializeNativeProject(migrated));
  assert.deepEqual(restored.timeline.workRange, migrated.timeline.workRange);
});

test("project validation rejects invalid persisted work ranges", () => {
  const project = createProject();
  project.timeline.workRange = {
    startFrame: 120,
    endFrameExclusive: 301,
  };
  assert.throws(() => validateProject(project), /workRange/);
});
