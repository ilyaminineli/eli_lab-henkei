import { resolveLayerBounds } from "./resolve-layer-bounds.js";
import {
  invertTransform,
  resolveLayerTransform,
  transformPoint,
} from "./compose-layer-transform.js";
function contains(b, p, slop) {
  return (
    p.x >= b.x - slop &&
    p.y >= b.y - slop &&
    p.x <= b.x + b.width + slop &&
    p.y <= b.y + b.height + slop
  );
}
/** Inverse-rotate a document pointer and test the best known layer-local visual bound. */
export function hitTestLayer(
  layer,
  point,
  { asset = null, measureText, slop = 0, parentTransform } = {},
) {
  if (
    !layer ||
    !point ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    layer.visible === false
  )
    return false;
  const bounds = resolveLayerBounds(layer, {
    asset,
    measureText,
    parentTransform,
  });
  const documentTransform =
    bounds.documentTransform ?? resolveLayerTransform(layer, parentTransform);
  const local = transformPoint(invertTransform(documentTransform), point);
  const target = bounds.completeness.visual
    ? bounds.visual
    : { x: 0, y: 0, width: layer.width, height: layer.height };
  const padding = Math.max(0, Number(slop) || 0);
  // SVG-native target testing remains the fine hit test for paths and glyphs.
  return contains(target, local, padding);
}
