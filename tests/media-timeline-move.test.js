import test from "node:test";
import assert from "node:assert/strict";
import { moveMediaClips } from "../js/core/media/edit-media-timeline.js";

function makeProject() {
  return {
    timeline: {
      durationFrames: 100,
      tracks: [
        {
          id: "video-1",
          type: "media-track",
          locked: false,
          clips: [
            {
              id: "a",
              startFrame: 10,
              durationFrames: 20,
              sourceRange: {
                in: { numerator: 2, denominator: 1 },
                out: { numerator: 6, denominator: 1 },
              },
              playbackRate: { numerator: 1, denominator: 1 },
              reverse: false,
            },
            {
              id: "b",
              startFrame: 60,
              durationFrames: 10,
              sourceRange: {
                in: { numerator: 0, denominator: 1 },
                out: { numerator: 2, denominator: 1 },
              },
              playbackRate: { numerator: 1, denominator: 1 },
              reverse: false,
            },
          ],
        },
        {
          id: "video-2",
          type: "media-track",
          locked: false,
          clips: [{ id: "peer", startFrame: 42, durationFrames: 8 }],
        },
      ],
    },
  };
}

test("moves selected clips in project time without changing source interpretation", () => {
  const project = makeProject();
  const before = project.timeline.tracks[0].clips[0];
  const result = moveMediaClips({
    project,
    trackId: "video-1",
    clipIds: ["a"],
    deltaFrames: 5,
    snapThreshold: 0,
  });
  const moved = result.project.timeline.tracks[0].clips[0];
  assert.equal(result.appliedDelta, 5);
  assert.equal(moved.startFrame, 15);
  assert.deepEqual(moved.sourceRange, before.sourceRange);
  assert.deepEqual(moved.playbackRate, before.playbackRate);
  assert.equal(moved.reverse, before.reverse);
  assert.equal(before.startFrame, 10);
});

test("snaps a dragged clip edge to another track's clip edge", () => {
  const result = moveMediaClips({
    project: makeProject(),
    trackId: "video-1",
    clipIds: ["a"],
    deltaFrames: 10,
    snapThreshold: 3,
  });
  assert.equal(result.appliedDelta, 12);
  assert.equal(result.project.timeline.tracks[0].clips[0].startFrame, 22);
});

test("clamps a multi-clip move to the project frame range", () => {
  const project = makeProject();
  const result = moveMediaClips({
    project,
    trackId: "video-1",
    clipIds: ["a", "b"],
    deltaFrames: 50,
    snapThreshold: 0,
  });
  assert.equal(result.appliedDelta, 30);
  assert.equal(result.project.timeline.tracks[0].clips[0].startFrame, 40);
  assert.equal(result.project.timeline.tracks[0].clips[1].startFrame, 90);
});

test("rejects moves on locked tracks", () => {
  const project = makeProject();
  project.timeline.tracks[0].locked = true;
  assert.throws(
    () =>
      moveMediaClips({
        project,
        trackId: "video-1",
        clipIds: ["a"],
        deltaFrames: 1,
      }),
    /locked track/,
  );
});
