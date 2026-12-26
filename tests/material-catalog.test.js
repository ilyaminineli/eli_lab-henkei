import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import { createScene } from "../js/scene/model/create-scene.js";
import { createScenePlateLayer } from "../js/scene/model/create-scene-plate-layer.js";
import { applyMaterialCatalogItem } from "../js/material/catalog/apply-material-catalog-item.js";

function projectWithPlate() {
  const project = createProject();
  const scene = createScene();
  const layer = createScenePlateLayer("winter-archive");
  scene.layers.push(layer);
  project.scenes.push(scene);
  return { project, layer };
}

test("material palette catalog action updates the selected scene plate in canonical project data", () => {
  const { project, layer } = projectWithPlate();
  let committed;
  applyMaterialCatalogItem({
    project,
    layerId: layer.id,
    item: { kind: "palette", id: "nonbinary" },
    setProject(value) {
      committed = value;
    },
  });
  assert.equal(committed.scenes[0].layers[0].paletteId, "nonbinary");
  assert.equal(project.scenes[0].layers[0].paletteId, null);
});

test("material effect catalog action enables a registered effect without replacing its descriptor", () => {
  const { project, layer } = projectWithPlate();
  const effect = layer.effects.find((item) => item.type === "scanlines");
  assert.equal(effect.enabled, false);
  let committed;
  applyMaterialCatalogItem({
    project,
    layerId: layer.id,
    item: { kind: "effect", id: "scanlines" },
    setProject(value) {
      committed = value;
    },
  });
  const changed = committed.scenes[0].layers[0].effects.find(
    (item) => item.type === "scanlines",
  );
  assert.equal(changed.enabled, true);
  assert.equal(changed.parameters.spacing, effect.parameters.spacing);
  assert.equal(
    layer.effects.find((item) => item.type === "scanlines").enabled,
    false,
  );
});

test("material catalog actions reject incompatible selections and unknown entries", () => {
  const project = createProject();
  project.scenes.push(createScene());
  assert.throws(
    () =>
      applyMaterialCatalogItem({
        project,
        layerId: "missing",
        item: { kind: "palette", id: "paper" },
        setProject() {},
      }),
    /scene plate/,
  );
  const { project: populated, layer } = projectWithPlate();
  assert.throws(
    () =>
      applyMaterialCatalogItem({
        project: populated,
        layerId: layer.id,
        item: { kind: "effect", id: "unknown" },
        setProject() {},
      }),
    /Unknown material effect/,
  );
  assert.throws(
    () =>
      applyMaterialCatalogItem({
        project: populated,
        layerId: layer.id,
        item: { kind: "palette", id: "unknown" },
        setProject() {},
      }),
    /registered Test Hub palette/,
  );
});
