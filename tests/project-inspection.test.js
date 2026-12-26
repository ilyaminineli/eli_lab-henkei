import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createLayer } from "../js/scene/model/create-layer.js";
import { inspectProject } from "../js/core/project/inspect-project.js";

test("reports valid project structure and counts without changing the project", () => {
  const project = createProject();
  const scene = createScene();
  scene.layers.push(createLayer("rect"));
  project.scenes.push(scene);
  const before = structuredClone(project);
  const report = inspectProject(project);
  assert.equal(report.valid, true);
  assert.deepEqual(report.summary, {
    errors: 0,
    warnings: 0,
    scenes: 1,
    layers: 1,
    assets: 0,
  });
  assert.deepEqual(project, before);
});

test("reports invalid projects and duplicate scene/layer identities", () => {
  const project = createProject();
  const sceneA = createScene();
  const sceneB = createScene();
  sceneA.id = "duplicate-scene";
  sceneB.id = "duplicate-scene";
  const layerA = createLayer("rect");
  const layerB = createLayer("ellipse");
  layerA.id = "duplicate-layer";
  layerB.id = "duplicate-layer";
  sceneA.layers.push(layerA);
  sceneB.layers.push(layerB);
  project.scenes.push(sceneA, sceneB);
  const report = inspectProject(project);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some((issue) => issue.code === "duplicate-scene-id"));
  assert.ok(report.issues.some((issue) => issue.code === "duplicate-layer-id"));
});

test("handles non-object input with a structured diagnostic result", () => {
  const report = inspectProject(null);
  assert.equal(report.valid, false);
  assert.equal(report.issues[0].code, "invalid-project");
});
