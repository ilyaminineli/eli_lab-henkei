import { createAsset } from "../../core/assets/create-asset.js";
import { addAsset } from "../../core/assets/add-asset.js";
import { readImageAssetFile } from "./read-image-asset-file.js";
import { createImageLayer } from "../model/create-image-layer.js";
import { addLayer } from "../model/add-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";

export async function handleImportImage({
  file,
  project,
  setProject,
  onSelect,
}) {
  const source = await readImageAssetFile(file);
  const asset = createAsset(source);
  const withAsset = addAsset(project, asset);
  const scene = getActiveScene(withAsset);
  if (!scene) throw new Error("The project has no active scene.");
  const layer = createImageLayer(asset, {
    documentWidth: project.settings.width,
    documentHeight: project.settings.height,
  });
  setProject(updateActiveScene(withAsset, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
