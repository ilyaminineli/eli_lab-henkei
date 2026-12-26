export function alignLayer(layer, mode, frame) {
  const next = { ...layer };
  const width = Number(frame?.width),
    height = Number(frame?.height);
  if (!(width > 0 && height > 0))
    throw new TypeError("Frame dimensions must be positive.");
  switch (mode) {
    case "left":
      next.x = 0;
      break;
    case "center-x":
      next.x = (width - layer.width) / 2;
      break;
    case "right":
      next.x = width - layer.width;
      break;
    case "top":
      next.y = 0;
      break;
    case "center-y":
      next.y = (height - layer.height) / 2;
      break;
    case "bottom":
      next.y = height - layer.height;
      break;
    case "center":
      next.x = (width - layer.width) / 2;
      next.y = (height - layer.height) / 2;
      break;
    default:
      throw new RangeError("Unsupported frame alignment: " + mode);
  }
  return next;
}
