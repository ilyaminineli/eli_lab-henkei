import { createSvgNode } from "./create-svg-node.js";
import { renderVectorLayer } from "./render-vector-layer.js";
import { renderImageLayer } from "./render-image-layer.js";
import { resolveEditableDefinition } from "../model/resolve-editable-definition.js";
export function renderLayer(
  layer,
  selected = false,
  assets = [],
  renderOptions = {},
) {
  if (!layer || layer.visible === false) return null;
  if (layer.type === "group") {
    const group = createSvgNode("g", {
      transform:
        "translate(" + Number(layer.x) + " " + Number(layer.y) + ") rotate(" +
        Number(layer.rotation ?? 0) + " " +
        Number(layer.width) / 2 + " " + Number(layer.height) / 2 + ")",
      opacity: layer.opacity ?? 1,
      "data-group-isolation": layer.isolation ?? "isolated",
      "data-group-blend-mode": layer.blendMode ?? "source-over",
    });
    group.dataset.layerId = layer.id;
    for (const child of layer.children ?? []) {
      const childNode = renderLayer(
        child,
        child.id === renderOptions.selectedLayerId,
        assets,
        renderOptions,
      );
      if (childNode) group.append(childNode);
    }
    if (selected) {
      group.append(createSvgNode("rect", {
        x: 0, y: 0, width: layer.width, height: layer.height,
        fill: "none", stroke: "var(--selection)", "stroke-width": 2,
        "vector-effect": "non-scaling-stroke", "pointer-events": "none",
      }));
    }
    return group;
  }
  if (layer.type === "vector") {
    const linked = resolveEditableDefinition(renderOptions.project, layer);
    return renderVectorLayer(
      linked?.status === "resolved" ? linked.effectiveLayer : layer,
      selected,
    );
  }
  if (layer.type === "image")
    return renderImageLayer(
      layer,
      assets.find((asset) => asset.id === layer.assetId),
      selected,
    );
  if (layer.type === "scene-plate")
    return (
      renderOptions.renderScenePlate?.(layer, selected, renderOptions) ?? null
    );
  if (layer.type === "composition") {
    const linked = resolveEditableDefinition(renderOptions.project, layer);
    return (
      renderOptions.renderComposition?.(
        linked?.status === "resolved" ? linked.effectiveLayer : layer,
        selected,
        renderOptions,
        assets,
      ) ?? null
    );
  }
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
    node.setAttribute("stroke", "var(--selection)");
    node.setAttribute("stroke-width", "2");
    node.setAttribute("vector-effect", "non-scaling-stroke");
  }
  if (Number(layer.rotation ?? 0) !== 0) {
    const group = createSvgNode("g", {
      transform:
        "rotate(" +
        layer.rotation +
        " " +
        (layer.x + layer.width / 2) +
        " " +
        (layer.y + layer.height / 2) +
        ")",
    });
    group.dataset.layerId = layer.id;
    group.append(node);
    return group;
  }
  return node;
}
