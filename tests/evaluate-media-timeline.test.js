import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import {
  createMediaClip,
  createMediaTrack,
} from "../js/core/media/create-media-clip.js";
import {
  createMediaTimelinePlaybackController,
  evaluateMediaTimelineAtFrame,
} from "../js/core/media/evaluate-media-timeline.js";

function makeAsset(id, kind = "video") {
  return {
    id,
    name: id,
    kind,
    source: { id: "source-" + id },
    mediaMetadata:
      kind === "audio"
        ? {
            version: 1,
            kind,
            duration: { numerator: 10, denominator: 1 },
            sampleRate: 48000,
          }
        : {
            version: 1,
            kind,
            duration: { numerator: 10, denominator: 1 },
            frameRate: { numerator: 30, denominator: 1 },
          },
  };
}
function makeProject() {
  const project = createProject({ durationSeconds: 10 });
  const videoA = makeAsset("video-a");
  const videoB = makeAsset("video-b");
  const audioA = makeAsset("audio-a", "audio");
  project.assets.push(videoA, videoB, audioA);
  const first = createMediaTrack({ name: "V1", kind: "video" });
  const second = createMediaTrack({ name: "V2", kind: "video" });
  const audio = createMediaTrack({ name: "A1", kind: "audio" });
  first.clips.push(
    createMediaClip({
      asset: videoA,
      startFrame: 0,
      durationFrames: 90,
      projectFrameRate: 30,
    }),
  );
  second.clips.push(
    createMediaClip({
      asset: videoB,
      startFrame: 10,
      durationFrames: 60,
      projectFrameRate: 30,
    }),
  );
  audio.clips.push(
    createMediaClip({
      asset: audioA,
      startFrame: 20,
      durationFrames: 60,
      projectFrameRate: 30,
    }),
  );
  project.timeline.tracks.push(first, second, audio);
  return { project, first, second, audio };
}

test("timeline evaluator returns exact active clip positions and deterministic topmost video", () => {
  const { project } = makeProject();
  const result = evaluateMediaTimelineAtFrame(project, 20);
  assert.equal(result.activeVideoClips.length, 2);
  assert.equal(result.activeVideoClip.asset.id, "video-b");
  assert.equal(result.activeAudioClips.length, 1);
  assert.deepEqual(result.activeAudioClips[0].sourcePosition.position, {
    numerator: 0,
    denominator: 1,
  });
});

test("hidden tracks are excluded and muted audio tracks are not scheduled", () => {
  const { project, second, audio } = makeProject();
  second.hidden = true;
  audio.muted = true;
  const result = evaluateMediaTimelineAtFrame(project, 30);
  assert.equal(result.activeVideoClip.asset.id, "video-a");
  assert.equal(result.activeAudioClips.length, 0);
});

test("timeline playback starts audio clips once, stops them at their end and stops on pause", async () => {
  const { project } = makeProject();
  const calls = [];
  let nextHandle = 0;
  const runtime = {
    async getClipAudioPosition({ clip }) {
      return {
        samplePosition: { numerator: 0, denominator: 1 },
        playbackRate: clip.playbackRate,
        reverse: clip.reverse,
        durationSeconds: { numerator: 2, denominator: 1 },
      };
    },
    async playAudioBuffer(asset) {
      const id = ++nextHandle;
      calls.push(["start", asset.id]);
      return { id, stop: () => calls.push(["stop", asset.id]) };
    },
    stopAudioPlayback(handle) {
      handle.stop();
    },
  };
  const controller = createMediaTimelinePlaybackController({
    getProject: () => project,
    mediaRuntime: runtime,
  });
  controller.setPlaying(true, 20);
  await new Promise((resolve) => setTimeout(resolve, 0));
  controller.updateFrame(21);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(calls.filter((call) => call[0] === "start").length, 1);
  controller.updateFrame(80);
  assert.ok(calls.some((call) => call[0] === "stop"));
  controller.stop();
  assert.equal(controller.getState().playing, false);
});

test("timeline playback skips muted tracks and tolerates unavailable sources", async () => {
  const { project, audio } = makeProject();
  audio.muted = true;
  const messages = [];
  const runtime = {
    async getClipAudioPosition() {
      throw new Error("permission denied");
    },
    async playAudioBuffer() {
      throw new Error("should not play");
    },
    stopAudioPlayback() {},
  };
  const controller = createMediaTimelinePlaybackController({
    getProject: () => project,
    mediaRuntime: runtime,
    onStatus: (message) => messages.push(message),
  });
  controller.setPlaying(true, 25);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(controller.getState().activeAudioClips, 0);
  assert.equal(messages.length, 0);
  controller.dispose();
});

test("timeline playback isolates a failed source and reports its diagnostic", async () => {
  const { project } = makeProject();
  const messages = [];
  const runtime = {
    async getClipAudioPosition() {
      throw new Error("permission denied");
    },
    async playAudioBuffer() {
      throw new Error("unreachable");
    },
    stopAudioPlayback() {},
  };
  const controller = createMediaTimelinePlaybackController({
    getProject: () => project,
    mediaRuntime: runtime,
    onStatus: (message) => messages.push(message),
  });
  controller.setPlaying(true, 25);
  await new Promise((resolve) => setTimeout(resolve, 0));
  controller.updateFrame(26);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(messages.length, 1);
  assert.match(messages[0], /AUDIO SOURCE SKIPPED/);
  assert.equal(controller.getState().failedSources, 1);
  controller.dispose();
});
