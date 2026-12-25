export function findLayer(scene, layerId) {
  return scene?.layers.find((layer) => layer.id === layerId) ?? null;
}
