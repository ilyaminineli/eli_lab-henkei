import { createCompositionLayer } from "../model/create-composition-layer.js";
import {
  ensureCompositionSmartObject,
  getCompositionInstanceOverrides,
} from "../model/create-composition-smart-object.js";
import { addLayer } from "../model/add-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";

export function handleAddCompositionLayer({
  compositionType,
  project,
  setProject,
  onSelect,
}) {
  const scene = getActiveScene(project);
  if (!scene)
    throw new Error("An active scene is required to add a composition.");
  const created = createCompositionLayer(compositionType, {
    width: scene.width,
    height: scene.height,
    fps: project.settings.fps,
    name:
      "TEST HUB " +
      compositionType.toUpperCase() +
      " " +
      String(scene.layers.length + 1).padStart(2, "0"),
  });
  const linked = ensureCompositionSmartObject(project, created);
  const instanceOverrides = getCompositionInstanceOverrides(
    created,
    linked.smartObject,
  );
  const layer = {
    ...created,
    smartObjectId: linked.smartObject.id,
    instanceOverrides,
  };
  setProject(updateActiveScene(linked.project, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
