import { invertTransform, transformVector } from "./compose-layer-transform.js";
import { snapTransform } from "./snap-transform.js";

export function dragLayer(layer, delta, context = {}) {
  if (!layer || ![delta?.x, delta?.y].every(Number.isFinite))
    throw new TypeError(
      "Layer drag requires a layer and finite document delta.",
    );
  const parentTransform = context.parentTransformForLayer?.(layer) ??
    context.parentTransform ?? [1, 0, 0, 1, 0, 0];
  const parentDelta = transformVector(invertTransform(parentTransform), delta);
  const moved = {
    ...layer,
    x: layer.x + parentDelta.x,
    y: layer.y + parentDelta.y,
  };
  const peers = (context.layers ?? []).filter(
    (item) => item.id !== layer.id && item.visible !== false,
  );
  return snapTransform(moved, {
    ...context,
    parentTransform,
    objects: peers,
  });
}
