const finite = (value, fallback = 0) =>
  Number.isFinite(Number(value)) ? Number(value) : fallback;

function clean(value) {
  const rounded = Math.round(value);
  return Math.abs(value - rounded) < 1e-9 ? rounded : value;
}
function rect(x, y, width, height) {
  return { x: clean(x), y: clean(y), width: clean(Math.max(0, width)), height: clean(Math.max(0, height)) };
}
function union(a, b) {
  if (!a) return b;
  if (!b) return a;
  const left = Math.min(a.x, b.x), top = Math.min(a.y, b.y);
  const right = Math.max(a.x + a.width, b.x + b.width);
  const bottom = Math.max(a.y + a.height, b.y + b.height);
  return rect(left, top, right - left, bottom - top);
}
function expand(bounds, amount) {
  const reach = Math.max(0, finite(amount));
  return rect(bounds.x - reach, bounds.y - reach, bounds.width + reach * 2, bounds.height + reach * 2);
}
function elementBounds(element, options) {
  const n = (key) => finite(element[key]);
  const stroke = Math.max(0, n("stroke-width")) / 2;
  let bounds = null;
  switch (element.type) {
    case "rect": bounds = rect(n("x"), n("y"), n("width"), n("height")); break;
    case "circle": bounds = rect(n("cx") - n("r"), n("cy") - n("r"), n("r") * 2, n("r") * 2); break;
    case "ellipse": bounds = rect(n("cx") - n("rx"), n("cy") - n("ry"), n("rx") * 2, n("ry") * 2); break;
    case "line": bounds = rect(Math.min(n("x1"), n("x2")), Math.min(n("y1"), n("y2")), Math.abs(n("x2") - n("x1")), Math.abs(n("y2") - n("y1"))); break;
    case "polygon": {
      const points = Array.isArray(element.points) ? element.points : [];
      if (points.length) {
        const xs = points.map((p) => finite(p.x)), ys = points.map((p) => finite(p.y));
        bounds = rect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      }
      break;
    }
    case "text": {
      const size = Math.max(0, n("font-size") || 16), text = String(element.text ?? "");
      const measured = options.measureText?.(text, { fontSize: size, fontFamily: element.fontFamily, fontWeight: element["font-weight"], letterSpacing: n("letter-spacing") });
      const width = Number.isFinite(measured?.width) ? measured.width :
        [...text].reduce((sum, char) => sum + size * (/\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}/u.test(char) ? 1 : 0.58), 0) +
        Math.max(0, [...text].length - 1) * n("letter-spacing");
      const anchor = element["text-anchor"] ?? "start";
      const x = n("x") - (anchor === "middle" ? width / 2 : anchor === "end" ? width : 0);
      bounds = rect(x, n("y") - size * 0.82, width, size);
      break;
    }
    default: return null;
  }
  return stroke ? expand(bounds, stroke) : bounds;
}
function vectorContentBounds(layer, options) {
  let bounds = null, complete = true;
  for (const element of layer.elements ?? []) {
    const current = elementBounds(element, options);
    if (current) bounds = union(bounds, current);
    else complete = false;
  }
  return { bounds, complete };
}
function rotatedBounds(bounds, rotation = 0, center = null) {
  const angle = finite(rotation) * Math.PI / 180;
  if (!angle) return { ...bounds };
  const cx = center?.x ?? bounds.x + bounds.width / 2;
  const cy = center?.y ?? bounds.y + bounds.height / 2;
  const corners = [
    [bounds.x, bounds.y], [bounds.x + bounds.width, bounds.y],
    [bounds.x + bounds.width, bounds.y + bounds.height], [bounds.x, bounds.y + bounds.height],
  ].map(([x, y]) => {
    const dx = x - cx, dy = y - cy;
    return [cx + dx * Math.cos(angle) - dy * Math.sin(angle), cy + dx * Math.sin(angle) + dy * Math.cos(angle)];
  });
  const xs = corners.map(([x]) => x), ys = corners.map(([, y]) => y);
  return rect(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}
function effectReach(effects = []) {
  let reach = 0, complete = true;
  for (const effect of effects) {
    if (effect?.enabled === false) continue;
    const p = effect?.parameters ?? {};
    const keys = ["blurRadius", "blur", "radius", "spread", "strokeWidth", "shadowBlur"];
    const values = keys.filter((key) => p[key] != null).map((key) => finite(p[key], NaN));
    if (values.some((value) => !Number.isFinite(value) || value < 0)) complete = false;
    if (values.length) reach = Math.max(reach, ...values.filter(Number.isFinite));
    else if (effect?.type) complete = false;
    reach = Math.max(reach, Math.abs(finite(p.offsetX)), Math.abs(finite(p.offsetY)));
  }
  return { reach, complete };
}

/** Resolve source, stable frame, painted visual and effect bounds without mutating project data. */
export function resolveLayerBounds(layer, { asset = null, measureText } = {}) {
  if (!layer || !Number.isFinite(layer.x) || !Number.isFinite(layer.y) ||
      !Number.isFinite(layer.width) || !Number.isFinite(layer.height) ||
      layer.width < 0 || layer.height < 0) {
    throw new TypeError("Layer bounds require finite position and non-negative dimensions.");
  }
  const frame = rect(layer.x, layer.y, layer.width, layer.height);
  const source = rect(0, 0, finite(layer.sourceWidth, finite(asset?.intrinsicWidth, layer.width)),
    finite(layer.sourceHeight, finite(asset?.intrinsicHeight, layer.height)));
  let localVisual = rect(0, 0, layer.width, layer.height), visualComplete = false;
  if (layer.type === "vector") {
    const content = vectorContentBounds(layer, { measureText });
    if (content.bounds && content.complete) {
      const sx = layer.width / Math.max(1, finite(layer.sourceWidth, layer.width));
      const sy = layer.height / Math.max(1, finite(layer.sourceHeight, layer.height));
      localVisual = rect(content.bounds.x * sx, content.bounds.y * sy, content.bounds.width * sx, content.bounds.height * sy);
      visualComplete = true;
    } else {
      // A partial union can exclude unsupported path/curve content; retain the full artboard.
      visualComplete = false;
    }
  } else if (layer.type === "text") {
    const metrics = measureText?.(String(layer.text ?? ""), { fontSize: finite(layer.fontSize, 16), fontFamily: layer.fontFamily, fontWeight: layer.fontWeight, letterSpacing: finite(layer.letterSpacing) });
    if (Number.isFinite(metrics?.width) && Number.isFinite(metrics?.ascent) && Number.isFinite(metrics?.descent)) {
      localVisual = rect(0, finite(layer.fontSize, 16) - metrics.ascent, metrics.width, metrics.ascent + metrics.descent);
      visualComplete = true;
    }
  } else if (["image", "scene-plate", "composition", "rect", "ellipse"].includes(layer.type)) {
    visualComplete = layer.type !== "composition";
  }
  const effectInfo = effectReach(layer.effects);
  const localEffect = expand(localVisual, effectInfo.reach);
  const center = { x: layer.x + layer.width / 2, y: layer.y + layer.height / 2 };
  const toDocument = (bounds) => rotatedBounds(rect(layer.x + bounds.x, layer.y + bounds.y, bounds.width, bounds.height), layer.rotation, center);
  return {
    source, frame, visual: localVisual, effect: localEffect,
    document: {
      source: rotatedBounds(rect(layer.x, layer.y, source.width, source.height), layer.rotation, center),
      frame: rotatedBounds(frame, layer.rotation),
      visual: toDocument(localVisual),
      effect: toDocument(localEffect),
    },
    completeness: { visual: visualComplete, effects: effectInfo.complete, vectorGeometry: layer.type === "vector" ? visualComplete : null },
  };
}
