import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createAsset } from "../js/core/assets/create-asset.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createImageLayer } from "../js/scene/model/create-image-layer.js";
import { inspectProjectAssets } from "../js/core/assets/inspect-project-assets.js";

test("reports embedded asset sizes and references without mutating the project", () => {
  const project = createProject();
  const asset = createAsset({
    name: "tiny.png",
    mimeType: "image/png",
    data: "data:image/png;base64,aGVsbG8=",
    size: 5,
  });
  project.assets.push(asset);
  const scene = createScene();
  scene.layers.push(createImageLayer(asset));
  project.scenes.push(scene);
  const before = structuredClone(project);
  const report = inspectProjectAssets(project);
  assert.equal(report.totals.assetCount, 1);
  assert.equal(report.totals.referencedAssets, 1);
  assert.equal(report.assets[0].bytes, 5);
  assert.equal(report.assets[0].referenceCount, 1);
  assert.deepEqual(project, before);
});

test("reports unused assets, invalid data urls, and declared-size mismatches", () => {
  const project = createProject();
  project.assets.push(
    {
      id: "unused",
      name: "Unused",
      mimeType: "image/png",
      kind: "image",
      data: "data:image/png;base64,aGVsbG8=",
      size: 2,
    },
    {
      id: "bad",
      name: "Bad",
      mimeType: "image/png",
      kind: "image",
      data: "not-data",
      size: 1,
    },
  );
  const report = inspectProjectAssets(project);
  assert.ok(report.warnings.some((item) => item.code === "unused-asset"));
  assert.ok(report.warnings.some((item) => item.code === "size-mismatch"));
  assert.ok(report.warnings.some((item) => item.code === "invalid-data-url"));
});

test("reports missing references and oversized embedded assets", () => {
  const project = createProject();
  project.assets.push({
    id: "large",
    name: "Large",
    mimeType: "image/png",
    kind: "image",
    data: "data:image/png;base64,aGVsbG8=",
    size: 5,
  });
  const scene = createScene();
  scene.layers.push({
    id: "missing-layer",
    type: "image",
    assetId: "absent",
    x: 0,
    y: 0,
    width: 10,
    height: 10,
    opacity: 1,
    visible: true,
    locked: false,
  });
  project.scenes.push(scene);
  const report = inspectProjectAssets(project, { maxAssetBytes: 4 });
  assert.ok(
    report.warnings.some((item) => item.code === "missing-asset-reference"),
  );
  assert.ok(report.warnings.some((item) => item.code === "asset-too-large"));
  assert.equal(report.totals.errors, 1);
  assert.equal(report.totals.warnings, 1);
});

test("rejects invalid inspection limits and malformed projects", () => {
  assert.throws(
    () => inspectProjectAssets(createProject(), { maxAssetBytes: 0 }),
    /positive/i,
  );
  assert.throws(
    () => inspectProjectAssets({ schemaVersion: 99 }),
    /schema version/i,
  );
});
