import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { evaluateProjectFrame } from "../js/core/timeline/evaluate-project-frame.js";
import { renderProjectFrame } from "../js/scene/render/render-project-frame.js";

function projectFixture() {
  const project = createProject({
    settings: { width: 1280, height: 720, fps: 24 },
  });
  project.timeline.durationFrames = 240;
  project.timeline.currentFrame = 48;
  project.scenes = [createScene({ width: 1280, height: 720, name: "Main" })];
  return project;
}

test("evaluates one immutable frame from project timebase and scene dimensions", () => {
  const project = projectFixture();
  const frame = evaluateProjectFrame(project);
  assert.deepEqual(frame, {
    projectId: project.id,
    sceneId: project.scenes[0].id,
    frame: 48,
    fps: 24,
    timeSeconds: 2,
    durationFrames: 240,
    durationSeconds: 10,
    width: 1280,
    height: 720,
    aspectRatio: 1280 / 720,
    animatedLayers: [],
  });
  assert.equal(Object.isFrozen(frame), true);
  assert.equal(project.timeline.currentFrame, 48);
});

test("explicit frame and scene override workspace defaults", () => {
  const project = projectFixture();
  const second = createScene({ width: 1080, height: 1920, name: "Portrait" });
  project.scenes.push(second);
  const frame = evaluateProjectFrame(project, {
    frame: 120,
    sceneId: second.id,
  });
  assert.equal(frame.frame, 120);
  assert.equal(frame.timeSeconds, 5);
  assert.equal(frame.sceneId, second.id);
  assert.equal(frame.width, 1080);
  assert.equal(frame.height, 1920);
});

test("rejects invalid frames, duration, timebase and scene references", () => {
  const project = projectFixture();
  assert.throws(
    () => evaluateProjectFrame(project, { frame: -1 }),
    /inside the project duration/,
  );
  assert.throws(
    () => evaluateProjectFrame(project, { frame: 240 }),
    /inside the project duration/,
  );
  assert.throws(
    () => evaluateProjectFrame(project, { frame: 1.5 }),
    /integer inside/,
  );
  assert.throws(
    () => evaluateProjectFrame({ ...project, settings: { fps: 0 } }),
    /FPS/,
  );
  assert.throws(
    () => evaluateProjectFrame({ ...project, timeline: { durationFrames: 0 } }),
    /durationFrames/,
  );
  assert.throws(
    () => evaluateProjectFrame(project, { sceneId: "missing" }),
    /scene was not found/,
  );
});

test("canonical project-frame renderer passes the same explicit context to scene layers", () => {
  const project = projectFixture();
  const layer = {
    id: "probe",
    type: "scene-plate",
    visible: true,
  };
  project.scenes[0].layers.push(layer);
  const previousDocument = globalThis.document;
  globalThis.document = {
    createElementNS(_namespace, tag) {
      return {
        tag,
        attributes: {},
        children: [],
        dataset: {},
        setAttribute(key, value) {
          this.attributes[key] = String(value);
        },
        append(child) {
          this.children.push(child);
        },
        replaceChildren(...children) {
          this.children = children;
        },
      };
    },
  };
  const svg = {
    children: [],
    attributes: {},
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute(key, value) {
      this.attributes[key] = String(value);
    },
    append(child) {
      this.children.push(child);
    },
  };
  let received;
  let receivedRenderContext;
  try {
    const result = renderProjectFrame({
      svg,
      project,
      frame: 72,
      renderOptions: {
        renderScenePlate(_layer, _selected, options) {
          received = options.frameContext;
          receivedRenderContext = options.renderContext;
          return { rendered: true };
        },
      },
    });
    assert.equal(result.frameContext.frame, 72);
    assert.equal(result.frameContext.timeSeconds, 3);
    assert.equal(received, result.frameContext);
    assert.equal(receivedRenderContext.frame, 72);
    assert.equal(receivedRenderContext.timeSeconds, 3);
    assert.equal(receivedRenderContext.backend, "svg");
    assert.equal(receivedRenderContext.seed, 0);
    assert.equal(svg.attributes.viewBox, "0 0 1280 720");
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("canonical renderer applies evaluated keyframes without mutating source layers", () => {
  const project = projectFixture();
  project.scenes[0].layers.push({
    id: "animated-rect",
    type: "rect",
    x: 10,
    y: 20,
    width: 100,
    height: 80,
    fill: "#fff",
    opacity: 1,
    rotation: 0,
  });
  project.timeline.animationTracks = [
    {
      id: "track-x",
      version: 1,
      sceneId: project.scenes[0].id,
      layerId: "animated-rect",
      property: "x",
      keyframes: [
        { id: "key-a", frame: 0, value: 10, interpolation: "linear" },
        { id: "key-b", frame: 20, value: 50, interpolation: "linear" },
      ],
    },
  ];
  const previousDocument = globalThis.document;
  globalThis.document = {
    createElementNS(_namespace, tag) {
      return {
        tag,
        attributes: {},
        children: [],
        dataset: {},
        setAttribute(key, value) {
          this.attributes[key] = String(value);
        },
        append(child) {
          this.children.push(child);
        },
        replaceChildren(...children) {
          this.children = children;
        },
      };
    },
  };
  const svg = {
    children: [],
    attributes: {},
    replaceChildren(...children) {
      this.children = children;
    },
    setAttribute(key, value) {
      this.attributes[key] = String(value);
    },
    append(child) {
      this.children.push(child);
    },
  };
  try {
    const result = renderProjectFrame({ svg, project, frame: 10 });
    assert.equal(result.frameContext.animatedLayers[0].properties.x, 30);
    assert.equal(result.evaluatedScene.layers[0].x, 30);
    assert.equal(result.scene.layers[0].x, 10);
    assert.equal(svg.children[0].attributes.x, "30");
    assert.equal(project.scenes[0].layers[0].x, 10);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
