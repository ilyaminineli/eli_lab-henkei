import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import {
  handleScenePlateChange,
  isScenePlateColor,
} from "../js/scene/ui/handle-scene-plate-change.js";

function projectWithPlates() {
  const project = createProject({
    settings: { width: 1440, height: 1080, fps: 24 },
  });
  const scene = createScene({ width: 1440, height: 1080 });
  scene.layers.push(
    createScenePlateLayer("winter-archive", { grainSeed: 12, fps: 24 }),
    createScenePlateLayer("winter-archive", { grainSeed: 34, fps: 24 }),
  );
  project.scenes.push(scene);
  return project;
}

function change(project, layerId, key, value) {
  let next;
  const layer = handleScenePlateChange({
    project,
    setProject(result) {
      next = result;
    },
    layerId,
    key,
    value,
  });
  return { project: next, layer };
}

test("scene-plate palette, loop and seed edits persist to the selected native layer", () => {
  const project = projectWithPlates();
  const id = project.scenes[0].layers[0].id;
  let result = change(project, id, "paletteId", "nonbinary");
  result = change(result.project, id, "parameters.loopSeconds", "37.5");
  result = change(result.project, id, "grainSeed", "4294967295");
  assert.equal(result.layer.paletteId, "nonbinary");
  assert.equal(result.layer.parameters.loopSeconds, 37.5);
  assert.equal(result.layer.durationFrames, 900);
  assert.equal(result.layer.grainSeed, 4294967295);
  assert.equal(result.project.scenes[0].layers[1].grainSeed, 34);
  const restored = parseNativeProject(serializeNativeProject(result.project));
  const restoredLayer = restored.scenes[0].layers[0];
  assert.equal(restoredLayer.paletteId, "nonbinary");
  assert.equal(restoredLayer.parameters.loopSeconds, 37.5);
  assert.equal(restoredLayer.durationFrames, 900);
  assert.equal(restoredLayer.grainSeed, 4294967295);
});

test("palette role overrides accept CSS colours and can be reset to source defaults", () => {
  const project = projectWithPlates();
  const id = project.scenes[0].layers[0].id;
  let result = change(project, id, "paletteOverrides.accent", "#123456");
  assert.equal(result.layer.paletteOverrides.accent, "#123456");
  result = change(
    result.project,
    id,
    "paletteOverrides.grid",
    "rgba(1, 2, 3, .25)",
  );
  assert.equal(result.layer.paletteOverrides.grid, "rgba(1, 2, 3, .25)");
  result = change(result.project, id, "paletteOverrides.accent", "");
  assert.equal(Object.hasOwn(result.layer.paletteOverrides, "accent"), false);
  assert.equal(
    result.project.scenes[0].layers[1].paletteOverrides.accent,
    undefined,
  );
});

test("invalid palette, loop, seed, colour and role values are rejected without committing", () => {
  const project = projectWithPlates();
  const id = project.scenes[0].layers[0].id;
  for (const [key, value] of [
    ["paletteId", "missing"],
    ["parameters.loopSeconds", 0],
    ["parameters.loopSeconds", 3601],
    ["grainSeed", -1],
    ["grainSeed", 4294967296],
    ["paletteOverrides.accent", "not-a-colour"],
    ["paletteOverrides.unknown", "#ffffff"],
  ]) {
    let commits = 0;
    assert.throws(() =>
      handleScenePlateChange({
        project,
        setProject() {
          commits += 1;
        },
        layerId: id,
        key,
        value,
      }),
    );
    assert.equal(commits, 0);
  }
});

test("CSS colour validation accepts the source palette syntax", () => {
  for (const value of [
    "#09080D",
    "#fff",
    "rgba(185,138,224,.13)",
    "rgb(10 20 30 / 50%)",
    "white",
    "transparent",
  ])
    assert.equal(isScenePlateColor(value), true, value);
  for (const value of ["", "var(--accent)", "url(x)", "red;display:none"]) {
    assert.equal(isScenePlateColor(value), false, value);
  }
});
