import { createSvgNode } from "./create-svg-node.js";
import { renderVectorLayer } from "./render-vector-layer.js";
export function renderLayer(layer, selected = false) {
  if (!layer.visible) return null;
  if (layer.type === "vector") return renderVectorLayer(layer, selected);
  let node;
  if (layer.type === "rect")
    node = createSvgNode("rect", {
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      fill: layer.fill,
      opacity: layer.opacity,
    });
  else if (layer.type === "ellipse")
    node = createSvgNode("ellipse", {
      cx: layer.x + layer.width / 2,
      cy: layer.y + layer.height / 2,
      rx: layer.width / 2,
      ry: layer.height / 2,
      fill: layer.fill,
      opacity: layer.opacity,
    });
  else if (layer.type === "text") {
    node = createSvgNode("text", {
      x: layer.x,
      y: layer.y + layer.fontSize,
      fill: layer.fill,
      "font-size": layer.fontSize,
      opacity: layer.opacity,
    });
    node.textContent = layer.text ?? "";
  } else return null;
  node.dataset.layerId = layer.id;
  if (selected) {
    node.setAttribute("stroke", "#78c994");
    node.setAttribute("stroke-width", "2");
    node.setAttribute("vector-effect", "non-scaling-stroke");
  }
  return node;
}
