function finite(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new TypeError(label + " must be finite.");
  return number;
}
function positive(value, label) {
  const number = finite(value, label);
  if (number <= 0) throw new RangeError(label + " must be positive.");
  return number;
}
function nonNegative(value, label) {
  const number = finite(value, label);
  if (number < 0) throw new RangeError(label + " cannot be negative.");
  return number;
}
export function createCoordinateSpace({
  id,
  width,
  height,
  originX = 0,
  originY = 0,
  units = "px",
} = {}) {
  if (!id) throw new TypeError("Coordinate space requires a stable id.");
  const space = Object.freeze({
    id: String(id),
    width: positive(width, "Width"),
    height: positive(height, "Height"),
    originX: finite(originX, "Origin X"),
    originY: finite(originY, "Origin Y"),
    units: String(units),
  });
  return Object.freeze({
    ...space,
    toNormalized(point) {
      return Object.freeze({
        x: (finite(point.x, "Point x") - space.originX) / space.width,
        y: (finite(point.y, "Point y") - space.originY) / space.height,
      });
    },
    fromNormalized(point) {
      return Object.freeze({
        x: space.originX + finite(point.x, "Normalized x") * space.width,
        y: space.originY + finite(point.y, "Normalized y") * space.height,
      });
    },
    convertPoint(point, targetSpace) {
      return targetSpace.fromNormalized(this.toNormalized(point));
    },
    convertRect(rect, targetSpace) {
      const origin = this.convertPoint({ x: rect.x, y: rect.y }, targetSpace);
      return Object.freeze({
        x: origin.x,
        y: origin.y,
        width:
          (nonNegative(rect.width, "Rectangle width") / space.width) *
          targetSpace.width,
        height:
          (nonNegative(rect.height, "Rectangle height") / space.height) *
          targetSpace.height,
      });
    },
  });
}
export function fitCoordinateSpace(
  source,
  target,
  { mode = "contain", alignX = 0.5, alignY = 0.5 } = {},
) {
  if (!["contain", "cover", "stretch"].includes(mode))
    throw new TypeError("Fit mode must be contain, cover or stretch.");
  const sx = target.width / source.width,
    sy = target.height / source.height;
  const scaleX =
    mode === "stretch"
      ? sx
      : mode === "contain"
        ? Math.min(sx, sy)
        : Math.max(sx, sy);
  const scaleY = mode === "stretch" ? sy : scaleX;
  const width =
    mode === "stretch" || scaleX === sx ? target.width : source.width * scaleX;
  const height =
    mode === "stretch" || scaleY === sy
      ? target.height
      : source.height * scaleY;
  return Object.freeze({
    scaleX,
    scaleY,
    offsetX: target.originX + (target.width - width) * finite(alignX, "alignX"),
    offsetY:
      target.originY + (target.height - height) * finite(alignY, "alignY"),
    width,
    height,
    mode,
  });
}
