export function rotateLayer(layer, start, current) {
  const cx = layer.x + layer.width / 2,
    cy = layer.y + layer.height / 2;
  const angle = (point) =>
    (Math.atan2(point.y - cy, point.x - cx) * 180) / Math.PI;
  return {
    ...layer,
    rotation: Number(layer.rotation ?? 0) + angle(current) - angle(start),
  };
}
