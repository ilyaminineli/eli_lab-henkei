import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createLayer } from "../js/scene/model/create-layer.js";
import {
  createBrowserSvgRasterizer,
  createPngFrameExporter,
} from "../js/output/create-png-frame-exporter.js";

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
  const previousDocument = globalThis.document;
  globalThis.document = fakeDocument();
  let serialized;
  let rasterRequest;
  let delivered;
  const exporter = createPngFrameExporter({
    createSvg: () => globalThis.document.createElementNS("", "svg"),
    serializeSvg(svg) {
      serialized = svg;
      return JSON.stringify({
        attributes: svg.attributes,
        children: svg.children.map((child) => child.tag),
      });
    },
    async rasterizeSvg(content, options) {
      rasterRequest = { content, options };
      return {
        blob: new Blob(["PNG DATA"], { type: "image/png" }),
        width: Math.round(options.width * options.scale),
        height: Math.round(options.height * options.scale),
        scale: options.scale,
      };
    },
    download(blob, filename, type) {
      delivered = { blob, filename, type };
    },
  });
  return {
    project,
    exporter,
    getSerialized: () => serialized,
    getRasterRequest: () => rasterRequest,
    getDelivered: () => delivered,
    restore() {
      if (previousDocument === undefined) delete globalThis.document;
      else globalThis.document = previousDocument;
    },
  };
}

test("PNG still export uses the canonical frame renderer and preserves transparency", async () => {
  const state = setup();
  try {
    const result = await state.exporter({
      project: state.project,
      sceneId: state.project.scenes[0].id,
      frame: 36,
    });
    const svg = state.getSerialized();
    assert.equal(svg.attributes.viewBox, "0 0 1440 1080");
    assert.equal(svg.attributes.width, "1440");
    assert.equal(svg.attributes.height, "1080");
    assert.equal(svg.attributes.xmlns, "http://www.w3.org/2000/svg");
    assert.equal(state.getRasterRequest().options.background, null);
    assert.equal(result.frameContext.frame, 36);
    assert.equal(result.frameContext.timeSeconds, 1.5);
    assert.equal(result.width, 1440);
    assert.equal(result.height, 1080);
    assert.equal(result.filename, "Test-Project-Main-Scene-f000036.png");
    assert.equal(state.getDelivered().filename, result.filename);
    assert.equal(state.getDelivered().type, "image/png");
    assert.equal(state.getDelivered().blob.type, "image/png");
  } finally {
    state.restore();
  }
});

test("PNG export forwards the requested color space to the raster backend", async () => {
  const state = setup();
  try {
    await state.exporter({
      project: state.project,
      frame: 2,
      colorSpace: "display-p3",
      deliver: false,
    });
    assert.equal(state.getRasterRequest().options.colorSpace, "display-p3");
  } finally {
    state.restore();
  }
});

test("PNG export supports higher scale without changing project frame evaluation", async () => {
  const state = setup();
  try {
    const result = await state.exporter({
      project: state.project,
      frame: 2,
      scale: 2,
      background: "#ffffff",
    });
    assert.equal(result.width, 2880);
    assert.equal(result.height, 2160);
    assert.equal(result.scale, 2);
    assert.equal(result.filename, "Test-Project-Main-Scene-f000002-2x.png");
    assert.equal(state.getRasterRequest().options.background, "#ffffff");
  } finally {
    state.restore();
  }
});

test("PNG still export rejects frames outside project duration", async () => {
  const state = setup();
  try {
    await assert.rejects(
      state.exporter({ project: state.project, frame: 120 }),
      /inside the project duration/,
    );
  } finally {
    state.restore();
  }
});

test("PNG exporter rejects missing browser adapters", () => {
  assert.throws(() => createPngFrameExporter({}), /adapters/);
});

test("browser SVG rasterizer draws at selected scale and revokes temporary URLs", async () => {
  const revoked = [];
  let canvas;
  const rasterize = createBrowserSvgRasterizer({
    createObjectURL: () => "blob:scene-svg",
    revokeObjectURL: (url) => revoked.push(url),
    createImage: () => {
      const image = {};
      Object.defineProperty(image, "src", {
        set() {
          queueMicrotask(() => image.onload?.());
        },
      });
      return image;
    },
    createCanvas: () => {
      canvas = {
        width: 0,
        height: 0,
        drawn: null,
        getContext(_type, options) {
          canvas.contextOptions = options;
          return {
            fillRect() {},
            save() {},
            restore() {},
            drawImage(image, x, y, width, height) {
              canvas.drawn = { image, x, y, width, height };
            },
            set fillStyle(_value) {},
          };
        },
        toBlob(callback, type) {
          callback(new Blob(["raster"], { type }));
        },
      };
      return canvas;
    },
  });
  const result = await rasterize("<svg/>", {
    width: 640,
    height: 360,
    scale: 2,
    background: "#ffffff",
    colorSpace: "display-p3",
  });
  assert.equal(canvas.width, 1280);
  assert.equal(canvas.height, 720);
  assert.deepEqual(canvas.contextOptions, {
    alpha: true,
    colorSpace: "display-p3",
  });
  assert.deepEqual(
    {
      x: canvas.drawn.x,
      y: canvas.drawn.y,
      width: canvas.drawn.width,
      height: canvas.drawn.height,
    },
    { x: 0, y: 0, width: 1280, height: 720 },
  );
  assert.equal(result.width, 1280);
  assert.equal(result.height, 720);
  assert.equal(result.blob.type, "image/png");
  assert.deepEqual(revoked, ["blob:scene-svg"]);
});

test("browser SVG rasterizer enforces safe dimensions and scale", async () => {
  const rasterize = createBrowserSvgRasterizer({
    createObjectURL: () => "blob:scene-svg",
    revokeObjectURL() {},
    createImage: () => ({}),
    createCanvas: () => ({}),
  });
  await assert.rejects(
    rasterize("<svg/>", { width: 1920, height: 1080, scale: 9 }),
    /scale from 0.25 to 4/,
  );
  await assert.rejects(
    rasterize("<svg/>", { width: 16000, height: 16000, scale: 2 }),
    /safe raster limit/,
  );
});

test("PNG frame exporter can return a blob without triggering a download", async () => {
  const state = setup();
  try {
    const result = await state.exporter({
      project: state.project,
      frame: 7,
      deliver: false,
    });
    assert.equal(result.blob.type, "image/png");
    assert.equal(state.getDelivered(), undefined);
  } finally {
    state.restore();
  }
});
