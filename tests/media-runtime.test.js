import test from "node:test";
import assert from "node:assert/strict";
import { createMediaRuntime } from "../js/core/media/create-media-runtime.js";
import { createMediaClip } from "../js/core/media/create-media-clip.js";
import { createImageSequenceManifest } from "../js/core/assets/create-image-sequence-manifest.js";

function videoAsset() {
  return {
    id: "video",
    kind: "video",
    source: { id: "video-source", kind: "external" },
    mediaMetadata: {
      version: 1,
      kind: "video",
      duration: { numerator: 4, denominator: 1 },
      frameRate: { numerator: 24, denominator: 1 },
    },
  };
}

test("video frame retrieval uses clip source-time mapping and caches decoded frames", async () => {
  let decodes = 0;
  const runtime = createMediaRuntime({
    adapters: {
      resolveSource: async () => ({ name: "clip.mp4" }),
      decodeVideoFrame: async (source, seconds) => {
        decodes += 1;
        return { width: 10, height: 10, seconds, close() {} };
      },
    },
  });
  const asset = videoAsset();
  const clip = createMediaClip({
    asset,
    projectFrameRate: 30,
    durationFrames: 30,
  });
  const first = await runtime.getClipVideoFrame({
    asset,
    clip,
    projectFrame: 1,
    projectFrameRate: 30,
  });
  const second = await runtime.getClipVideoFrame({
    asset,
    clip,
    projectFrame: 1,
    projectFrameRate: 30,
  });
  assert.equal(first.resource, second.resource);
  assert.equal(second.cached, true);
  assert.equal(decodes, 1);
  runtime.dispose();
});

test("image sequence decoding preserves missing frame gaps and caches present frames", async () => {
  let decodes = 0;
  const files = new Map([
    ["shot.0001.png", { name: "one" }],
    ["shot.0003.png", { name: "three" }],
  ]);
  const manifest = createImageSequenceManifest({
    frames: [1, 3].map((n) => ({
      frameNumber: n,
      name: "shot." + String(n).padStart(4, "0") + ".png",
      mimeType: "image/png",
      locator: {
        type: "browser-file",
        name: "shot." + String(n).padStart(4, "0") + ".png",
      },
    })),
  });
  const asset = {
    id: "sequence",
    kind: "image-sequence",
    source: { id: "sequence-source", imageSequence: manifest },
  };
  const runtime = createMediaRuntime({
    adapters: {
      decodeImage: async (resource) => {
        decodes += 1;
        return { width: 1, height: 1, resource, close() {} };
      },
    },
  });
  runtime.registerSource(asset.source.id, files);
  const missing = await runtime.decodeSequenceFrame(asset, 2);
  assert.equal(missing.status, "missing-gap");
  const frame = await runtime.decodeSequenceFrame(asset, 3);
  assert.equal(frame.status, "available");
  await runtime.decodeSequenceFrame(asset, 3);
  assert.equal(decodes, 1);
  runtime.dispose();
});

test("audio decode and waveform peaks are derived and cached", async () => {
  let decodes = 0;
  const channel = new Float32Array([0, 0.5, -0.25, 0, 1, -1]);
  const buffer = {
    length: channel.length,
    numberOfChannels: 1,
    sampleRate: 48000,
    getChannelData: () => channel,
  };
  const asset = {
    id: "audio",
    kind: "audio",
    source: { id: "audio-source" },
    mediaMetadata: {
      version: 1,
      kind: "audio",
      duration: { numerator: 1, denominator: 1 },
      sampleRate: 48000,
    },
  };
  const runtime = createMediaRuntime({
    adapters: {
      resolveSource: async () => ({
        arrayBuffer: async () => new ArrayBuffer(8),
      }),
      decodeAudio: async () => {
        decodes += 1;
        return buffer;
      },
    },
  });
  const waveform = await runtime.getAudioWaveform(asset, {
    samplesPerBucket: 3,
  });
  assert.equal(waveform.bucketCount, 2);
  assert.deepEqual(Array.from(waveform.peaks), [-0.25, 0.5, -1, 1]);
  await runtime.getAudioWaveform(asset, { samplesPerBucket: 3 });
  assert.equal(decodes, 1);
  runtime.dispose();
});

test("cache evicts least-recently-used decoded resources and closes them", async () => {
  const closed = [];
  let serial = 0;
  const asset = videoAsset();
  const runtime = createMediaRuntime({
    maxCacheBytes: 600,
    adapters: {
      resolveSource: async () => ({}),
      decodeVideoFrame: async () => {
        const id = ++serial;
        return { width: 10, height: 10, id, close: () => closed.push(id) };
      },
    },
  });
  await runtime.decodeVideoFrame(asset, {
    unit: "seconds",
    position: { numerator: 0, denominator: 1 },
  });
  await runtime.decodeVideoFrame(asset, {
    unit: "seconds",
    position: { numerator: 1, denominator: 1 },
  });
  assert.equal(runtime.getCacheStats().entries, 1);
  assert.deepEqual(closed, [1]);
  runtime.dispose();
  assert.deepEqual(closed, [1, 2]);
});

test("unregistering a source releases its decoded cache entries", async () => {
  let released = 0;
  const runtime = createMediaRuntime({
    adapters: {
      decodeImage: async () => ({
        width: 2,
        height: 2,
        close: () => released++,
      }),
    },
  });
  const manifest = createImageSequenceManifest({
    frames: [
      {
        frameNumber: 0,
        name: "f000.png",
        mimeType: "image/png",
        locator: { type: "browser-file", name: "f000.png" },
      },
    ],
  });
  const asset = {
    id: "seq",
    kind: "image-sequence",
    source: { id: "source", imageSequence: manifest },
  };
  runtime.registerSource("source", new Map([["f000.png", {}]]));
  await runtime.decodeSequenceFrame(asset, 0);
  runtime.unregisterSource("source");
  assert.equal(released, 1);
  assert.equal(runtime.getCacheStats().entries, 0);
  runtime.dispose();
});

test("clip audio position returns exact sample offsets from the canonical clip mapping", async () => {
  const channel = new Float32Array(96000);
  const buffer = {
    length: channel.length,
    numberOfChannels: 1,
    sampleRate: 48000,
    getChannelData: () => channel,
  };
  const asset = {
    id: "audio",
    kind: "audio",
    source: { id: "audio-source" },
    mediaMetadata: {
      version: 1,
      kind: "audio",
      duration: { numerator: 2, denominator: 1 },
      sampleRate: 48000,
    },
  };
  const clip = createMediaClip({ asset, projectFrameRate: 30 });
  const runtime = createMediaRuntime({
    adapters: {
      resolveSource: async () => ({}),
      decodeAudio: async () => buffer,
    },
  });
  const result = await runtime.getClipAudioPosition({
    asset,
    clip,
    projectFrame: 1,
    projectFrameRate: 30,
  });
  assert.deepEqual(result.samplePosition, { numerator: 1600, denominator: 1 });
  assert.equal(result.sampleIndex, 1600);
  runtime.dispose();
});

test("clip audio playback duration is bounded by the clip end, not the full source", async () => {
  const buffer = {
    length: 96000,
    numberOfChannels: 1,
    sampleRate: 48000,
    getChannelData: () => new Float32Array(96000),
  };
  const asset = {
    id: "audio",
    kind: "audio",
    source: { id: "audio-source" },
    mediaMetadata: {
      version: 1,
      kind: "audio",
      duration: { numerator: 2, denominator: 1 },
      sampleRate: 48000,
    },
  };
  const clip = createMediaClip({
    asset,
    durationFrames: 30,
    projectFrameRate: 30,
  });
  const runtime = createMediaRuntime({
    adapters: {
      resolveSource: async () => ({}),
      decodeAudio: async () => buffer,
    },
  });
  const result = await runtime.getClipAudioPosition({
    asset,
    clip,
    projectFrame: 0,
    projectFrameRate: 30,
  });
  assert.deepEqual(result.durationSeconds, { numerator: 1, denominator: 1 });
  runtime.dispose();
});

test("concurrent audio consumers share one decode operation", async () => {
  let decodeCount = 0;
  let resolveDecode;
  const buffer = {
    length: 48000,
    numberOfChannels: 1,
    sampleRate: 48000,
    getChannelData: () => new Float32Array(48000),
  };
  const asset = {
    id: "audio",
    kind: "audio",
    source: { id: "audio-source" },
    mediaMetadata: {
      version: 1,
      kind: "audio",
      duration: { numerator: 1, denominator: 1 },
      sampleRate: 48000,
    },
  };
  const runtime = createMediaRuntime({
    adapters: {
      resolveSource: async () => ({}),
      decodeAudio: async () => {
        decodeCount += 1;
        await new Promise((resolve) => {
          resolveDecode = resolve;
        });
        return buffer;
      },
    },
  });
  const first = runtime.getAudioBuffer(asset);
  const second = runtime.getAudioBuffer(asset);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(decodeCount, 1);
  resolveDecode();
  const [a, b] = await Promise.all([first, second]);
  assert.equal(a, buffer);
  assert.equal(b, buffer);
  runtime.dispose();
});
