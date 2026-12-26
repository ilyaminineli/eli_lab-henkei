import { normalizeRect } from "./normalize-rect.js";
import { rotatePoint } from "./rotate-point.js";

export function transformRect(rect, rotation = 0) {
  const frame = normalizeRect(rect, "Frame bounds");
  if (!Number.isFinite(rotation))
    throw new TypeError("Rotation must be finite.");
  const center = {
    x: frame.x + frame.width / 2,
    y: frame.y + frame.height / 2,
  };
  const corners = [
    { x: frame.x, y: frame.y },
    { x: frame.x + frame.width, y: frame.y },
    { x: frame.x + frame.width, y: frame.y + frame.height },
    { x: frame.x, y: frame.y + frame.height },
  ].map((point) => rotatePoint(point, rotation, center));
  const xs = corners.map((point) => point.x),
    ys = corners.map((point) => point.y);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  return Object.freeze({
    x: left,
    y: top,
    width: Math.max(...xs) - left,
    height: Math.max(...ys) - top,
    corners: Object.freeze(corners.map((point) => Object.freeze(point))),
  });
}
