export function addLayer(scene, layer, index = scene.layers.length) {
  const layers = [...scene.layers];
  layers.splice(
    Math.max(0, Math.min(index, layers.length)),
    0,
    structuredClone(layer),
  );
  return { ...scene, layers };
}
