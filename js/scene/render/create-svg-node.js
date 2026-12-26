const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
export function createSvgNode(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NAMESPACE, tag);
  for (const [key, value] of Object.entries(attributes))
    if (value !== undefined && value !== null)
      node.setAttribute(key, String(value));
  return node;
}
