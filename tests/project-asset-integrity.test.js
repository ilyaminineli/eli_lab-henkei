import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createLayer } from "../js/scene/model/create-layer.js";
import {
  inspectProjectAssets,
  MAX_IMAGE_ASSET_BYTES,
  removeUnusedProjectAssets,
  replaceProjectAssetSource,
  restoreMissingProjectAssetSource,
} from "../js/core/assets/inspect-project-assets.js";
import { readImageAssetFile } from "../js/scene/ui/read-image-asset-file.js";

const data = "data:image/png;base64,AQIDBA==";
function imageLayer(id, assetId) {
  return {
    id,
    type: "image",
    assetId,
    name: id,
    x: 0,
    y: 0,
    width: 10,
    height: 10,
    opacity: 1,
    rotation: 0,
    visible: true,
    locked: false,
  };
}
function project(assets = [], layers = []) {
  const result = createProject();
  result.assets = assets;
  const scene = createScene();
  scene.layers = layers;
  result.scenes = [scene];
  return result;
}
function asset(id, overrides = {}) {
  return {
    id,
    name: id,
    sourceName: id,
    kind: "image",
    mimeType: "image/png",
    size: 4,
    data,
    intrinsic: { width: 1, height: 1 },
    ...overrides,
  };
}
function group(id, children) {
  return { ...createLayer("group", { name: id }), id, children };
}

test("asset inspection counts references recursively through nested groups", () => {
  const report = inspectProjectAssets(
    project(
      [
        asset("used"),
        asset("unused", { data: "data:image/png;base64,BQYH", size: 3 }),
      ],
      [
        group("outer", [
          group("inner", [
            imageLayer("image-a", "used"),
            imageLayer("image-b", "used"),
          ]),
        ]),
      ],
    ),
  );
  assert.equal(report.assets[0].uses, 2);
  assert.equal(report.assets[0].status, "healthy");
  assert.equal(report.assets[1].status, "unused");
  assert.equal(report.summary.used, 1);
  assert.equal(report.summary.unused, 1);
});

test("asset inspection detects missing data, size violations and duplicate payloads", () => {
  const report = inspectProjectAssets(
    project([
      asset("missing", { data: null }),
      asset("large", {
        size: MAX_IMAGE_ASSET_BYTES + 1,
        data: "data:image/png;base64,BQYH",
      }),
      asset("duplicate-a"),
      asset("duplicate-b"),
    ]),
  );
  assert.ok(
    report.assets[0].issues.some((issue) => issue.code === "invalid-data-url"),
  );
  assert.ok(
    report.assets[1].issues.some((issue) => issue.code === "asset-too-large"),
  );
  assert.ok(report.assets[2].duplicateIds.includes("duplicate-b"));
  assert.ok(report.assets[3].duplicateIds.includes("duplicate-a"));
  assert.equal(report.summary.missingSources, 1);
  assert.equal(report.summary.oversized, 1);
  assert.equal(report.summary.duplicateRecords, 2);
});

test("asset inspection reports duplicate IDs and layer references without a source record", () => {
  const report = inspectProjectAssets(
    project(
      [asset("same"), asset("same", { data: "data:image/png;base64,BQYH" })],
      [imageLayer("broken-layer", "missing-ref")],
    ),
  );
  assert.ok(
    report.assets.every((row) =>
      row.issues.some((issue) => issue.code === "duplicate-id"),
    ),
  );
  assert.deepEqual(report.missingReferences, [
    {
      assetId: "missing-ref",
      layerIds: ["broken-layer"],
    },
  ]);
  assert.equal(report.summary.brokenReferences, 1);
});

test("unused cleanup preserves referenced sources and reports removed IDs", () => {
  const input = project(
    [asset("used"), asset("unused")],
    [imageLayer("image-layer", "used")],
  );
  const result = removeUnusedProjectAssets(input);
  assert.deepEqual(result.removedIds, ["unused"]);
  assert.deepEqual(
    result.project.assets.map((item) => item.id),
    ["used"],
  );
  assert.equal(input.assets.length, 2);
});

test("source recovery preserves the asset ID and every existing layer reference", () => {
  const input = project(
    [asset("source", { data: null })],
    [imageLayer("placed-image", "source")],
  );
  const recovered = replaceProjectAssetSource(input, "source", {
    name: "replacement.png",
    sourceName: "replacement.png",
    mimeType: "image/png",
    size: 8,
    data: "data:image/png;base64,AQIDBAUGBwg=",
    intrinsic: { width: 4, height: 2 },
  });
  assert.equal(recovered.assets[0].id, "source");
  assert.equal(recovered.assets[0].sourceName, "replacement.png");
  assert.equal(recovered.scenes[0].layers[0].assetId, "source");
  assert.equal(inspectProjectAssets(recovered).assets[0].status, "healthy");
});

test("restores a missing source record under its original ID for every broken placement", () => {
  const input = project(
    [],
    [
      imageLayer("broken-a", "restored-id"),
      imageLayer("broken-b", "restored-id"),
    ],
  );
  const before = inspectProjectAssets(input);
  assert.deepEqual(before.missingReferences, [
    {
      assetId: "restored-id",
      layerIds: ["broken-a", "broken-b"],
    },
  ]);
  const restored = restoreMissingProjectAssetSource(input, "restored-id", {
    name: "restored.png",
    sourceName: "restored.png",
    mimeType: "image/png",
    size: 4,
    data,
    intrinsic: { width: 1, height: 1 },
  });
  const after = inspectProjectAssets(restored);
  assert.equal(restored.assets[0].id, "restored-id");
  assert.equal(after.missingReferences.length, 0);
  assert.equal(after.assets[0].referenceCount, 2);
  assert.equal(after.assets[0].status, "healthy");
  assert.equal(restored.scenes[0].layers[0].assetId, "restored-id");
  assert.equal(restored.scenes[0].layers[1].assetId, "restored-id");
});

test("image source reader rejects over-limit files before decoding", async () => {
  await assert.rejects(
    readImageAssetFile({
      type: "image/png",
      size: MAX_IMAGE_ASSET_BYTES + 1,
      name: "oversized.png",
    }),
    /limited to 64 MiB/,
  );
});
