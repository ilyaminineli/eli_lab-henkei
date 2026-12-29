import test from "node:test";
import assert from "node:assert/strict";
import { inspectOutputCapabilities } from "../js/output/inspect-output-capabilities.js";

test("output diagnostics report browser media, storage and canvas capabilities", async () => {
  class Recorder {}
  Recorder.isTypeSupported = (mime) => mime.includes("vp8");
  class AudioContextMock {}
  AudioContextMock.prototype.createMediaStreamDestination = function () {};
  const result = await inspectOutputCapabilities({
    windowRef: {
      MediaRecorder: Recorder,
      AudioContext: AudioContextMock,
      indexedDB: {},
    },
    navigatorRef: {
      storage: {
        async estimate() {
          return { usage: 200, quota: 800 };
        },
        async persisted() {
          return false;
        },
        async persist() {
          return true;
        },
      },
    },
    createCanvas: () => ({
      captureStream() {},
      getContext: (_type, options) => ({
        getContextAttributes: () => ({
          colorSpace:
            options.colorSpace === "display-p3" ? "display-p3" : "srgb",
        }),
      }),
    }),
  });
  assert.equal(result.mediaRecorder, true);
  assert.deepEqual(result.webmCodecs, ["video/webm;codecs=vp8"]);
  assert.equal(result.canvasCapture, true);
  assert.equal(result.audioCapture, true);
  assert.equal(result.indexedDB, true);
  assert.deepEqual(result.storageEstimate, {
    usageBytes: 200,
    quotaBytes: 800,
  });
  assert.equal(result.displayP3Canvas, true);
});
