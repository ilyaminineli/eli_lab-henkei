import { createSvgNode } from "./create-svg-node.js";
export function renderImageLayer(layer, asset, selected = false) {
  if (!asset?.data) return null;
  const group = createSvgNode("g", {
    transform:
      "rotate(" +
      Number(layer.rotation ?? 0) +
      " " +
      (layer.x + layer.width / 2) +
      " " +
      (layer.y + layer.height / 2) +
      ")",
    opacity: layer.opacity ?? 1,
  });
  group.dataset.layerId = layer.id;
  group.append(
    createSvgNode("image", {
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height,
      href: asset.data,
      preserveAspectRatio:
        layer.preserveAspectRatio === false ? "none" : "xMidYMid meet",
    }),
  );
  if (selected)
    group.append(
      createSvgNode("rect", {
        x: layer.x,
        y: layer.y,
        width: layer.width,
        height: layer.height,
        fill: "none",
        stroke: "var(--selection)",
        "stroke-width": 2,
        "vector-effect": "non-scaling-stroke",
      }),
    );
  return group;
}
