import { normalizeRect } from "./normalize-rect.js";
import { transformRect } from "./transform-rect.js";

const cloneRect = (rect) =>
  Object.freeze({
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
  });
const expand = (rect, amount) => ({
  x: rect.x - amount,
  y: rect.y - amount,
  width: rect.width + amount * 2,
  height: rect.height + amount * 2,
});

export function resolveLayerBounds(layer, options = {}) {
  if (!layer || typeof layer !== "object")
    throw new TypeError("A layer is required.");
  const frame = normalizeRect(layer, "Layer frame");
  if (frame.width <= 0 || frame.height <= 0)
    throw new RangeError("Layer frame dimensions must be positive.");
  const localVisual = normalizeRect(
    options.visualBounds ?? {
      x: 0,
      y: 0,
      width: frame.width,
      height: frame.height,
    },
    "Visual bounds",
  );
  if (
    localVisual.x < 0 ||
    localVisual.y < 0 ||
    localVisual.x + localVisual.width > frame.width + 1e-7 ||
    localVisual.y + localVisual.height > frame.height + 1e-7
  )
    throw new RangeError("Visual bounds must be contained by the layer frame.");
  const localEffect = normalizeRect(
    options.effectBounds ?? localVisual,
    "Effect bounds",
  );
  const effectInset = Number(options.effectExpansion ?? 0);
  if (!Number.isFinite(effectInset) || effectInset < 0)
    throw new RangeError("Effect expansion must be non-negative and finite.");
  const visualFrame = {
    x: frame.x + localVisual.x,
    y: frame.y + localVisual.y,
    width: localVisual.width,
    height: localVisual.height,
  };
  const effectFrame = expand(
    {
      x: frame.x + localEffect.x,
      y: frame.y + localEffect.y,
      width: localEffect.width,
      height: localEffect.height,
    },
    effectInset,
  );
  const rotation = Number(layer.rotation ?? 0);
  return Object.freeze({
    source: Object.freeze({
      ...normalizeRect(
        options.sourceBounds ?? {
          x: 0,
          y: 0,
          width: frame.width,
          height: frame.height,
        },
        "Source bounds",
      ),
    }),
    frame: cloneRect(frame),
    visual: Object.freeze(transformRect(visualFrame, rotation)),
    effect: Object.freeze(transformRect(effectFrame, rotation)),
    rotation,
    center: Object.freeze({
      x: frame.x + frame.width / 2,
      y: frame.y + frame.height / 2,
    }),
  });
}
