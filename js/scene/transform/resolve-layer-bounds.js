import { measureVectorElements } from "../geometry/measure-vector-elements.js";

function finite(value, fallback = 0) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}
function positive(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}
function clean(value) {
  const rounded = Math.round(value);
  return Math.abs(value - rounded) < 1e-9 ? rounded : value;
}
function rect(x, y, width, height) {
  return {
    x: clean(x),
    y: clean(y),
    width: clean(Math.max(0, width)),
    height: clean(Math.max(0, height)),
  };
}
function union(a, b) {
  if (!a) return b;
  if (!b) return a;
  const left = Math.min(a.x, b.x),
    top = Math.min(a.y, b.y),
    right = Math.max(a.x + a.width, b.x + b.width),
    bottom = Math.max(a.y + a.height, b.y + b.height);
  return rect(left, top, right - left, bottom - top);
}
function expand(bounds, amount) {
  const r = Math.max(0, finite(amount));
  return rect(
    bounds.x - r,
    bounds.y - r,
    bounds.width + r * 2,
    bounds.height + r * 2,
  );
}
function isBounds(value) {
  return (
    Boolean(value) &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    Number.isFinite(value.width) &&
    Number.isFinite(value.height) &&
    value.width >= 0 &&
    value.height >= 0
  );
}
function mapSourceBounds(bounds, source, destination) {
  if (!isBounds(bounds) || !isBounds(source) || !isBounds(destination))
    return null;
  const scaleX = destination.width / Math.max(source.width, 1e-12),
    scaleY = destination.height / Math.max(source.height, 1e-12);
  return rect(
    destination.x + (bounds.x - source.x) * scaleX,
    destination.y + (bounds.y - source.y) * scaleY,
    bounds.width * scaleX,
    bounds.height * scaleY,
  );
}
function rotatedBounds(bounds, rotation = 0, center = null) {
  const angle = (finite(rotation) * Math.PI) / 180;
  if (!angle) return { ...bounds };
  const cx = center?.x ?? bounds.x + bounds.width / 2,
    cy = center?.y ?? bounds.y + bounds.height / 2;
  const corners = [
    [bounds.x, bounds.y],
    [bounds.x + bounds.width, bounds.y],
    [bounds.x + bounds.width, bounds.y + bounds.height],
    [bounds.x, bounds.y + bounds.height],
  ].map(([x, y]) => {
    const dx = x - cx,
      dy = y - cy;
    return [
      cx + dx * Math.cos(angle) - dy * Math.sin(angle),
      cy + dx * Math.sin(angle) + dy * Math.cos(angle),
    ];
  });
  const xs = corners.map((p) => p[0]),
    ys = corners.map((p) => p[1]);
  return rect(
    Math.min(...xs),
    Math.min(...ys),
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  );
}
function effectReach(effects = []) {
  let reach = 0,
    complete = true;
  for (const effect of effects) {
    if (effect?.enabled === false) continue;
    const p = effect?.parameters ?? {},
      keys = [
        "blurRadius",
        "blur",
        "radius",
        "spread",
        "strokeWidth",
        "shadowBlur",
      ];
    const values = keys
      .filter((key) => p[key] != null)
      .map((key) => finite(p[key], NaN));
    if (values.some((value) => !Number.isFinite(value) || value < 0))
      complete = false;
    if (values.length)
      reach = Math.max(reach, ...values.filter(Number.isFinite));
    else if (effect?.type) complete = false;
    reach = Math.max(
      reach,
      Math.abs(finite(p.offsetX)),
      Math.abs(finite(p.offsetY)),
    );
  }
  return { reach, complete };
}
function measureNativeVector(layer, measureText) {
  const textMetrics = measureText
    ? (input) => {
        const measured = measureText(input.text, {
          fontSize: input.fontSize,
          fontFamily: input.fontFamily,
          fontWeight: input.fontWeight,
          fontStyle: input.fontStyle,
          letterSpacing: input.letterSpacing,
        });
        if (!measured) return null;
        return {
          width: measured.width,
          actualBoundingBoxAscent:
            measured.actualBoundingBoxAscent ?? measured.ascent,
          actualBoundingBoxDescent:
            measured.actualBoundingBoxDescent ?? measured.descent,
          actualBoundingBoxLeft: measured.actualBoundingBoxLeft,
          actualBoundingBoxRight: measured.actualBoundingBoxRight,
        };
      }
    : undefined;
  return measureVectorElements(layer.elements ?? [], { textMetrics });
}

/**
 * The production resolver is the sole authority for transform, hit-test and
 * snapping bounds. Geometry providers supply measurements; this function maps
 * those measurements into the stable editable frame and document coordinate
 * spaces without mutating the layer or asset.
 *
 * geometryMeasurement values are measured in source-local coordinates:
 * { sourceBounds, visualBounds, effectBounds, complete, visualComplete }.
 * Raster alpha may be incomplete even when intrinsic source dimensions are
 * known. Runtime decoder/DOM handles must never be placed in this object.
 */
export function resolveLayerBounds(
  layer,
  {
    asset = null,
    measureText,
    getVisualBounds,
    getEffectBounds,
    geometryMeasurement = asset?.geometry ?? null,
    effectExpansion = 0,
  } = {},
) {
  if (
    !layer ||
    !Number.isFinite(layer.x) ||
    !Number.isFinite(layer.y) ||
    !Number.isFinite(layer.width) ||
    !Number.isFinite(layer.height) ||
    layer.width < 0 ||
    layer.height < 0
  )
    throw new TypeError(
      "Layer bounds require finite position and non-negative dimensions.",
    );
  if (!Number.isFinite(Number(layer.rotation ?? 0)))
    throw new TypeError("Layer rotation must be finite.");
  if (!Number.isFinite(effectExpansion) || effectExpansion < 0)
    throw new RangeError("Effect expansion must be non-negative and finite.");

  const frame = rect(layer.x, layer.y, layer.width, layer.height),
    intrinsic = asset?.intrinsic ?? {
      width: asset?.intrinsicWidth,
      height: asset?.intrinsicHeight,
    },
    viewBox = Array.isArray(intrinsic.viewBox) ? intrinsic.viewBox : null,
    intrinsicWidth = positive(intrinsic.width, layer.width),
    intrinsicHeight = positive(intrinsic.height, layer.height);
  let source = viewBox
    ? rect(viewBox[0], viewBox[1], viewBox[2], viewBox[3])
    : rect(0, 0, intrinsicWidth, intrinsicHeight);

  let measurement = geometryMeasurement;
  if (layer.type === "vector" && Array.isArray(layer.elements)) {
    const vector = measureNativeVector(layer, measureText);
    if (vector.visualBounds || vector.partialBounds) {
      measurement = {
        sourceBounds: {
          x: 0,
          y: 0,
          width: positive(layer.sourceWidth, layer.width),
          height: positive(layer.sourceHeight, layer.height),
        },
        visualBounds: vector.visualBounds,
        effectBounds: vector.effectBounds,
        complete: vector.complete,
        visualComplete: vector.complete && Boolean(vector.visualBounds),
        approximate: vector.approximate,
        unsupported: vector.unsupported,
        measuredElements: vector.measuredElements,
      };
    }
  }

  if (isBounds(measurement?.sourceBounds)) source = rect(
    measurement.sourceBounds.x,
    measurement.sourceBounds.y,
    measurement.sourceBounds.width,
    measurement.sourceBounds.height,
  );
  const sourceWidth = positive(source.width, intrinsicWidth),
    sourceHeight = positive(source.height, intrinsicHeight);

  let sourceDisplay = rect(0, 0, layer.width, layer.height);
  if (layer.type === "image" && layer.preserveAspectRatio !== false) {
    const scale = Math.min(
        layer.width / Math.max(1, sourceWidth),
        layer.height / Math.max(1, sourceHeight),
      ),
      width = sourceWidth * scale,
      height = sourceHeight * scale;
    sourceDisplay = rect(
      (layer.width - width) / 2,
      (layer.height - height) / 2,
      width,
      height,
    );
  }

  let localVisual = { ...sourceDisplay },
    measurementVisualComplete = false,
    measurementApproximate = false,
    measuredUnsupported = [];
  if (
    isBounds(measurement?.visualBounds) &&
    (measurement.visualComplete === true ||
      (measurement.visualComplete == null && measurement.complete === true))
  ) {
    const mapped = mapSourceBounds(
      measurement.visualBounds,
      source,
      sourceDisplay,
    );
    if (mapped) {
      localVisual = mapped;
      measurementVisualComplete = true;
      measurementApproximate = measurement.approximate === true;
      measuredUnsupported = measurement.unsupported ?? [];
    }
  }

  if (layer.type === "text") {
    const metrics = measureText?.(String(layer.text ?? ""), {
      fontSize: finite(layer.fontSize, 16),
      fontFamily: layer.fontFamily,
      fontWeight: layer.fontWeight,
      letterSpacing: finite(layer.letterSpacing),
    });
    if (
      Number.isFinite(metrics?.width) &&
      Number.isFinite(metrics?.ascent) &&
      Number.isFinite(metrics?.descent)
    ) {
      localVisual = rect(
        0,
        finite(layer.fontSize, 16) - metrics.ascent,
        metrics.width,
        metrics.ascent + metrics.descent,
      );
      measurementVisualComplete = true;
    }
  } else if (["scene-plate", "rect", "ellipse"].includes(layer.type)) {
    localVisual = rect(0, 0, layer.width, layer.height);
    measurementVisualComplete = true;
  } else if (layer.type === "composition") {
    const supplied = getVisualBounds?.(layer);
    if (isBounds(supplied)) {
      localVisual = rect(
        supplied.x,
        supplied.y,
        supplied.width,
        supplied.height,
      );
      measurementVisualComplete = true;
      measurementApproximate = false;
    }
  }

  const suppliedEffectBounds = getEffectBounds?.(layer),
    mappedEffectBounds =
      layer.type === "composition" && isBounds(suppliedEffectBounds)
        ? rect(
            suppliedEffectBounds.x,
            suppliedEffectBounds.y,
            suppliedEffectBounds.width,
            suppliedEffectBounds.height,
          )
        : mapSourceBounds(measurement?.effectBounds, source, sourceDisplay),
    measuredEffect = mappedEffectBounds ?? localVisual;
  const effects = effectReach(layer.effects);
  let localEffect = expand(measuredEffect, effects.reach + effectExpansion);
  if (!effects.complete) localEffect = expand(localEffect, 0);
  const center = {
    x: layer.x + layer.width / 2,
    y: layer.y + layer.height / 2,
  };
  const toDocument = (bounds) =>
    rotatedBounds(
      rect(layer.x + bounds.x, layer.y + bounds.y, bounds.width, bounds.height),
      layer.rotation,
      center,
    );

  return {
    source,
    frame,
    visual: localVisual,
    effect: localEffect,
    document: {
      source: toDocument(sourceDisplay),
      frame: rotatedBounds(frame, layer.rotation),
      visual: toDocument(localVisual),
      effect: toDocument(localEffect),
    },
    completeness: {
      visual: measurementVisualComplete,
      effects: effects.complete && measurement?.effectComplete !== false,
      vectorGeometry: layer.type === "vector" ? measurementVisualComplete : null,
      rasterAlpha:
        layer.type === "image"
          ? measurement?.visualComplete === true
          : null,
      approximate: measurementApproximate,
      unsupported: measuredUnsupported,
    },
  };
}
