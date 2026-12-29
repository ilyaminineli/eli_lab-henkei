import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { migrateProject } from "../js/core/project/migrate-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { createAsset } from "../js/core/assets/create-asset.js";
import { resolveAssetSource } from "../js/core/assets/create-asset-source.js";
import {
  replaceProjectAssetSource,
  inspectProjectAssets,
} from "../js/core/assets/inspect-project-assets.js";
import { mapProjectFrameToSourceFrame } from "../js/core/media/map-project-frame-to-source-frame.js";

test("new embedded assets carry durable source identity and provenance", () => {
  const asset = createAsset({
    name: "plate.png",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
    size: 1,
  });
  assert.ok(asset.source.id);
  assert.equal(asset.source.kind, "embedded");
  assert.equal(asset.source.availability, "available");
  assert.equal(asset.source.locator.type, "embedded");
  assert.equal(asset.source.provenance.originalName, "plate.png");
});

test("legacy assets resolve to a stable embedded source contract without mutation", () => {
  const asset = {
    id: "asset-old",
    name: "old.png",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
  };
  const source = resolveAssetSource(asset);
  assert.equal(source.id, "source:asset-old");
  assert.equal(source.availability, "available");
  assert.equal(asset.source, undefined);
});

test("relink preserves asset and source identities while recording provenance", () => {
  const project = createProject();
  const asset = createAsset({
    name: "a.png",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
    size: 1,
  });
  project.assets.push(asset);
  const sourceId = asset.source.id;
  const next = replaceProjectAssetSource(project, asset.id, {
    name: "replacement.png",
    sourceName: "replacement.png",
    mimeType: "image/png",
    size: 2,
    data: "data:image/png;base64,AQI=",
  });
  assert.equal(next.assets[0].id, asset.id);
  assert.equal(next.assets[0].source.id, sourceId);
  assert.equal(next.assets[0].source.provenance.revision, 1);
  assert.equal(
    next.assets[0].source.provenance.lastRelinkedName,
    "replacement.png",
  );
  assert.equal(inspectProjectAssets(next).assets[0].availability, "available");
});

test("v2 migration adds explicit lifecycle metadata to legacy asset records", () => {
  const project = createProject();
  project.assets.push({
    id: "legacy",
    name: "old.png",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
    size: 1,
  });
  const migrated = migrateProject(project);
  assert.equal(migrated.assets[0].source.id, "source:legacy");
  assert.equal(migrated.assets[0].source.availability, "available");
  assert.doesNotThrow(() => validateProject(migrated));
});

test("v1 migration normalizes legacy assets without changing asset identity", () => {
  const project = createProject();
  project.schemaVersion = 1;
  project.assets.push({
    id: "v1-asset",
    name: "legacy.png",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
    size: 1,
  });
  const migrated = migrateProject(project);
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.assets[0].id, "v1-asset");
  assert.equal(migrated.assets[0].source.id, "source:v1-asset");
  assert.equal(migrated.assets[0].source.availability, "available");
  assert.doesNotThrow(() => validateProject(migrated));
});

test("external source records report availability without requiring embedded data", () => {
  const project = createProject();
  project.assets.push({
    id: "external-audio",
    name: "ambience.wav",
    kind: "audio",
    mimeType: "audio/wav",
    source: {
      id: "source-audio",
      kind: "external",
      availability: "unresolved",
      locator: { type: "file-path", path: "media/ambience.wav" },
      provenance: { originalName: "ambience.wav" },
    },
  });
  const report = inspectProjectAssets(project);
  assert.equal(report.assets[0].availability, "unresolved");
  assert.ok(
    report.assets[0].issues.some((issue) => issue.code === "source-unresolved"),
  );
  assert.ok(
    !report.assets[0].issues.some((issue) => issue.code === "invalid-data-url"),
  );
  assert.equal(report.summary.missingSources, 1);
});

test("source lifecycle metadata rejects invalid availability and duplicate source IDs", () => {
  const project = createProject();
  const first = createAsset({
    name: "a.png",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
  });
  const second = createAsset({
    name: "b.png",
    mimeType: "image/png",
    data: "data:image/png;base64,AA==",
  });
  second.source.id = first.source.id;
  project.assets.push(first, second);
  assert.throws(() => validateProject(project), /source IDs must be unique/);
  second.source.id = "other";
  second.source.availability = "online";
  assert.throws(
    () => validateProject(project),
    /lifecycle metadata is invalid/,
  );
});

test("project frames map to source frames exactly across fractional frame rates", () => {
  assert.deepEqual(
    mapProjectFrameToSourceFrame({
      projectFrame: 30,
      projectFrameRate: { numerator: 30, denominator: 1 },
      sourceFrameRate: { numerator: 24000, denominator: 1001 },
    }),
    { numerator: 24000, denominator: 1001 },
  );
  assert.deepEqual(
    mapProjectFrameToSourceFrame({
      projectFrame: 15,
      projectFrameRate: { numerator: 30, denominator: 1 },
      sourceFrameRate: { numerator: 60, denominator: 1 },
      sourceIn: { numerator: 12, denominator: 1 },
      playbackRate: { numerator: 2, denominator: 1 },
    }),
    { numerator: 72, denominator: 1 },
  );
});
