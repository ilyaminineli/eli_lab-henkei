import { createAsset } from "../../core/assets/create-asset.js";
import { addAsset } from "../../core/assets/add-asset.js";
import { sanitizeSvg } from "../../core/assets/sanitize-svg.js";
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
  if (
    !file ||
    !["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(
      file.type,
    )
  )
    throw new TypeError("Choose a PNG, JPEG, WebP or SVG image.");
  let data;
  if (file.type === "image/svg+xml") {
    const clean = sanitizeSvg(await file.text());
    data = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(clean);
  } else
    data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () =>
        reject(new Error("Could not read the selected image."));
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  const asset = createAsset({
    name: file.name,
    mimeType: file.type,
    data,
    size: file.size,
    sourceName: file.name,
  });
  const layer = createImageLayer(asset),
    withAsset = addAsset(project, asset),
    scene = getActiveScene(withAsset);
  if (!scene) throw new Error("The project has no active scene.");
  setProject(updateActiveScene(withAsset, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
