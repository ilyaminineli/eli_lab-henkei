import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import {
  createOutputProfile,
  updateOutputProfile,
  deleteOutputProfile,
  validateOutputProfile,
} from "../js/output/model/output-profile.js";

function project() {
  const value = createProject({
    settings: { width: 1440, height: 1080, fps: 24 },
  });
  value.timeline.durationFrames = 240;
  return value;
}

test("creates still, PNG sequence and WebM profiles with exact frame/FPS/duration metadata", () => {
  const p = project();
  const still = createOutputProfile(p);
  assert.equal(still.format, "svg-still");
  assert.deepEqual(still.frameRange, { startFrame: 0, endFrameExclusive: 1 });
  assert.equal(still.frameCount, 1);
  assert.equal(still.durationSeconds, 1 / 24);
  assert.equal(still.encoder.status, "available");
  const png = createOutputProfile(p, { format: "png-sequence" });
  assert.equal(png.frameCount, 240);
  assert.equal(png.durationSeconds, 10);
  assert.equal(png.encoder.status, "available");
  const video = createOutputProfile(p, { format: "webm-video", audio: true });
  assert.equal(video.frameCount, 240);
  assert.equal(video.fps, 24);
  assert.equal(video.durationSeconds, 10);
  assert.equal(video.encoder.videoCodec, "vp9");
  assert.equal(video.encoder.audioCodec, "opus");
  assert.equal(video.encoder.videoBitrateBps, 8000000);
  assert.equal(video.encoder.audioBitrateBps, 192000);
  assert.equal(video.encoder.status, "planned");
});

test("profile updates recalculate derived duration and preserve half-open frame ranges", () => {
  const p = project();
  const profile = createOutputProfile(p, {
    format: "png-sequence",
    frameRange: { startFrame: 24, endFrameExclusive: 120 },
  });
  const updated = updateOutputProfile(profile, { fps: 48 }, p);
  assert.equal(updated.frameCount, 96);
  assert.equal(updated.durationSeconds, 2);
  assert.deepEqual(updated.frameRange, {
    startFrame: 24,
    endFrameExclusive: 120,
  });
  const still = updateOutputProfile(updated, { format: "svg-still" }, p);
  assert.equal(still.frameCount, 1);
  assert.deepEqual(still.frameRange, { startFrame: 24, endFrameExclusive: 25 });
  const sequence = updateOutputProfile(still, { format: "png-sequence" }, p);
  assert.equal(sequence.frameCount, 240);
  assert.deepEqual(sequence.frameRange, {
    startFrame: 0,
    endFrameExclusive: 240,
  });
});

test("audio and codec metadata stay consistent with format capabilities", () => {
  const p = project();
  const video = createOutputProfile(p, { format: "webm-video" });
  const withAudio = updateOutputProfile(video, { audio: true }, p);
  assert.equal(withAudio.encoder.audioCodec, "opus");
  assert.equal(withAudio.encoder.audioBitrateBps, 192000);
  const silent = updateOutputProfile(withAudio, { audio: false }, p);
  assert.equal(silent.encoder.audioCodec, null);
  assert.equal(silent.encoder.audioBitrateBps, null);
  assert.throws(
    () =>
      updateOutputProfile(
        createOutputProfile(p),
        {
          encoder: { videoCodec: "vp9" },
        },
        p,
      ),
    /cannot declare audio or video codecs/,
  );
});

test("invalid ranges, derived values, frame bounds and encoder metadata are rejected", () => {
  const p = project();
  const profile = createOutputProfile(p, { format: "png-sequence" });
  assert.throws(
    () =>
      validateOutputProfile(
        {
          ...profile,
          frameCount: 239,
        },
        p,
      ),
    /frameCount/,
  );
  assert.throws(
    () =>
      validateOutputProfile(
        {
          ...profile,
          durationSeconds: 11,
        },
        p,
      ),
    /durationSeconds/,
  );
  assert.throws(
    () =>
      updateOutputProfile(
        profile,
        {
          frameRange: { startFrame: 0, endFrameExclusive: 300 },
        },
        p,
      ),
    /exceeds the project timeline/,
  );
  assert.throws(() => updateOutputProfile(profile, { fps: 0 }, p), /FPS/);
  assert.throws(
    () => createOutputProfile(p, { format: "unsupported" }),
    /Unsupported output profile format/,
  );
});

test("output profiles survive ELIHK v1 round-trip and participate in project validation", () => {
  const p = project();
  p.outputProfiles = [
    createOutputProfile(p, { format: "png-sequence" }),
    createOutputProfile(p, { format: "webm-video", audio: true }),
  ];
  const restored = parseNativeProject(serializeNativeProject(p));
  assert.deepEqual(restored.outputProfiles, p.outputProfiles);
  const invalid = structuredClone(p);
  invalid.outputProfiles[0].id = invalid.outputProfiles[1].id;
  assert.throws(() => validateProject(invalid), /IDs must be unique/);
  assert.deepEqual(
    deleteOutputProfile(p.outputProfiles, p.outputProfiles[0].id),
    [p.outputProfiles[1]],
  );
});

test("output profiles preserve naming templates and alpha-safe background settings", () => {
  const p = project();
  const sequence = createOutputProfile(p, {
    format: "png-sequence",
    frameRange: { startFrame: 0, endFrameExclusive: 12 },
    outputNameTemplate: "{project}-{scene}-{start}-{end}",
  });
  assert.equal(sequence.backgroundColor, "transparent");
  assert.equal(sequence.outputNameTemplate, "{project}-{scene}-{start}-{end}");
  const opaque = updateOutputProfile(sequence, { alpha: false }, p);
  assert.equal(opaque.backgroundColor, "#000000");
  const transparent = updateOutputProfile(opaque, { alpha: true }, p);
  assert.equal(transparent.backgroundColor, "transparent");
});
