import { reorderLayerNode } from "./layer-tree.js";
export function reorderLayer(scene, layerId, direction) {
  return reorderLayerNode(scene, layerId, direction);
}
