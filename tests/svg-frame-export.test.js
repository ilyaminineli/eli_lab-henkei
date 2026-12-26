import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createLayer } from "../js/scene/model/create-layer.js";
import { createSvgFrameExporter } from "../js/output/create-svg-frame-exporter.js";

function fakeDocument() {
  return {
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
}

function setup() {
  const project = createProject({
    name: "Test Project",
    settings: { fps: 24 },
  });
  project.timeline.durationFrames = 120;
  const scene = createScene({ width: 1440, height: 1080, name: "Main Scene" });
  scene.layers.push(createLayer("rect"));
  project.scenes = [scene];
  let serialized;
  let delivered;
  const previousDocument = globalThis.document;
  globalThis.document = fakeDocument();
  const exporter = createSvgFrameExporter({
    createSvg: () => globalThis.document.createElementNS("", "svg"),
    serializeSvg(svg) {
      serialized = svg;
      return JSON.stringify({
        attributes: svg.attributes,
        children: svg.children.map((child) => child.tag),
      });
    },
    download(content, filename, type) {
      delivered = { content, filename, type };
    },
  });
  return {
    project,
    exporter,
    getSerialized: () => serialized,
    getDelivered: () => delivered,
    restore() {
      if (previousDocument === undefined) delete globalThis.document;
      else globalThis.document = previousDocument;
    },
  };
}

test("SVG still export uses canonical frame renderer and excludes editor-only guides", () => {
  const state = setup();
  try {
    const result = state.exporter({
      project: state.project,
      sceneId: state.project.scenes[0].id,
      frame: 36,
    });
    const svg = state.getSerialized();
    assert.equal(svg.attributes.viewBox, "0 0 1440 1080");
    assert.equal(svg.attributes.width, "1440");
    assert.equal(svg.attributes.height, "1080");
    assert.equal(svg.attributes.xmlns, "http://www.w3.org/2000/svg");
    assert.deepEqual(
      svg.children.map((child) => child.tag),
      ["rect"],
    );
    assert.equal(result.frameContext.frame, 36);
    assert.equal(result.frameContext.timeSeconds, 1.5);
    assert.equal(result.filename, "Test-Project-Main-Scene-f000036.svg");
    assert.deepEqual(state.getDelivered(), {
      content: JSON.stringify({
        attributes: svg.attributes,
        children: ["rect"],
      }),
      filename: "Test-Project-Main-Scene-f000036.svg",
      type: "image/svg+xml;charset=utf-8",
    });
  } finally {
    state.restore();
  }
});

test("SVG still export rejects frames outside the shared project duration", () => {
  const state = setup();
  try {
    assert.throws(
      () => state.exporter({ project: state.project, frame: 120 }),
      /inside the project duration/,
    );
  } finally {
    state.restore();
  }
});

test("SVG still export rejects invalid renderer dependencies", () => {
  assert.throws(() => createSvgFrameExporter({}), /adapters are required/);
});
