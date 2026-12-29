import test from "node:test";
import assert from "node:assert/strict";
import { createWebMVideoExporter } from "../js/output/create-webm-video-exporter.js";

function recorderFactory() {
  const state = { instances: [] };
  class Recorder {
    constructor(stream, options) {
      this.stream = stream;
      this.options = options;
      this.state = "inactive";
      this.mimeType = options.mimeType;
      state.instances.push(this);
    }
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      queueMicrotask(() => {
        this.ondataavailable?.({
          data: new Blob(["webm-data"], { type: this.mimeType }),
        });
        this.onstop?.();
      });
    }
  }
  return { create: (stream, options) => new Recorder(stream, options), state };
}
function canvasFactory() {
  const state = {
    frames: 0,
    addedAudio: 0,
    stopped: 0,
    contextOptions: null,
    fills: 0,
    background: null,
  };
  const videoTrack = {
    requestFrame() {
      state.frames += 1;
    },
    stop() {
      state.stopped += 1;
    },
  };
  const audioTrack = {
    stop() {
      state.stopped += 1;
    },
  };
  const stream = {
    getVideoTracks: () => [videoTrack],
    getAudioTracks: () => [],
    getTracks: () => [videoTrack, ...(state.addedAudio ? [audioTrack] : [])],
    addTrack() {
      state.addedAudio += 1;
    },
  };
  const canvas = {
    width: 0,
    height: 0,
    getContext: (_type, options) => {
      state.contextOptions = options;
      return {
        clearRect() {},
        fillRect() {
          state.fills += 1;
        },
        drawImage() {},
        set fillStyle(value) {
          state.background = value;
        },
      };
    },
    captureStream: () => stream,
  };
  return { canvas, state };
}
function profile(audio = false) {
  return {
    id: "webm-profile",
    name: "Delivery",
    format: "webm-video",
    width: 640,
    height: 360,
    fps: 24,
    audio,
    frameRange: { startFrame: 0, endFrameExclusive: 2 },
    encoder: {
      mimeType: "video/webm;codecs=vp9",
      videoBitrateBps: 8000000,
      audioBitrateBps: audio ? 192000 : null,
    },
  };
}
function project() {
  return {
    id: "project",
    name: "Project",
    settings: { fps: 24 },
    timeline: { tracks: [] },
    assets: [],
  };
}

test("WebM exporter records canonical project frames and delivers a browser-native file", async () => {
  const recorder = recorderFactory();
  const canvas = canvasFactory();
  const downloads = [];
  let time = 0;
  const exporter = createWebMVideoExporter({
    renderFrame: async ({ frame }) => ({ blob: new Blob(["frame" + frame]) }),
    mediaRuntime: {},
    createCanvas: () => canvas.canvas,
    createImageBitmap: async () => ({ close() {} }),
    createMediaRecorder: recorder.create,
    store: {
      async putJob() {},
      async putRecordingChunk() {},
      async deleteRecordingChunks() {},
      async getRecordingChunks() {
        return [];
      },
    },
    isTypeSupported: () => true,
    download: (blob, filename, type) =>
      downloads.push({ blob, filename, type }),
    now: () => time,
    waitFrame: async (milliseconds) => {
      time += milliseconds;
    },
  });
  const result = await exporter({
    project: project(),
    profile: {
      ...profile(),
      alpha: false,
      colorSpace: "display-p3",
      backgroundColor: "#102030",
    },
  });
  assert.equal(result.frameCount, 2);
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].type, "video/webm");
  assert.equal(canvas.state.frames, 2);
  assert.deepEqual(canvas.state.contextOptions, {
    alpha: false,
    colorSpace: "display-p3",
  });
  assert.equal(canvas.state.fills, 2);
  assert.equal(canvas.state.background, "#102030");
  assert.equal(recorder.state.instances[0].state, "inactive");
});

test("WebM exporter mixes active audio clips into the recorder stream", async () => {
  const recorder = recorderFactory();
  const canvas = canvasFactory();
  const starts = [];
  const audioBuffer = {
    length: 48000,
    numberOfChannels: 1,
    sampleRate: 48000,
    getChannelData: () => new Float32Array(48000),
  };
  const asset = {
    id: "audio",
    kind: "audio",
    source: { id: "source-audio" },
    mediaMetadata: {
      version: 1,
      kind: "audio",
      duration: { numerator: 1, denominator: 1 },
      sampleRate: 48000,
    },
  };
  const clip = {
    id: "clip",
    assetId: "audio",
    sourceId: "source-audio",
    startFrame: 0,
    durationFrames: 24,
    reverse: false,
    playbackRate: { numerator: 1, denominator: 1 },
  };
  const mediaTrack = {
    type: "media-track",
    kind: "audio",
    muted: false,
    hidden: false,
    clips: [clip],
  };
  const audioContext = {
    currentTime: 0,
    destination: {},
    createMediaStreamDestination: () => ({
      stream: { getAudioTracks: () => [{}] },
    }),
    createBufferSource() {
      return {
        playbackRate: { value: 1 },
        connect() {},
        start(...args) {
          starts.push(args);
        },
        stop() {},
        disconnect() {},
      };
    },
    async resume() {},
    async close() {},
  };
  const downloads = [];
  let time = 0;
  const exporter = createWebMVideoExporter({
    renderFrame: async () => ({ blob: new Blob(["frame"]) }),
    mediaRuntime: {
      async getClipAudioPosition() {
        return {
          audioBuffer,
          samplePosition: { numerator: 0, denominator: 1 },
          playbackRate: { numerator: 1, denominator: 1 },
          reverse: false,
          durationSeconds: { numerator: 1, denominator: 1 },
        };
      },
    },
    createCanvas: () => canvas.canvas,
    createImageBitmap: async () => ({ close() {} }),
    createMediaRecorder: recorder.create,
    createAudioContext: () => audioContext,
    isTypeSupported: () => true,
    download: (blob, filename, type) =>
      downloads.push({ blob, filename, type }),
    now: () => time,
    waitFrame: async (milliseconds) => {
      time += milliseconds;
    },
  });
  const input = project();
  input.assets.push(asset);
  input.timeline.tracks.push(mediaTrack);
  await exporter({
    project: input,
    profile: {
      ...profile(true),
      frameRange: { startFrame: 0, endFrameExclusive: 24 },
      fps: 24,
    },
  });
  assert.equal(canvas.state.addedAudio, 1);
  assert.equal(starts.length, 1);
  assert.equal(downloads.length, 1);
});

test("WebM exporter stores interrupted recorder chunks and offers explicit partial recovery", async () => {
  const recorder = recorderFactory(),
    canvas = canvasFactory(),
    jobs = new Map(),
    chunks = new Map(),
    downloads = [];
  let time = 0;
  const store = {
    async putJob(job) {
      jobs.set(job.id, structuredClone(job));
    },
    async getJob(id) {
      return jobs.get(id) ?? null;
    },
    async putRecordingChunk(id, index, blob) {
      chunks.set(id + ":" + index, { jobId: id, index, blob });
    },
    async getRecordingChunks(id) {
      return [...chunks.values()]
        .filter((item) => item.jobId === id)
        .sort((a, b) => a.index - b.index);
    },
    async deleteRecordingChunks(id) {
      for (const key of chunks.keys())
        if (key.startsWith(id + ":")) chunks.delete(key);
    },
  };
  const exporter = createWebMVideoExporter({
    renderFrame: async () => ({ blob: new Blob(["frame"]) }),
    mediaRuntime: {},
    createCanvas: () => canvas.canvas,
    createImageBitmap: async () => ({ close() {} }),
    createMediaRecorder: recorder.create,
    store,
    isTypeSupported: () => true,
    download: (blob, filename, type) =>
      downloads.push({ blob, filename, type }),
    now: () => time,
    waitFrame: async (ms) => {
      time += ms;
      throw new Error("simulated interruption");
    },
  });
  await assert.rejects(
    exporter({ project: project(), profile: profile() }),
    /simulated interruption/,
  );
  const job = [...jobs.values()][0];
  assert.equal(job.status, "interrupted");
  assert.equal(job.recoverable, true);
  const recovered = await exporter.recover(job.id);
  assert.equal(recovered.partial, true);
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].type, "video/webm");
  assert.equal((await store.getJob(job.id)).status, "recovered");
  assert.equal((await store.getRecordingChunks(job.id)).length, 0);
});
