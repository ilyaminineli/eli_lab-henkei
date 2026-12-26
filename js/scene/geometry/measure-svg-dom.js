const NON_VISUAL = new Set(["defs", "clipPath", "mask", "pattern", "marker", "linearGradient", "radialGradient", "filter", "symbol", "metadata", "title", "desc", "style", "script"]);

function unsupportedFeatures(root) {
  const features = [];
  for (const element of root.querySelectorAll("*")) {
    if (element.localName === "foreignObject") features.push("foreignObject");
    if (element.hasAttribute("clip-path")) features.push("clip-path");
    if (element.hasAttribute("mask")) features.push("mask");
    if (element.hasAttribute("filter")) features.push("filter");
    if (element.hasAttribute("vector-effect")) features.push("vector-effect");
    if (element.hasAttribute("stroke") && element.getAttribute("stroke") !== "none")
      features.push("stroke-bounds-may-be-approximate");
  }
  return [...new Set(features)];
}

export function measureSvgDom(source, { documentRef = globalThis.document } = {}) {
  if (!documentRef || typeof documentRef.createElementNS !== "function")
    throw new Error("SVG DOM measurement requires a browser document.");
  const Parser = documentRef.defaultView?.DOMParser ?? globalThis.DOMParser;
  if (typeof Parser !== "function") throw new Error("SVG DOMParser is unavailable.");
  const parsed = new Parser().parseFromString(source, "image/svg+xml");
  if (parsed.querySelector("parsererror")) throw new TypeError("SVG document could not be parsed.");
  const sourceRoot = parsed.documentElement;
  if (sourceRoot.localName !== "svg") throw new TypeError("SVG root element was not found.");
  if (!documentRef.body) throw new Error("SVG measurement requires a document body.");
  const host = documentRef.createElement("div");
  host.setAttribute("aria-hidden", "true");
  Object.assign(host.style, {
    position: "fixed", left: "-100000px", top: "0",
    width: "0", height: "0", overflow: "hidden", visibility: "hidden",
    pointerEvents: "none",
  });
  const svg = documentRef.importNode(sourceRoot, true);
  host.appendChild(svg);
  documentRef.body.appendChild(host);
  try {
    const unsupported = unsupportedFeatures(svg);
    let rect;
    try {
      rect = svg.getBBox({ fill: true, stroke: true, markers: true, clipped: false });
    } catch {
      rect = svg.getBBox();
      unsupported.push("stroke-bounds-not-included");
    }
    const valid = rect && [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite);
    const visualBounds = valid && (rect.width > 0 || rect.height > 0)
      ? Object.freeze({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })
      : null;
    return Object.freeze({
      visualBounds, effectBounds: visualBounds,
      complete: unsupported.length === 0,
      unsupported: Object.freeze([...new Set(unsupported)]),
      measuredElements: svg.querySelectorAll("*").length,
      source: "browser-svg-dom",
      coordinateSpace: "svg-user-space",
    });
  } finally { host.remove(); }
}
