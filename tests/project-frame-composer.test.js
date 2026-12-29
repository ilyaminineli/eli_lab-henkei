import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import {
  createMediaClip,
  createMediaTrack,
} from "../js/core/media/create-media-clip.js";
import { createProjectFrameComposer } from "../js/output/create-project-frame-composer.js";

function fixture(withVideo = true) {
  const project = createProject({ durationSeconds: 2 });
  const asset = {
    id: "video",
    name: "clip",
    kind: "video",
    source: { id: "source" },
    mediaMetadata: {
      version: 1,
      kind: "video",
      duration: { numerator: 2, denominator: 1 },
      frameRate: { numerator: 30, denominator: 1 },
    },
  };
  if (withVideo) {
    project.assets.push(asset);
    const track = createMediaTrack({ kind: "video" });
    track.clips.push(
      createMediaClip({ asset, durationFrames: 30, projectFrameRate: 30 }),
    );
    project.timeline.tracks.push(track);
  }
  return project;
}
function canvasFixture() {
  const draws = [],
    backgrounds = [],
    state = { contextOptions: null };
  let fillStyle = "";
  const canvas = {
    width: 0,
    height: 0,
    getContext(_type, options) {
      state.contextOptions = options;
      return {
        fillRect() {
          draws.push("background");
          backgrounds.push(fillStyle);
        },
        drawImage(image) {
          draws.push(image.label);
        },
        set fillStyle(value) {
          fillStyle = value;
        },
      };
    },
    toBlob(callback) {
      callback(new Blob(["composite"], { type: "image/png" }));
    },
  };
  return { canvas, draws, backgrounds, state };
}

test("project frame composer layers topmost timeline video beneath the canonical scene frame", async () => {
  const project = fixture();
  const { canvas, draws } = canvasFixture();
  const composer = createProjectFrameComposer({
    exportScenePngFrame: async () => ({
      filename: "scene-f000000.png",
      width: 640,
      height: 360,
      frameContext: { frame: 0 },
      blob: new Blob(["scene"]),
    }),
    mediaRuntime: {
      async getClipVideoFrame() {
        return {
          status: "available",
          resource: { width: 320, height: 180, label: "video" },
        };
      },
    },
    createCanvas: () => canvas,
    createImageBitmap: async () => ({ label: "scene", close() {} }),
  });
  const result = await composer({
    project,
    frame: 0,
    profile: { width: 640, height: 360 },
  });
  assert.deepEqual(draws, ["video", "scene"]);
  assert.equal(result.blob.type, "image/png");
  assert.equal(result.width, 640);
});

test("project frame composer records missing sequence/video diagnostics and still returns scene output", async () => {
  const project = fixture(true);
  const { canvas, draws } = canvasFixture();
  const diagnostics = [];
  const composer = createProjectFrameComposer({
    exportScenePngFrame: async () => ({
      filename: "scene-f000000.png",
      width: 640,
      height: 360,
      frameContext: { frame: 0 },
      blob: new Blob(["scene"]),
    }),
    mediaRuntime: {
      async getClipVideoFrame() {
        throw new Error("unavailable");
      },
    },
    createCanvas: () => canvas,
    createImageBitmap: async () => ({ label: "scene", close() {} }),
    onDiagnostic: (message) => diagnostics.push(message),
  });
  const result = await composer({ project, frame: 0 });
  assert.deepEqual(draws, ["scene"]);
  assert.equal(result.diagnostics.length, 1);
  assert.equal(diagnostics.length, 1);
  assert.match(diagnostics[0], /VIDEO SOURCE ERROR/);
});

test("project frame composer applies profile color space, alpha and explicit background", async () => {
  const project = fixture(false);
  const { canvas, draws, backgrounds, state } = canvasFixture();
  const composer = createProjectFrameComposer({
    exportScenePngFrame: async () => ({
      filename: "scene-f000000.png",
      width: 640,
      height: 360,
      frameContext: { frame: 0 },
      blob: new Blob(["scene"]),
    }),
    mediaRuntime: {
      async getClipVideoFrame() {
        return null;
      },
    },
    createCanvas: () => canvas,
    createImageBitmap: async () => ({ label: "scene", close() {} }),
  });
  await composer({
    project,
    frame: 0,
    profile: {
      width: 640,
      height: 360,
      alpha: false,
      colorSpace: "display-p3",
      backgroundColor: "#223344",
    },
  });
  assert.deepEqual(state.contextOptions, {
    alpha: false,
    colorSpace: "display-p3",
  });
  assert.deepEqual(draws, ["background", "scene"]);
  assert.deepEqual(backgrounds, ["#223344"]);
});
