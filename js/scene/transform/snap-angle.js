export function snapAngle(angle, step = 15) {
  const increment = Number(step);
  if (!(increment > 0)) return angle;
  return Math.round(Number(angle) / increment) * increment;
}
