import { createSvgNode } from "./create-svg-node.js";
import { renderLayer } from "./render-layer.js";
export function renderScene(
  svg,
  scene,
  selectedLayerId = null,
  assets = [],
  renderOptions = {},
) {
  svg.replaceChildren();
  svg.setAttribute("viewBox", "0 0 " + scene.width + " " + scene.height);
  svg.setAttribute("aria-label", scene.name);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  for (const layer of scene.layers) {
    const node = renderLayer(
      layer,
      layer.id === selectedLayerId,
      assets,
      { ...renderOptions, selectedLayerId },
    );
    if (node) svg.append(node);
  }
  if (
    scene.layers.length === 0 &&
    renderOptions.includeEmptyScenePlaceholder !== false
  ) {
    const label = createSvgNode("text", {
      x: scene.width / 2,
      y: scene.height / 2,
      fill: "var(--muted)",
      "font-size": 24,
      "text-anchor": "middle",
    });
    label.textContent = "EMPTY SCENE";
    svg.append(label);
  }
  if (renderOptions.includeEditorGuides !== false) {
    const frame = createSvgNode("g", {
      class: "document-frame-range",
      "aria-label": "Document frame range",
      "pointer-events": "none",
    });
    const inset = Math.min(scene.width, scene.height) * 0.05;
    frame.append(
      createSvgNode("rect", {
        x: 0.5,
        y: 0.5,
        width: Math.max(0, scene.width - 1),
        height: Math.max(0, scene.height - 1),
        class: "document-frame-outline",
        fill: "none",
      }),
    );
    frame.append(
      createSvgNode("rect", {
        x: inset,
        y: inset,
        width: scene.width - inset * 2,
        height: scene.height - inset * 2,
        class: "document-safe-area",
        fill: "none",
      }),
    );
    const length = Math.min(scene.width, scene.height) * 0.025;
    for (const [x, y, sx, sy] of [
      [0, 0, 1, 1],
      [scene.width, 0, -1, 1],
      [0, scene.height, 1, -1],
      [scene.width, scene.height, -1, -1],
    ]) {
      frame.append(
        createSvgNode("path", {
          d:
            "M " +
            (x + sx * length) +
            " " +
            y +
            " H " +
            x +
            " V " +
            (y + sy * length),
          class: "document-frame-corner",
          fill: "none",
        }),
      );
    }
    svg.append(frame);
  }
}
