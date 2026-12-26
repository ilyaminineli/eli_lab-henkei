import test from "node:test";
import assert from "node:assert/strict";
import { resolveSvgIntrinsicDimensions } from "../js/core/assets/resolve-svg-intrinsic-dimensions.js";
import { decodeRasterDimensions } from "../js/scene/ui/decode-raster-dimensions.js";
import { createAsset } from "../js/core/assets/create-asset.js";
import { createImageLayer } from "../js/scene/model/create-image-layer.js";
import { createProject } from "../js/core/project/create-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { addAsset } from "../js/core/assets/add-asset.js";

test("resolves SVG dimensions from width, height and viewBox", () => {
  assert.deepEqual(
    resolveSvgIntrinsicDimensions(
      '<svg width="1200px" height="600px" viewBox="0 0 200 100"></svg>',
    ),
    { width: 1200, height: 600, viewBox: [0, 0, 200, 100] },
  );
});

test("uses viewBox dimensions when SVG width and height are omitted", () => {
  assert.deepEqual(
    resolveSvgIntrinsicDimensions('<svg viewBox="-10 5 640 320"></svg>'),
    { width: 640, height: 320, viewBox: [-10, 5, 640, 320] },
  );
});

test("derives a missing SVG dimension from viewBox aspect ratio", () => {
  const dimensions = resolveSvgIntrinsicDimensions(
    '<svg width="10cm" viewBox="0 0 4 2"></svg>',
  );
  assert.ok(Math.abs(dimensions.width - (10 * 96) / 2.54) < 1e-9);
  assert.ok(Math.abs(dimensions.height - (5 * 96) / 2.54) < 1e-9);
  assert.deepEqual(dimensions.viewBox, [0, 0, 4, 2]);
});

test("uses SVG default replaced-element dimensions when no sizing metadata exists", () => {
  assert.deepEqual(resolveSvgIntrinsicDimensions("<svg></svg>"), {
    width: 300,
    height: 150,
  });
});

test("rejects invalid SVG roots and non-positive viewBox dimensions", () => {
  assert.throws(() => resolveSvgIntrinsicDimensions("<g></g>"), /root svg/i);
  assert.deepEqual(
    resolveSvgIntrinsicDimensions('<svg viewBox="0 0 0 100"></svg>'),
    { width: 300, height: 150 },
  );
});

test("decodes raster dimensions through createImageBitmap and releases the bitmap", async () => {
  let closed = false;
  const dimensions = await decodeRasterDimensions(
    {},
    "data:image/png;base64,AA==",
    {
      createImageBitmapFn: async () => ({
        width: 2048,
        height: 1024,
        close() {
          closed = true;
        },
      }),
    },
  );
  assert.deepEqual(dimensions, { width: 2048, height: 1024 });
  assert.equal(closed, true);
});

test("falls back to HTMLImageElement decoding when createImageBitmap fails", async () => {
  class FakeImage {
    naturalWidth = 640;
    naturalHeight = 480;
    async decode() {}
    set src(value) {
      this.source = value;
    }
  }
  const dimensions = await decodeRasterDimensions(
    {},
    "data:image/jpeg;base64,AA==",
    {
      createImageBitmapFn: async () => {
        throw new Error("unsupported");
      },
      ImageConstructor: FakeImage,
    },
  );
  assert.deepEqual(dimensions, { width: 640, height: 480 });
});

test("creates image layers at source aspect ratio and centers them within the document", () => {
  const asset = {
    id: "asset-1",
    name: "wide",
    kind: "image",
    intrinsic: { width: 4000, height: 1000 },
  };
  const layer = createImageLayer(asset, {
    documentWidth: 1920,
    documentHeight: 1080,
  });
  assert.deepEqual(
    { x: layer.x, y: layer.y, width: layer.width, height: layer.height },
    { x: 192, y: 348, width: 1536, height: 384 },
  );
  assert.equal(layer.width / layer.height, 4);
});

test("fits portrait and square assets without distortion or document overflow", () => {
  const portrait = createImageLayer(
    {
      id: "p",
      name: "portrait",
      kind: "image",
      intrinsic: { width: 1000, height: 2000 },
    },
    { documentWidth: 1000, documentHeight: 1000 },
  );
  assert.deepEqual(
    {
      x: portrait.x,
      y: portrait.y,
      width: portrait.width,
      height: portrait.height,
    },
    { x: 300, y: 100, width: 400, height: 800 },
  );
  const square = createImageLayer(
    {
      id: "s",
      name: "square",
      kind: "vector",
      intrinsic: { width: 200, height: 200 },
    },
    { documentWidth: 1000, documentHeight: 500 },
  );
  assert.deepEqual(
    { x: square.x, y: square.y, width: square.width, height: square.height },
    { x: 400, y: 150, width: 200, height: 200 },
  );
});

test("explicit layer dimensions and coordinates override automatic placement", () => {
  const layer = createImageLayer(
    {
      id: "asset",
      name: "asset",
      kind: "image",
      intrinsic: { width: 100, height: 50 },
    },
    {
      x: 12,
      y: 34,
      width: 300,
      height: 150,
      documentWidth: 1000,
      documentHeight: 500,
    },
  );
  assert.deepEqual(
    { x: layer.x, y: layer.y, width: layer.width, height: layer.height },
    { x: 12, y: 34, width: 300, height: 150 },
  );
});

test("intrinsic asset metadata survives ELIHK native export and import", () => {
  const project = createProject({ name: "Intrinsic assets" });
  const asset = createAsset({
    name: "Vector mark",
    mimeType: "image/svg+xml",
    data: "data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E",
    intrinsic: { width: 640, height: 320, viewBox: [0, 0, 64, 32] },
  });
  const populated = addAsset(project, asset);
  const restored = parseNativeProject(serializeNativeProject(populated));
  assert.deepEqual(restored.assets[0].intrinsic, asset.intrinsic);
});

test("legacy assets without intrinsic metadata remain valid and unchanged", () => {
  const project = createProject();
  project.assets.push({
    id: "legacy",
    name: "Legacy image",
    sourceName: "legacy.png",
    mimeType: "image/png",
    kind: "image",
    size: 12,
    data: "data:image/png;base64,AA==",
    createdAt: "2026-01-01T00:00:00.000Z",
  });
  const restored = parseNativeProject(serializeNativeProject(project));
  assert.equal(restored.assets[0].intrinsic, undefined);
});
