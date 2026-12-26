import { renderProjectFrame } from "../scene/render/render-project-frame.js";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

function safeName(value) {
  return (
    String(value ?? "henkei")
      .normalize("NFKD")
      .replace(/[^\p{Letter}\p{Number}._-]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "henkei"
  );
}

/**
 * Wrap the canonical project renderer in an injectable SVG serialization and
 * delivery adapter. This module owns no layer drawing or project evaluation.
 */
export function createSvgFrameExporter({
  createSvg,
  serializeSvg,
  download,
  renderScenePlate,
  renderComposition,
} = {}) {
  if (
    typeof createSvg !== "function" ||
    typeof serializeSvg !== "function" ||
    typeof download !== "function"
  ) {
    throw new TypeError(
      "SVG creation, serialization and download adapters are required",
    );
  }

  return function exportSvgFrame({
    project,
    sceneId = project?.scenes?.[0]?.id,
    frame = 0,
  }) {
    const svg = createSvg();
    if (!svg || typeof svg.setAttribute !== "function") {
      throw new TypeError("SVG factory must return an SVG element");
    }
    const { scene, frameContext } = renderProjectFrame({
      svg,
      project,
      sceneId,
      frame,
      renderOptions: {
        includeEditorGuides: false,
        includeEmptyScenePlaceholder: false,
        renderScenePlate,
        renderComposition,
      },
    });
    svg.setAttribute("xmlns", SVG_NAMESPACE);
    svg.setAttribute("width", String(frameContext.width));
    svg.setAttribute("height", String(frameContext.height));
    svg.setAttribute("version", "1.1");
    const content = serializeSvg(svg);
    if (typeof content !== "string" || !content.trim()) {
      throw new TypeError("SVG serializer returned an empty document");
    }
    const filename =
      safeName(project.name) +
      "-" +
      safeName(scene.name) +
      "-f" +
      String(frameContext.frame).padStart(6, "0") +
      ".svg";
    download(content, filename, "image/svg+xml;charset=utf-8");
    return Object.freeze({ content, filename, scene, frameContext });
  };
}
