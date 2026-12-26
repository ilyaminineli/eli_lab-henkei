import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { handleAddCompositionLayer } from "../js/scene/ui/handle-add-composition-layer.js";
import { handleCompositionChange } from "../js/scene/ui/handle-composition-change.js";

function emptyProject() {
  const project = createProject({ settings: { width: 1080, height: 1920, fps: 30 } });
  project.scenes.push(createScene({ width: 1080, height: 1920 }));
  return project;
}

test("SCENE composition insertion uses active document dimensions and the shared project setter", () => {
  const project = emptyProject();
  let current = project;
  let selected = null;
  const layer = handleAddCompositionLayer({
    compositionType: "text",
    project: current,
    setProject: (next) => { current = next; },
    onSelect: (id) => { selected = id; },
  });
  assert.equal(selected, layer.id);
  assert.equal(current.scenes[0].layers[0].id, layer.id);
  assert.equal(layer.width, 1080);
  assert.equal(layer.height, 1920);
  assert.equal(layer.timebase.fps, 30);
});

test("composition inspector updates nested track data immutably and updates duration frames", () => {
  const project = emptyProject();
  let current = project;
  const layer = handleAddCompositionLayer({
    compositionType: "text", project: current,
    setProject: (next) => { current = next; }, onSelect: () => {},
  });
  const updated = handleCompositionChange({
    project: current, setProject: (next) => { current = next; },
    layerId: layer.id, key: "parameters.tracks.primary.text",
    value: "神様、既読まだ？",
  });
  assert.equal(updated.parameters.tracks.primary.text, "神様、既読まだ？");
  assert.equal(layer.parameters.tracks.primary.text, "Happy New Year, my friends.");
  handleCompositionChange({
    project: current, setProject: (next) => { current = next; },
    layerId: layer.id, key: "parameters.durationSeconds", value: 12,
  });
  assert.equal(current.scenes[0].layers[0].durationFrames, 360);
});

test("composition inspector rejects invalid paths and duration without mutating project", () => {
  const project = emptyProject();
  let current = project;
  const layer = handleAddCompositionLayer({
    compositionType: "logo", project,
    setProject: (next) => { current = next; }, onSelect: () => {},
  });
  const before = current;
  assert.throws(() => handleCompositionChange({
    project: current, setProject: (next) => { current = next; },
    layerId: layer.id, key: "parameters.__proto__.polluted", value: true,
  }), /property path/);
  assert.throws(() => handleCompositionChange({
    project: current, setProject: (next) => { current = next; },
    layerId: layer.id, key: "parameters.durationSeconds", value: 1,
  }), /duration/);
  assert.equal(current, before);
});
