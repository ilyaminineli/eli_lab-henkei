import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { validateProject } from "../js/core/project/validate-project.js";
import { evaluateAnimationTracks } from "../js/core/timeline/evaluate-animation-tracks.js";
import {
  removeAnimationKeyframe,
  setAnimationKeyframe,
  updateAnimationKeyframe,
} from "../js/core/timeline/create-animation-track.js";

const sceneId = "scene-main",
  layerId = "layer-rect";
function fixture() {
  const project = createProject({
    id: "project-animation",
    durationFrames: 60,
  });
  project.scenes = [
    {
      ...createScene({ name: "Main" }),
      id: sceneId,
      layers: [
        {
          id: layerId,
          type: "rect",
          x: 10,
          y: 20,
          width: 100,
          height: 50,
          rotation: 0,
          opacity: 1,
          fill: "#fff",
        },
      ],
    },
  ];
  return project;
}
const track = (property, keyframes) => ({
  id: "track-" + property,
  version: 1,
  sceneId,
  layerId,
  property,
  keyframes,
});

test("interpolates multiple object properties at an explicit project frame", () => {
  const values = evaluateAnimationTracks(
    [
      track("x", [
        { id: "x0", frame: 0, value: 10, interpolation: "linear" },
        { id: "x20", frame: 20, value: 50, interpolation: "linear" },
      ]),
      track("y", [
        { id: "y0", frame: 0, value: 20, interpolation: "linear" },
        { id: "y20", frame: 20, value: 60, interpolation: "linear" },
      ]),
    ],
    { sceneId, frame: 10 },
  );
  assert.deepEqual(values, [{ layerId, properties: { x: 30, y: 40 } }]);
  assert.equal(Object.isFrozen(values), true);
  assert.equal(Object.isFrozen(values[0].properties), true);
});

test("supports hold and eased interpolation modes", () => {
  const tracks = [
    track("x", [
      { id: "x0", frame: 0, value: 0, interpolation: "ease-in" },
      { id: "x10", frame: 10, value: 100, interpolation: "hold" },
      { id: "x20", frame: 20, value: 200, interpolation: "linear" },
    ]),
    track("y", [
      { id: "y0", frame: 0, value: 0, interpolation: "ease-out" },
      { id: "y10", frame: 10, value: 100, interpolation: "linear" },
    ]),
    track("rotation", [
      { id: "r0", frame: 0, value: 0, interpolation: "ease-in-out" },
      { id: "r10", frame: 10, value: 90, interpolation: "linear" },
    ]),
  ];
  const atHalf = evaluateAnimationTracks(tracks, { sceneId, frame: 5 })[0]
    .properties;
  assert.equal(atHalf.x, 25);
  assert.equal(atHalf.y, 75);
  assert.equal(atHalf.rotation, 45);
  assert.equal(
    evaluateAnimationTracks(tracks, { sceneId, frame: 15 })[0].properties.x,
    100,
  );
  assert.equal(
    evaluateAnimationTracks(tracks, { sceneId, frame: 20 })[0].properties.x,
    200,
  );
});

test("holds endpoint values and filters tracks by scene", () => {
  const tracks = [
    track("x", [
      { id: "a", frame: 10, value: 20, interpolation: "linear" },
      { id: "b", frame: 30, value: 40, interpolation: "linear" },
    ]),
    {
      ...track("y", [
        { id: "c", frame: 0, value: 80, interpolation: "linear" },
      ]),
      sceneId: "other",
    },
  ];
  assert.equal(
    evaluateAnimationTracks(tracks, { sceneId, frame: 0 })[0].properties.x,
    20,
  );
  assert.equal(
    evaluateAnimationTracks(tracks, { sceneId, frame: 59 })[0].properties.x,
    40,
  );
});

test("upserts keyframes in ascending order and preserves identity at the same frame", () => {
  let timeline = { animationTracks: [] };
  timeline = setAnimationKeyframe(timeline, {
    trackId: "track-x",
    keyframeId: "key-20",
    sceneId,
    layerId,
    property: "x",
    frame: 20,
    value: 30,
    interpolation: "ease-out",
  });
  timeline = setAnimationKeyframe(timeline, {
    trackId: "track-x",
    keyframeId: "key-10",
    sceneId,
    layerId,
    property: "x",
    frame: 10,
    value: 20,
    interpolation: "linear",
  });
  timeline = setAnimationKeyframe(timeline, {
    trackId: "ignored",
    keyframeId: "ignored",
    sceneId,
    layerId,
    property: "x",
    frame: 20,
    value: 40,
    interpolation: "hold",
  });
  assert.deepEqual(
    timeline.animationTracks[0].keyframes.map((key) => key.frame),
    [10, 20],
  );
  assert.equal(timeline.animationTracks[0].keyframes[1].id, "key-20");
  assert.equal(timeline.animationTracks[0].keyframes[1].value, 40);
});

test("updates and removes keyframes immutably, dropping empty tracks", () => {
  let timeline = {
    animationTracks: [
      track("x", [
        { id: "a", frame: 0, value: 10, interpolation: "linear" },
        { id: "b", frame: 20, value: 50, interpolation: "linear" },
      ]),
    ],
  };
  const original = timeline;
  timeline = updateAnimationKeyframe(timeline, "track-x", "b", {
    value: 70,
    interpolation: "ease-in",
  });
  assert.equal(timeline.animationTracks[0].keyframes[1].value, 70);
  assert.equal(original.animationTracks[0].keyframes[1].value, 50);
  timeline = removeAnimationKeyframe(timeline, "track-x", "a");
  timeline = removeAnimationKeyframe(timeline, "track-x", "b");
  assert.deepEqual(timeline.animationTracks, []);
});

test("validates native animation targets, property values and frame positions", () => {
  const project = fixture();
  project.timeline.animationTracks = [
    track("x", [
      { id: "a", frame: 0, value: 10, interpolation: "linear" },
      { id: "b", frame: 30, value: 50, interpolation: "ease-in-out" },
    ]),
  ];
  assert.equal(validateProject(project), project);
  const badTracks = [
    {
      ...track("x", [{ id: "a", frame: 0, value: 1, interpolation: "linear" }]),
      layerId: "missing",
    },
    track("opacity", [
      { id: "a", frame: 0, value: 2, interpolation: "linear" },
    ]),
    track("x", [
      { id: "b", frame: 20, value: 10, interpolation: "linear" },
      { id: "a", frame: 10, value: 20, interpolation: "linear" },
    ]),
    track("x", [{ id: "a", frame: 60, value: 1, interpolation: "linear" }]),
    track("z", [{ id: "a", frame: 0, value: 1, interpolation: "linear" }]),
  ];
  for (const badTrack of badTracks) {
    const invalid = {
      ...project,
      timeline: { ...project.timeline, animationTracks: [badTrack] },
    };
    assert.throws(() => validateProject(invalid));
  }
});
