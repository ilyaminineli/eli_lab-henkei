import { createSvgNode } from "../render/create-svg-node.js";
export function renderTransformControls(svg, layer, guides = []) {
  if (!layer) return;
  const group = createSvgNode("g", {
    class: "transform-controls",
    "pointer-events": "all",
  });
  const x = layer.x,
    y = layer.y,
    w = layer.width,
    h = layer.height;
  for (const guide of guides) {
    if (guide.axis === "x")
      group.append(
        createSvgNode("line", {
          x1: guide.position,
          y1: 0,
          x2: guide.position,
          y2: Number(svg.viewBox.baseVal.height),
          class: "smart-guide",
        }),
      );
    else
      group.append(
        createSvgNode("line", {
          x1: 0,
          y1: guide.position,
          x2: Number(svg.viewBox.baseVal.width),
          y2: guide.position,
          class: "smart-guide",
        }),
      );
  }
  group.append(
    createSvgNode("rect", {
      x,
      y,
      width: w,
      height: h,
      fill: "none",
      stroke: "var(--selection)",
      "stroke-width": 1.5,
      "vector-effect": "non-scaling-stroke",
      "pointer-events": "none",
    }),
  );
  const points = [
    ["nw", x, y],
    ["n", x + w / 2, y],
    ["ne", x + w, y],
    ["e", x + w, y + h / 2],
    ["se", x + w, y + h],
    ["s", x + w / 2, y + h],
    ["sw", x, y + h],
    ["w", x, y + h / 2],
  ];
  for (const [handle, cx, cy] of points)
    group.append(
      createSvgNode("rect", {
        x: cx - 5,
        y: cy - 5,
        width: 10,
        height: 10,
        rx: 1,
        fill: "var(--panel)",
        stroke: "var(--selection)",
        "stroke-width": 1.5,
        "vector-effect": "non-scaling-stroke",
        class: "transform-handle",
        "data-transform-handle": handle,
      }),
    );
  const top = x + w / 2,
    rotY = y - 28;
  group.append(
    createSvgNode("line", {
      x1: top,
      y1: y,
      x2: top,
      y2: rotY,
      stroke: "var(--selection)",
      "stroke-width": 1.5,
      "vector-effect": "non-scaling-stroke",
      "pointer-events": "none",
    }),
  );
  group.append(
    createSvgNode("circle", {
      cx: top,
      cy: rotY,
      r: 5,
      fill: "var(--panel)",
      stroke: "var(--selection)",
      "stroke-width": 1.5,
      "vector-effect": "non-scaling-stroke",
      class: "transform-handle",
      "data-transform-handle": "rotate",
    }),
  );
  svg.append(group);
}
