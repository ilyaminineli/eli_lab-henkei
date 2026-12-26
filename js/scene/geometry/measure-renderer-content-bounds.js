import { normalizeRect } from "./normalize-rect.js";

export function measureRendererContentBounds(getContentBounds, frame) {
  if (typeof getContentBounds !== "function")
    return Object.freeze({
      available: false,
      complete: false,
      visualBounds: null,
      effectBounds: null,
      source: "renderer-unavailable",
    });
  const width = Number(frame?.width),
    height = Number(frame?.height);
  if (
    !Number.isFinite(width) ||
    width <= 0 ||
    !Number.isFinite(height) ||
    height <= 0
  )
    throw new RangeError(
      "Renderer frame dimensions must be positive and finite.",
    );
  const result = getContentBounds(
    Object.freeze({ width, height, frame: frame.frame ?? null }),
  );
  if (!result || typeof result !== "object" || !result.visualBounds)
    return Object.freeze({
      available: true,
      complete: false,
      visualBounds: null,
      effectBounds: null,
      source: "renderer-empty",
    });
  const visualBounds = normalizeRect(
    result.visualBounds,
    "Renderer visual bounds",
  );
  if (
    visualBounds.x < 0 ||
    visualBounds.y < 0 ||
    visualBounds.x + visualBounds.width > width + 1e-7 ||
    visualBounds.y + visualBounds.height > height + 1e-7
  )
    throw new RangeError(
      "Renderer visual bounds must fit inside the declared frame.",
    );
  const effectBounds = result.effectBounds
    ? normalizeRect(result.effectBounds, "Renderer effect bounds")
    : visualBounds;
  return Object.freeze({
    available: true,
    complete: true,
    visualBounds,
    effectBounds,
    source: "renderer-content-bounds",
    frameIndependent: result.frameIndependent === true,
  });
}
