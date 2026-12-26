import { createSvgNode } from "./create-svg-node.js";
const allowedAttributes = new Set([
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "d",
  "width",
  "height",
  "fill",
  "stroke",
  "stroke-width",
  "opacity",
  "font-size",
  "font-weight",
  "letter-spacing",
  "text-anchor",
  "stroke-dasharray",
  "stroke-linecap",
  "stroke-linejoin",
]);
function renderElement(element, layer) {
  const tag = element.type === "circle" ? "circle" : element.type;
  const attributes = {};
  for (const [key, value] of Object.entries(element)) {
    if (["type", "text", "points", "role"].includes(key)) continue;
    const attribute = key.replace(
      /[A-Z]/g,
      (letter) => "-" + letter.toLowerCase(),
    );
    if (allowedAttributes.has(attribute)) attributes[attribute] = value;
  }
  if (element.role === "ink-fill") attributes.fill = layer.fill;
  if (element.role === "ink-stroke") attributes.stroke = layer.fill;
  if (element.type === "polygon")
    attributes.points = element.points.map(({ x, y }) => x + "," + y).join(" ");
  const node = createSvgNode(tag, attributes);
  if (element.type === "text") node.textContent = element.text ?? "";
  return node;
}
export function renderVectorLayer(layer, selected = false) {
  const scaleX = layer.width / (layer.sourceWidth ?? layer.width);
  const scaleY = layer.height / (layer.sourceHeight ?? layer.height);
  const group = createSvgNode("g", {
    transform:
      "translate(" +
      layer.x +
      " " +
      layer.y +
      ") scale(" +
      scaleX +
      " " +
      scaleY +
      ")",
    opacity: layer.opacity,
  });
  for (const element of layer.elements ?? [])
    group.append(renderElement(element, layer));
  if (selected) {
    group.append(
      createSvgNode("rect", {
        x: 0,
        y: 0,
        width: layer.sourceWidth ?? layer.width,
        height: layer.sourceHeight ?? layer.height,
        fill: "none",
        stroke: "#78c994",
        "stroke-width": 2,
        "vector-effect": "non-scaling-stroke",
        "pointer-events": "none",
      }),
    );
  }
  group.dataset.layerId = layer.id;
  return group;
}
