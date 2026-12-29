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
  "transform",
  "clip-path",
  "mask",
]);
function rewriteLocalPaint(value, definitionIds) {
  if (typeof value !== "string") return value;
  return value.replace(
    /url\(\s*(['"]?)#([^)'"\s]+)\1\s*\)/g,
    (match, _quote, sourceId) => {
      const targetId = definitionIds.get(sourceId);
      return targetId ? "url(#" + targetId + ")" : match;
    },
  );
}

function renderDefinitions(definitions, layer) {
  const ids = new Map();
  const prefix =
    "henkei-" + String(layer.id).replace(/[^A-Za-z0-9_-]/g, "-") + "-";
  for (const definition of definitions ?? [])
    ids.set(definition.sourceId, prefix + definition.id);
  if (!ids.size) return { node: null, ids };
  const defs = createSvgNode("defs", {});
  for (const definition of definitions) {
    const node = createSvgNode(definition.type, {
      ...definition.attrs,
      id: ids.get(definition.sourceId),
    });
    if (definition.type === "clipPath" || definition.type === "mask") {
      for (const child of definition.children ?? [])
        node.append(renderElement(child, layer, ids));
    } else {
      for (const stop of definition.stops ?? [])
        node.append(
          createSvgNode("stop", {
            offset: stop.offset,
            "stop-color": stop.stopColor,
            "stop-opacity": stop.stopOpacity,
          }),
        );
    }
    defs.append(node);
  }
  return { node: defs, ids };
}

function renderElement(element, layer, definitionIds = new Map()) {
  const tag =
      element.type === "circle"
        ? "circle"
        : element.type === "group"
          ? "g"
          : element.type,
    attributes = {};
  for (const [key, value] of Object.entries(element)) {
    if (["type", "text", "points", "role", "children"].includes(key)) continue;
    const attribute = key.replace(
      /[A-Z]/g,
      (letter) => "-" + letter.toLowerCase(),
    );
    if (allowedAttributes.has(attribute))
      attributes[attribute] =
        attribute === "fill" ||
        attribute === "stroke" ||
        attribute === "clip-path" ||
        attribute === "mask"
          ? rewriteLocalPaint(value, definitionIds)
          : value;
  }
  if (element.role === "ink-fill") attributes.fill = layer.fill;
  if (element.role === "ink-stroke") attributes.stroke = layer.fill;
  if (element.type === "polygon")
    attributes.points = element.points.map(({ x, y }) => x + "," + y).join(" ");
  const node = createSvgNode(tag, attributes);
  if (element.type === "group") {
    for (const child of element.children ?? [])
      node.append(renderElement(child, layer, definitionIds));
  }
  if (element.type === "text") node.textContent = element.text ?? "";
  return node;
}
export function renderVectorLayer(layer, selected = false) {
  const scaleX = layer.width / (layer.sourceWidth ?? layer.width),
    scaleY = layer.height / (layer.sourceHeight ?? layer.height);
  const outer = createSvgNode("g", {
    transform:
      "translate(" +
      layer.x +
      " " +
      layer.y +
      ") rotate(" +
      Number(layer.rotation ?? 0) +
      " " +
      layer.width / 2 +
      " " +
      layer.height / 2 +
      ")",
    opacity: layer.opacity,
  });
  const { node: definitions, ids: definitionIds } = renderDefinitions(
    layer.definitions ?? [],
    layer,
  );
  if (definitions) outer.append(definitions);
  const inner = createSvgNode("g", {
    transform: "scale(" + scaleX + " " + scaleY + ")",
  });
  for (const element of layer.elements ?? [])
    inner.append(renderElement(element, layer, definitionIds));
  if (selected)
    inner.append(
      createSvgNode("rect", {
        x: 0,
        y: 0,
        width: layer.sourceWidth ?? layer.width,
        height: layer.sourceHeight ?? layer.height,
        fill: "none",
        stroke: "var(--selection)",
        "stroke-width": 2,
        "vector-effect": "non-scaling-stroke",
        "pointer-events": "none",
      }),
    );
  outer.append(inner);
  outer.dataset.layerId = layer.id;
  return outer;
}
