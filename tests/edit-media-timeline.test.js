import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import {
  createMediaClip,
  createMediaTrack,
} from "../js/core/media/create-media-clip.js";
import {
  duplicateMediaClip,
  reorderMediaTrack,
  snapProjectFrameToClipEdges,
  splitClipAtProjectFrame,
  updateMediaTrack,
} from "../js/core/media/edit-media-timeline.js";

function asset() {
  return {
    id: "video",
    kind: "video",
    source: { id: "source" },
    mediaMetadata: {
      version: 1,
      kind: "video",
      duration: { numerator: 10, denominator: 1 },
      frameRate: { numerator: 30, denominator: 1 },
    },
  };
}

test("forward clip split partitions project and source ranges without losing source identity", () => {
  const media = asset();
  const clip = createMediaClip({
    asset: media,
    startFrame: 10,
    durationFrames: 120,
    projectFrameRate: 30,
  });
  const split = splitClipAtProjectFrame({
    clip,
    asset: media,
    projectFrame: 70,
    projectFrameRate: 30,
  });
  assert.equal(split.left.id, clip.id);
  assert.equal(split.left.durationFrames, 60);
  assert.equal(split.right.startFrame, 70);
  assert.equal(split.right.durationFrames, 60);
  assert.deepEqual(split.left.sourceRange.out, split.right.sourceRange.in);
  assert.equal(split.right.sourceId, clip.sourceId);
});

test("reverse clip split partitions its exclusive source boundary in reverse order", () => {
  const media = asset();
  const clip = createMediaClip({
    asset: media,
    startFrame: 0,
    durationFrames: 120,
    projectFrameRate: 30,
    reverse: true,
  });
  const split = splitClipAtProjectFrame({
    clip,
    asset: media,
    projectFrame: 40,
    projectFrameRate: 30,
  });
  assert.equal(split.left.durationFrames, 40);
  assert.equal(split.right.durationFrames, 80);
  assert.deepEqual(split.left.sourceRange.in, split.right.sourceRange.out);
});

test("clip duplication preserves source trims and speed while assigning a new identity", () => {
  const media = asset();
  const clip = createMediaClip({
    asset: media,
    durationFrames: 60,
    projectFrameRate: 30,
    playbackRate: { numerator: 2, denominator: 1 },
  });
  const duplicate = duplicateMediaClip({
    clip,
    asset: media,
    startFrame: 90,
    projectFrameRate: 30,
  });
  assert.notEqual(duplicate.id, clip.id);
  assert.equal(duplicate.startFrame, 90);
  assert.deepEqual(duplicate.sourceRange, clip.sourceRange);
  assert.deepEqual(duplicate.playbackRate, clip.playbackRate);
});

test("snapping chooses the nearest clip edge within the configured frame threshold", () => {
  const tracks = [
    {
      clips: [
        { id: "a", startFrame: 10, durationFrames: 20 },
        { id: "b", startFrame: 40, durationFrames: 10 },
      ],
    },
  ];
  assert.equal(
    snapProjectFrameToClipEdges({ frame: 31, tracks, threshold: 3 }),
    30,
  );
  assert.equal(
    snapProjectFrameToClipEdges({ frame: 37, tracks, threshold: 3 }),
    40,
  );
  assert.equal(
    snapProjectFrameToClipEdges({ frame: 35, tracks, threshold: 2 }),
    35,
  );
});

test("track reorder and state updates preserve the canonical project timeline", () => {
  const project = createProject();
  const first = createMediaTrack({ name: "Video A" });
  const second = createMediaTrack({ name: "Video B" });
  project.timeline.tracks.push(first, second);
  const reordered = reorderMediaTrack(project, second.id, -1);
  assert.deepEqual(
    reordered.timeline.tracks.map((track) => track.id),
    [second.id, first.id],
  );
  const updated = updateMediaTrack(reordered, second.id, {
    name: "Picture",
    muted: true,
    hidden: false,
    locked: true,
  });
  assert.equal(updated.timeline.tracks[0].name, "Picture");
  assert.equal(updated.timeline.tracks[0].muted, true);
  assert.equal(updated.timeline.tracks[0].locked, true);
});
