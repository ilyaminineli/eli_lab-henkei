import { resolveLayerBounds } from "./resolve-layer-bounds.js";
const roundTo = (value, step) =>
  step > 0 ? Math.round(value / step) * step : value;
function findAsset(layer, assets = []) {
  return layer?.assetId
    ? (assets.find((asset) => asset.id === layer.assetId) ?? null)
    : null;
}
function frameAabb(layer, context) {
  try {
    return resolveLayerBounds(layer, {
      asset: context.assetForLayer?.(layer) ?? findAsset(layer, context.assets),
      measureText: context.measureText,
      getVisualBounds: context.getVisualBounds,
    }).document.frame;
  } catch {
    const w = Number(layer?.width) || 0,
      h = Number(layer?.height) || 0,
      a = ((Number(layer?.rotation) || 0) * Math.PI) / 180;
    const rw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)),
      rh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
    return {
      x: (Number(layer?.x) || 0) + (w - rw) / 2,
      y: (Number(layer?.y) || 0) + (h - rh) / 2,
      width: rw,
      height: rh,
    };
  }
}
function points(bounds) {
  return [bounds.x, bounds.x + bounds.width / 2, bounds.x + bounds.width];
}
function nearest(current, targets, threshold) {
  let best = null;
  for (const point of current)
    for (const target of targets) {
      const distance = target - point;
      if (
        Math.abs(distance) <= threshold &&
        (!best || Math.abs(distance) < Math.abs(best.distance))
      )
        best = { distance, target };
    }
  return best;
}
/** Snap by rotated document-space frame AABBs while translating in document coordinates. */
export function snapTransform(transform, context = {}) {
  const threshold = Math.max(0, Number(context.threshold ?? 8)),
    grid = Math.max(0, Number(context.grid ?? 0));
  const width = Number(context.documentWidth ?? 0),
    height = Number(context.documentHeight ?? 0),
    xs = [],
    ys = [];
  if (context.canvas !== false && width > 0) xs.push(0, width / 2, width);
  if (context.canvas !== false && height > 0) ys.push(0, height / 2, height);
  for (const item of context.objects ?? []) {
    if (!item || item.visible === false) continue;
    const b = frameAabb(item, context);
    xs.push(...points(b));
    ys.push(b.y, b.y + b.height / 2, b.y + b.height);
  }
  const result = { ...transform },
    guides = [],
    b = frameAabb(result, context);
  const sx = nearest(points(b), xs, threshold),
    sy = nearest([b.y, b.y + b.height / 2, b.y + b.height], ys, threshold);
  if (sx) {
    result.x += sx.distance;
    guides.push({ axis: "x", position: sx.target });
  } else if (grid > 0) result.x += roundTo(b.x, grid) - b.x;
  if (sy) {
    result.y += sy.distance;
    guides.push({ axis: "y", position: sy.target });
  } else if (grid > 0) result.y += roundTo(b.y, grid) - b.y;
  return { transform: result, guides };
}
