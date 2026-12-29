import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import {
  activateFontAsset,
  createExternalMediaAsset,
  listMediaImporterCapabilities,
  readBrowserMediaMetadata,
  fingerprintMediaResource,
  inspectMediaMetadataMismatch,
  validateMediaMetadata,
  resolveMediaImporter,
} from "../js/core/assets/media-importers.js";

const locator = { type: "browser-file", name: "clip.mp4", size: 1000 };

test("media importer registry advertises image, sequence, video, audio and font capabilities", () => {
  const ids = listMediaImporterCapabilities().map((item) => item.id);
  for (const id of [
    "raster-image",
    "svg-vector",
    "image-sequence",
    "video",
    "audio",
    "font",
  ])
    assert.ok(ids.includes(id), "missing importer descriptor: " + id);
  assert.equal(resolveMediaImporter("video/mp4").id, "video");
  assert.equal(resolveMediaImporter("audio/wav").id, "audio");
  assert.equal(resolveMediaImporter("font/woff2").id, "font");
  assert.equal(resolveMediaImporter("application/vnd.ms-opentype").id, "font");
  assert.equal(resolveMediaImporter("application/x-unknown"), null);
});

test("external video/audio assets retain metadata and typed source identity without bytes", () => {
  const video = createExternalMediaAsset({
    name: "clip.mp4",
    mimeType: "video/mp4",
    locator,
    metadata: {
      size: 1000,
      duration: { numerator: 125, denominator: 4 },
      width: 1920,
      height: 1080,
    },
  });
  assert.equal(video.kind, "video");
  assert.equal(video.source.kind, "external");
  assert.equal(video.source.availability, "unresolved");
  assert.equal(video.mediaMetadata.duration.denominator, 4);
  assert.equal("data" in video, false);
  const audio = createExternalMediaAsset({
    name: "mix.wav",
    mimeType: "audio/wav",
    locator: { type: "browser-file", name: "mix.wav" },
    metadata: {
      duration: { numerator: 10, denominator: 1 },
      sampleRate: 48000,
      channels: 2,
    },
  });
  assert.equal(audio.mediaMetadata.sampleRate, 48000);
  assert.equal(audio.mediaMetadata.channels, 2);
});

test("font import requires explicit family and stores style metadata", () => {
  assert.throws(
    () =>
      createExternalMediaAsset({
        name: "font.woff2",
        mimeType: "font/woff2",
        locator,
      }),
    /family/,
  );
  const font = createExternalMediaAsset({
    name: "archive.woff2",
    mimeType: "font/woff2",
    locator,
    metadata: { family: "Archive Gothic", style: "normal", weight: "600" },
  });
  assert.equal(font.kind, "font");
  assert.equal(font.mediaMetadata.family, "Archive Gothic");
  assert.equal(font.mediaMetadata.weight, "600");
});

test("browser media metadata reads duration and video dimensions and always revokes its URL", async () => {
  const calls = [];
  const element = {
    duration: 12.5,
    videoWidth: 1920,
    videoHeight: 1080,
    readyState: 1,
    preload: "",
    src: "",
    addEventListener() {},
    removeEventListener() {},
  };
  const metadata = await readBrowserMediaMetadata(
    {
      type: "video/mp4",
      size: 42,
    },
    {
      createObjectURL: () => "blob:session",
      revokeObjectURL: (url) => calls.push(url),
      createMediaElement: () => element,
    },
  );
  assert.deepEqual(metadata.duration, { numerator: 25, denominator: 2 });
  assert.equal(metadata.width, 1920);
  assert.deepEqual(calls, ["blob:session"]);
});

test("font activation adds a loaded face and exposes idempotent release", async () => {
  const calls = [];
  const font = createExternalMediaAsset({
    name: "font.woff2",
    mimeType: "font/woff2",
    locator,
    metadata: { family: "Archive Gothic" },
  });
  const face = { load: async () => ({ loaded: true }) };
  const activation = await activateFontAsset(
    font,
    {},
    {
      createFontFace: async (family, file, descriptors) => {
        assert.equal(family, "Archive Gothic");
        assert.equal(descriptors.weight, "400");
        return face;
      },
      addFontFace: (loaded) => calls.push(["add", loaded]),
      removeFontFace: (loaded) => calls.push(["remove", loaded]),
    },
  );
  assert.equal(activation.family, "Archive Gothic");
  assert.equal(activation.release(), true);
  assert.equal(activation.release(), false);
  assert.equal(calls.length, 2);
});

test("media metadata comparison reports changed technical properties without mutating either record", () => {
  const mismatches = inspectMediaMetadataMismatch(
    {
      mimeType: "video/mp4",
      size: 100,
      width: 1920,
      height: 1080,
      duration: { numerator: 10, denominator: 1 },
    },
    {
      mimeType: "video/webm",
      size: 101,
      width: 1280,
      height: 720,
      duration: { numerator: 20, denominator: 1 },
    },
  );
  assert.deepEqual(
    mismatches.map((item) => item.field),
    ["mimeType", "size", "width", "height", "duration"],
  );
});

test("SHA-256 fingerprint helper normalizes digest bytes to lowercase hexadecimal", async () => {
  const digest = new Uint8Array(32);
  digest[0] = 171;
  digest[31] = 255;
  const checksum = await fingerprintMediaResource(new Uint8Array([1, 2, 3]), {
    digest: async (algorithm, bytes) => {
      assert.equal(algorithm, "SHA-256");
      assert.deepEqual(Array.from(bytes), [1, 2, 3]);
      return digest;
    },
  });
  assert.equal(checksum.length, 64);
  assert.equal(checksum.slice(0, 2), "ab");
  assert.equal(checksum.slice(-2), "ff");
});

test("native project validation accepts typed media metadata and rejects malformed duration", () => {
  const project = createProject();
  const asset = createExternalMediaAsset({
    name: "clip.mp4",
    mimeType: "video/mp4",
    locator,
    metadata: {
      duration: { numerator: 125, denominator: 4 },
      width: 1920,
      height: 1080,
    },
  });
  project.assets.push(asset);
  assert.doesNotThrow(() => validateProject(project));
  asset.mediaMetadata.duration = { numerator: -1, denominator: 0 };
  assert.throws(() => validateProject(project), /media metadata is invalid/);
});

test("media metadata validation rejects runtime objects and invalid font descriptors", () => {
  assert.throws(
    () =>
      validateMediaMetadata(
        {
          version: 1,
          kind: "video",
          duration: { numerator: 1, denominator: 1 },
          runtime: new Blob(["not project data"]),
        },
        "video",
      ),
    /JSON data/,
  );
  assert.throws(
    () =>
      validateMediaMetadata(
        {
          version: 1,
          kind: "font",
          family: "Archive Gothic",
        },
        "font",
      ),
    /style/,
  );
});
