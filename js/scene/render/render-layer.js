import { createSvgNode } from "./create-svg-node.js";
import { renderVectorLayer } from "./render-vector-layer.js";
import { renderImageLayer } from "./render-image-layer.js";
import { resolveVectorPresetSmartObject } from "../model/create-vector-preset-smart-object.js";
import { resolveCompositionSmartObject } from "../model/create-composition-smart-object.js";
export function renderLayer(
  layer,
  selected = false,
  assets = [],
  renderOptions = {},
) {
  if (!layer.visible) return null;
  if (layer.type === "vector") {
    const linked = resolveVectorPresetSmartObject(renderOptions.project, layer);
    return renderVectorLayer(linked?.layer ?? layer, selected);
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
    const linked = resolveCompositionSmartObject(renderOptions.project, layer);
    return (
      renderOptions.renderComposition?.(
        linked?.layer ?? layer,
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
