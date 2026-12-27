import test from "node:test";
import assert from "node:assert/strict";
import { resizeLayer } from "../js/scene/transform/resize-layer.js";
import { snapTransform } from "../js/scene/transform/snap-transform.js";
import { hitTestLayer } from "../js/scene/transform/hit-test-layer.js";
import { resolveLayerBounds } from "../js/scene/transform/resolve-layer-bounds.js";
import { createDefaultGeometryProviderRegistry } from "../js/scene/geometry/index.js";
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


test("production bounds resolver uses native vector geometry provider for paths and strokes", () => {
  const layer = {
    id: "vector-measured",
    type: "vector",
    x: 100,
    y: 50,
    width: 200,
    height: 100,
    sourceWidth: 100,
    sourceHeight: 100,
    rotation: 0,
    elements: [
      {
        type: "rect",
        x: 10,
        y: 20,
        width: 30,
        height: 40,
        stroke: "#000",
        strokeWidth: 2,
      },
    ],
  };
  const bounds = resolveLayerBounds(layer);
  assert.deepEqual(bounds.visual, { x: 18, y: 19, width: 64, height: 42 });
  assert.deepEqual(bounds.effect, bounds.visual);
  assert.equal(bounds.completeness.vectorGeometry, true);
  assert.equal(bounds.completeness.approximate, false);
});

test("production bounds resolver treats conservative vector curves as usable but approximate", () => {
  const layer = {
    id: "curved-vector",
    type: "vector",
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    sourceWidth: 100,
    sourceHeight: 100,
    rotation: 0,
    elements: [{ type: "path", d: "M10 10 C20 90 80 90 90 10" }],
  };
  const bounds = resolveLayerBounds(layer);
  assert.deepEqual(bounds.visual, { x: 10, y: 10, width: 80, height: 80 });
  assert.equal(bounds.completeness.vectorGeometry, true);
  assert.equal(bounds.completeness.approximate, true);
});

test("provider-measured raster alpha is consumed by the canonical transform resolver", async () => {
  const pixels = new Uint8ClampedArray(4 * 2 * 4);
  pixels[(0 * 4 + 1) * 4 + 3] = 255;
  pixels[(1 * 4 + 2) * 4 + 3] = 255;
  const asset = {
    id: "alpha-source",
    kind: "image",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
  };
  const providers = createDefaultGeometryProviderRegistry({
    rasterDecoder: async () => ({ width: 4, height: 2, data: pixels }),
  });
  const measurement = await providers.resolve(asset).measure();
  const layer = {
    id: "alpha-instance",
    type: "image",
    assetId: asset.id,
    x: 10,
    y: 20,
    width: 200,
    height: 200,
    preserveAspectRatio: true,
    rotation: 0,
  };
  const bounds = resolveLayerBounds(layer, {
    asset,
    geometryMeasurement: measurement,
  });
  assert.deepEqual(bounds.source, { x: 0, y: 0, width: 4, height: 2 });
  assert.deepEqual(bounds.visual, { x: 50, y: 50, width: 100, height: 100 });
  assert.equal(bounds.completeness.rasterAlpha, true);
  assert.equal(bounds.completeness.visual, true);
});

test("precomputed SVG/provider measurements share the canonical source-to-frame mapping", () => {
  const asset = {
    id: "svg-source",
    kind: "vector",
    mimeType: "image/svg+xml",
    data: "data:image/svg+xml,%3Csvg%20width%3D%22100%22%20height%3D%2250%22%20viewBox%3D%2210%2020%20100%2050%22%3E%3C%2Fsvg%3E",
  };
  const providers = createDefaultGeometryProviderRegistry({
    svgMeasurer: () => ({
      sourceBounds: { x: 10, y: 20, width: 100, height: 50 },
      visualBounds: { x: 20, y: 25, width: 40, height: 20 },
      effectBounds: { x: 18, y: 23, width: 44, height: 24 },
      complete: true,
      source: "test-svg-measurement",
    }),
  });
  const measurement = providers.resolve(asset).measure();
  const bounds = resolveLayerBounds(
    {
      id: "svg-instance",
      type: "image",
      x: 0,
      y: 0,
      width: 200,
      height: 200,
      preserveAspectRatio: true,
      rotation: 0,
    },
    { asset, geometryMeasurement: measurement },
  );
  assert.deepEqual(bounds.source, { x: 10, y: 20, width: 100, height: 50 });
  assert.deepEqual(bounds.visual, { x: 20, y: 60, width: 80, height: 40 });
  assert.deepEqual(bounds.effect, { x: 16, y: 56, width: 88, height: 48 });
  assert.equal(bounds.completeness.visual, true);
});

test("unknown vector geometry keeps the frame fallback and exposes incomplete measurement", () => {
  const layer = {
    id: "unknown-geometry",
    type: "vector",
    x: 5,
    y: 6,
    width: 100,
    height: 50,
    sourceWidth: 100,
    sourceHeight: 50,
    rotation: 0,
    elements: [{ type: "path", d: "M0 0 A20 20 0 0 1 40 40" }],
  };
  const bounds = resolveLayerBounds(layer);
  assert.deepEqual(bounds.visual, { x: 0, y: 0, width: 100, height: 50 });
  assert.equal(bounds.completeness.visual, false);
  assert.equal(bounds.completeness.vectorGeometry, false);
});
