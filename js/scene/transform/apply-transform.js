export function applyTransform(layer, transform) {
  const next = { ...layer };
  for (const key of ["x", "y", "width", "height", "rotation"]) {
    if (transform[key] === undefined) continue;
    const value = Number(transform[key]);
    if (!Number.isFinite(value))
      throw new TypeError("Transform " + key + " must be finite.");
    if ((key === "width" || key === "height") && value <= 0)
      throw new RangeError("Transform " + key + " must be positive.");
    next[key] = value;
  }
  return next;
}
