import { createSvgNode } from "./create-svg-node.js";
import { renderLayer } from "./render-layer.js";
export function renderScene(svg, scene, selectedLayerId = null) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 " + scene.width + " " + scene.height);
  svg.setAttribute("aria-label", scene.name);
  for (const layer of scene.layers) {
    const node = renderLayer(layer, layer.id === selectedLayerId);
    if (node) svg.append(node);
  }
  if (scene.layers.length === 0) {
    const label = createSvgNode("text", {
      x: scene.width / 2,
      y: scene.height / 2,
      fill: "#687064",
      "font-size": 24,
      "text-anchor": "middle",
    });
    label.textContent = "EMPTY SCENE";
    svg.append(label);
  }
}
