import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { addLayer } from "../js/scene/model/add-layer.js";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";

function projectWithPlate(options = {}) {
  const project = createProject({
    settings: { width: 1440, height: 1080, fps: 24 },
  });
  const scene = createScene({ width: 1440, height: 1080 });
  const plate = createScenePlateLayer("winter-archive", {
    width: scene.width,
    height: scene.height,
    fps: project.settings.fps,
    ...options,
  });
  project.scenes.push(addLayer(scene, plate));
  return { project, plate };
}

test("creates a versioned scene-plate layer sized to its document", () => {
  const { plate } = projectWithPlate({ paletteId: "nonbinary", grainSeed: 7 });
  assert.equal(plate.type, "scene-plate");
  assert.equal(plate.scenePlateVersion, 1);
  assert.equal(plate.sourceLibrary, "test-hub");
  assert.equal(plate.sourceSceneId, "winter-archive");
  assert.equal(plate.sourceKind, "archive");
  assert.equal(plate.rendererId, "test-hub-scene-frame");
  assert.equal(plate.rendererVersion, 1);
  assert.equal(plate.width, 1440);
  assert.equal(plate.height, 1080);
  assert.equal(plate.x, 0);
  assert.equal(plate.y, 0);
  assert.equal(plate.paletteId, "nonbinary");
  assert.equal(plate.grainSeed, 7);
  assert.equal(plate.durationFrames, 576);
  assert.deepEqual(plate.timebase, { fps: 24, startFrame: 0 });
  assert.equal(plate.parameters.loopSeconds, 24);
  assert.equal(plate.effects.length, 13);
  assert.equal(plate.effects[0].type, "gate-weave");
  assert.equal(plate.effects[0].stage, "pre-composition");
  assert.ok(plate.effects.every((effect) => Object.isFrozen(effect)));
});

test("ELIHK v1 round-trips scene-plate source, timing, palette and extension fields", () => {
  const { project, plate } = projectWithPlate({
    paletteId: "oxide",
    paletteOverrides: { accent: "#abcdef", futureRole: "#123456" },
    grainSeed: 1234,
    parameters: { loopSeconds: 18, futureParameter: { enabled: true } },
    effects: [
      {
        id: "grain-custom",
        type: "film-grain",
        stage: "finish",
        order: 10,
        enabled: false,
        parameters: { baseOpacity: 0.2 },
      },
      {
        id: "haze-custom",
        type: "optical-haze",
        stage: "underlay",
        order: 5,
        parameters: { radiusRatio: 0.5 },
      },
    ],
  });
  project.scenes[0].layers[0].futureRendererField = { retained: true };
  project.extensions["future.scene-plate"] = { enabled: true };
  const restored = parseNativeProject(serializeNativeProject(project));
  const restoredPlate = restored.scenes[0].layers[0];
  assert.equal(restored.schemaVersion, 1);
  assert.equal(restored.formatVersion, 1);
  assert.equal(restoredPlate.sourceSceneId, "winter-archive");
  assert.equal(restoredPlate.rendererVersion, 1);
  assert.equal(restoredPlate.durationFrames, 432);
  assert.deepEqual(restoredPlate.timebase, { fps: 24, startFrame: 0 });
  assert.deepEqual(restoredPlate.paletteOverrides, plate.paletteOverrides);
  assert.deepEqual(restoredPlate.parameters, plate.parameters);
  assert.deepEqual(restoredPlate.effects, plate.effects);
  assert.equal(restoredPlate.effects[0].type, "optical-haze");
  assert.equal(restoredPlate.effects[1].enabled, false);
  assert.deepEqual(restoredPlate.futureRendererField, { retained: true });
  assert.deepEqual(restored.extensions, project.extensions);
});

test("scene-plate effect stacks reject duplicate IDs and non-serializable descriptors", () => {
  assert.throws(
    () =>
      createScenePlateLayer("winter-archive", {
        effects: [
          { id: "duplicate", type: "film-grain" },
          { id: "duplicate", type: "vignette" },
        ],
      }),
    /Duplicate render effect id/,
  );
  const { project } = projectWithPlate();
  const duplicate = structuredClone(project);
  duplicate.scenes[0].layers[0].effects[1].id =
    duplicate.scenes[0].layers[0].effects[0].id;
  assert.throws(
    () => validateProject(duplicate),
    /effects are invalid.*Duplicate/,
  );
  const badStage = structuredClone(project);
  badStage.scenes[0].layers[0].effects[0].stage = "middle";
  assert.throws(() => validateProject(badStage), /effects are invalid.*stage/);
});

test("legacy projects without scene plates remain valid and unchanged", () => {
  const project = createProject();
  project.scenes.push(createScene());
  assert.doesNotThrow(() => validateProject(project));
  const restored = parseNativeProject(serializeNativeProject(project));
  assert.equal(restored.scenes[0].layers.length, 0);
});

test("scene-plate factory rejects unknown scenes, palettes and invalid timing", () => {
  assert.throws(
    () => createScenePlateLayer("missing-scene"),
    /Unknown Test Hub scene id/,
  );
  assert.throws(
    () => createScenePlateLayer("winter-archive", { paletteId: "missing" }),
    /Unknown Test Hub palette id/,
  );
  assert.throws(
    () => createScenePlateLayer("winter-archive", { grainSeed: -1 }),
    /unsigned 32-bit/,
  );
  assert.throws(
    () => createScenePlateLayer("winter-archive", { durationFrames: 0 }),
    /positive integer/,
  );
  assert.throws(
    () =>
      createScenePlateLayer("winter-archive", {
        parameters: { loopSeconds: 0 },
      }),
    /loopSeconds/,
  );
});

test("project validation rejects malformed scene-plate contracts", () => {
  const { project, plate } = projectWithPlate();
  const invalid = structuredClone(project);
  invalid.scenes[0].layers[0].rendererVersion = 0;
  assert.throws(() => validateProject(invalid), /rendererVersion/);
  const badTimebase = structuredClone(project);
  badTimebase.scenes[0].layers[0].timebase.fps = 0;
  assert.throws(() => validateProject(badTimebase), /timebase/);
  const badOpacity = structuredClone(project);
  badOpacity.scenes[0].layers[0].opacity = 2;
  assert.throws(() => validateProject(badOpacity), /opacity/);
  const badPalette = structuredClone(project);
  badPalette.scenes[0].layers[0].paletteOverrides = [];
  assert.throws(() => validateProject(badPalette), /paletteOverrides/);
  assert.equal(plate.type, "scene-plate");
});
