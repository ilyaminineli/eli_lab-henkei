import test from "node:test";
import assert from "node:assert/strict";
import { resizeLayer } from "../js/scene/transform/resize-layer.js";
import { snapTransform } from "../js/scene/transform/snap-transform.js";
import { hitTestLayer } from "../js/scene/transform/hit-test-layer.js";
import { resolveLayerBounds } from "../js/scene/transform/resolve-layer-bounds.js";
function rotatePoint(layer, point) {
  const center = {
      x: layer.x + layer.width / 2,
      y: layer.y + layer.height / 2,
    },
    a = ((Number(layer.rotation) || 0) * Math.PI) / 180;
  const dx = point.x - layer.width / 2,
    dy = point.y - layer.height / 2;
  return {
    x: center.x + dx * Math.cos(a) - dy * Math.sin(a),
    y: center.y + dx * Math.sin(a) + dy * Math.cos(a),
  };
}
test("rotated edge resize uses local axis and fixes opposite anchor", () => {
  const layer = {
      id: "rot",
      type: "rect",
      x: 10,
      y: 20,
      width: 100,
      height: 50,
      rotation: 90,
    },
    before = rotatePoint(layer, { x: 0, y: 25 });
  const next = resizeLayer(layer, "e", { x: 0, y: 20 }),
    after = rotatePoint(next, { x: 0, y: next.height / 2 });
  assert.equal(next.width, 120);
  assert.equal(next.height, 50);
  assert.ok(
    Math.abs(after.x - before.x) < 1e-8 && Math.abs(after.y - before.y) < 1e-8,
  );
});
test("rotated aspect-locked corner resize preserves opposite corner", () => {
  const layer = {
      id: "corner",
      type: "rect",
      x: 40,
      y: 70,
      width: 120,
      height: 60,
      rotation: 31,
    },
    before = rotatePoint(layer, { x: 120, y: 60 });
  const next = resizeLayer(
      layer,
      "nw",
      { x: -24, y: -12 },
      { aspectLock: true },
    ),
    after = rotatePoint(next, { x: next.width, y: next.height });
  assert.ok(Math.abs(next.width / next.height - 2) < 1e-8);
  assert.ok(
    Math.abs(after.x - before.x) < 1e-8 && Math.abs(after.y - before.y) < 1e-8,
  );
});
test("unrotated west resize holds the opposite edge", () => {
  const next = resizeLayer(
    { type: "rect", x: 10, y: 20, width: 100, height: 50 },
    "w",
    { x: -20, y: 0 },
  );
  assert.equal(next.x, -10);
  assert.equal(next.width, 120);
  assert.equal(next.y, 20);
});
test("snapping aligns rotated frame AABBs", () => {
  const moving = {
    id: "moving",
    type: "rect",
    x: 10,
    y: 10,
    width: 100,
    height: 50,
    rotation: 90,
  };
  const peer = {
    id: "peer",
    type: "rect",
    x: 100,
    y: -200,
    width: 60,
    height: 120,
    rotation: 0,
  };
  const result = snapTransform(moving, {
    objects: [peer],
    canvas: false,
    threshold: 16,
  });
  assert.equal(result.transform.x, 25);
  assert.equal(result.transform.y, 10);
  assert.deepEqual(result.guides, [{ axis: "x", position: 100 }]);
});
test("hit testing inverse-rotates the pointer into the layer-local frame", () => {
  const layer = {
    id: "hit",
    type: "rect",
    x: 10,
    y: 20,
    width: 100,
    height: 50,
    rotation: 90,
  };
  assert.equal(hitTestLayer(layer, rotatePoint(layer, { x: 25, y: 25 })), true);
  assert.equal(
    hitTestLayer(layer, rotatePoint(layer, { x: 120, y: 25 })),
    false,
  );
});
test("vector hit tests use known visual bounds and fallback for unsupported paths", () => {
  const base = {
    id: "v",
    type: "vector",
    x: 0,
    y: 0,
    width: 200,
    height: 100,
    sourceWidth: 200,
    sourceHeight: 100,
  };
  const known = {
    ...base,
    elements: [{ type: "rect", x: 40, y: 20, width: 30, height: 30 }],
  };
  assert.equal(hitTestLayer(known, { x: 50, y: 30 }), true);
  assert.equal(hitTestLayer(known, { x: 5, y: 5 }), false);
  const unknown = { ...base, elements: [{ type: "path", d: "M0 0L10 10" }] };
  assert.equal(hitTestLayer(unknown, { x: 5, y: 5 }), true);
});
test("asset records provide canonical intrinsic and aspect-fit viewport bounds", () => {
  const layer = {
    id: "asset",
    type: "image",
    x: 10,
    y: 20,
    width: 300,
    height: 300,
    preserveAspectRatio: true,
  };
  const b = resolveLayerBounds(layer, {
    asset: {
      intrinsic: { width: 2400, height: 1600, viewBox: [0, 0, 2400, 1600] },
    },
  });
  assert.deepEqual(b.source, { x: 0, y: 0, width: 2400, height: 1600 });
  assert.deepEqual(b.visual, { x: 0, y: 50, width: 300, height: 200 });
  assert.equal(b.completeness.rasterAlpha, false);
  assert.equal(b.completeness.visual, false);
});
test("composition renderer may supply visual bounds without replacing stable frame", () => {
  const layer = {
    id: "comp",
    type: "composition",
    x: 10,
    y: 20,
    width: 1920,
    height: 1080,
    rotation: 0,
  };
  const b = resolveLayerBounds(layer, {
    getVisualBounds: () => ({ x: 400, y: 200, width: 800, height: 500 }),
  });
  assert.deepEqual(b.frame, { x: 10, y: 20, width: 1920, height: 1080 });
  assert.deepEqual(b.visual, { x: 400, y: 200, width: 800, height: 500 });
  assert.equal(b.completeness.visual, true);
});
