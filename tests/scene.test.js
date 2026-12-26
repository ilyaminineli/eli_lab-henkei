import test from "node:test";
import assert from "node:assert/strict";
import { createScene } from "../js/scene/model/create-scene.js";
import { createLayer } from "../js/scene/model/create-layer.js";
import { addLayer } from "../js/scene/model/add-layer.js";
import { updateLayer } from "../js/scene/model/update-layer.js";
import { removeLayer } from "../js/scene/model/remove-layer.js";
import { reorderLayer } from "../js/scene/model/reorder-layer.js";

test("creates a scene with an independent layer collection", () => {
  const scene = createScene({ width: 1280, height: 720 });
  assert.equal(scene.width, 1280);
  assert.equal(scene.height, 720);
  assert.deepEqual(scene.layers, []);
});

test("creates and adds supported SVG primitive layers", () => {
  const scene = createScene();
  const rectangle = createLayer("rect");
  const next = addLayer(scene, rectangle);
  assert.equal(next.layers.length, 1);
  assert.equal(next.layers[0].type, "rect");
  assert.equal(scene.layers.length, 0);
  assert.throws(() => createLayer("video"), /unsupported layer type/i);
});

test("updates and removes a layer without mutating the source scene", () => {
  const scene = addLayer(createScene(), createLayer("ellipse"));
  const id = scene.layers[0].id;
  const updated = updateLayer(scene, id, { x: 140, name: "Circle" });
  assert.equal(updated.layers[0].x, 140);
  assert.equal(scene.layers[0].x, 80);
  assert.equal(removeLayer(updated, id).layers.length, 0);
  assert.throws(() => updateLayer(scene, "missing", { x: 2 }), /not found/i);
});

test("reorders layers immutably and clamps at stack boundaries", () => {
  const first = createLayer("rect"),
    second = createLayer("ellipse");
  const scene = addLayer(addLayer(createScene(), first), second);
  const raised = reorderLayer(scene, first.id, 1);
  assert.deepEqual(
    raised.layers.map((layer) => layer.id),
    [second.id, first.id],
  );
  assert.deepEqual(
    reorderLayer(raised, first.id, 1).layers.map((layer) => layer.id),
    [second.id, first.id],
  );
  assert.deepEqual(
    scene.layers.map((layer) => layer.id),
    [first.id, second.id],
  );
});
