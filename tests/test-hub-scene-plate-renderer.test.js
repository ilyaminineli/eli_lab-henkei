import test from "node:test";
import assert from "node:assert/strict";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";
import { createTestHubScenePlateRenderer } from "../js/scene/render/create-test-hub-scene-plate-renderer.js";
import { renderLayer } from "../js/scene/render/render-layer.js";

function createNode(tag, attributes = {}) {
  return {
    tag,
    attributes: { ...attributes },
    children: [],
    setAttribute(key, value) {
      this.attributes[key] = String(value);
    },
    append(child) {
      this.children.push(child);
    },
  };
}

function canvasFactory(stats) {
  return () => {
    stats.created += 1;
    return {
      width: 0,
      height: 0,
      getContext() {
        return {
          createImageData(width, height) {
            return { data: new Uint8ClampedArray(width * height * 4) };
          },
          putImageData() {},
        };
      },
      toDataURL() {
        return "data:image/png;base64," + this.width + "x" + this.height;
      },
    };
  };
}

function setupRenderer() {
  const stats = { created: 0, frames: [] };
  const renderer = createTestHubScenePlateRenderer({
    createCanvas: canvasFactory(stats),
    createSvgNode: createNode,
    renderFrame(context, descriptor, dimensions, options) {
      stats.frames.push({ descriptor, dimensions, options });
    },
  });
  return { renderer, stats };
}

test("scene plate becomes a transformed SVG image using explicit frame time", () => {
  const { renderer, stats } = setupRenderer();
  const layer = {
    ...createScenePlateLayer("winter-archive", {
      width: 1440,
      height: 1080,
      fps: 24,
      paletteId: "nonbinary",
      paletteOverrides: { accent: "#123456" },
      grainSeed: 19,
      parameters: { loopSeconds: 18 },
    }),
    x: 12,
    y: 34,
    rotation: 7,
    opacity: 0.75,
  };

  const node = renderer(layer, true, { frame: 24, fps: 24 });

  assert.equal(node.tag, "g");
  assert.equal(node.attributes["data-layer-id"], layer.id);
  assert.equal(node.attributes.opacity, 0.75);
  assert.equal(node.attributes.transform, "rotate(7 732 574)");
  assert.equal(node.children.length, 2);
  assert.equal(node.children[0].tag, "image");
  assert.equal(node.children[0].attributes.x, 12);
  assert.equal(node.children[0].attributes.y, 34);
  assert.equal(node.children[0].attributes.width, 1440);
  assert.equal(node.children[0].attributes.height, 1080);
  assert.equal(node.children[0].attributes.preserveAspectRatio, "none");
  assert.match(node.children[0].attributes.href, /^data:image\/png/);
  assert.equal(node.children[1].tag, "rect");
  assert.equal(stats.frames.length, 1);
  assert.equal(stats.frames[0].descriptor.id, "winter-archive");
  assert.deepEqual(stats.frames[0].dimensions, { width: 1440, height: 1080 });
  assert.equal(stats.frames[0].options.timeSeconds, 1);
  assert.equal(stats.frames[0].options.loopSeconds, 18);
  assert.equal(stats.frames[0].options.palette.accent, "#123456");
  assert.equal(stats.frames[0].options.palette.background, "#09080D");
  assert.equal(stats.frames[0].options.grainTexture.width, 320);
  assert.deepEqual(stats.frames[0].options.effects, layer.effects);
  assert.equal(stats.created, 2);
});

test("frame and grain caches avoid rerendering unchanged pixels across independent layers", () => {
  const { renderer, stats } = setupRenderer();
  const first = createScenePlateLayer("winter-archive", { grainSeed: 99 });
  const second = {
    ...createScenePlateLayer("winter-archive", { grainSeed: 99 }),
    x: 420,
    rotation: 15,
  };

  const a = renderer(first, false, { frame: 3, fps: 30 });
  const b = renderer(second, false, { frame: 3, fps: 30 });
  assert.notEqual(a, b);
  assert.equal(stats.frames.length, 1);
  assert.equal(stats.created, 2);

  renderer(second, false, { frame: 4, fps: 30 });
  assert.equal(stats.frames.length, 2);
  assert.equal(stats.created, 3);
});

test("scene plate respects its start frame and duration range", () => {
  const { renderer, stats } = setupRenderer();
  const layer = {
    ...createScenePlateLayer("winter-archive", {
      fps: 30,
      durationFrames: 12,
    }),
    timebase: { fps: 30, startFrame: 24 },
  };

  assert.equal(renderer(layer, false, { frame: 23, fps: 30 }), null);
  assert.equal(stats.frames.length, 0);
  renderer(layer, false, { frame: 24, fps: 30 });
  assert.equal(stats.frames.at(-1).options.timeSeconds, 0);
  renderer(layer, false, { frame: 35, fps: 30 });
  assert.equal(stats.frames.at(-1).options.timeSeconds, 11 / 30);
  assert.equal(renderer(layer, false, { frame: 36, fps: 30 }), null);
  assert.equal(stats.frames.length, 2);
});

test("frame renderer dispatch stays inside the existing shared renderLayer path", () => {
  const layer = createScenePlateLayer("winter-archive");
  const expected = { marker: "svg-scene-plate" };
  let received;
  const node = renderLayer(layer, true, [], {
    frame: 7,
    fps: 30,
    renderScenePlate(...args) {
      received = args;
      return expected;
    },
  });
  assert.equal(node, expected);
  assert.equal(received[0], layer);
  assert.equal(received[1], true);
  assert.equal(received[2].frame, 7);
});

test("adapter rejects unsupported renderers, malformed timing and palette IDs", () => {
  const { renderer } = setupRenderer();
  const base = createScenePlateLayer("winter-archive");
  assert.throws(
    () => renderer({ ...base, rendererVersion: 2 }, false, { frame: 0 }),
    /Unsupported scene-plate/,
  );
  assert.throws(
    () => renderer(base, false, { frame: -1 }),
    /non-negative integer/,
  );
  assert.throws(
    () => renderer({ ...base, paletteId: "missing" }, false, { frame: 0 }),
    /Unknown Test Hub palette/,
  );
  assert.throws(
    () => renderer({ ...base, sourceKind: "wrong" }, false, { frame: 0 }),
    /source identity/,
  );
});

test("scene-plate frame cache identity includes effect stack state", () => {
  const { renderer, stats } = setupRenderer();
  const base = createScenePlateLayer("winter-archive");
  const changed = {
    ...base,
    effects: base.effects.map((effect, index) =>
      index === 0 ? { ...effect, enabled: false } : effect,
    ),
  };
  renderer(base, false, { frame: 3, fps: 30 });
  renderer(changed, false, { frame: 3, fps: 30 });
  assert.equal(stats.frames.length, 2);
  assert.notDeepEqual(
    stats.frames[0].options.effects,
    stats.frames[1].options.effects,
  );
});


test("linked smart object settings drive the scene plate renderer and keep project-local overrides", () => {
  const { createProject } = await import("../js/core/project/create-project.js");
  const { createScene } = await import("../js/scene/model/create-scene.js");
  const { createTestHubSceneSmartObject } = await import("../js/scene/model/create-test-hub-smart-object.js");
  const project = createProject();
  const source = createTestHubSceneSmartObject("winter-archive");
  source.defaults.parameters.loopSeconds = 18;
  source.defaults.paletteOverrides.accent = "#123456";
  source.defaults.passes.architecture.visible = false;
  project.smartObjects.push(source);
  const layer = {
    ...createScenePlateLayer("winter-archive"),
    smartObjectId: source.id,
    instanceOverrides: { paletteOverrides: { accent: "#abcdef" } },
  };
  const stats = { frames: [] };
  const renderer = createTestHubScenePlateRenderer({
    createCanvas: canvasFactory(stats),
    createSvgNode: createNode,
    renderFrame(context, descriptor, dimensions, options) {
      stats.frames.push({ descriptor, dimensions, options });
    },
  });
  renderer(layer, false, { frame: 12, fps: 30, project });
  assert.equal(stats.frames[0].options.loopSeconds, 18);
  assert.equal(stats.frames[0].options.palette.accent, "#abcdef");
  assert.equal(stats.frames[0].options.scenePasses.architecture.visible, false);
});
