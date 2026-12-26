export function resizeLayer(layer, handle, delta, options = {}) {
  const min = Number(options.minimum ?? 1),
    next = { ...layer };
  const east = handle.includes("e"),
    west = handle.includes("w"),
    north = handle.includes("n"),
    south = handle.includes("s");
  if (east) next.width = Math.max(min, layer.width + delta.x);
  if (west) {
    const width = Math.max(min, layer.width - delta.x);
    next.x = layer.x + layer.width - width;
    next.width = width;
  }
  if (south) next.height = Math.max(min, layer.height + delta.y);
  if (north) {
    const height = Math.max(min, layer.height - delta.y);
    next.y = layer.y + layer.height - height;
    next.height = height;
  }
  if (options.aspectLock) {
    const ratio = layer.width / layer.height;
    if (Math.abs(delta.x) >= Math.abs(delta.y))
      next.height = next.width / ratio;
    else next.width = next.height * ratio;
    if (west) next.x = layer.x + layer.width - next.width;
    if (north) next.y = layer.y + layer.height - next.height;
  }
  return next;
}
