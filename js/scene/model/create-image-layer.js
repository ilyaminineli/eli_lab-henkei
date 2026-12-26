import { createId } from "../../shared/id/create-id.js";
export function createImageLayer(asset, options = {}) {
  if (!asset?.id || !["image", "vector"].includes(asset.kind))
    throw new TypeError("Image layers require an image or vector asset.");
  return {
    id: createId("layer"),
    type: "image",
    assetId: asset.id,
    name: options.name ?? asset.name,
    x: options.x ?? 80,
    y: options.y ?? 80,
    width: options.width ?? 640,
    height: options.height ?? 360,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    preserveAspectRatio: true,
  };
}
