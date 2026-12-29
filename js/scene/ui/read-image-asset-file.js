import { MAX_IMAGE_ASSET_BYTES } from "../../core/assets/inspect-project-assets.js";
import { sanitizeSvg } from "../../core/assets/sanitize-svg.js";
import { resolveSvgIntrinsicDimensions } from "../../core/assets/resolve-svg-intrinsic-dimensions.js";
import { decodeRasterDimensions } from "./decode-raster-dimensions.js";

const SUPPORTED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

export async function readImageAssetFile(file) {
  if (!file || !SUPPORTED_IMAGE_TYPES.has(file.type))
    throw new TypeError("Choose a PNG, JPEG, WebP or SVG image.");
  if (!Number.isFinite(file.size) || file.size < 0)
    throw new TypeError("The selected file has an invalid size.");
  if (file.size > MAX_IMAGE_ASSET_BYTES)
    throw new RangeError("Image assets are limited to 64 MiB per source.");

  let data;
  let intrinsic;
  if (file.type === "image/svg+xml") {
    const clean = sanitizeSvg(await file.text());
    intrinsic = resolveSvgIntrinsicDimensions(clean);
    data = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(clean);
  } else {
    data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () =>
        reject(new Error("Could not read the selected image."));
      reader.onload = () => {
        if (typeof reader.result !== "string")
          reject(new Error("The selected image did not produce a data URL."));
        else resolve(reader.result);
      };
      reader.readAsDataURL(file);
    });
    intrinsic = await decodeRasterDimensions(file, data);
  }
  return {
    name: file.name,
    sourceName: file.name,
    mimeType: file.type,
    kind: file.type === "image/svg+xml" ? "vector" : "image",
    data,
    size: file.size,
    intrinsic,
  };
}
