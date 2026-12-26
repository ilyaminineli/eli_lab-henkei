import { createImageLayer } from "../model/create-image-layer.js";
import { addLayer } from "../model/add-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleAddAsset({ assetId, project, setProject, onSelect }) {
  const asset = project.assets.find((item) => item.id === assetId);
  if (!asset) throw new Error("Source asset not found: " + assetId);
  const scene = getActiveScene(project);
  if (!scene) throw new Error("The project has no active scene.");
  const layer = createImageLayer(asset, {
    documentWidth: project.settings.width,
    documentHeight: project.settings.height,
  });
  setProject(updateActiveScene(project, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
