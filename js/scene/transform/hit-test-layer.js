import { resolveLayerBounds } from "./resolve-layer-bounds.js";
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
  { asset = null, measureText, slop = 0 } = {},
) {
  if (
    !layer ||
    !point ||
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    layer.visible === false
  )
    return false;
  const bounds = resolveLayerBounds(layer, { asset, measureText }),
    center = { x: layer.x + layer.width / 2, y: layer.y + layer.height / 2 };
  const angle = (-(Number(layer.rotation) || 0) * Math.PI) / 180,
    dx = point.x - center.x,
    dy = point.y - center.y;
  const local = {
    x: center.x + dx * Math.cos(angle) - dy * Math.sin(angle) - layer.x,
    y: center.y + dx * Math.sin(angle) + dy * Math.cos(angle) - layer.y,
  };
  const target = bounds.completeness.visual
    ? bounds.visual
    : { x: 0, y: 0, width: layer.width, height: layer.height };
  const padding = Math.max(0, Number(slop) || 0);
  // SVG-native target testing remains the fine hit test for paths and glyphs.
  return contains(target, local, padding);
}
