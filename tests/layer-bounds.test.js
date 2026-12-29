import test from "node:test";
import assert from "node:assert/strict";
import { resolveLayerBounds } from "../js/scene/transform/resolve-layer-bounds.js";
const base = (overrides = {}) => ({
  id: "layer-test",
  type: "rect",
  x: 10,
  y: 20,
  width: 100,
  height: 50,
  rotation: 0,
  visible: true,
  ...overrides,
});

test("keeps source, frame, visual and effect bounds distinct", () => {
  const result = resolveLayerBounds(
    base({
      effects: [
        {
          id: "blur",
          type: "blur",
          enabled: true,
          parameters: { blurRadius: 8 },
        },
      ],
    }),
  );
  assert.deepEqual(result.frame, { x: 10, y: 20, width: 100, height: 50 });
  assert.deepEqual(result.visual, { x: 0, y: 0, width: 100, height: 50 });
  assert.deepEqual(result.effect, { x: -8, y: -8, width: 116, height: 66 });
  assert.equal(result.completeness.effects, true);
});
test("resolves vector primitive geometry and stroke expansion in source coordinates", () => {
  const result = resolveLayerBounds(
    base({
      type: "vector",
      sourceWidth: 200,
      sourceHeight: 100,
      elements: [
        {
          type: "rect",
          x: 20,
          y: 10,
          width: 60,
          height: 30,
          "stroke-width": 4,
        },
        { type: "circle", cx: 150, cy: 50, r: 10 },
      ],
    }),
  );
  assert.deepEqual(result.visual, { x: 9, y: 4, width: 71, height: 26 });
  assert.equal(result.completeness.vectorGeometry, true);
});
test("uses artboard fallback and marks unsupported SVG arc geometry incomplete", () => {
  const result = resolveLayerBounds(
    base({
      type: "vector",
      elements: [{ type: "path", d: "M0 0 A20 20 0 0 1 40 40" }],
    }),
  );
  assert.deepEqual(result.visual, { x: 0, y: 0, width: 100, height: 50 });
  assert.equal(result.completeness.visual, false);
});
test("does not under-report mixed vector content when one element type is unsupported", () => {
  const result = resolveLayerBounds(
    base({
      type: "vector",
      elements: [
        { type: "rect", x: 10, y: 10, width: 20, height: 20 },
        { type: "path", d: "M0 0 A20 20 0 0 1 100 100" },
      ],
    }),
  );
  assert.deepEqual(result.visual, { x: 0, y: 0, width: 100, height: 50 });
  assert.equal(result.completeness.vectorGeometry, false);
});
test("uses intrinsic imported media dimensions as source bounds without changing frame", () => {
  const result = resolveLayerBounds(
    base({ type: "image", width: 300, height: 200 }),
    { asset: { intrinsicWidth: 2400, intrinsicHeight: 1600 } },
  );
  assert.deepEqual(result.source, { x: 0, y: 0, width: 2400, height: 1600 });
  assert.deepEqual(result.frame, { x: 10, y: 20, width: 300, height: 200 });
});
test("keeps full document frame for scene plates and compositions", () => {
  for (const type of ["scene-plate", "composition"]) {
    const result = resolveLayerBounds(
      base({ type, width: 1920, height: 1080 }),
    );
    assert.deepEqual(result.frame, { x: 10, y: 20, width: 1920, height: 1080 });
    assert.deepEqual(result.visual, { x: 0, y: 0, width: 1920, height: 1080 });
  }
});
test("returns rotated document-space AABB without changing the transform frame", () => {
  const result = resolveLayerBounds(base({ rotation: 90 }));
  assert.deepEqual(result.document.frame, {
    x: 35,
    y: -5,
    width: 50,
    height: 100,
  });
  assert.deepEqual(result.frame, { x: 10, y: 20, width: 100, height: 50 });
});
test("measures text when a renderer metric provider is supplied", () => {
  const result = resolveLayerBounds(
    base({ type: "text", text: "変形", fontSize: 64 }),
    { measureText: () => ({ width: 84, ascent: 40, descent: 10 }) },
  );
  assert.deepEqual(result.visual, { x: 0, y: 24, width: 84, height: 50 });
  assert.equal(result.completeness.visual, true);
});
test("rejects invalid frame geometry", () => {
  assert.throws(
    () => resolveLayerBounds(base({ width: NaN })),
    /finite position/,
  );
  assert.throws(() => resolveLayerBounds(base({ height: -1 })), /non-negative/);
});
