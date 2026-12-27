import test from "node:test";
import assert from "node:assert/strict";
import {
  createPathsCrossingStationProject,
} from "../js/scene/samples/create-paths-crossing-station.js";
import {
  groupLayers,
  moveLayerRelative,
  removeLayerNode,
  reparentLayer,
  reorderLayerNode,
  resolveLayerNode,
  ungroupLayer,
  updateLayerNode,
} from "../js/scene/model/layer-tree.js";

const sceneOf = (project) => project.scenes[0];
const matrixNear = (actual, expected, epsilon = 1e-7) => {
  assert.equal(actual.length, 6);
  assert.equal(expected.length, 6);
  actual.forEach((value, index) =>
    assert.ok(
      Math.abs(value - expected[index]) <= epsilon,
      `matrix[${index}] ${value} ≉ ${expected[index]}`,
    ),
  );
};

test("resolves deep station objects with ancestor and inherited edit state", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  const context = resolveLayerNode(scene, "waiting-person");
  assert.ok(context);
  assert.equal(context.layer.id, "waiting-person");
  assert.deepEqual(context.ancestors.map((layer) => layer.id), [
    "master-paths-crossing-station",
    "group-waiting-figure",
  ]);
  assert.equal(context.parent.id, "group-waiting-figure");
  assert.equal(context.effectiveVisible, true);
  assert.equal(context.effectiveLocked, false);
  assert.equal(context.editable, true);

  const locked = {
    ...scene,
    layers: scene.layers.map((master) => ({
      ...master,
      locked: true,
    })),
  };
  const lockedContext = resolveLayerNode(locked, "waiting-person");
  assert.equal(lockedContext.editable, false);
  assert.equal(lockedContext.effectiveLocked, true);
});

test("recursively updates, removes and reorders nested layer nodes", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  const updated = updateLayerNode(scene, "waiting-person", { opacity: 0.5 });
  assert.equal(resolveLayerNode(updated, "waiting-person").layer.opacity, 0.5);
  assert.equal(resolveLayerNode(scene, "waiting-person").layer.opacity, 1);

  const reordered = reorderLayerNode(scene, "rails", 1);
  const railway = resolveLayerNode(reordered, "group-railway").layer;
  assert.equal(railway.children[2].id, "rails");

  const removed = removeLayerNode(scene, "station-sign");
  assert.equal(resolveLayerNode(removed, "station-sign"), null);
  assert.ok(resolveLayerNode(scene, "station-sign"));
});

test("groups sibling objects without changing their document transforms", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  const before = ["distant-houses", "station-building"].map((id) =>
    resolveLayerNode(scene, id).documentTransform,
  );
  const grouped = groupLayers(
    scene,
    ["distant-houses", "station-building"],
    { name: "STATION ARCHITECTURE" },
  );
  assert.equal(grouped.group.type, "group");
  assert.equal(grouped.group.children.length, 2);
  for (const [index, id] of ["distant-houses", "station-building"].entries()) {
    const after = resolveLayerNode(grouped.scene, id).documentTransform;
    matrixNear(after, before[index]);
  }
  assert.equal(
    resolveLayerNode(grouped.scene, "group-station").layer.children.length,
    3,
  );
});

test("ungroups a nested group without changing child document transforms", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  const grouped = groupLayers(
    scene,
    ["distant-houses", "station-building"],
    { name: "TEMP GROUP" },
  );
  const groupId = grouped.group.id;
  const before = grouped.group.children.map((child) =>
    resolveLayerNode(grouped.scene, child.id).documentTransform,
  );
  const ungrouped = ungroupLayer(grouped.scene, groupId);
  for (const [index, child] of ungrouped.children.entries()) {
    matrixNear(
      resolveLayerNode(ungrouped.scene, child.id).documentTransform,
      before[index],
    );
  }
  assert.equal(resolveLayerNode(ungrouped.scene, groupId), null);
});

test("reparents station sign into another group while preserving document position", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  const before = resolveLayerNode(scene, "station-sign").documentTransform;
  const moved = reparentLayer(scene, "station-sign", "group-station");
  const after = resolveLayerNode(moved, "station-sign");
  matrixNear(after.documentTransform, before);
  assert.equal(after.parent.id, "group-station");
  assert.equal(after.layer.id, "station-sign");
});

test("moves objects before or after siblings while preserving transforms", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  const before = resolveLayerNode(scene, "rails").documentTransform;
  const moved = moveLayerRelative(scene, "rails", "track-bed", "before");
  const context = resolveLayerNode(moved, "rails");
  assert.ok(context.index < resolveLayerNode(moved, "track-bed").index);
  matrixNear(context.documentTransform, before);
});

test("reparents a nested group to root without changing its world transform", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  const before = resolveLayerNode(scene, "group-waiting-figure").documentTransform;
  const moved = reparentLayer(
    scene,
    "group-waiting-figure",
    null,
  );
  const after = resolveLayerNode(moved, "group-waiting-figure");
  assert.equal(after.parent, null);
  matrixNear(after.documentTransform, before);
});

test("rejects invalid grouping, hidden/locked ancestry and group cycles", () => {
  const scene = sceneOf(createPathsCrossingStationProject());
  assert.throws(
    () => groupLayers(scene, ["waiting-person"]),
    /at least two sibling/,
  );

  const locked = {
    ...scene,
    layers: scene.layers.map((master) => ({
      ...master,
      children: master.children.map((child) =>
        child.id === "group-station" ? { ...child, locked: true } : child,
      ),
    })),
  };
  assert.throws(
    () => reparentLayer(locked, "station-building", "group-station"),
    /Hidden or locked/,
  );

  assert.throws(
    () => reparentLayer(scene, "group-station", "station-building"),
    /existing group/,
  );
  assert.throws(
    () => reparentLayer(scene, "master-paths-crossing-station", "group-station"),
    /self or its descendants/,
  );
});
