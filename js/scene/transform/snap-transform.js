import { resolveLayerBounds } from "./resolve-layer-bounds.js";
import {
  invertTransform,
  resolveLayerTransform,
  transformBounds,
  transformVector,
} from "./compose-layer-transform.js";

const roundTo = (value, step) =>
  step > 0 ? Math.round(value / step) * step : value;

function findAsset(layer, assets = []) {
  return layer?.assetId
    ? (assets.find((asset) => asset.id === layer.assetId) ?? null)
    : null;
}

function parentTransformFor(layer, context) {
  return (
    context.parentTransformForLayer?.(layer) ??
    context.parentTransform ??
    [1, 0, 0, 1, 0, 0]
  );
}

function frameAabb(layer, context) {
  const parentTransform = parentTransformFor(layer, context);
  try {
    return resolveLayerBounds(layer, {
      asset: context.assetForLayer?.(layer) ?? findAsset(layer, context.assets),
      measureText: context.measureText,
      getVisualBounds: context.getVisualBounds,
      parentTransform,
    }).document.frame;
  } catch {
    return transformBounds(resolveLayerTransform(layer, parentTransform), {
      x: 0,
      y: 0,
      width: Number(layer?.width) || 0,
      height: Number(layer?.height) || 0,
    });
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

/**
 * Snap a layer by its document-space frame AABB. Returned x/y remain in the
 * layer's parent-local coordinate system, while pointer and guide distances
 * are document-space values.
 */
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
    b = frameAabb(result, context),
    parentInverse = invertTransform(parentTransformFor(result, context));

  let documentDx = 0;
  let documentDy = 0;
  const sx = nearest(points(b), xs, threshold),
    sy = nearest([b.y, b.y + b.height / 2, b.y + b.height], ys, threshold);
  if (sx) {
    documentDx = sx.distance;
    guides.push({ axis: "x", position: sx.target });
  } else if (grid > 0) documentDx = roundTo(b.x, grid) - b.x;

  if (sy) {
    documentDy = sy.distance;
    guides.push({ axis: "y", position: sy.target });
  } else if (grid > 0) documentDy = roundTo(b.y, grid) - b.y;

  const localDelta = transformVector(parentInverse, {
    x: documentDx,
    y: documentDy,
  });
  result.x += localDelta.x;
  result.y += localDelta.y;
  return { transform: result, guides };
}
