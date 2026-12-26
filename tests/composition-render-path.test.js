import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { addLayer } from "../js/scene/model/add-layer.js";
import { createCompositionLayer } from "../js/scene/model/create-composition-layer.js";
import { renderProjectFrame } from "../js/scene/render/render-project-frame.js";
import { createSvgFrameExporter } from "../js/output/create-svg-frame-exporter.js";

function surface() {
  return {
    attributes: {},
    children: [],
    replaceChildren() {
      this.children = [];
    },
    setAttribute(key, value) {
      this.attributes[key] = value;
    },
    append(node) {
      this.children.push(node);
    },
  };
}
function projectWithComposition() {
  const project = createProject({
    settings: { width: 1280, height: 720, fps: 30 },
  });
  project.timeline.durationFrames = 300;
  const scene = createScene({ width: 1280, height: 720 });
  const layer = createCompositionLayer("text", { width: 1280, height: 720 });
  project.scenes.push(addLayer(scene, layer));
  return { project, layer };
}

test("SCENE canonical frame path dispatches native composition layers with the evaluated frame context", () => {
  const { project, layer } = projectWithComposition();
  const svg = surface();
  const calls = [];
  const renderComposition = (...args) => {
    calls.push(args);
    return { setAttribute() {}, append() {}, dataset: {} };
  };
  const result = renderProjectFrame({
    svg,
    project,
    frame: 42,
    renderOptions: { includeEditorGuides: false, renderComposition },
  });
  assert.equal(result.frameContext.frame, 42);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0].id, layer.id);
  assert.equal(calls[0][2].frameContext.frame, 42);
  assert.equal(svg.children.length, 1);
});

test("OUTPUT SVG export uses the same injected composition renderer as SCENE preview", () => {
  const { project, layer } = projectWithComposition();
  const calls = [];
  const exporter = createSvgFrameExporter({
    createSvg: surface,
    serializeSvg: () => "<svg/>",
    download: () => {},
    renderComposition: (...args) => {
      calls.push(args);
      return { setAttribute() {}, append() {}, dataset: {} };
    },
  });
  const result = exporter({ project, frame: 17 });
  assert.equal(result.frameContext.frame, 17);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0].id, layer.id);
  assert.equal(calls[0][2].frameContext.frame, 17);
});
