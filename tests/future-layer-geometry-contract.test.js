import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveLayerBounds,
  transformRect,
  rotatePoint,
} from "../js/scene/geometry/index.js";

test("resolves source, stable frame, visual and expanded effect bounds separately", () => {
  const bounds = resolveLayerBounds(
    { x: 100, y: 50, width: 200, height: 100, rotation: 0 },
    {
      sourceBounds: { x: 0, y: 0, width: 800, height: 400 },
      visualBounds: { x: 20, y: 10, width: 120, height: 60 },
      effectBounds: { x: 15, y: 5, width: 130, height: 70 },
      effectExpansion: 8,
    },
  );
  assert.deepEqual(bounds.source, { x: 0, y: 0, width: 800, height: 400 });
  assert.deepEqual(bounds.frame, { x: 100, y: 50, width: 200, height: 100 });
  assert.deepEqual(
    {
      x: bounds.visual.x,
      y: bounds.visual.y,
      width: bounds.visual.width,
      height: bounds.visual.height,
    },
    { x: 120, y: 60, width: 120, height: 60 },
  );
  assert.deepEqual(
    {
      x: bounds.effect.x,
      y: bounds.effect.y,
      width: bounds.effect.width,
      height: bounds.effect.height,
    },
    { x: 107, y: 47, width: 146, height: 86 },
  );
});

test("rotated frame bounds include all four transformed corners", () => {
  const bounds = transformRect({ x: 0, y: 0, width: 100, height: 50 }, 90);
  assert.ok(Math.abs(bounds.width - 50) < 1e-9);
  assert.ok(Math.abs(bounds.height - 100) < 1e-9);
  assert.equal(bounds.corners.length, 4);
});

test("rotated visual/effect bounds remain distinct from stable transform frame", () => {
  const bounds = resolveLayerBounds(
    { x: 10, y: 20, width: 100, height: 50, rotation: 90 },
    {
      visualBounds: { x: 25, y: 10, width: 50, height: 20 },
      effectExpansion: 5,
    },
  );
  assert.deepEqual(bounds.frame, { x: 10, y: 20, width: 100, height: 50 });
  assert.ok(bounds.visual.width < bounds.frame.width);
  assert.ok(bounds.visual.height > bounds.visual.width);
  assert.ok(bounds.effect.width > bounds.visual.width);
  assert.ok(bounds.effect.height > bounds.visual.height);
});

test("rejects invalid and out-of-frame visual geometry", () => {
  assert.throws(
    () =>
      resolveLayerBounds(
        { x: 0, y: 0, width: 20, height: 10 },
        {
          visualBounds: { x: -1, y: 0, width: 5, height: 5 },
        },
      ),
    /contained/i,
  );
  assert.throws(
    () =>
      resolveLayerBounds({ x: 0, y: 0, width: 20, height: 10, rotation: NaN }),
    /finite/i,
  );
  assert.throws(
    () =>
      resolveLayerBounds(
        { x: 0, y: 0, width: 20, height: 10 },
        { effectExpansion: -1 },
      ),
    /non-negative/i,
  );
});

test("point rotation preserves distance from origin", () => {
  const result = rotatePoint({ x: 10, y: 0 }, 90);
  assert.ok(Math.abs(result.x) < 1e-9);
  assert.ok(Math.abs(result.y - 10) < 1e-9);
});
