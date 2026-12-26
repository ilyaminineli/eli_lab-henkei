import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createLayer } from "../js/scene/model/create-layer.js";
import { createAsset } from "../js/core/assets/create-asset.js";
import { createImageLayer } from "../js/scene/model/create-image-layer.js";
import { inspectProjectReadiness } from "../js/core/project/inspect-project-readiness.js";

test("composes a clean structural and asset report deterministically", () => {
  const project = createProject();
  const asset = createAsset({
    name: "tiny.png",
    mimeType: "image/png",
    data: "data:image/png;base64,aGVsbG8=",
    size: 5,
  });
  project.assets.push(asset);
  const scene = createScene();
  scene.layers.push(createLayer("rect"), createImageLayer(asset));
  project.scenes.push(scene);
  const before = structuredClone(project);

  const first = inspectProjectReadiness(project);
  const second = inspectProjectReadiness(project);
  assert.deepEqual(first, second);
  assert.equal(first.valid, true);
  assert.equal(first.complete, true);
  assert.deepEqual(first.summary, {
    errors: 0,
    warnings: 0,
    info: 0,
    scenes: 1,
    layers: 2,
    assets: 1,
    referencedAssets: 1,
    unusedAssets: 0,
    totalEmbeddedBytes: 5,
  });
  assert.deepEqual(project, before);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.summary));
});

test("normalizes asset-integrity findings into scoped readiness issues", () => {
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
  const report = inspectProjectReadiness(project);
  assert.equal(report.valid, false);
  assert.ok(
    report.issues.some(
      (issue) =>
        issue.code === "asset-unused-asset" && issue.severity === "info",
    ),
  );
  assert.ok(
    report.issues.some(
      (issue) =>
        issue.code === "asset-size-mismatch" && issue.scope === "asset",
    ),
  );
  assert.ok(
    report.issues.some(
      (issue) =>
        issue.code === "asset-invalid-data-url" && issue.severity === "error",
    ),
  );
  assert.equal(report.summary.errors, 1);
  assert.equal(report.summary.warnings, 1);
  assert.equal(report.summary.info, 2);
});

test("reports unresolved references and size limits in one summary", () => {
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
  const report = inspectProjectReadiness(project, { maxAssetBytes: 4 });
  assert.ok(
    report.issues.some(
      (issue) =>
        issue.code === "asset-missing-asset-reference" &&
        issue.assetId === "absent",
    ),
  );
  assert.ok(
    report.issues.some((issue) => issue.code === "asset-asset-too-large"),
  );
  assert.equal(report.summary.errors, 1);
  assert.equal(report.summary.warnings, 1);
});

test("keeps structural validation failures visible and skips asset analysis", () => {
  const project = { schemaVersion: 99, assets: [], scenes: [] };
  const report = inspectProjectReadiness(project);
  assert.equal(report.valid, false);
  assert.equal(report.complete, false);
  assert.equal(report.issues[0].code, "invalid-project");
  assert.equal(report.assets.length, 0);
  assert.equal(report.summary.errors, 1);
});

test("handles non-object input and validates asset size limits", () => {
  const invalid = inspectProjectReadiness(null);
  assert.equal(invalid.valid, false);
  assert.equal(invalid.complete, false);
  assert.equal(invalid.issues[0].code, "invalid-project");
  assert.throws(
    () => inspectProjectReadiness(createProject(), { maxAssetBytes: 0 }),
    /positive/i,
  );
});

test("reports duplicate structural identities alongside valid asset diagnostics", () => {
  const project = createProject();
  const first = createScene();
  const second = createScene();
  first.id = "duplicate-scene";
  second.id = "duplicate-scene";
  const a = createLayer("rect");
  const b = createLayer("ellipse");
  a.id = "duplicate-layer";
  b.id = "duplicate-layer";
  first.layers.push(a);
  second.layers.push(b);
  project.scenes.push(first, second);

  const report = inspectProjectReadiness(project);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some((issue) => issue.code === "duplicate-scene-id"));
  assert.ok(report.issues.some((issue) => issue.code === "duplicate-layer-id"));
  assert.equal(report.summary.scenes, 2);
  assert.equal(report.summary.layers, 2);
});
