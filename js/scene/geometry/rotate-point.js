export function rotatePoint(point, angleDegrees, origin = { x: 0, y: 0 }) {
  if (
    ![point?.x, point?.y, angleDegrees, origin?.x, origin?.y].every(
      Number.isFinite,
    )
  )
    throw new TypeError("Point rotation inputs must be finite.");
  const radians = (angleDegrees * Math.PI) / 180;
  const cos = Math.cos(radians),
    sin = Math.sin(radians);
  const dx = point.x - origin.x,
    dy = point.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}
