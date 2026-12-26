import { parseSvgPathBounds } from "./parse-svg-path-bounds.js";

function numeric(value, fallback = 0) {
  const number = Number(value ?? fallback);
  if (!Number.isFinite(number)) throw new TypeError("Vector geometry values must be finite.");
  return number;
}
function boundsFromPoints(points) {
  if (!points.length) return null;
  const xs = points.map((point) => point.x), ys = points.map((point) => point.y);
  const left = Math.min(...xs), top = Math.min(...ys);
  return { x: left, y: top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}
function expand(rect, amount) {
  return { x: rect.x - amount, y: rect.y - amount, width: rect.width + amount * 2, height: rect.height + amount * 2 };
}
function textBounds(element, metricsAdapter) {
  const text = String(element.text ?? "");
  const fontSize = numeric(element.fontSize, 16);
  const fontFamily = String(element.fontFamily ?? "sans-serif");
  const fontWeight = String(element.fontWeight ?? "400");
  const metrics = typeof metricsAdapter === "function"
    ? metricsAdapter({ text, fontFamily, fontSize, fontWeight, letterSpacing: numeric(element.letterSpacing, 0), element })
    : null;
  const approximate = !metrics;
  const width = numeric(metrics?.width, Array.from(text).length * fontSize * 0.62 + Math.max(0, Array.from(text).length - 1) * numeric(element.letterSpacing, 0));
  const leftBearing = numeric(metrics?.actualBoundingBoxLeft, 0);
  const rightBearing = numeric(metrics?.actualBoundingBoxRight, width);
  const ascent = numeric(metrics?.actualBoundingBoxAscent ?? metrics?.ascent, fontSize * 0.8);
  const descent = numeric(metrics?.actualBoundingBoxDescent ?? metrics?.descent, fontSize * 0.2);
  const anchor = element.textAnchor ?? element["text-anchor"] ?? "start";
  const offset = anchor === "middle" ? -width / 2 : anchor === "end" ? -width : 0;
  const x = numeric(element.x) + offset - leftBearing;
  const y = numeric(element.y) - ascent;
  return { bounds: { x, y, width: Math.max(width, leftBearing + rightBearing), height: ascent + descent }, approximate };
}
function geometryFor(element, textMetrics) {
  const n = (key, fallback) => numeric(element[key], fallback);
  if (element.type === "rect") {
    const x = n("x", 0), y = n("y", 0), width = n("width", 0), height = n("height", 0);
    if (width < 0 || height < 0) throw new RangeError("Vector rectangle dimensions cannot be negative.");
    return { x, y, width, height };
  }
  if (element.type === "line")
    return boundsFromPoints([{ x: n("x1", 0), y: n("y1", 0) }, { x: n("x2", 0), y: n("y2", 0) }]);
  if (element.type === "circle") {
    const r = n("r", 0); if (r < 0) throw new RangeError("Circle radius cannot be negative.");
    return { x: n("cx", 0) - r, y: n("cy", 0) - r, width: 2 * r, height: 2 * r };
  }
  if (element.type === "ellipse") {
    const rx = n("rx", 0), ry = n("ry", 0);
    if (rx < 0 || ry < 0) throw new RangeError("Ellipse radii cannot be negative.");
    return { x: n("cx", 0) - rx, y: n("cy", 0) - ry, width: 2 * rx, height: 2 * ry };
  }
  if (element.type === "polygon") {
    if (!Array.isArray(element.points) || !element.points.length) throw new TypeError("Polygon requires points.");
    return boundsFromPoints(element.points.map((point) => ({ x: numeric(point.x), y: numeric(point.y) })));
  }
  if (element.type === "path") return parseSvgPathBounds(element.d);
  if (element.type === "text") return textBounds(element, textMetrics).bounds;
  return null;
}

export function measureVectorElements(elements, { textMetrics } = {}) {
  if (!Array.isArray(elements)) throw new TypeError("Vector elements must be an array.");
  const measured = [], unsupported = [];
  let approximate = false;
  for (let index = 0; index < elements.length; index++) {
    const element = elements[index];
    if (!element || typeof element !== "object" || Number(element.opacity ?? 1) <= 0 || element.visibility === "hidden")
      continue;
    const raw = geometryFor(element, textMetrics);
    if (!raw) { unsupported.push({ index, type: element.type ?? "unknown" }); continue; }
    if (![raw.x, raw.y, raw.width, raw.height].every(Number.isFinite)) {
      unsupported.push({ index, type: element.type ?? "unknown" }); continue;
    }
    if (element.type === "text" && typeof textMetrics !== "function") approximate = true;
    const hasStroke = element.stroke != null && element.stroke !== "none";
    const strokeWidth = hasStroke ? Math.max(0, numeric(element.strokeWidth, 1)) : 0;
    const miterLimit = hasStroke && (element.strokeLinejoin ?? element["stroke-linejoin"]) === "miter"
      ? Math.max(1, numeric(element.strokeMiterlimit ?? element["stroke-miterlimit"], 4)) : 1;
    const strokeExpansion = strokeWidth * 0.5 * miterLimit;
    measured.push({
      index, type: element.type,
      visualBounds: expand(raw, strokeExpansion),
      effectBounds: expand(raw, strokeExpansion),
    });
  }
  const visualBounds = boundsFromPoints(measured.flatMap((entry) => [
    { x: entry.visualBounds.x, y: entry.visualBounds.y },
    { x: entry.visualBounds.x + entry.visualBounds.width, y: entry.visualBounds.y + entry.visualBounds.height },
  ]));
  const complete = unsupported.length === 0;
  return Object.freeze({
    visualBounds: complete && visualBounds ? Object.freeze(visualBounds) : null,
    effectBounds: complete && visualBounds ? Object.freeze({ ...visualBounds }) : null,
    partialBounds: visualBounds ? Object.freeze(visualBounds) : null,
    measuredElements: Object.freeze(measured.map((entry) => Object.freeze(entry))),
    unsupported: Object.freeze(unsupported.map((entry) => Object.freeze(entry))),
    complete,
    approximate,
    source: "vector-element-geometry",
  });
}
