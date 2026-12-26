import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createAsset } from "../js/core/assets/create-asset.js";
import { inspectProjectMediaAssets } from "../js/core/assets/inspect-project-media-assets.js";
import { createDefaultGeometryProviderRegistry } from "../js/scene/geometry/create-geometry-provider-registry.js";

const pngData = "data:image/png;base64,aGVsbG8=";
const svgData =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg width="640" height="360" viewBox="10 20 640 360"><rect x="20" y="30" width="100" height="80"/></svg>',
  );

test("inspects raster source and alpha bounds with exact confidence without mutating assets", async () => {
  const project = createProject();
  const asset = createAsset({
    name: "plate.png",
    mimeType: "image/png",
    data: pngData,
    size: 5,
  });
  project.assets.push(asset);
  const before = structuredClone(project);
  const registry = createDefaultGeometryProviderRegistry({
    rasterDecoder: async () => {
      const data = new Uint8ClampedArray(10 * 5 * 4);
      data[(1 * 10 + 2) * 4 + 3] = 255;
      data[(3 * 10 + 7) * 4 + 3] = 255;
      return { width: 10, height: 5, data };
    },
  });

  const report = await inspectProjectMediaAssets(project, {
    geometryRegistry: registry,
  });
  const result = report.assets[0];
  assert.equal(report.complete, true);
  assert.equal(result.media.id, "raster-image");
  assert.equal(result.media.confidence, "mime+extension");
  assert.equal(result.geometry.providerId, "raster-image");
  assert.deepEqual(result.geometry.sourceBounds, {
    x: 0,
    y: 0,
    width: 10,
    height: 5,
  });
  assert.deepEqual(result.geometry.visualBounds, {
    x: 2,
    y: 1,
    width: 6,
    height: 3,
  });
  assert.deepEqual(result.geometry.confidence, {
    source: "exact",
    visual: "exact",
  });
  assert.deepEqual(project, before);
  assert.ok(Object.isFrozen(report.assets));
  assert.ok(Object.isFrozen(result.geometry));
});

test("reports SVG viewport and incomplete visible bounds separately", async () => {
  const project = createProject();
  project.assets.push(
    createAsset({
      name: "drawing.svg",
      mimeType: "image/svg+xml",
      data: svgData,
    }),
  );
  const geometryRegistry = createDefaultGeometryProviderRegistry({
    svgMeasurer: () => ({
      visualBounds: { x: 20, y: 30, width: 100, height: 80 },
      effectBounds: { x: 18, y: 28, width: 104, height: 84 },
      complete: false,
      unsupported: ["clip-path"],
      source: "fixture-svg-measurer",
    }),
  });

  const report = await inspectProjectMediaAssets(project, { geometryRegistry });
  const result = report.assets[0];
  assert.equal(result.media.id, "svg-vector");
  assert.deepEqual(result.geometry.sourceBounds, {
    x: 10,
    y: 20,
    width: 640,
    height: 360,
  });
  assert.deepEqual(result.geometry.viewport, { width: 640, height: 360 });
  assert.deepEqual(result.geometry.visualBounds, {
    x: 20,
    y: 30,
    width: 100,
    height: 80,
  });
  assert.equal(result.geometry.status, "incomplete");
  assert.equal(result.geometry.confidence.source, "exact");
  assert.equal(result.geometry.confidence.visual, "incomplete");
  assert.ok(
    result.issues.some(
      (issue) => issue.code === "geometry-measurement-incomplete",
    ),
  );
  assert.equal(report.complete, false);
});

test("recognizes non-geometric media families without inventing geometry", async () => {
  const project = createProject();
  project.assets.push(
    createAsset({
      name: "ambience.mp3",
      mimeType: "audio/mpeg",
      data: "data:audio/mpeg;base64,AA==",
    }),
    createAsset({
      name: "clip.webm",
      mimeType: "video/webm",
      data: "data:video/webm;base64,AA==",
    }),
  );
  const report = await inspectProjectMediaAssets(project);
  assert.equal(report.assets[0].media.id, "audio");
  assert.equal(report.assets[1].media.id, "video");
  assert.equal(report.assets[0].geometry.status, "not-applicable");
  assert.equal(report.assets[1].geometry.status, "not-applicable");
  assert.equal(report.summary.geometryNotApplicable, 2);
  assert.equal(report.complete, true);
});

test("flags unknown and contradictory media identity while retaining source-family geometry", async () => {
  const project = createProject();
  project.assets.push(
    createAsset({
      name: "mystery.bin",
      mimeType: "application/x-unknown",
      data: "data:application/x-unknown;base64,AA==",
    }),
    createAsset({ name: "wrong.svg", mimeType: "image/png", data: pngData }),
  );
  const report = await inspectProjectMediaAssets(project, {
    geometryRegistry: createDefaultGeometryProviderRegistry({
      rasterDecoder: async () => ({ width: 2, height: 2 }),
    }),
  });
  assert.equal(report.assets[0].media.id, null);
  assert.ok(
    report.assets[0].issues.some(
      (issue) => issue.code === "unknown-media-family",
    ),
  );
  assert.equal(report.assets[1].media.confidence, "mismatch");
  assert.ok(
    report.assets[1].issues.some(
      (issue) => issue.code === "media-type-extension-mismatch",
    ),
  );
  assert.equal(report.assets[1].geometry.providerId, "raster-image");
  assert.equal(report.summary.unknown, 2);
  assert.equal(report.complete, false);
});

test("contains decoder failures per asset and continues inspecting the project", async () => {
  const project = createProject();
  project.assets.push(
    createAsset({ name: "broken.png", mimeType: "image/png", data: pngData }),
    createAsset({ name: "ok.png", mimeType: "image/png", data: pngData }),
  );
  const geometryRegistry = createDefaultGeometryProviderRegistry({
    rasterDecoder: async (asset) => {
      if (asset.name === "broken.png") throw new Error("decoder unavailable");
      return { width: 8, height: 4 };
    },
  });
  const report = await inspectProjectMediaAssets(project, { geometryRegistry });
  assert.equal(report.assets[0].geometry.status, "failed");
  assert.equal(report.assets[0].geometry.note, "decoder unavailable");
  assert.equal(report.assets[1].geometry.status, "partial");
  assert.equal(report.summary.geometryFailed, 1);
  assert.equal(report.summary.geometryPartial, 1);
  assert.equal(report.complete, false);
});

test("allows a custom provider registry and rejects invalid project inputs", async () => {
  const project = createProject();
  project.assets.push(
    createAsset({
      name: "custom.dat",
      mimeType: "application/x-custom",
      data: "data:application/x-custom;base64,AA==",
    }),
  );
  const geometryRegistry = {
    resolve: () => ({
      providerId: "custom-measurer",
      measure: async () => ({
        sourceBounds: { x: 0, y: 0, width: 12, height: 6 },
        visualBounds: null,
        complete: true,
      }),
    }),
  };
  const report = await inspectProjectMediaAssets(project, {
    mediaRegistry: {
      identify: () => ({
        descriptor: {
          id: "custom",
          kind: "generated",
          label: "Custom",
          capabilities: ["preview"],
        },
        confidence: "mime",
      }),
    },
    geometryRegistry,
  });
  assert.equal(report.assets[0].media.id, "custom");
  assert.equal(report.assets[0].geometry.confidence.source, "exact");
  assert.equal(report.assets[0].geometry.confidence.visual, "unavailable");
  assert.ok(
    report.issues.some((issue) => issue.code === "visual-bounds-unavailable"),
  );
  await assert.rejects(() => inspectProjectMediaAssets({}), /assets array/i);
});
