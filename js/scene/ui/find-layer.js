import { resolveLayerNode } from "../model/layer-tree.js";
export function findLayer(scene, layerId) {
  return resolveLayerNode(scene, layerId)?.layer ?? null;
}
