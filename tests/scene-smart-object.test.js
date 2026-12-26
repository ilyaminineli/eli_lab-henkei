import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";
import {
  createTestHubSceneSmartObject,
  resolveTestHubSceneSmartObject,
} from "../js/scene/model/create-test-hub-smart-object.js";
import { ensureProjectScene } from "../js/app/project/ensure-project-scene.js";
import { handleScenePlateChange } from "../js/scene/ui/handle-scene-plate-change.js";
import { handleSmartObjectChange } from "../js/scene/ui/handle-smart-object-change.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";

function legacyProject() {
  const project = createProject({
    settings: { width: 1440, height: 1080, fps: 24 },
  });
  const scene = createScene({ width: 1440, height: 1080 });
  scene.layers.push(
    createScenePlateLayer("winter-archive", {
      width: 1440,
      height: 1080,
      fps: 24,
      paletteId: "oxide",
      paletteOverrides: { accent: "#123456" },
      grainSeed: 77,
      parameters: { loopSeconds: 36 },
    }),
    createScenePlateLayer("winter-archive", {
      width: 1440,
      height: 1080,
      fps: 24,
    }),
  );
  project.scenes.push(scene);
  return project;
}

function apply(project, callback) {
  let next;
  callback((value) => {
    next = value;
  });
  return next;
}

test("project migration links existing scene plates to one reusable source without losing instance edits", () => {
  const project = ensureProjectScene(legacyProject());
  const [first, second] = project.scenes[0].layers;
  assert.equal(project.smartObjects.length, 1);
  assert.equal(first.smartObjectId, second.smartObjectId);
  assert.equal(first.instanceOverrides.paletteId, "oxide");
  assert.equal(first.instanceOverrides.paletteOverrides.accent, "#123456");
  assert.equal(first.instanceOverrides.parameters.loopSeconds, 36);
  assert.equal(first.instanceOverrides.grainSeed, 77);
  const resolved = resolveTestHubSceneSmartObject(project, first);
  assert.equal(resolved.settings.paletteId, "oxide");
  assert.equal(resolved.settings.paletteOverrides.accent, "#123456");
  assert.equal(resolved.settings.parameters.loopSeconds, 36);
  assert.equal(resolved.settings.grainSeed, 77);
});

test("source edits propagate to linked instances while instance palette overrides remain local", () => {
  let project = ensureProjectScene(legacyProject());
  const [first, second] = project.scenes[0].layers;
  const sourceId = first.smartObjectId;

  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "paletteOverrides.accent",
      value: "#abcdef",
    }),
  );
  assert.equal(
    resolveTestHubSceneSmartObject(project, second).settings.paletteOverrides
      .accent,
    "#abcdef",
  );

  project = apply(project, (setProject) =>
    handleScenePlateChange({
      project,
      setProject,
      layerId: second.id,
      key: "paletteOverrides.accent",
      value: "#fedcba",
    }),
  );
  // Resolve the newly committed immutable layer records, not stale pre-update references.
  const [updatedFirst, updatedSecond] = project.scenes[0].layers;
  assert.equal(
    resolveTestHubSceneSmartObject(project, updatedFirst).settings
      .paletteOverrides.accent,
    "#123456",
  );
  assert.equal(
    resolveTestHubSceneSmartObject(project, updatedSecond).settings
      .paletteOverrides.accent,
    "#fedcba",
  );

  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "paletteOverrides.accent",
      value: "#112233",
    }),
  );
  assert.equal(
    resolveTestHubSceneSmartObject(project, project.scenes[0].layers[0])
      .settings.paletteOverrides.accent,
    "#123456",
  );
  assert.equal(
    resolveTestHubSceneSmartObject(project, project.scenes[0].layers[1])
      .settings.paletteOverrides.accent,
    "#fedcba",
  );
});

test("original source exposes pass visibility, opacity and blend mode as shared defaults", () => {
  let project = ensureProjectScene(legacyProject());
  const sourceId = project.smartObjects[0].id;
  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "passes.architecture.visible",
      value: false,
    }),
  );
  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "passes.atmosphere.opacity",
      value: 0.35,
    }),
  );
  project = apply(project, (setProject) =>
    handleSmartObjectChange({
      project,
      setProject,
      smartObjectId: sourceId,
      key: "passes.finish.blendMode",
      value: "multiply",
    }),
  );
  project = apply(project, (setProject) =>
    handleScenePlateChange({
      project,
      setProject,
      layerId: project.scenes[0].layers[1].id,
      key: "passes.architecture.visible",
      value: true,
    }),
  );
  const settings = resolveTestHubSceneSmartObject(
    project,
    project.scenes[0].layers[1],
  ).settings;
  const sourceSettings = project.smartObjects[0].defaults;
  assert.equal(sourceSettings.passes.architecture.visible, false);
  assert.equal(settings.passes.architecture.visible, true);
  assert.equal(settings.passes.atmosphere.opacity, 0.35);
  assert.equal(settings.passes.finish.blendMode, "multiply");
});

test("linked scene smart objects validate and round-trip through ELIHK v1", () => {
  const project = ensureProjectScene(legacyProject());
  validateProject(project);
  const restored = parseNativeProject(serializeNativeProject(project));
  assert.deepEqual(restored.smartObjects, project.smartObjects);
  assert.deepEqual(restored.scenes[0].layers, project.scenes[0].layers);
  const invalid = structuredClone(project);
  invalid.smartObjects[0].defaults.passes.finish.opacity = 1.2;
  assert.throws(() => validateProject(invalid), /pass settings/);
  const missing = structuredClone(project);
  missing.scenes[0].layers[0].smartObjectId = "missing-source";
  assert.throws(() => validateProject(missing), /missing smart object/);
});

test("smart object factory binds a source identity and rejects unknown scene IDs", () => {
  const source = createTestHubSceneSmartObject("winter-archive");
  assert.equal(source.kind, "test-hub-scene");
  assert.equal(source.sourceSceneId, "winter-archive");
  assert.deepEqual(Object.keys(source.defaults.passes), [
    "background",
    "architecture",
    "atmosphere",
    "finish",
  ]);
  assert.throws(
    () => createTestHubSceneSmartObject("missing"),
    /Unknown Test Hub scene id/,
  );
});

import { testHubScenePresets } from "../js/scene/scenes/test-hub-scene-presets.js";
import { renderTestHubSceneFrame } from "../js/scene/render/test-hub-scene-frame.js";

function recordingContext() {
  const commands = [];
  const gradient = {
    addColorStop: (...args) => commands.push(["addColorStop", ...args]),
  };
  const ctx = new Proxy(
    {},
    {
      get(target, key) {
        if (key in target) return target[key];
        return (...args) => {
          commands.push([String(key), ...args]);
          if (
            String(key).startsWith("create") &&
            String(key).endsWith("Gradient")
          )
            return gradient;
        };
      },
      set(target, key, value) {
        target[key] = value;
        commands.push(["set", String(key), value]);
        return true;
      },
    },
  );
  return { ctx, commands };
}

test("scene source pass opacity and blend mode are evaluated by the deterministic renderer", () => {
  const { ctx, commands } = recordingContext();
  renderTestHubSceneFrame(
    ctx,
    testHubScenePresets[0],
    { width: 800, height: 450 },
    {
      scenePasses: {
        architecture: { visible: true, opacity: 0.35, blendMode: "screen" },
      },
    },
  );
  assert.ok(
    commands.some(
      (item) =>
        item[0] === "set" && item[1] === "globalAlpha" && item[2] === 0.35,
    ),
  );
  assert.ok(
    commands.some(
      (item) =>
        item[0] === "set" &&
        item[1] === "globalCompositeOperation" &&
        item[2] === "screen",
    ),
  );
});

test("manual paper and secondary colors reach their scene atmosphere treatments without changing registered palette defaults", () => {
  const winter = recordingContext();
  renderTestHubSceneFrame(
    winter.ctx,
    testHubScenePresets.find((item) => item.kind === "archive"),
    { width: 800, height: 450 },
    { palette: "nonbinary", paletteOverrides: { paper: "#123456" } },
  );
  assert.ok(
    winter.commands.some(
      (item) =>
        item[0] === "set" && item[1] === "strokeStyle" && item[2] === "#123456",
    ),
  );

  const coast = recordingContext();
  renderTestHubSceneFrame(
    coast.ctx,
    testHubScenePresets.find((item) => item.kind === "coast"),
    { width: 800, height: 450 },
    { palette: "nonbinary", paletteOverrides: { secondary: "#abcdef" } },
  );
  assert.ok(
    coast.commands.some(
      (item) => item[0] === "addColorStop" && item[2] === "#abcdef",
    ),
  );
});
