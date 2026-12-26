import { decodeSvgDataUrl } from "./decode-svg-data-url.js";
import { parseSvgViewport } from "./parse-svg-viewport.js";

export function measureSvgAsset(asset) {
  if (!asset || asset.kind !== "vector" || asset.mimeType !== "image/svg+xml")
    throw new TypeError("SVG measurement requires a vector SVG asset.");
  const source = decodeSvgDataUrl(asset.data);
  const viewport = parseSvgViewport(source);
  return Object.freeze({
    ...viewport,
    source: "svg-viewport",
    complete: true,
    visualBounds: null,
    note: "Viewport metadata only; painted path bounds require vector-content measurement.",
  });
}
