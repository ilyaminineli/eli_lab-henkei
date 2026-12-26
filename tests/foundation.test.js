import test from "node:test";
import assert from "node:assert/strict";
import { setAspectRatio } from "../js/core/project/set-document-size.js";
import { migrateProject } from "../js/core/project/migrate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { createAsset } from "../js/core/assets/create-asset.js";
import { addAsset } from "../js/core/assets/add-asset.js";
import { createImageLayer } from "../js/scene/model/create-image-layer.js";
import { snapTransform } from "../js/scene/transform/snap-transform.js";
import { dragLayer } from "../js/scene/transform/drag-layer.js";
import { applyTransform } from "../js/scene/transform/apply-transform.js";
import { alignLayer } from "../js/scene/transform/align-layer.js";
import { resizeLayer } from "../js/scene/transform/resize-layer.js";
import { rotateLayer } from "../js/scene/transform/rotate-layer.js";
import { snapAngle } from "../js/scene/transform/snap-angle.js";
import {
  testHubScenePresets,
  testHubSceneGroups,
} from "../js/scene/scenes/test-hub-scene-presets.js";
import {
  testHubPalettes,
  getTestHubPalette,
} from "../js/material/palettes/test-hub-palettes.js";
import { handleAddPreset } from "../js/scene/ui/handle-add-preset.js";
const project = () => ({
  schemaVersion: 1,
  id: "p1",
  name: "Test",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  settings: { width: 1920, height: 1080, fps: 30 },
  assets: [],
  scenes: [{ id: "s1", width: 1920, height: 1080, layers: [] }],
  timeline: { durationFrames: 300, tracks: [] },
  extensions: {},
});
test("aspect changes update document and scene dimensions without scaling placed objects", () => {
  const source = project();
  source.scenes[0].layers.push({
    id: "l1",
    x: 50,
    y: 70,
    width: 200,
    height: 100,
  });
  const next = setAspectRatio(source, "9:16");
  assert.equal(next.settings.width, 1080);
  assert.equal(next.settings.height, 1920);
  assert.equal(next.scenes[0].width, 1080);
  assert.equal(next.scenes[0].height, 1920);
  assert.deepEqual(next.scenes[0].layers[0], source.scenes[0].layers[0]);
  assert.throws(() => setAspectRatio(source, "2:1"), /unsupported/i);
});
test("legacy JSON migration and ELIHK v1 round trip retain project identity", () => {
  const migrated = migrateProject(project());
  assert.equal(migrated.format, "ELIHK");
  assert.equal(migrated.formatVersion, 1);
  assert.equal(migrated.settings.aspectRatio, "16:9");
  const encoded = serializeNativeProject(migrated);
  assert.match(encoded, /"format": "ELIHK"/);
  assert.equal(parseNativeProject(encoded).id, "p1");
  assert.throws(
    () =>
      parseNativeProject(JSON.stringify({ ...migrated, formatVersion: 99 })),
    /unsupported.*version/i,
  );
});
test("asset records retain source data and placed image layers reference assets", () => {
  const asset = createAsset({
    name: "plate.svg",
    mimeType: "image/svg+xml",
    data: "data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E",
  });
  const saved = addAsset(project(), asset),
    layer = createImageLayer(asset);
  assert.equal(saved.assets[0].data, asset.data);
  assert.equal(layer.assetId, asset.id);
  assert.equal(layer.type, "image");
  assert.equal("data" in layer, false);
});
test("snapping aligns bounds and centers to other objects and document guides", () => {
  const result = snapTransform(
    { x: 490, y: 18, width: 100, height: 100 },
    {
      documentWidth: 1920,
      documentHeight: 1080,
      threshold: 12,
      objects: [{ x: 600, y: 20, width: 80, height: 80 }],
    },
  );
  assert.equal(result.transform.x, 500);
  assert.equal(result.transform.y, 20);
  assert.equal(result.guides.length, 2);
});
test("transform validation accepts rotation and rejects invalid dimensions", () => {
  assert.equal(
    applyTransform({ x: 0, y: 0, width: 10, height: 10 }, { rotation: 45 })
      .rotation,
    45,
  );
  assert.throws(() => applyTransform({}, { width: 0 }), /positive/i);
  assert.throws(() => applyTransform({}, { x: Infinity }), /finite/i);
});
test("drag transforms snap against peer objects while excluding the dragged object", () => {
  const moving = { id: "moving", x: 10, y: 10, width: 40, height: 40 };
  const result = dragLayer(
    moving,
    { x: 45, y: 0 },
    {
      layers: [moving, { id: "peer", x: 100, y: 10, width: 40, height: 40 }],
      threshold: 8,
      documentWidth: 500,
      documentHeight: 300,
    },
  );
  assert.equal(result.transform.x, 60);
  assert.ok(result.guides.some((guide) => guide.axis === "x"));
});

test("frame alignment presets position objects against document edges and centers", () => {
  const layer = { x: 10, y: 20, width: 200, height: 100 };
  assert.deepEqual(
    [
      alignLayer(layer, "center", { width: 1920, height: 1080 }).x,
      alignLayer(layer, "center", { width: 1920, height: 1080 }).y,
    ],
    [860, 490],
  );
  assert.equal(
    alignLayer(layer, "right", { width: 1920, height: 1080 }).x,
    1720,
  );
  assert.equal(
    alignLayer(layer, "bottom", { width: 1920, height: 1080 }).y,
    980,
  );
});
test("resize handles preserve opposite edges and optional aspect ratio", () => {
  const layer = { x: 10, y: 20, width: 100, height: 50 };
  const east = resizeLayer(layer, "e", { x: 20, y: 0 });
  assert.deepEqual([east.x, east.width], [10, 120]);
  const west = resizeLayer(layer, "w", { x: 20, y: 0 });
  assert.deepEqual([west.x, west.width], [30, 80]);
  const locked = resizeLayer(
    layer,
    "se",
    { x: 20, y: 0 },
    { aspectLock: true },
  );
  assert.equal(locked.width / locked.height, 2);
});
test("rotation gesture computes delta around object center", () => {
  const layer = { x: 0, y: 0, width: 100, height: 100, rotation: 0 };
  const result = rotateLayer(layer, { x: 100, y: 50 }, { x: 50, y: 100 });
  assert.equal(result.rotation, 90);
});

test("rotation snap supports common angle increments and off mode", () => {
  assert.equal(snapAngle(43, 15), 45);
  assert.equal(snapAngle(88, 90), 90);
  assert.equal(snapAngle(43, 0), 43);
});
test("Test Hub scene registry preserves all 36 plates and five original groups", () => {
  assert.equal(testHubScenePresets.length, 36);
  assert.deepEqual(
    testHubSceneGroups.map((group) => group.count),
    [5, 3, 10, 8, 10],
  );
  assert.equal(new Set(testHubScenePresets.map((scene) => scene.id)).size, 36);
  assert.ok(testHubScenePresets.some((scene) => scene.id === "ceramic-kiln"));
});

test("Test Hub semantic palette roles are ported independently from presets", () => {
  assert.deepEqual(Object.keys(testHubPalettes), [
    "signal",
    "paper",
    "oxide",
    "mono",
    "cobalt",
    "amber",
    "nonbinary",
  ]);
  assert.equal(getTestHubPalette("nonbinary").accent, "#FCF434");
  assert.equal(getTestHubPalette("unknown"), null);
});

test("composition presets adapt to active document dimensions and preserve proportional margins", () => {
  for (const [width, height] of [
    [1920, 1080],
    [1080, 1920],
    [1440, 1440],
    [2560, 1080],
  ]) {
    const p = project();
    p.settings.width = width;
    p.settings.height = height;
    p.scenes[0].width = width;
    p.scenes[0].height = height;
    let next = p;
    const layer = handleAddPreset({
      presetId: "registration-frame",
      project: p,
      setProject: (value) => {
        next = value;
      },
      onSelect: () => {},
    });
    assert.equal(layer.x, 0);
    assert.equal(layer.y, 0);
    assert.equal(layer.width, width);
    assert.equal(layer.height, height);
    assert.ok(layer.parameters.inset > 0);
    assert.equal(next.scenes[0].layers.length, 1);
  }
});
