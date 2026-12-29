import { renderProjectFrame } from "../scene/render/render-project-frame.js";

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
 * Rasterize a self-contained SVG string with a browser image and canvas.
 * The default is transparent; a background is only painted when supplied.
 */
export function createBrowserSvgRasterizer({
  createImage,
  createCanvas,
  createObjectURL,
  revokeObjectURL,
} = {}) {
  if (
    typeof createImage !== "function" ||
    typeof createCanvas !== "function" ||
    typeof createObjectURL !== "function" ||
    typeof revokeObjectURL !== "function"
  ) {
    throw new TypeError("SVG rasterizer browser adapters are required.");
  }

  return async function rasterizeSvg(
    svgContent,
    { width, height, scale = 1, background = null, colorSpace = "srgb" } = {},
  ) {
    if (
      typeof svgContent !== "string" ||
      !svgContent.trim() ||
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width <= 0 ||
      height <= 0 ||
      !Number.isFinite(scale) ||
      scale < 0.25 ||
      scale > 4
    ) {
      throw new RangeError(
        "PNG rasterization requires valid SVG dimensions and a scale from 0.25 to 4.",
      );
    }
    const outputWidth = Math.round(width * scale);
    const outputHeight = Math.round(height * scale);
    if (
      outputWidth <= 0 ||
      outputHeight <= 0 ||
      outputWidth > 16384 ||
      outputHeight > 16384 ||
      outputWidth * outputHeight > 100_000_000
    ) {
      throw new RangeError(
        "Requested PNG dimensions exceed the safe raster limit.",
      );
    }

    const url = createObjectURL(
      new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" }),
    );
    try {
      const image = createImage();
      const decoded = await new Promise((resolve, reject) => {
        image.onload = () => resolve(image);
        image.onerror = () =>
          reject(
            new Error("The rendered SVG could not be decoded for PNG export."),
          );
        image.src = url;
      });
      const canvas = createCanvas();
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext("2d", { alpha: true, colorSpace });
      if (!context)
        throw new Error("A 2D canvas context is unavailable for PNG export.");
      if (background) {
        context.save();
        context.fillStyle = background;
        context.fillRect(0, 0, outputWidth, outputHeight);
        context.restore();
      }
      context.drawImage(decoded, 0, 0, outputWidth, outputHeight);
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((value) => {
          if (value) resolve(value);
          else reject(new Error("The browser could not encode the PNG image."));
        }, "image/png");
      });
      if (blob.type && blob.type !== "image/png")
        throw new Error("The browser returned a non-PNG image.");
      return Object.freeze({
        blob,
        width: outputWidth,
        height: outputHeight,
        scale,
      });
    } finally {
      revokeObjectURL(url);
    }
  };
}

/**
 * PNG still-frame exporter. It evaluates the exact same canonical scene frame
 * as SVG export, then rasterizes that SVG without introducing another renderer.
 */
export function createPngFrameExporter({
  createSvg,
  serializeSvg,
  rasterizeSvg,
  download,
  renderScenePlate,
  renderComposition,
} = {}) {
  if (
    typeof createSvg !== "function" ||
    typeof serializeSvg !== "function" ||
    typeof rasterizeSvg !== "function" ||
    typeof download !== "function"
  ) {
    throw new TypeError(
      "PNG export requires SVG creation, serialization, rasterization and download adapters.",
    );
  }

  return async function exportPngFrame({
    project,
    sceneId = project?.scenes?.[0]?.id,
    frame = 0,
    scale = 1,
    background = null,
    colorSpace = "srgb",
    deliver = true,
  }) {
    const svg = createSvg();
    if (!svg || typeof svg.setAttribute !== "function")
      throw new TypeError("SVG factory must return an SVG element.");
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
    svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    svg.setAttribute("width", String(frameContext.width));
    svg.setAttribute("height", String(frameContext.height));
    svg.setAttribute("version", "1.1");
    const content = serializeSvg(svg);
    if (typeof content !== "string" || !content.trim())
      throw new TypeError("SVG serializer returned an empty document.");
    const raster = await rasterizeSvg(content, {
      width: frameContext.width,
      height: frameContext.height,
      scale,
      background,
      colorSpace,
    });
    if (!raster?.blob)
      throw new TypeError("PNG rasterizer returned no image blob.");
    const filename =
      safeName(project.name) +
      "-" +
      safeName(scene.name) +
      "-f" +
      String(frameContext.frame).padStart(6, "0") +
      (scale === 1 ? "" : "-" + String(scale).replace(".", "p") + "x") +
      ".png";
    if (deliver) download(raster.blob, filename, "image/png");
    return Object.freeze({
      filename,
      scene,
      frameContext,
      width: raster.width,
      height: raster.height,
      scale: raster.scale ?? scale,
      blob: raster.blob,
    });
  };
}
