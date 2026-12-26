const URL_REFERENCE_ATTRIBUTES = new Set([
  "fill",
  "stroke",
  "filter",
  "clip-path",
  "mask",
  "marker-start",
  "marker-mid",
  "marker-end",
  "cursor",
  "color-profile",
  "shape-inside",
  "shape-subtract",
]);

function isLocalFragmentUrl(value) {
  return /^url\(\s*(["']?)#[^\s)"']+\1\s*\)$/i.test(value);
}

function hasUnsafeUrlToken(attributeName, value) {
  if (!URL_REFERENCE_ATTRIBUTES.has(attributeName)) return false;
  // CSS escapes can spell "url" without containing that literal token. Any
  // backslash in a URL-capable presentation attribute is therefore rejected
  // unless the whole value is the simple local-fragment form below.
  return /url|\\/i.test(value) && !isLocalFragmentUrl(value);
}

export function sanitizeSvgMeasurementClone(root) {
  const removed = [];
  // Stylesheets are discarded rather than evaluated in the live document.
  // Their removal is reported so the caller never mistakes the result for
  // complete painted bounds when CSS affected visibility or geometry.
  for (const element of root.querySelectorAll(
    "script, foreignObject, animate, animateMotion, animateTransform, set, style, link",
  )) {
    removed.push(
      element.localName === "style" ? "stylesheet" : element.localName,
    );
    element.remove();
  }
  for (const element of [root, ...root.querySelectorAll("*")]) {
    for (const attribute of [...element.attributes]) {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim();
      if (name.startsWith("on")) {
        element.removeAttribute(attribute.name);
        removed.push("event-handler");
      } else if (name === "style") {
        // Inline CSS is discarded so escaped url() tokens and mixed local /
        // external references cannot trigger a fetch during measurement.
        element.removeAttribute(attribute.name);
        removed.push("inline-style");
      } else if (name === "xml:base") {
        element.removeAttribute(attribute.name);
        removed.push("external-base-uri");
      } else if ((name === "href" || name.endsWith(":href")) && value) {
        const safeFragment = value.startsWith("#");
        const safeRasterData = /^data:image\/(?:png|jpeg|gif|webp|avif);/i.test(
          value,
        );
        if (!safeFragment && !safeRasterData) {
          element.removeAttribute(attribute.name);
          removed.push("external-reference");
        }
      } else if (hasUnsafeUrlToken(name, value)) {
        element.removeAttribute(attribute.name);
        removed.push("external-style-resource");
      }
    }
  }
  return removed;
}

function unsupportedFeatures(root) {
  const features = [];
  for (const element of root.querySelectorAll("*")) {
    if (element.localName === "foreignObject") features.push("foreignObject");
    if (element.hasAttribute("clip-path")) features.push("clip-path");
    if (element.hasAttribute("mask")) features.push("mask");
    if (element.hasAttribute("filter")) features.push("filter");
    if (element.hasAttribute("vector-effect")) features.push("vector-effect");
    if (
      element.hasAttribute("stroke") &&
      element.getAttribute("stroke") !== "none"
    )
      features.push("stroke-bounds-may-be-approximate");
  }
  return [...new Set(features)];
}

export function measureSvgDom(
  source,
  { documentRef = globalThis.document } = {},
) {
  if (!documentRef || typeof documentRef.createElementNS !== "function")
    throw new Error("SVG DOM measurement requires a browser document.");
  const Parser = documentRef.defaultView?.DOMParser ?? globalThis.DOMParser;
  if (typeof Parser !== "function")
    throw new Error("SVG DOMParser is unavailable.");
  const parsed = new Parser().parseFromString(source, "image/svg+xml");
  if (parsed.querySelector("parsererror"))
    throw new TypeError("SVG document could not be parsed.");
  const sourceRoot = parsed.documentElement;
  if (sourceRoot.localName !== "svg")
    throw new TypeError("SVG root element was not found.");
  if (!documentRef.body)
    throw new Error("SVG measurement requires a document body.");
  const host = documentRef.createElement("div");
  host.setAttribute("aria-hidden", "true");
  Object.assign(host.style, {
    position: "fixed",
    left: "-100000px",
    top: "0",
    width: "0",
    height: "0",
    overflow: "hidden",
    visibility: "hidden",
    pointerEvents: "none",
  });
  const svg = documentRef.importNode(sourceRoot, true);
  const removedFeatures = sanitizeSvgMeasurementClone(svg);
  host.appendChild(svg);
  documentRef.body.appendChild(host);
  try {
    const unsupported = [...unsupportedFeatures(svg), ...removedFeatures];
    let rect;
    try {
      rect = svg.getBBox({
        fill: true,
        stroke: true,
        markers: true,
        clipped: false,
      });
    } catch {
      rect = svg.getBBox();
      unsupported.push("stroke-bounds-not-included");
    }
    const valid =
      rect && [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite);
    const visualBounds =
      valid && (rect.width > 0 || rect.height > 0)
        ? Object.freeze({
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
          })
        : null;
    return Object.freeze({
      visualBounds,
      effectBounds: visualBounds,
      complete: unsupported.length === 0,
      unsupported: Object.freeze([...new Set(unsupported)]),
      measuredElements: svg.querySelectorAll("*").length,
      source: "browser-svg-dom",
      coordinateSpace: "svg-user-space",
    });
  } finally {
    host.remove();
  }
}
