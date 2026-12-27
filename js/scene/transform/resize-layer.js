import { invertTransform, transformVector } from "./compose-layer-transform.js";
function rotateVector(vector, degrees) {
  const angle = ((Number(degrees) || 0) * Math.PI) / 180,
    c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: vector.x * c - vector.y * s, y: vector.x * s + vector.y * c };
}
function localToWorld(layer, point) {
  const center = {
    x: layer.x + layer.width / 2,
    y: layer.y + layer.height / 2,
  };
  const p = rotateVector(
    { x: point.x - layer.width / 2, y: point.y - layer.height / 2 },
    layer.rotation,
  );
  return { x: center.x + p.x, y: center.y + p.y };
}
function handleAnchor(handle, width, height) {
  const east = handle.includes("e"),
    west = handle.includes("w"),
    north = handle.includes("n"),
    south = handle.includes("s");
  return {
    x: east ? 0 : west ? width : width / 2,
    y: south ? 0 : north ? height : height / 2,
  };
}
/** Resize in local axes and hold the opposite handle anchor fixed in document space. */
export function resizeLayer(layer, handle, delta, options = {}) {
  const min = Math.max(0.0001, Number(options.minimum ?? 1)),
    next = { ...layer };
  const east = handle.includes("e"),
    west = handle.includes("w"),
    north = handle.includes("n"),
    south = handle.includes("s");
  if (!east && !west && !north && !south) return next;
  if (![delta?.x, delta?.y].every(Number.isFinite))
    throw new TypeError("Resize delta must be finite.");
  const parentDelta = transformVector(
    invertTransform(options.parentTransform ?? [1, 0, 0, 1, 0, 0]),
    delta,
  );
  const angle = (-(Number(layer.rotation) || 0) * Math.PI) / 180,
    c = Math.cos(angle),
    s = Math.sin(angle);
  const dx = parentDelta.x * c - parentDelta.y * s,
    dy = parentDelta.x * s + parentDelta.y * c;
  let width = layer.width,
    height = layer.height;
  if (east) width = Math.max(min, layer.width + dx);
  if (west) width = Math.max(min, layer.width - dx);
  if (south) height = Math.max(min, layer.height + dy);
  if (north) height = Math.max(min, layer.height - dy);
  if (options.aspectLock && layer.width > 0 && layer.height > 0) {
    const ratio = layer.width / layer.height;
    if ((east || west) && !(north || south)) height = width / ratio;
    else if ((north || south) && !(east || west)) width = height * ratio;
    else if (
      Math.abs(dx) / Math.max(1, layer.width) >=
      Math.abs(dy) / Math.max(1, layer.height)
    )
      height = width / ratio;
    else width = height * ratio;
    if (width < min) {
      width = min;
      height = width / ratio;
    }
    if (height < min) {
      height = min;
      width = height * ratio;
    }
  }
  const fixed = localToWorld(
    layer,
    handleAnchor(handle, layer.width, layer.height),
  );
  const anchor = handleAnchor(handle, width, height),
    offset = rotateVector(
      { x: anchor.x - width / 2, y: anchor.y - height / 2 },
      layer.rotation,
    );
  const center = { x: fixed.x - offset.x, y: fixed.y - offset.y };
  next.width = width;
  next.height = height;
  next.x = center.x - width / 2;
  next.y = center.y - height / 2;
  return next;
}
