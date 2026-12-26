import { updateLayer } from "../../scene/model/update-layer.js";
import { getActiveScene } from "../../scene/ui/get-active-scene.js";
import { findLayer } from "../../scene/ui/find-layer.js";
import { updateActiveScene } from "../../scene/ui/update-active-scene.js";
import { handleScenePlateChange } from "../../scene/ui/handle-scene-plate-change.js";
import { updateScenePlateEffect } from "../effects/update-scene-plate-effect.js";
import { createTestHubSceneEffectStack } from "../../render/presets/test-hub-scene-effects.js";

/**
 * Apply a catalog palette/effect to the selected compatible scene plate.
 * Catalog entries mutate canonical project layer data, never workspace state.
 */
export function applyMaterialCatalogItem({
  project,
  layerId,
  item,
  setProject,
}) {
  if (!project || typeof setProject !== "function") {
    throw new TypeError("Material catalog requires the shared project session");
  }
  const scene = getActiveScene(project);
  const layer = findLayer(scene, layerId);
  if (!layer || layer.type !== "scene-plate") {
    throw new TypeError(
      "Select a Test Hub scene plate before applying material",
    );
  }
  if (
    !item ||
    !["palette", "effect"].includes(item.kind) ||
    typeof item.id !== "string"
  ) {
    throw new TypeError("Choose a registered material catalog item");
  }

  if (item.kind === "palette") {
    let committed;
    handleScenePlateChange({
      project,
      setProject(value) {
        committed = value;
      },
      layerId,
      key: "paletteId",
      value: item.id,
    });
    setProject(committed);
    return findLayer(getActiveScene(committed), layerId);
  }

  const existing = (layer.effects ?? []).find(
    (effect) => effect.type === item.id,
  );
  let nextLayer;
  if (existing) {
    if (existing.enabled) return layer;
    nextLayer = updateScenePlateEffect(layer, {
      effectId: existing.id,
      enabled: true,
    });
  } else {
    const template = createTestHubSceneEffectStack().find(
      (effect) => effect.type === item.id,
    );
    if (!template) throw new RangeError("Unknown material effect: " + item.id);
    nextLayer = { ...layer, effects: [...(layer.effects ?? []), template] };
  }

  const nextProject = updateActiveScene(
    project,
    updateLayer(scene, layer.id, nextLayer),
  );
  setProject(nextProject);
  return nextLayer;
}
