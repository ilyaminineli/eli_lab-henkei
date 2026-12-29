/** Create a render-only scene snapshot with evaluated object properties. */
export function applyAnimationToScene(scene, animatedLayers = []) {
  if (!scene || !Array.isArray(scene.layers))
    throw new TypeError("A scene with a layer array is required.");
  if (!Array.isArray(animatedLayers))
    throw new TypeError("Animated layer patches must be an array.");
  if (!animatedLayers.length) return scene;
  const patches = new Map(
    animatedLayers.map((item) => [item.layerId, item.properties]),
  );
  const apply = (layers) => {
    let changed = false;
    const next = layers.map((layer) => {
      let result = layer;
      if (layer.type === "group" && Array.isArray(layer.children)) {
        const children = apply(layer.children);
        if (children !== layer.children) result = { ...result, children };
      }
      const patch = patches.get(layer.id);
      if (patch)
        result = { ...result, ...patch, id: layer.id, type: layer.type };
      if (result !== layer) changed = true;
      return result;
    });
    return changed ? next : layers;
  };
  const layers = apply(scene.layers);
  return layers === scene.layers ? scene : { ...scene, layers };
}
