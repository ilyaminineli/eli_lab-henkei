import { snapTransform } from "./snap-transform.js";
export function dragLayer(layer, delta, context = {}) {
  const moved = { ...layer, x: layer.x + delta.x, y: layer.y + delta.y };
  const peers = (context.layers ?? []).filter(
    (item) => item.id !== layer.id && item.visible !== false,
  );
  return snapTransform(moved, { ...context, objects: peers });
}
