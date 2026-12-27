import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";
import { createCompositionLayer } from "../js/scene/model/create-composition-layer.js";
import { getPreset } from "../js/scene/presets/list-presets.js";
import { instantiatePreset } from "../js/scene/presets/instantiate-preset.js";
import { ensureProjectScene } from "../js/app/project/ensure-project-scene.js";
import {
  getEditableDefinition,
  resolveEditableDefinition,
} from "../js/scene/model/resolve-editable-definition.js";

function projectWithLayer(layer) {
  const project = createProject({
    settings: { width: 1920, height: 1080, fps: 30 },
  });
  const scene = createScene({ width: 1920, height: 1080 });
  scene.layers.push(layer);
  project.scenes.push(scene);
  return ensureProjectScene(project);
}

function scenePlateProject() {
  return projectWithLayer(
    createScenePlateLayer("winter-archive", {
      width: 1920,
      height: 1080,
      fps: 30,
    }),
  );
}

function vectorPresetProject() {
  return projectWithLayer(
    instantiatePreset(getPreset("registration-frame"), {
      name: "Registration Frame",
      x: 120,
      y: 80,
    }),
  );
}

function compositionProject() {
  return projectWithLayer(
    createCompositionLayer("logo", {
      width: 1920,
      height: 1080,
      fps: 30,
    }),
  );
}

test("getEditableDefinition resolves project definitions by stable ID", () => {
  const project = vectorPresetProject();
  const instance = project.scenes[0].layers[0];
  const definition = getEditableDefinition(project, instance.smartObjectId);
  assert.equal(definition.id, instance.smartObjectId);
  assert.equal(definition.kind, "vector-preset");
  assert.equal(getEditableDefinition(project, "missing-definition"), null);
  assert.equal(getEditableDefinition(project, ""), null);
});

test("unlinked layers remain ordinary instances without a definition result", () => {
  const project = projectWithLayer({
    id: "ordinary-rect",
    type: "rect",
    name: "Ordinary Rectangle",
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    fill: "#fff",
  });
  assert.equal(
    resolveEditableDefinition(project, project.scenes[0].layers[0]),
    null,
  );
});

test("normalizes Test Hub scene-plate definitions and effective settings", () => {
  const project = scenePlateProject();
  const instance = project.scenes[0].layers[0];
  const result = resolveEditableDefinition(project, instance);
  assert.equal(result.status, "resolved");
  assert.equal(result.definitionId, instance.smartObjectId);
  assert.equal(result.definitionKind, "test-hub-scene");
  assert.equal(result.instanceId, instance.id);
  assert.equal(result.definition.id, instance.smartObjectId);
  assert.equal(result.settings.parameters.loopSeconds, 24);
  assert.equal(result.effectiveLayer.id, instance.id);
  assert.equal(result.effectiveLayer.parameters.loopSeconds, 24);
  assert.deepEqual(result.overrides, {});
});

test("normalizes vector-preset definitions and resolved editable geometry", () => {
  const project = vectorPresetProject();
  const instance = project.scenes[0].layers[0];
  const result = resolveEditableDefinition(project, instance);
  assert.equal(result.status, "resolved");
  assert.equal(result.definitionKind, "vector-preset");
  assert.equal(result.settings.parameters.width, instance.sourceWidth);
  assert.equal(result.effectiveLayer.type, "vector");
  assert.ok(Array.isArray(result.effectiveLayer.elements));
  assert.ok(result.effectiveLayer.elements.length > 0);
});

test("normalizes native composition definitions and effective renderer layer", () => {
  const project = compositionProject();
  const instance = project.scenes[0].layers[0];
  const result = resolveEditableDefinition(project, instance);
  assert.equal(result.status, "resolved");
  assert.equal(result.definitionKind, "composition-preset");
  assert.equal(result.settings.parameters.mode, "lock");
  assert.equal(result.effectiveLayer.type, "composition");
  assert.equal(result.effectiveLayer.rendererId, instance.rendererId);
});

test("reports missing, unsupported and incompatible definition links explicitly", () => {
  const missingProject = vectorPresetProject();
  const missingInstance = {
    ...missingProject.scenes[0].layers[0],
    smartObjectId: "missing-definition",
  };
  assert.equal(
    resolveEditableDefinition(missingProject, missingInstance).status,
    "missing",
  );

  const unsupportedProject = {
    ...missingProject,
    smartObjects: [
      ...missingProject.smartObjects,
      {
        id: "future-definition",
        type: "smart-object",
        version: 1,
        kind: "future-object-family",
        name: "Future Definition",
      },
    ],
  };
  assert.equal(
    resolveEditableDefinition(unsupportedProject, {
      ...missingInstance,
      smartObjectId: "future-definition",
    }).status,
    "unsupported",
  );

  assert.equal(
    resolveEditableDefinition(missingProject, {
      ...missingProject.scenes[0].layers[0],
      type: "composition",
    }).status,
    "incompatible",
  );
});

test("resolving definitions is read-only and ELIHK v1 round-trips all three families", () => {
  for (const project of [
    scenePlateProject(),
    vectorPresetProject(),
    compositionProject(),
  ]) {
    const before = JSON.stringify(project);
    const instance = project.scenes[0].layers[0];
    const result = resolveEditableDefinition(project, instance);
    assert.equal(result.status, "resolved");
    assert.equal(JSON.stringify(project), before);

    const restored = parseNativeProject(serializeNativeProject(project));
    const restoredInstance = restored.scenes[0].layers[0];
    const restoredResult = resolveEditableDefinition(restored, restoredInstance);
    assert.equal(restoredResult.status, "resolved");
    assert.equal(restoredResult.definitionId, result.definitionId);
    assert.deepEqual(restoredResult.settings, result.settings);
    assert.deepEqual(restoredResult.overrides, result.overrides);
    assert.equal(
      restoredResult.effectiveLayer.id,
      result.effectiveLayer.id,
    );
    assert.equal(
      restoredResult.effectiveLayer.type,
      result.effectiveLayer.type,
    );
    assert.equal(
      restoredResult.effectiveLayer.smartObjectId,
      result.effectiveLayer.smartObjectId,
    );
    if (instance.type === "vector") {
      assert.deepEqual(
        restoredResult.effectiveLayer.elements,
        result.effectiveLayer.elements,
      );
      assert.deepEqual(
        restoredResult.effectiveLayer.parameters,
        result.effectiveLayer.parameters,
      );
    } else if (instance.type === "composition") {
      assert.deepEqual(
        restoredResult.effectiveLayer.parameters,
        result.effectiveLayer.parameters,
      );
      assert.equal(
        restoredResult.effectiveLayer.durationFrames,
        result.effectiveLayer.durationFrames,
      );
    }
  }
});
