import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import {
  createImageSequenceManifest,
  createImageSequenceManifestFromFiles,
  resolveImageSequenceSource,
  validateImageSequenceManifest,
} from "../js/core/assets/create-image-sequence-manifest.js";

const frame = (number, overrides = {}) => ({
  frameNumber: number,
  name: "shot." + String(number).padStart(4, "0") + ".png",
  mimeType: "image/png",
  locator: {
    type: "relative-path",
    path: "frames/shot." + String(number).padStart(4, "0") + ".png",
  },
  size: 12,
  ...overrides,
});

test("sequence manifest sorts frames, preserves numbering and indexes gaps", () => {
  const manifest = createImageSequenceManifest({
    frames: [frame(1002), frame(1000), frame(1003)],
    frameRate: { numerator: 24000, denominator: 1001 },
  });
  assert.deepEqual(
    manifest.frames.map((item) => item.frameNumber),
    [1000, 1002, 1003],
  );
  assert.deepEqual(manifest.gaps, [
    {
      startFrameNumber: 1001,
      endFrameNumberExclusive: 1002,
      count: 1,
    },
  ]);
  assert.equal(manifest.frameCount, 4);
  assert.equal(manifest.presentFrameCount, 3);
  assert.deepEqual(manifest.frameRate, { numerator: 24000, denominator: 1001 });
  assert.equal(validateImageSequenceManifest(manifest), true);
});

test("sequence manifest rejects duplicate numbers, unsupported types and traversal", () => {
  assert.throws(
    () => createImageSequenceManifest({ frames: [frame(1), frame(1)] }),
    /duplicate frame/,
  );
  assert.throws(
    () =>
      createImageSequenceManifest({
        frames: [frame(1, { mimeType: "text/plain" })],
      }),
    /MIME/,
  );
  assert.throws(
    () =>
      createImageSequenceManifest({
        frames: [
          frame(1, {
            locator: { type: "relative-path", path: "../outside.png" },
          }),
        ],
      }),
    /escape/,
  );
  const invalid = createImageSequenceManifest({ frames: [frame(1), frame(3)] });
  invalid.gaps = [];
  assert.throws(() => validateImageSequenceManifest(invalid), /gap index/);
});

test("filename sequence inference requires one family and delegates locator creation", () => {
  const files = [frame(12), frame(10)].map((item) => ({
    name: item.name,
    type: item.mimeType,
    size: item.size,
  }));
  const manifest = createImageSequenceManifestFromFiles(files, {
    frameRate: { numerator: 25, denominator: 1 },
    locatorForFile: (file) => ({
      type: "browser-file",
      name: file.name,
      size: file.size,
    }),
  });
  assert.deepEqual(
    manifest.frames.map((item) => item.frameNumber),
    [10, 12],
  );
  assert.deepEqual(manifest.gaps[0], {
    startFrameNumber: 11,
    endFrameNumberExclusive: 12,
    count: 1,
  });
  assert.throws(
    () =>
      createImageSequenceManifestFromFiles(
        [files[0], { ...files[1], name: "other.0010.png" }],
        { locatorForFile: () => ({ type: "browser-file", name: "x.png" }) },
      ),
    /naming pattern/,
  );
});

test("image sequence source is valid native project metadata without runtime file handles", () => {
  const project = createProject();
  const manifest = createImageSequenceManifest({
    frames: [frame(1), frame(2)],
  });
  project.assets.push({
    id: "sequence",
    name: "shot.%04d.png",
    kind: "image-sequence",
    mimeType: "application/x-image-sequence",
    source: {
      id: "sequence-source",
      kind: "external",
      availability: "unresolved",
      locator: { type: "image-sequence", manifestVersion: 1 },
      imageSequence: manifest,
      provenance: { originalName: "shot.%04d.png" },
    },
  });
  assert.doesNotThrow(() => validateProject(project));
  const serialized = JSON.stringify(project);
  assert.equal(serialized.includes("resource"), false);
  assert.equal(serialized.includes("File"), false);
});

test("sequence resolver preserves frame order and returns partial availability without collapsing gaps", async () => {
  const manifest = createImageSequenceManifest({
    frames: [frame(4), frame(6)],
  });
  const asset = {
    id: "sequence",
    source: { id: "sequence-source", imageSequence: manifest },
  };
  const result = await resolveImageSequenceSource(asset, {
    resolveFilePath: async (locator) =>
      locator.path.includes("0006")
        ? null
        : { name: "frame.png", type: "image/png", size: 12 },
  });
  assert.equal(result.status, "partial");
  assert.deepEqual(
    result.frames.map((item) => item.frameNumber),
    [4, 6],
  );
  assert.deepEqual(result.gaps[0], {
    startFrameNumber: 5,
    endFrameNumberExclusive: 6,
    count: 1,
  });
  assert.equal(result.frames[1].status, "missing");
});
