export function removeLayer(scene, layerId) {
  return {
    ...scene,
    layers: scene.layers.filter((layer) => layer.id !== layerId),
  };
}
