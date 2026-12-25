import { createSvgNode } from "./create-svg-node.js";
const allowedAttributes = new Set([
  "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry",
  "width", "height", "fill", "stroke", "stroke-width", "opacity",
  "font-size", "font-weight", "letter-spacing", "text-anchor"
]);
function renderElement(element) {
  const tag = element.type === "circle" ? "circle" : element.type;
  const attributes = {};
  for (const [key, value] of Object.entries(element)) {
    if (key === "type" || key === "text" || key === "points") continue;
    const attribute = key.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
    if (allowedAttributes.has(attribute)) attributes[attribute] = value;
  }
  if (element.type === "polygon")
    attributes.points = element.points.map(({ x, y }) => x + "," + y).join(" ");
  const node = createSvgNode(tag, attributes);
  if (element.type === "text") node.textContent = element.text ?? "";
  return node;
}
export function renderVectorLayer(layer, selected = false) {
  const group = createSvgNode("g", {
    transform: "translate(" + layer.x + " " + layer.y + ")",
    opacity: layer.opacity
  });
  for (const element of layer.elements ?? []) group.append(renderElement(element));
  if (selected) {
    const outline = createSvgNode("rect", {
      x: 0, y: 0, width: layer.width, height: layer.height,
      fill: "none", stroke: "#78c994", "stroke-width": 2,
      "vector-effect": "non-scaling-stroke", "pointer-events": "none"
    });
    group.append(outline);
  }
  group.dataset.layerId = layer.id;
  return group;
}
