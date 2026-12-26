import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createCompositionLayer } from "../js/scene/model/create-composition-layer.js";
import { ensureProjectScene } from "../js/app/project/ensure-project-scene.js";
import { resolveCompositionSmartObject } from "../js/scene/model/create-composition-smart-object.js";
import { handleSmartObjectChange } from "../js/scene/ui/handle-smart-object-change.js";
import { handleCompositionChange } from "../js/scene/ui/handle-composition-change.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";

function apply(project, callback) {
  let next;
  callback((value) => {
    next = value;
  });
  return next;
}

function linkedCompositionProject() {
  const project = createProject({
    settings: { width: 1920, height: 1080, fps: 30 },
  });
  const scene = createScene({ width: 1920, height: 1080 });
  scene.layers.push(
    createCompositionLayer("title", {
      width: 1920,
      height: 1080,
      fps: 30,
      parameters: {
        titleText: "SOURCE TITLE",
        subtitleText: "SOURCE SUBTITLE",
      },
    }),
    createCompositionLayer("title", {
      width: 1920,
      height: 1080,
      fps: 30,
      x: 120,
      y: 80,
      parameters: {
        titleText: "INSTANCE TITLE",
        subtitleText: "SOURCE SUBTITLE",
        durationSeconds: 15,
      },
    }),
  );
  project.scenes.push(scene);
  return ensureProjectScene(project);
}

test("legacy native compositions migrate to shared source records and retain instance values", () => {
  const project = linkedCompositionProject();
  const [first, second] = project.scenes[0].layers;
  assert.equal(project.smartObjects.length, 1);
  assert.equal(first.smartObjectId, second.smartObjectId);
  assert.equal(first.smartObjectId, "smart-object/composition/title");
  assert.deepEqual(first.instanceOverrides, {});
  assert.equal(second.instanceOverrides.parameters.titleText, "INSTANCE TITLE");
  assert.equal(second.instanceOverrides.parameters.durationSeconds, 15);
  assert.equal(
    resolveCompositionSmartObject(project, first).layer.parameters.titleText,
    "SOURCE TITLE",
  );
  assert.equal(
    resolveCompositionSmartObject(project, second).layer.parameters.titleText,
    "INSTANCE TITLE",
  );
  assert.equal(
    resolveCompositionSmartObject(project, first).layer.durationFrames,
    240,
  );
  assert.equal(
    resolveCompositionSmartObject(project, second).layer.durationFrames,
    450,
  );
});

test("composition original edits propagate to inheriting instances but not local overrides", () => {
  let project = linkedCompositionProject();
  const sourceId = project.smartObjects[0].id;
  const [first, second] = project.scenes[0].layers;
  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "parameters.subtitleText",
      value: "SHARED SOURCE EDIT",
    }),
  );
  assert.equal(
    resolveCompositionSmartObject(project, first).layer.parameters.subtitleText,
    "SHARED SOURCE EDIT",
  );
  assert.equal(
    resolveCompositionSmartObject(project, second).layer.parameters
      .subtitleText,
    "SHARED SOURCE EDIT",
  );

  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "parameters.durationSeconds",
      value: 12,
    }),
  );
  const [sourceInstance, localInstance] = project.scenes[0].layers;
  assert.equal(
    resolveCompositionSmartObject(project, sourceInstance).layer.durationFrames,
    360,
  );
  assert.equal(
    resolveCompositionSmartObject(project, localInstance).layer.durationFrames,
    450,
  );
  assert.equal(
    resolveCompositionSmartObject(project, localInstance).layer.parameters
      .durationSeconds,
    15,
  );

  project = apply(project, (setProject) =>
    handleCompositionChange({
      project,
      setProject,
      layerId: localInstance.id,
      key: "parameters.subtitleText",
      value: "LOCAL SUBTITLE",
    }),
  );
  const [updatedSourceInstance, updatedLocalInstance] =
    project.scenes[0].layers;
  assert.equal(
    resolveCompositionSmartObject(project, updatedSourceInstance).layer
      .parameters.subtitleText,
    "SHARED SOURCE EDIT",
  );
  assert.equal(
    resolveCompositionSmartObject(project, updatedLocalInstance).layer
      .parameters.subtitleText,
    "LOCAL SUBTITLE",
  );
  assert.equal(
    project.smartObjects[0].defaults.parameters.subtitleText,
    "SHARED SOURCE EDIT",
  );
});

test("composition source effects remain serializable editable source data", () => {
  let project = linkedCompositionProject();
  const sourceId = project.smartObjects[0].id;
  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "definition.effects",
      value: "[]",
    }),
  );
  assert.deepEqual(project.smartObjects[0].defaults.effects, []);
  const resolved = resolveCompositionSmartObject(
    project,
    project.scenes[0].layers[0],
  );
  assert.deepEqual(resolved.layer.effects, []);
});

test("linked composition sources validate and round-trip through ELIHK", () => {
  const project = linkedCompositionProject();
  validateProject(project);
  const restored = parseNativeProject(serializeNativeProject(project));
  assert.deepEqual(restored.smartObjects, project.smartObjects);
  for (let index = 0; index < project.scenes[0].layers.length; index += 1) {
    const before = project.scenes[0].layers[index];
    const after = restored.scenes[0].layers[index];
    assert.equal(after.id, before.id);
    assert.equal(after.smartObjectId, before.smartObjectId);
    assert.deepEqual(after.instanceOverrides, before.instanceOverrides);
  }

  const invalid = structuredClone(project);
  invalid.smartObjects[0].defaults.parameters.durationSeconds = 9999;
  assert.throws(
    () => validateProject(invalid),
    /Composition preset smart-object definition is invalid/,
  );
  const missing = structuredClone(project);
  missing.scenes[0].layers[0].smartObjectId = "missing-source";
  assert.throws(() => validateProject(missing), /incompatible smart object/);
});

test("countdown source edits preserve per-instance timebase and derive duration from each effective parameter set", () => {
  const project = createProject({
    settings: { width: 1920, height: 1080, fps: 24 },
  });
  const scene = createScene({ width: 1920, height: 1080 });
  scene.layers.push(
    createCompositionLayer("countdown", { fps: 24 }),
    createCompositionLayer("countdown", {
      fps: 60,
      parameters: { countdownSeconds: 90 },
    }),
  );
  project.scenes.push(scene);
  const linked = ensureProjectScene(project);
  const sourceId = linked.smartObjects[0].id;
  const next = apply(linked, (setProject) =>
    handleSmartObjectChange({
      project: linked,
      setProject,
      smartObjectId: sourceId,
      key: "parameters.countdownSeconds",
      value: 60,
    }),
  );
  const [first, second] = next.scenes[0].layers;
  assert.equal(
    resolveCompositionSmartObject(next, first).layer.durationFrames,
    2304,
  );
  assert.equal(
    resolveCompositionSmartObject(next, second).layer.durationFrames,
    7560,
  );
  assert.equal(
    resolveCompositionSmartObject(next, first).layer.timebase.fps,
    24,
  );
  assert.equal(
    resolveCompositionSmartObject(next, second).layer.timebase.fps,
    60,
  );
});
