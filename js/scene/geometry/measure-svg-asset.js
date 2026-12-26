import { decodeSvgDataUrl } from "./decode-svg-data-url.js";
import { parseSvgViewport } from "./parse-svg-viewport.js";
import { measureSvgDom } from "./measure-svg-dom.js";

export function measureSvgAsset(
  asset,
  { measureDocument = measureSvgDom, documentRef } = {},
) {
  if (!asset || asset.kind !== "vector" || asset.mimeType !== "image/svg+xml")
    throw new TypeError("SVG measurement requires a vector SVG asset.");
  const source = decodeSvgDataUrl(asset.data);
  const viewport = parseSvgViewport(source);
  if (typeof measureDocument !== "function")
    throw new TypeError("An SVG document measurement adapter is required.");
  let content;
  try {
    content = measureDocument(source, { documentRef });
  } catch (error) {
    if (
      !documentRef &&
      typeof globalThis.document === "undefined" &&
      /browser document/i.test(error.message)
    ) {
      content = {
        visualBounds: null,
        effectBounds: null,
        complete: false,
        unsupported: ["browser-dom-unavailable"],
        measuredElements: 0,
        source: "svg-viewport-only",
      };
    } else throw error;
  }
  return Object.freeze({
    ...viewport,
    ...content,
    sourceBounds: viewport.sourceBounds,
    visualBounds: content.visualBounds,
    effectBounds: content.effectBounds ?? content.visualBounds,
    complete: content.complete === true,
  });
}
