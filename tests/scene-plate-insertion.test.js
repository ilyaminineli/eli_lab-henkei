import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { handleAddScenePlate } from "../js/scene/ui/handle-add-scene-plate.js";

function projectWithScene() {
  const project = createProject({
    settings: { width: 1440, height: 1080, fps: 24 },
  });
  project.scenes.push(createScene({ width: 1440, height: 1080 }));
  return project;
}

test("SCENES insertion adds a full-document scene plate to the shared active scene", () => {
  const project = projectWithScene();
  let committed;
  let selected;
  const layer = handleAddScenePlate({
    sceneId: "winter-archive",
    project,
    setProject(next) {
      committed = next;
    },
    onSelect(id) {
      selected = id;
    },
  });

  assert.equal(committed.scenes[0].layers.length, 1);
  assert.equal(committed.scenes[0].layers[0].id, layer.id);
  assert.equal(layer.type, "scene-plate");
  assert.equal(layer.width, 1440);
  assert.equal(layer.height, 1080);
  assert.equal(layer.timebase.fps, 24);
  assert.equal(layer.x, 0);
  assert.equal(layer.y, 0);
  assert.equal(selected, layer.id);
  assert.equal(project.scenes[0].layers.length, 0);
});

test("repeated insertion creates independent editable layer instances", () => {
  const project = projectWithScene();
  let current = project;
  const insert = () =>
    handleAddScenePlate({
      sceneId: "winter-archive",
      project: current,
      setProject(next) {
        current = next;
      },
    });

  const first = insert();
  const second = insert();
  assert.notEqual(first.id, second.id);
  assert.equal(current.scenes[0].layers.length, 2);
  assert.notEqual(current.scenes[0].layers[0], current.scenes[0].layers[1]);
  current.scenes[0].layers[0].x = 180;
  assert.equal(current.scenes[0].layers[1].x, 0);
});

test("SCENES insertion requires an active project scene", () => {
  const project = createProject();
  assert.throws(
    () =>
      handleAddScenePlate({
        sceneId: "winter-archive",
        project,
        setProject() {},
      }),
    /no active scene/,
  );
});
