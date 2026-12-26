import { createId } from "../../shared/id/create-id.js";

function resolvePlacement(asset, options) {
  const documentWidth =
    Number.isFinite(options.documentWidth) && options.documentWidth > 0
      ? options.documentWidth
      : 1920;
  const documentHeight =
    Number.isFinite(options.documentHeight) && options.documentHeight > 0
      ? options.documentHeight
      : 1080;
  const sourceWidth =
    Number.isFinite(asset.intrinsic?.width) && asset.intrinsic.width > 0
      ? asset.intrinsic.width
      : 640;
  const sourceHeight =
    Number.isFinite(asset.intrinsic?.height) && asset.intrinsic.height > 0
      ? asset.intrinsic.height
      : 360;
  const scale = Math.min(
    1,
    (documentWidth * 0.8) / sourceWidth,
    (documentHeight * 0.8) / sourceHeight,
  );
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  return {
    x: options.x ?? (documentWidth - width) / 2,
    y: options.y ?? (documentHeight - height) / 2,
    width: options.width ?? width,
    height: options.height ?? height,
  };
}

export function createImageLayer(asset, options = {}) {
  if (!asset?.id || !["image", "vector"].includes(asset.kind))
    throw new TypeError("Image layers require an image or vector asset.");
  const placement = resolvePlacement(asset, options);
  return {
    id: createId("layer"),
    type: "image",
    assetId: asset.id,
    name: options.name ?? asset.name,
    ...placement,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    preserveAspectRatio: true,
  };
}
