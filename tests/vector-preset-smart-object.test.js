import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { getPreset } from "../js/scene/presets/list-presets.js";
import { instantiatePreset } from "../js/scene/presets/instantiate-preset.js";
import { ensureProjectScene } from "../js/app/project/ensure-project-scene.js";
import { resolveVectorPresetSmartObject } from "../js/scene/model/create-vector-preset-smart-object.js";
import { handleSmartObjectChange } from "../js/scene/ui/handle-smart-object-change.js";
import { handlePresetChange } from "../js/scene/ui/handle-preset-change.js";

function apply(project, callback) {
  let next;
  callback((value) => {
    next = value;
  });
  return next;
}

function linkedLegacyProject() {
  const project = createProject({
    settings: { width: 1920, height: 1080, fps: 30 },
  });
  const scene = createScene({ width: 1920, height: 1080 });
  const preset = getPreset("title-plate");
  scene.layers.push(
    instantiatePreset(preset, {
      name: "Title A",
      x: 120,
      y: 80,
      parameters: { title: "LOCAL A" },
    }),
    instantiatePreset(preset, {
      name: "Title B",
      x: 300,
      y: 180,
      parameters: { title: "LOCAL B" },
    }),
  );
  project.scenes.push(scene);
  return ensureProjectScene(project);
}

test("legacy vector preset instances migrate to one source without losing local parameters", () => {
  const project = linkedLegacyProject();
  const [first, second] = project.scenes[0].layers;
  assert.equal(project.smartObjects.length, 1);
  assert.equal(first.smartObjectId, second.smartObjectId);
  assert.equal(first.smartObjectId, "smart-object/preset/title-plate");
  assert.equal(first.instanceOverrides.parameters.title, "LOCAL A");
  assert.equal(second.instanceOverrides.parameters.title, "LOCAL B");
  assert.equal(
    resolveVectorPresetSmartObject(project, first).settings.parameters.title,
    "LOCAL A",
  );
  assert.equal(
    resolveVectorPresetSmartObject(project, second).settings.parameters.title,
    "LOCAL B",
  );
});

test("original preset edits propagate while each instance keeps local overrides", () => {
  let project = linkedLegacyProject();
  const sourceId = project.smartObjects[0].id;
  const [first, second] = project.scenes[0].layers;

  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "definition.defaults.subtitle",
      value: "SHARED SOURCE",
    }),
  );
  assert.equal(
    resolveVectorPresetSmartObject(project, first).settings.parameters.subtitle,
    "SHARED SOURCE",
  );
  assert.equal(
    resolveVectorPresetSmartObject(project, second).settings.parameters
      .subtitle,
    "SHARED SOURCE",
  );
  assert.equal(
    resolveVectorPresetSmartObject(project, first).settings.parameters.title,
    "LOCAL A",
  );
  assert.equal(
    resolveVectorPresetSmartObject(project, second).settings.parameters.title,
    "LOCAL B",
  );

  project = apply(project, (setProject) =>
    handlePresetChange({
      project,
      setProject,
      layerId: second.id,
      key: "parameter:title",
      value: "INSTANCE ONLY",
    }),
  );
  const [updatedFirst, updatedSecond] = project.scenes[0].layers;
  assert.equal(
    resolveVectorPresetSmartObject(project, updatedFirst).settings.parameters
      .title,
    "LOCAL A",
  );
  assert.equal(
    resolveVectorPresetSmartObject(project, updatedSecond).settings.parameters
      .title,
    "INSTANCE ONLY",
  );
  assert.equal(project.smartObjects[0].defaults.defaults.title, "UNTITLED");
});

test("original preset exposes editable element definitions and propagates geometry edits", () => {
  let project = linkedLegacyProject();
  const sourceId = project.smartObjects[0].id;
  const original = structuredClone(project.smartObjects[0].defaults.elements);
  const changed = original.map((element, index) =>
    index === 0 ? { ...element, stroke: "$accent", strokeWidth: 4 } : element,
  );
  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "definition.elements",
      value: JSON.stringify(changed, null, 2),
    }),
  );
  const resolved = resolveVectorPresetSmartObject(
    project,
    project.scenes[0].layers[0],
  );
  assert.equal(resolved.layer.elements[0].stroke, "#a8b4a0");
  assert.equal(resolved.layer.elements[0].strokeWidth, 4);
  assert.notDeepEqual(project.smartObjects[0].defaults.elements, original);
});

test("linked vector source records validate and round-trip through ELIHK", () => {
  const project = linkedLegacyProject();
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
  invalid.smartObjects[0].defaults.elements = [{ type: "unsupported" }];
  assert.throws(
    () => validateProject(invalid),
    /Vector preset smart-object definition is invalid/,
  );

  const missing = structuredClone(project);
  missing.scenes[0].layers[0].smartObjectId = "missing-source";
  assert.throws(() => validateProject(missing), /incompatible smart object/);
});

test("instance palette and fill edits remain local to a linked preset instance", () => {
  let project = linkedLegacyProject();
  const [first, second] = project.scenes[0].layers;
  project = apply(project, (setProject) =>
    handlePresetChange({
      project,
      setProject,
      layerId: second.id,
      key: "palette:accent",
      value: "#123456",
    }),
  );
  const [updatedFirst, updatedSecond] = project.scenes[0].layers;
  assert.notEqual(
    resolveVectorPresetSmartObject(project, updatedFirst).settings.palette
      .accent,
    "#123456",
  );
  assert.equal(
    resolveVectorPresetSmartObject(project, updatedSecond).settings.palette
      .accent,
    "#123456",
  );
  assert.equal(project.smartObjects[0].defaults.palette.accent, "#a8b4a0");
});
