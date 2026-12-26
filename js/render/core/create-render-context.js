function cloneAndFreeze(value, path) {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError(path + " must contain only finite numbers");
    }
    return value;
  }
  if (Array.isArray(value)) {
    return Object.freeze(
      value.map((item, index) =>
        cloneAndFreeze(item, path + "[" + index + "]"),
      ),
    );
  }
  if (
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const copy = {};
    for (const [key, item] of Object.entries(value)) {
      if (!key) throw new TypeError(path + " contains an empty key");
      copy[key] = cloneAndFreeze(item, path + "." + key);
    }
    return Object.freeze(copy);
  }
  throw new TypeError(path + " must be JSON-compatible data");
}

function positiveFinite(value, label) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(label + " must be positive and finite");
  }
}

/**
 * Build immutable backend context around the canonical project-frame result.
 * No timing, random values, DOM objects or rendering surfaces are created here.
 */
export function createRenderContext(
  frameContext,
  {
    backend = "canvas2d",
    seed = 0,
    palette = {},
    outputScale = 1,
    sourceId = null,
  } = {},
) {
  if (!frameContext || typeof frameContext !== "object") {
    throw new TypeError("A canonical project frame context is required");
  }
  if (
    !Number.isInteger(frameContext.frame) ||
    frameContext.frame < 0 ||
    !Number.isInteger(frameContext.durationFrames) ||
    frameContext.durationFrames < 1 ||
    frameContext.frame >= frameContext.durationFrames
  ) {
    throw new RangeError("Render context frame must be inside its duration");
  }
  positiveFinite(frameContext.fps, "Render context FPS");
  positiveFinite(frameContext.durationSeconds, "Render context duration");
  if (
    !Number.isFinite(frameContext.timeSeconds) ||
    frameContext.timeSeconds < 0
  ) {
    throw new RangeError("Render context time must be non-negative and finite");
  }
  if (
    !Number.isInteger(frameContext.width) ||
    frameContext.width < 1 ||
    !Number.isInteger(frameContext.height) ||
    frameContext.height < 1
  ) {
    throw new RangeError("Render context dimensions must be positive integers");
  }
  if (
    !Number.isFinite(frameContext.aspectRatio) ||
    frameContext.aspectRatio <= 0 ||
    Math.abs(
      frameContext.aspectRatio - frameContext.width / frameContext.height,
    ) > 1e-9
  ) {
    throw new RangeError(
      "Render context aspect ratio must match its dimensions",
    );
  }
  if (typeof frameContext.sceneId !== "string" || !frameContext.sceneId) {
    throw new TypeError("Render context sceneId is required");
  }
  if (typeof backend !== "string" || !backend.trim()) {
    throw new TypeError("Render backend must be a non-empty identifier");
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError("Render seed must be an unsigned 32-bit integer");
  }
  positiveFinite(outputScale, "Render outputScale");
  if (sourceId !== null && (typeof sourceId !== "string" || !sourceId.trim())) {
    throw new TypeError("Render sourceId must be null or a non-empty string");
  }
  const frozenFrame = cloneAndFreeze(frameContext, "frameContext");
  const frozenPalette = cloneAndFreeze(palette, "palette");
  if (
    !frozenPalette ||
    typeof frozenPalette !== "object" ||
    Array.isArray(frozenPalette)
  ) {
    throw new TypeError("Render palette must be a role object");
  }
  for (const [role, color] of Object.entries(frozenPalette)) {
    if (typeof color !== "string" || !color.trim()) {
      throw new TypeError(
        "Palette role " + role + " must be a non-empty color string",
      );
    }
  }
  return Object.freeze({
    frameContext: frozenFrame,
    projectId: frozenFrame.projectId ?? null,
    sceneId: frozenFrame.sceneId,
    frame: frozenFrame.frame,
    fps: frozenFrame.fps,
    timeSeconds: frozenFrame.timeSeconds,
    durationFrames: frozenFrame.durationFrames,
    durationSeconds: frozenFrame.durationSeconds,
    width: frozenFrame.width,
    height: frozenFrame.height,
    aspectRatio: frozenFrame.aspectRatio,
    backend,
    seed,
    palette: frozenPalette,
    outputScale,
    sourceId,
  });
}
