import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCompositionLayer } from "../js/scene/model/create-composition-layer.js";
import { createTestHubCompositionRenderer } from "../js/scene/render/create-test-hub-composition-renderer.js";

function svgNode(tag, attributes = {}) {
  return {
    tag,
    attributes,
    children: [],
    dataset: {},
    setAttribute(key, value) {
      this.attributes[key] = value;
    },
    append(node) {
      this.children.push(node);
    },
  };
}

function setup(renderers = {}) {
  const calls = [];
  const canvases = [];
  const createCanvas = () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({
        id: "2d-context",
        save() {},
        scale() {},
        fill() {},
        restore() {},
      }),
      toDataURL: () => "data:image/png;base64,rendered",
    };
    canvases.push(canvas);
    return canvas;
  };
  const renderer = createTestHubCompositionRenderer({
    createCanvas,
    createSvgNode: svgNode,
    createPath: (data) => ({ data }),
    renderers: Object.fromEntries(
      ["logo", "title", "text", "countdown"].map((type) => [
        type,
        (...args) => calls.push({ type, args }),
      ]),
    ),
    resolveArtwork: (assetId) => ({
      id: "decoded:" + assetId,
      width: 600,
      height: 240,
    }),
  });
  return { renderer, calls, canvases };
}

test("native composition adapter dispatches each composition type into the shared SVG layer path", () => {
  const { renderer, calls, canvases } = setup();
  for (const type of ["logo", "title", "text", "countdown"]) {
    const layer = createCompositionLayer(type, { width: 1280, height: 720 });
    const node = renderer(
      layer,
      true,
      { frameContext: { frame: 0, fps: 30 } },
      [],
    );
    assert.equal(node.tag, "g");
    assert.equal(node.attributes["data-layer-id"], layer.id);
    assert.equal(node.children.length, 2);
    assert.equal(node.children[0].tag, "image");
  }
  assert.deepEqual(
    calls.map((call) => call.type),
    ["logo", "title", "text", "countdown"],
  );
  assert.equal(canvases.length, 6);
  assert.equal(calls[0].args[1].length, 6);
  assert.equal(calls[0].args[3].transparentBackground, true);
  assert.equal(calls[3].args[2].timeSeconds, 0);
});

test("composition adapter evaluates explicit local frame time and respects start/duration", () => {
  const { renderer, calls } = setup();
  const layer = createCompositionLayer("text", {
    width: 1000,
    height: 1000,
    fps: 25,
    durationFrames: 10,
    parameters: {
      durationSeconds: 4,
      tracks: { primary: { text: "Frame time" } },
    },
  });
  layer.timebase.startFrame = 20;
  assert.equal(
    renderer(layer, false, { frameContext: { frame: 19, fps: 25 } }),
    null,
  );
  assert.equal(
    renderer(layer, false, { frameContext: { frame: 30, fps: 25 } }),
    null,
  );
  renderer(layer, false, { frameContext: { frame: 25, fps: 25 } });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].args[2].timeSeconds, 0.2);
  assert.equal(calls[0].args[2].tracks.primary.text, "Frame time");
});

test("composition adapter caches identical frames and invalidates when authored parameters change", () => {
  const { renderer, calls, canvases } = setup();
  const layer = createCompositionLayer("logo", { width: 800, height: 600 });
  renderer(layer, false, { frame: 0, fps: 30 });
  renderer(layer, false, { frame: 0, fps: 30 });
  assert.equal(calls.length, 1);
  assert.equal(canvases.length, 1);
  const changed = { ...layer, parameters: { ...layer.parameters, power: 1.4 } };
  renderer(changed, false, { frame: 0, fps: 30 });
  assert.equal(calls.length, 2);
  assert.equal(canvases.length, 2);
});

test("title artwork is resolved to a decoded runtime resource and never serialized", () => {
  const { renderer, calls } = setup();
  const layer = createCompositionLayer("title", {
    parameters: { artworkAssetId: "asset-logo", titleText: "Archive" },
  });
  renderer(layer, false, { frame: 0, fps: 30 }, [
    { id: "asset-logo", kind: "vector" },
  ]);
  assert.equal(calls[0].args[2].artwork.id, "decoded:asset-logo");
  assert.equal(layer.parameters.artwork, undefined);
});

test("native frame renderers and adapters remain free of wall-clock, random, DOM and recorder dependencies", () => {
  const paths = [
    "../js/render/composition/test-hub-logo-frame.js",
    "../js/render/composition/test-hub-title-frame.js",
    "../js/render/composition/test-hub-text-frame.js",
    "../js/render/composition/test-hub-countdown-frame.js",
    "../js/scene/render/test-hub-scene-frame.js",
    "../js/scene/render/create-test-hub-scene-plate-renderer.js",
    "../js/scene/render/create-test-hub-composition-renderer.js",
    "../js/render/effects/render-effect-stack.js",
  ];
  const forbidden =
    /Date\.now|Math\.random|performance\.now|requestAnimationFrame|cancelAnimationFrame|localStorage|document\.|window\.|MediaRecorder|setTimeout|setInterval/;
  for (const path of paths) {
    const source = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, forbidden, path);
  }
});
