import { createSvgNode } from "../render/create-svg-node.js";
export function renderTransformControls(svg, layer, guides = []) {
  if (!layer) return;
  const group = createSvgNode("g", {
      class: "transform-controls",
      "pointer-events": "all",
    }),
    x = layer.x,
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
  const cx = x + w / 2,
    cy = y + h / 2,
    selected = createSvgNode("g", {
      class: "transform-control-frame",
      transform: `rotate(${Number(layer.rotation ?? 0)} ${cx} ${cy})`,
    });
  selected.append(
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
  const handles = [
    ["nw", x, y],
    ["n", cx, y],
    ["ne", x + w, y],
    ["e", x + w, cy],
    ["se", x + w, y + h],
    ["s", cx, y + h],
    ["sw", x, y + h],
    ["w", x, cy],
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
  const rotationY = y - 28;
  selected.append(
    createSvgNode("line", {
      x1: cx,
      y1: y,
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
  group.append(selected);
  svg.append(group);
}
