import test from "node:test";
import assert from "node:assert/strict";
import { resolveLayerBounds } from "../js/scene/transform/resolve-layer-bounds.js";
import { hitTestLayer } from "../js/scene/transform/hit-test-layer.js";
import { dragLayer } from "../js/scene/transform/drag-layer.js";
import { resizeLayer } from "../js/scene/transform/resize-layer.js";
import { snapTransform } from "../js/scene/transform/snap-transform.js";
import {
  createLayerTransform,
  invertTransform,
  transformPoint,
} from "../js/scene/transform/compose-layer-transform.js";

const parent = createLayerTransform({
  x: 100, y: 50, width: 200, height: 100, rotation: 90,
});
const child = {
  id: "child",
  type: "rect",
  x: 10,
  y: 20,
  width: 40,
  height: 30,
  rotation: 0,
  fill: "#fff",
  visible: true,
};

function near(actual, expected, epsilon = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} ≉ ${expected}`);
}

test("nested bounds retain local frame and expose composed document AABBs", () => {
  const bounds = resolveLayerBounds(child, { parentTransform: parent });
  assert.deepEqual(bounds.frame, { x: 10, y: 20, width: 40, height: 30 });
  assert.deepEqual(bounds.document.frame, { x: 200, y: 10, width: 30, height: 40 });
  assert.deepEqual(bounds.document.visual, bounds.document.frame);
  assert.deepEqual(bounds.documentTransform, [
    0, 1, -1, 0, 250, 0,
  ]);
});

test("nested hit testing inverse maps document points through all ancestors", () => {
  const matrix = [
    ...parent.slice(0, 4),
    parent[4],
    parent[5],
  ];
  const inside = transformPoint(matrix, { x: 20, y: 15 });
  const outside = transformPoint(matrix, { x: 60, y: 15 });
  const resolved = resolveLayerBounds(child, { parentTransform: parent });
  assert.deepEqual(resolved.visual, { x: 0, y: 0, width: 40, height: 30 });
  assert.deepEqual(resolved.documentTransform, [
    ...parent.slice(0, 4),
    parent[4] - 20,
    parent[5] + 10,
  ]);
  assert.deepEqual(
    transformPoint(invertTransform(resolved.documentTransform), inside),
    { x: 20, y: 15 },
  );
  assert.equal(
    hitTestLayer(child, inside, { parentTransform: parent }),
    true,
  );
  assert.equal(
    hitTestLayer(child, outside, { parentTransform: parent }),
    false,
  );
});

test("nested drag converts document pointer deltas into parent-local translation", () => {
  const moved = dragLayer(child, { x: 0, y: 10 }, {
    parentTransform: parent,
    canvas: false,
    threshold: 0,
  });
  near(moved.transform.x, 20);
  near(moved.transform.y, 20);
});

test("nested resize converts pointer vectors while preserving the fixed anchor", () => {
  const layer = { ...child, rotation: 0 };
  const originalParentAnchor = {
    x: layer.x,
    y: layer.y + layer.height / 2,
  };
  const before = transformPoint(parent, originalParentAnchor);
  const resized = resizeLayer(layer, "e", { x: 0, y: 10 }, {
    parentTransform: parent,
  });
  assert.equal(resized.width, 50);
  assert.equal(resized.height, 30);
  const after = transformPoint(parent, {
    x: resized.x,
    y: resized.y + resized.height / 2,
  });
  near(after.x, before.x);
  near(after.y, before.y);
});

test("nested snapping measures in document space and returns parent-local correction", () => {
  const snapped = snapTransform(
    { ...child, x: 10, y: 20, width: 20, height: 20 },
    {
      parentTransform: parent,
      documentWidth: 200,
      documentHeight: 200,
      threshold: 10,
      grid: 0,
      objects: [],
    },
  );
  near(snapped.transform.x, 0);
  near(snapped.transform.y, 30);
  assert.deepEqual(snapped.guides, [
    { axis: "x", position: 200 },
    { axis: "y", position: 0 },
  ]);
});

test("affine inverse round-trips document points", () => {
  const point = { x: 17, y: 23 };
  const roundTrip = transformPoint(invertTransform(parent), transformPoint(parent, point));
  near(roundTrip.x, point.x);
  near(roundTrip.y, point.y);
});
