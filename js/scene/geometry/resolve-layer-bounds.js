import { normalizeRect } from "./normalize-rect.js";
import { resolveLayerBounds as resolveProductionLayerBounds } from "../transform/resolve-layer-bounds.js";

/**
 * Compatibility facade for callers that used the early geometry-package
 * contract. All frame placement, rotation and document-space calculations are
 * delegated to the production transform resolver; this module is not a second
 * bounds implementation.
 */
export function resolveLayerBounds(layer, options = {}) {
  if (!layer || typeof layer !== "object")
    throw new TypeError("A layer is required.");
  const frame = normalizeRect(layer, "Layer frame");
  if (frame.width <= 0 || frame.height <= 0)
    throw new RangeError("Layer frame dimensions must be positive.");

  const visualBounds = normalizeRect(
    options.visualBounds ?? {
      x: 0,
      y: 0,
      width: frame.width,
      height: frame.height,
    },
    "Visual bounds",
  );
  if (
    visualBounds.x < 0 ||
    visualBounds.y < 0 ||
    visualBounds.x + visualBounds.width > frame.width + 1e-7 ||
    visualBounds.y + visualBounds.height > frame.height + 1e-7
  )
    throw new RangeError("Visual bounds must be contained by the layer frame.");

  const effectBounds = normalizeRect(
    options.effectBounds ?? visualBounds,
    "Effect bounds",
  );
  const effectExpansion = Number(options.effectExpansion ?? 0);
  if (!Number.isFinite(effectExpansion) || effectExpansion < 0)
    throw new RangeError("Effect expansion must be non-negative and finite.");

  const sourceBounds = normalizeRect(
    options.sourceBounds ?? {
      x: 0,
      y: 0,
      width: frame.width,
      height: frame.height,
    },
    "Source bounds",
  );
  const resolved = resolveProductionLayerBounds(layer, {
    getVisualBounds: () => visualBounds,
    getEffectBounds: () => effectBounds,
    geometryMeasurement: {
      sourceBounds,
      complete: false,
      visualComplete: false,
    },
    effectExpansion,
  });

  return Object.freeze({
    source: Object.freeze({ ...resolved.source }),
    frame: Object.freeze({ ...resolved.frame }),
    visual: Object.freeze({ ...resolved.document.visual }),
    effect: Object.freeze({ ...resolved.document.effect }),
    rotation: resolved.rotation ?? Number(layer.rotation ?? 0),
    center: Object.freeze(
      resolved.center ?? {
        x: frame.x + frame.width / 2,
        y: frame.y + frame.height / 2,
      },
    ),
  });
}
