import { updateLayer } from "../../scene/model/update-layer.js";
import { getActiveScene } from "../../scene/ui/get-active-scene.js";
import { findLayer } from "../../scene/ui/find-layer.js";
import { updateActiveScene } from "../../scene/ui/update-active-scene.js";
import { handleScenePlateChange } from "../../scene/ui/handle-scene-plate-change.js";
import { updateScenePlateEffect } from "../effects/update-scene-plate-effect.js";
import { createTestHubSceneEffectStack } from "../../render/presets/test-hub-scene-effects.js";

/**
 * Apply a catalog palette/effect to the currently selected compatible scene plate.
 * Catalog entries are actions over canonical project layer data, never assets or
 * workspace-local state.
 */
export function applyMaterialCatalogItem({ project, layerId, item, setProject }) {
  if (!project || typeof setProject !== "function") {
    throw new TypeError("Material catalog requires the shared project session");
  }
  const scene = getActiveScene(project);
  const layer = findLayer(scene, layerId);
  if (!layer || layer.type !== "scene-plate") {
    throw new TypeError("Select a Test Hub scene plate before applying material");
  }
  if (!item || !["palette", "effect"].includes(item.kind) || typeof item.id !== "string") {
    throw new TypeError("Choose a registered material catalog item");
  }

  let nextLayer;
  if (item.kind === "palette") {
    nextLayer = { ...layer, paletteId: item.id };
    // Reuse the established palette validation and project update boundary.
    const nextScene = updateLayer(scene, layer.id, { paletteId: item.id });
    const nextProject = updateActiveScene(project, nextScene);
    // handleScenePlateChange validates palette IDs; its returned project is committed.
    let committed;
    handleScenePlateChange({
      project,
      setProject(value) { committed = value; },
      layerId,
      key: "paletteId",
      value: item.id,
    });
    setProject(committed ?? nextProject);
    return nextLayer;
  }

  const existing = (layer.effects ?? []).find((effect) => effect.type === item.id);
  if (existing) {
    nextLayer = existing.enabled
      ? layer
      : updateScenePlateEffect(layer, { effectId: existing.id, enabled: true });
  } else {
    const template = createTestHubSceneEffectStack().find((effect) => effect.type === item.id);
    if (!template) throw new RangeError("Unknown material effect: " + item.id);
    nextLayer = { ...layer, effects: [...(layer.effects ?? []), template] };
  }
  if (nextLayer !== layer) {
    const nextProject = updateActiveScene(project, updateLayer(scene, layer.id, nextLayer));
    setProject(nextProject);
  }
  return nextLayer;
}
