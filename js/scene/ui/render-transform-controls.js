import { createSvgNode } from "../render/create-svg-node.js";

export function renderTransformControls(
  svg,
  layer,
  guides = [],
  parentTransform = [1, 0, 0, 1, 0, 0],
) {
  if (!layer) return;
  const guideLayer = createSvgNode("g", {
    class: "transform-guides",
    "pointer-events": "none",
  });
  for (const guide of guides) {
    if (guide.axis === "x")
      guideLayer.append(
        createSvgNode("line", {
          x1: guide.position,
          y1: 0,
          x2: guide.position,
          y2: Number(svg.viewBox.baseVal.height),
          class: "smart-guide",
        }),
      );
    else
      guideLayer.append(
        createSvgNode("line", {
          x1: 0,
          y1: guide.position,
          x2: Number(svg.viewBox.baseVal.width),
          y2: guide.position,
          class: "smart-guide",
        }),
      );
  }
  svg.append(guideLayer);

  const parent = createSvgNode("g", {
    class: "transform-control-parent",
    transform: "matrix(" + parentTransform.join(" ") + ")",
    "pointer-events": "all",
  });
  const cx = layer.width / 2;
  const cy = layer.height / 2;
  const selected = createSvgNode("g", {
    class: "transform-control-frame",
    transform:
      "translate(" +
      layer.x +
      " " +
      layer.y +
      ") rotate(" +
      Number(layer.rotation ?? 0) +
      " " +
      cx +
      " " +
      cy +
      ")",
  });
  selected.append(
    createSvgNode("rect", {
      x: 0,
      y: 0,
      width: layer.width,
      height: layer.height,
      fill: "none",
      stroke: "var(--selection)",
      "stroke-width": 1.5,
      "vector-effect": "non-scaling-stroke",
      "pointer-events": "none",
    }),
  );
  const handles = [
    ["nw", 0, 0],
    ["n", cx, 0],
    ["ne", layer.width, 0],
    ["e", layer.width, cy],
    ["se", layer.width, layer.height],
    ["s", cx, layer.height],
    ["sw", 0, layer.height],
    ["w", 0, cy],
  ];
  for (const [name, hx, hy] of handles)
    selected.append(
      createSvgNode("rect", {
        x: hx - 5,
        y: hy - 5,
        width: 10,
        height: 10,
        rx: 1,
        fill: "var(--panel)",
        stroke: "var(--selection)",
        "stroke-width": 1.5,
        "vector-effect": "non-scaling-stroke",
        class: "transform-handle",
        "data-transform-handle": name,
      }),
    );
  const rotationY = -28;
  selected.append(
    createSvgNode("line", {
      x1: cx,
      y1: 0,
      x2: cx,
      y2: rotationY,
      stroke: "var(--selection)",
      "stroke-width": 1.5,
      "vector-effect": "non-scaling-stroke",
      "pointer-events": "none",
    }),
  );
  selected.append(
    createSvgNode("circle", {
      cx,
      cy: rotationY,
      r: 5,
      fill: "var(--panel)",
      stroke: "var(--selection)",
      "stroke-width": 1.5,
      "vector-effect": "non-scaling-stroke",
      class: "transform-handle",
      "data-transform-handle": "rotate",
    }),
  );
  parent.append(selected);
  svg.append(parent);
}
