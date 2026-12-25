export function updateLayer(scene, layerId, patch) {
  let found = false;
  const layers = scene.layers.map((layer) => {
    if (layer.id !== layerId) return layer;
    found = true;
    return { ...layer, ...patch, id: layer.id, type: layer.type };
  });
  if (!found) throw new Error("Layer not found: " + layerId);
  return { ...scene, layers };
}
