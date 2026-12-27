import test from "node:test";
import assert from "node:assert/strict";
import {
  createLayerTransform,
  multiplyTransforms,
  resolveLayerTransform,
  transformPoint,
} from "../js/scene/transform/compose-layer-transform.js";

const near = (actual, expected, epsilon = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} ≉ ${expected}`);

test("translates an unrotated layer frame into document coordinates", () => {
  const matrix = createLayerTransform({
    x: 20, y: 30, width: 100, height: 50, rotation: 0,
  });
  assert.deepEqual(transformPoint(matrix, { x: 0, y: 0 }), { x: 20, y: 30 });
  assert.deepEqual(transformPoint(matrix, { x: 100, y: 50 }), { x: 120, y: 80 });
});

test("rotates around the layer frame centre without moving its centre", () => {
  const matrix = createLayerTransform({
    x: 20, y: 30, width: 100, height: 50, rotation: 90,
  });
  const centre = transformPoint(matrix, { x: 50, y: 25 });
  near(centre.x, 70);
  near(centre.y, 55);
  const corner = transformPoint(matrix, { x: 0, y: 0 });
  near(corner.x, 95);
  near(corner.y, 5);
});

test("composes nested group transforms in parent-to-child order", () => {
  const parent = createLayerTransform({
    x: 100, y: 50, width: 200, height: 100, rotation: 90,
  });
  const child = createLayerTransform({
    x: 10, y: 20, width: 40, height: 20, rotation: 0,
  });
  const composed = multiplyTransforms(parent, child);
  const point = transformPoint(composed, { x: 0, y: 0 });
  near(point.x, 280);
  near(point.y, -90);
  assert.deepEqual(composed, resolveLayerTransform(
    { x: 10, y: 20, width: 40, height: 20, rotation: 0 },
    parent,
  ));
});

test("rejects malformed or non-finite matrices and frames", () => {
  assert.throws(() => multiplyTransforms([1, 0], [1, 0, 0, 1, 0, 0]), /six finite/);
  assert.throws(() => createLayerTransform({
    x: 0, y: 0, width: NaN, height: 10,
  }), /finite frame/);
  assert.throws(() => transformPoint([1, 0, 0, 1, 0, 0], { x: Infinity, y: 0 }), /finite/);
});
