import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { migrateProject } from "../js/core/project/migrate-project.js";
import {
  createMediaClip,
  createMediaTrack,
  getAssetSourceTimebase,
  getMaximumClipDurationFrames,
  mapClipProjectFrameToSourcePosition,
  validateMediaTrack,
} from "../js/core/media/create-media-clip.js";

function videoAsset() {
  return {
    id: "video-asset",
    kind: "video",
    mimeType: "video/mp4",
    source: {
      id: "video-source",
      kind: "external",
      availability: "available",
      locator: { type: "browser-file", name: "clip.mp4" },
      provenance: {},
    },
    mediaMetadata: {
      version: 1,
      kind: "video",
      duration: { numerator: 10, denominator: 1 },
      frameRate: { numerator: 24000, denominator: 1001 },
    },
  };
}

test("media track and clip reference the canonical asset/source identities", () => {
  const asset = videoAsset();
  const track = createMediaTrack({ kind: "video", name: "Picture" });
  const clip = createMediaClip({ asset, startFrame: 30, projectFrameRate: 30 });
  track.clips.push(clip);
  assert.equal(clip.assetId, asset.id);
  assert.equal(clip.sourceId, asset.source.id);
  assert.equal(clip.startFrame, 30);
  assert.equal(clip.durationFrames, 300);
  assert.equal(clip.sourceRange.unit, "frames");
});

test("clip mapping preserves exact fractional source positions at 23.976 fps", () => {
  const clip = createMediaClip({
    asset: videoAsset(),
    projectFrameRate: { numerator: 30000, denominator: 1001 },
  });
  const mapped = mapClipProjectFrameToSourcePosition({
    clip,
    projectFrame: 1,
    projectFrameRate: { numerator: 30000, denominator: 1001 },
  });
  assert.deepEqual(mapped.position, { numerator: 4, denominator: 5 });
  assert.equal(mapped.unit, "frames");
});

test("audio clips use sample positions when sample rate is known", () => {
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
  const mapped = mapClipProjectFrameToSourcePosition({
    clip,
    projectFrame: 1,
    projectFrameRate: 30,
  });
  assert.deepEqual(mapped.position, { numerator: 1600, denominator: 1 });
  assert.equal(mapped.unit, "samples");
});

test("video without a frame-rate observation maps in rational seconds", () => {
  const asset = {
    ...videoAsset(),
    mediaMetadata: {
      version: 1,
      kind: "video",
      duration: { numerator: 5, denominator: 2 },
    },
  };
  const clip = createMediaClip({ asset, projectFrameRate: 25 });
  const mapped = mapClipProjectFrameToSourcePosition({
    clip,
    projectFrame: 10,
    projectFrameRate: 25,
  });
  assert.deepEqual(mapped.position, { numerator: 2, denominator: 5 });
  assert.equal(mapped.unit, "seconds");
});

test("source range and playback speed clamp clip duration to available source", () => {
  const asset = videoAsset();
  const clip = createMediaClip({
    asset,
    durationFrames: 1000,
    projectFrameRate: 30,
    sourceRange: {
      in: { numerator: 0, denominator: 1 },
      out: { numerator: 48000, denominator: 1001 },
      unit: "frames",
      unitsPerSecond: { numerator: 24000, denominator: 1001 },
    },
    playbackRate: { numerator: 2, denominator: 1 },
  });
  assert.equal(clip.durationFrames, 30);
  assert.equal(
    getMaximumClipDurationFrames({
      sourceRange: clip.sourceRange,
      unitsPerSecond: clip.sourceRange.unitsPerSecond,
      projectFrameRate: 30,
      playbackRate: clip.playbackRate,
    }),
    30,
  );
});

test("reverse mapping begins at the last source sample and moves backwards", () => {
  const clip = createMediaClip({
    asset: videoAsset(),
    projectFrameRate: 30,
    reverse: true,
    sourceRange: {
      in: { numerator: 0, denominator: 1 },
      out: { numerator: 240000, denominator: 1001 },
      unit: "frames",
      unitsPerSecond: { numerator: 24000, denominator: 1001 },
    },
  });
  const first = mapClipProjectFrameToSourcePosition({
    clip,
    projectFrame: 0,
    projectFrameRate: 30,
  });
  const second = mapClipProjectFrameToSourcePosition({
    clip,
    projectFrame: 1,
    projectFrameRate: 30,
  });
  assert.deepEqual(first.position, { numerator: 18400, denominator: 77 });
  assert.deepEqual(second.position, { numerator: 238400, denominator: 1001 });
});

test("clip mapping returns null outside its half-open project interval", () => {
  const clip = createMediaClip({
    asset: videoAsset(),
    startFrame: 12,
    durationFrames: 10,
    projectFrameRate: 30,
  });
  assert.equal(
    mapClipProjectFrameToSourcePosition({
      clip,
      projectFrame: 11,
      projectFrameRate: 30,
    }),
    null,
  );
  assert.equal(
    mapClipProjectFrameToSourcePosition({
      clip,
      projectFrame: 22,
      projectFrameRate: 30,
    }),
    null,
  );
});

test("image sequence timebase maps original numbered frames, including gaps", () => {
  const asset = {
    id: "sequence",
    kind: "image-sequence",
    source: {
      id: "sequence-source",
      imageSequence: {
        frameRate: { numerator: 24, denominator: 1 },
        firstFrameNumber: 100,
        lastFrameNumber: 123,
        frameCount: 24,
      },
    },
  };
  const timebase = getAssetSourceTimebase(asset);
  assert.deepEqual(timebase.sourceIn, { numerator: 100, denominator: 1 });
  assert.deepEqual(timebase.sourceOut, { numerator: 124, denominator: 1 });
});

test("project validation enforces clip identity, range and track constraints", () => {
  const project = createProject({ durationFrames: 300 });
  const asset = videoAsset();
  project.assets.push(asset);
  const track = createMediaTrack();
  track.clips.push(
    createMediaClip({
      asset,
      durationFrames: 30,
      projectFrameRate: project.settings.fps,
    }),
  );
  project.timeline.tracks.push(track);
  assert.doesNotThrow(() => validateProject(project));
  track.clips[0].sourceId = "wrong-source";
  assert.throws(() => validateProject(project), /source identity/);
});

test("reverse clips clamp using the reverse sample boundary", () => {
  const asset = videoAsset();
  const clip = createMediaClip({
    asset,
    projectFrameRate: 30,
    reverse: true,
    sourceRange: {
      in: { numerator: 0, denominator: 1 },
      out: { numerator: 240000, denominator: 1001 },
      unit: "frames",
      unitsPerSecond: { numerator: 24000, denominator: 1001 },
    },
  });
  assert.equal(clip.durationFrames, 300);
  const last = mapClipProjectFrameToSourcePosition({
    clip,
    projectFrame: 29,
    projectFrameRate: 30,
  });
  assert.equal(last.inSourceRange, true);
});

test("track validator rejects clips that exceed the source range or point at another source", () => {
  const asset = videoAsset();
  const track = createMediaTrack();
  track.clips.push(
    createMediaClip({ asset, durationFrames: 30, projectFrameRate: 30 }),
  );
  assert.equal(
    validateMediaTrack(track, {
      assets: [asset],
      timelineDurationFrames: 300,
      projectFrameRate: 30,
    }),
    true,
  );
  track.clips[0].durationFrames = 301;
  assert.throws(
    () =>
      validateMediaTrack(track, {
        assets: [asset],
        timelineDurationFrames: 500,
        projectFrameRate: 30,
      }),
    /source range/,
  );
});

test("clip construction rejects source ranges outside known source duration", () => {
  assert.throws(
    () =>
      createMediaClip({
        asset: videoAsset(),
        sourceRange: {
          in: { numerator: 0, denominator: 1 },
          out: { numerator: 264000, denominator: 1001 },
          unit: "frames",
          unitsPerSecond: { numerator: 24000, denominator: 1001 },
        },
      }),
    /exceeds the known source duration/,
  );
});

test("clip source range cannot redefine the source cadence", () => {
  assert.throws(
    () =>
      createMediaClip({
        asset: videoAsset(),
        sourceRange: {
          in: { numerator: 0, denominator: 1 },
          out: { numerator: 10, denominator: 1 },
          unit: "frames",
          unitsPerSecond: { numerator: 30, denominator: 1 },
        },
      }),
    /source rate must match/,
  );
});

test("project migration adds the default unlocked state to existing media tracks", () => {
  const project = createProject();
  const track = createMediaTrack();
  delete track.locked;
  project.timeline.tracks.push(track);
  const migrated = migrateProject(project);
  assert.equal(migrated.timeline.tracks[0].locked, false);
  assert.doesNotThrow(() => validateProject(migrated));
});
