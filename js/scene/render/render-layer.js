import { createSvgNode } from "./create-svg-node.js";
import { renderVectorLayer } from "./render-vector-layer.js";
import { renderImageLayer } from "./render-image-layer.js";
import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import { resolveEditableDefinition } from "../model/resolve-editable-definition.js";

function svgDefinitionId(kind, layerId) {
  const encoded = Array.from(String(layerId), (character) =>
    character.codePointAt(0).toString(16),
  ).join("-");
  return "henkei-group-" + kind + "-" + encoded;
}
function groupShapeNode(shape, { mask = false } = {}) {
  const opacity = shape.opacity ?? 1,
    fill = mask ? (shape.fill ?? "#ffffff") : "#ffffff";
  if (shape.type === "rect")
    return createSvgNode("rect", {
      x: shape.x,
      y: shape.y,
      width: shape.width,
      height: shape.height,
      rx: shape.rx,
      fill,
      opacity,
    });
  if (shape.type === "ellipse")
    return createSvgNode("ellipse", {
      cx: shape.x + shape.width / 2,
      cy: shape.y + shape.height / 2,
      rx: shape.width / 2,
      ry: shape.height / 2,
      fill,
      opacity,
    });
  if (shape.type === "path")
    return createSvgNode("path", { d: shape.d, fill, opacity });
  return null;
}
function appendGroupClip(defs, layer, compositing) {
  const shape = layer.clip?.shape;
  if (!shape) return;
  const id = svgDefinitionId("clip", layer.id);
  const clip = createSvgNode("clipPath", {
    id,
    clipPathUnits: "userSpaceOnUse",
  });
  clip.append(groupShapeNode(shape));
  defs.append(clip);
  compositing.setAttribute("clip-path", "url(#" + id + ")");
}
function appendGroupMask(defs, layer, compositing) {
  const descriptor = layer.mask;
  if (!descriptor?.shape) return;
  const id = svgDefinitionId("mask", layer.id);
  const mask = createSvgNode("mask", {
    id,
    maskUnits: "userSpaceOnUse",
    maskContentUnits: "userSpaceOnUse",
    x: 0,
    y: 0,
    width: layer.width,
    height: layer.height,
    "mask-type": descriptor.mode,
    style: "mask-type: " + descriptor.mode + ";",
  });
  mask.append(groupShapeNode(descriptor.shape, { mask: true }));
  defs.append(mask);
  compositing.setAttribute("mask", "url(#" + id + ")");
}
function appendGroupEffects(defs, layer, compositing) {
  const effects = normalizeRenderEffectStack(layer.effects ?? []).filter(
    (effect) => effect.enabled,
  );
  if (!effects.length) return;
  const id = svgDefinitionId("filter", layer.id);
  const filter = createSvgNode("filter", {
    id,
    filterUnits: "objectBoundingBox",
    primitiveUnits: "userSpaceOnUse",
    x: "-50%",
    y: "-50%",
    width: "200%",
    height: "200%",
  });
  let input = "SourceGraphic";
  effects.forEach((effect, index) => {
    const result = "henkei-group-effect-" + index;
    if (effect.type === "blur")
      filter.append(
        createSvgNode("feGaussianBlur", {
          in: input,
          stdDeviation: effect.parameters.radius,
          result,
        }),
      );
    else if (effect.type === "drop-shadow")
      filter.append(
        createSvgNode("feDropShadow", {
          in: input,
          dx: effect.parameters.dx,
          dy: effect.parameters.dy,
          stdDeviation: effect.parameters.radius,
          "flood-color": effect.parameters.color,
          "flood-opacity": effect.parameters.opacity,
          result,
        }),
      );
    input = result;
  });
  defs.append(filter);
  compositing.setAttribute("filter", "url(#" + id + ")");
}
export function renderLayer(
  layer,
  selected = false,
  assets = [],
  renderOptions = {},
) {
  if (!layer || layer.visible === false) return null;
  if (layer.type === "group") {
    const outer = createSvgNode("g", {
      transform:
        "translate(" +
        Number(layer.x) +
        " " +
        Number(layer.y) +
        ") rotate(" +
        Number(layer.rotation ?? 0) +
        " " +
        Number(layer.width) / 2 +
        " " +
        Number(layer.height) / 2 +
        ")",
    });
    outer.dataset.layerId = layer.id;
    const compositing = createSvgNode("g", {
      opacity: layer.opacity ?? 1,
      style:
        "mix-blend-mode: " +
        ((layer.blendMode ?? "source-over") === "source-over"
          ? "normal"
          : layer.blendMode) +
        "; isolation: " +
        ((layer.isolation ?? "isolated") === "isolated" ? "isolate" : "auto") +
        ";",
      "data-group-isolation": layer.isolation ?? "isolated",
      "data-group-blend-mode": layer.blendMode ?? "source-over",
    });
    const defs = createSvgNode("defs");
    appendGroupClip(defs, layer, compositing);
    appendGroupMask(defs, layer, compositing);
    appendGroupEffects(defs, layer, compositing);
    compositing.append(defs);
    for (const child of layer.children ?? []) {
      const childNode = renderLayer(
        child,
        child.id === renderOptions.selectedLayerId,
        assets,
        renderOptions,
      );
      if (childNode) compositing.append(childNode);
    }
    outer.append(compositing);
    // The selection frame must remain visible outside the group's visual boundary.
    if (selected)
      outer.append(
        createSvgNode("rect", {
          x: 0,
          y: 0,
          width: layer.width,
          height: layer.height,
          fill: "none",
          stroke: "var(--selection)",
          "stroke-width": 2,
          "vector-effect": "non-scaling-stroke",
          "pointer-events": "none",
        }),
      );
    return outer;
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
