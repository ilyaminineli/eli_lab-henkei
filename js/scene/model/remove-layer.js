import { removeLayerNode } from "./layer-tree.js";
export function removeLayer(scene, layerId) {
  return removeLayerNode(scene, layerId);
}
