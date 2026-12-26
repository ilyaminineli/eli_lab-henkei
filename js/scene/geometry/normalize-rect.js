export function normalizeRect(rect, label = "Rectangle") {
  if (!rect || typeof rect !== "object")
    throw new TypeError(label + " is required.");
  const x = Number(rect.x),
    y = Number(rect.y),
    width = Number(rect.width),
    height = Number(rect.height);
  if (![x, y, width, height].every(Number.isFinite))
    throw new TypeError(label + " values must be finite.");
  if (width < 0 || height < 0)
    throw new RangeError(label + " dimensions cannot be negative.");
  return Object.freeze({ x, y, width, height });
}
