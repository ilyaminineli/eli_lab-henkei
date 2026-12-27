import { updateLayerNode } from "./layer-tree.js";
export function updateLayer(scene, layerId, patch) {
  return updateLayerNode(scene, layerId, patch);
}
