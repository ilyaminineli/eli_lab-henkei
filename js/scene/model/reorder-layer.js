export function reorderLayer(scene, layerId, direction) {
  const from = scene.layers.findIndex((layer) => layer.id === layerId);
  if (from < 0) return scene;
  const to = Math.max(0, Math.min(scene.layers.length - 1, from + direction));
  if (from === to) return scene;
  const layers = [...scene.layers];
  const [item] = layers.splice(from, 1);
  layers.splice(to, 0, item);
  return { ...scene, layers };
}
