import { createSvgNode as defaultCreateSvgNode } from "./create-svg-node.js";
import { renderTestHubLogoFrame } from "../../render/composition/test-hub-logo-frame.js";
import { renderTestHubTitleFrame } from "../../render/composition/test-hub-title-frame.js";
import { renderTestHubTextFrame } from "../../render/composition/test-hub-text-frame.js";
import { renderTestHubCountdownFrame } from "../../render/composition/test-hub-countdown-frame.js";
import {
  createTestHubLogoPaths,
  TEST_HUB_LOGO_VIEWBOX,
} from "../../render/sources/test-hub/logo-path-data.js";

const RENDERERS = Object.freeze({
  logo: ["test-hub-logo-frame", 1],
  title: ["test-hub-title-frame", 1],
  text: ["test-hub-text-frame", 1],
  countdown: ["test-hub-countdown-frame", 1],
});
const CACHE_LIMIT = 64;

function remember(cache, key, value) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
}

/**
 * Browser-bound Canvas -> SVG adapter for native Test Hub composition layers.
 * All authored parameters remain in ELIHK; Canvas, Path2D and decoded images
 * are runtime-only resources supplied at this boundary.
 */
export function createTestHubCompositionRenderer({
  createCanvas,
  createSvgNode = defaultCreateSvgNode,
  createPath = typeof Path2D === "function" ? (data) => new Path2D(data) : null,
  resolveArtwork = () => null,
  resolveResources = () => ({}),
  renderers = {},
} = {}) {
  if (typeof createCanvas !== "function")
    throw new TypeError("A canvas factory is required for composition preview");
  if (typeof createSvgNode !== "function")
    throw new TypeError("An SVG node factory is required");
  if (
    typeof resolveArtwork !== "function" ||
    typeof resolveResources !== "function"
  ) {
    throw new TypeError("Composition resource resolvers must be functions");
  }

  const frameCache = new Map();
  const runtimeResourceIds = new WeakMap();
  let nextRuntimeResourceId = 1;
  const resourceId = (value) => {
    if (!value || (typeof value !== "object" && typeof value !== "function"))
      return null;
    if (!runtimeResourceIds.has(value))
      runtimeResourceIds.set(value, nextRuntimeResourceId++);
    return runtimeResourceIds.get(value);
  };
  let logoPaths = null;
  let logoArtwork = null;
  let textNoiseTexture = null;
  const countdownNoiseTextures = new Map();
  function getTextNoiseTexture() {
    if (textNoiseTexture) return textNoiseTexture;
    const canvas = createCanvas();
    if (!canvas || typeof canvas.getContext !== "function") return null;
    canvas.width = 256;
    canvas.height = 144;
    const context = canvas.getContext("2d");
    if (
      !context ||
      typeof context.createImageData !== "function" ||
      typeof context.putImageData !== "function"
    )
      return null;
    const image = context.createImageData(256, 144);
    let seed = 173;
    for (let i = 0; i < image.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647;
      const value = seed % 256;
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    textNoiseTexture = canvas;
    return textNoiseTexture;
  }
  function getCountdownGrainTexture(timeSeconds) {
    const seedKey =
      Math.imul(Math.floor(timeSeconds * 30) + 1, 2654435761) >>> 0;
    if (countdownNoiseTextures.has(seedKey))
      return countdownNoiseTextures.get(seedKey);
    const canvas = createCanvas();
    if (!canvas || typeof canvas.getContext !== "function") return null;
    canvas.width = 192;
    canvas.height = 108;
    const context = canvas.getContext("2d");
    if (
      !context ||
      typeof context.createImageData !== "function" ||
      typeof context.putImageData !== "function"
    )
      return null;
    const image = context.createImageData(192, 108);
    let seed = seedKey;
    for (let i = 0; i < image.data.length; i += 4) {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      const value = 105 + ((seed >>> 24) % 95);
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 90;
    }
    context.putImageData(image, 0, 0);
    remember(countdownNoiseTextures, seedKey, canvas);
    return canvas;
  }
  function builtInLogoArtwork() {
    if (logoArtwork) return logoArtwork;
    if (typeof createPath !== "function") return null;
    logoPaths ??= createTestHubLogoPaths(createPath);
    const canvas = createCanvas();
    if (!canvas || typeof canvas.getContext !== "function")
      throw new TypeError("Logo artwork canvas is unavailable");
    canvas.width = Math.ceil(TEST_HUB_LOGO_VIEWBOX.width);
    canvas.height = Math.ceil(TEST_HUB_LOGO_VIEWBOX.height);
    const context = canvas.getContext("2d");
    if (!context)
      throw new TypeError("Logo artwork canvas must provide a 2D context");
    context.save();
    context.scale(
      canvas.width / TEST_HUB_LOGO_VIEWBOX.width,
      canvas.height / TEST_HUB_LOGO_VIEWBOX.height,
    );
    context.fillStyle = "#edf1eb";
    logoPaths.forEach((path) => context.fill(path));
    context.restore();
    logoArtwork = canvas;
    return logoArtwork;
  }
  const render = {
    logo: renderers.logo ?? renderTestHubLogoFrame,
    title: renderers.title ?? renderTestHubTitleFrame,
    text: renderers.text ?? renderTestHubTextFrame,
    countdown: renderers.countdown ?? renderTestHubCountdownFrame,
  };
  for (const [type, fn] of Object.entries(render)) {
    if (typeof fn !== "function")
      throw new TypeError("Missing composition renderer: " + type);
  }

  return function renderCompositionLayer(
    layer,
    selected = false,
    renderOptions = {},
    assets = [],
  ) {
    if (!layer || layer.type !== "composition") return null;
    const expected = RENDERERS[layer.compositionType];
    if (
      !expected ||
      layer.sourceLibrary !== "test-hub" ||
      layer.rendererId !== expected[0] ||
      layer.rendererVersion !== expected[1]
    ) {
      throw new Error(
        "Unsupported Test Hub composition source or renderer version",
      );
    }
    const width = Number(layer.width),
      height = Number(layer.height);
    const x = Number(layer.x),
      y = Number(layer.y);
    if (
      ![width, height, x, y].every(Number.isFinite) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError(
        "Composition transform must have finite positive dimensions",
      );
    }
    const frameContext = renderOptions.frameContext ?? null;
    const frame = frameContext?.frame ?? renderOptions.frame ?? 0;
    const projectFps = frameContext?.fps ?? renderOptions.fps ?? 30;
    if (
      !Number.isInteger(frame) ||
      frame < 0 ||
      !Number.isFinite(projectFps) ||
      projectFps <= 0
    ) {
      throw new RangeError("Composition frame and project FPS are invalid");
    }
    const startFrame = Number(layer.timebase?.startFrame ?? 0);
    const layerFps = Number(layer.timebase?.fps ?? projectFps);
    const durationFrames = Number(layer.durationFrames);
    if (
      !Number.isInteger(startFrame) ||
      startFrame < 0 ||
      !Number.isFinite(layerFps) ||
      layerFps <= 0 ||
      !Number.isInteger(durationFrames) ||
      durationFrames < 1
    ) {
      throw new RangeError("Composition timebase or duration is invalid");
    }
    const localFrame = frame - startFrame;
    if (localFrame < 0 || localFrame >= durationFrames) return null;
    const timeSeconds = localFrame / layerFps;
    const rasterWidth = Math.max(1, Math.ceil(width));
    const rasterHeight = Math.max(1, Math.ceil(height));
    const parameters = layer.parameters ?? {};
    const resources = resolveResources(layer, assets, renderOptions) ?? {};
    const artworkAssetId = parameters.artworkAssetId ?? null;
    const resolvedArtwork =
      layer.compositionType === "title" && artworkAssetId
        ? resolveArtwork(artworkAssetId, assets, layer, renderOptions)
        : null;
    const artwork =
      layer.compositionType === "title"
        ? (resolvedArtwork ?? builtInLogoArtwork())
        : null;
    if (resolvedArtwork && typeof resolvedArtwork.then === "function") {
      throw new TypeError(
        "resolveArtwork must return an already-decoded CanvasImageSource synchronously",
      );
    }
    const cacheKey = JSON.stringify([
      layer.id,
      layer.compositionType,
      rasterWidth,
      rasterHeight,
      localFrame,
      layerFps,
      parameters,
      layer.effects ?? [],
      artworkAssetId,
      artworkAssetId
        ? (assets.find((asset) => asset.id === artworkAssetId)?.updatedAt ??
          assets.find((asset) => asset.id === artworkAssetId)?.size ??
          null)
        : "builtin-logo",
      resources.cacheKey ?? resources.version ?? null,
      resourceId(artwork),
      resourceId(resources.backgroundCanvas),
      resourceId(resources.filmPattern),
      resourceId(resources.grainTexture),
    ]);
    let href = frameCache.get(cacheKey);
    if (!href) {
      const canvas = createCanvas();
      if (!canvas || typeof canvas.getContext !== "function") {
        throw new TypeError("Canvas factory must return a canvas-like surface");
      }
      canvas.width = rasterWidth;
      canvas.height = rasterHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx)
        throw new TypeError("Composition canvas must provide a 2D context");
      const filmPattern =
        resources.filmPattern ??
        (typeof ctx.createPattern === "function" &&
        (parameters.grain ?? 0.42) > 0
          ? (() => {
              const texture = getTextNoiseTexture();
              return texture ? ctx.createPattern(texture, "repeat") : null;
            })()
          : null);
      const countdownGrain =
        layer.compositionType === "countdown"
          ? (resources.grainTexture ?? getCountdownGrainTexture(timeSeconds))
          : null;
      const options = {
        ...parameters,
        timeSeconds,
        effects: layer.effects ?? [],
        resources,
        filmPattern,
        grainTexture: countdownGrain,
      };
      if (artwork) options.artwork = artwork;
      if (layer.compositionType === "logo") {
        if (typeof createPath !== "function")
          throw new TypeError(
            "Path2D is required to render Test Hub logo compositions",
          );
        logoPaths ??= createTestHubLogoPaths(createPath);
        render.logo(
          ctx,
          logoPaths,
          { width: rasterWidth, height: rasterHeight },
          options,
        );
      } else if (layer.compositionType === "title") {
        render.title(
          ctx,
          { width: rasterWidth, height: rasterHeight },
          options,
        );
      } else if (layer.compositionType === "text") {
        render.text(ctx, { width: rasterWidth, height: rasterHeight }, options);
      } else {
        render.countdown(
          ctx,
          { width: rasterWidth, height: rasterHeight },
          options,
        );
      }
      if (typeof canvas.toDataURL !== "function") {
        throw new TypeError("Composition canvas must support PNG data URLs");
      }
      href = canvas.toDataURL("image/png");
      remember(frameCache, cacheKey, href);
    }

    const rotation = Number(layer.rotation ?? 0);
    const group = createSvgNode("g", {
      transform:
        "rotate(" +
        rotation +
        " " +
        (x + width / 2) +
        " " +
        (y + height / 2) +
        ")",
      opacity: layer.opacity ?? 1,
    });
    group.setAttribute("data-layer-id", layer.id);
    group.append(
      createSvgNode("image", {
        x,
        y,
        width,
        height,
        href,
        preserveAspectRatio: "none",
      }),
    );
    if (selected) {
      group.append(
        createSvgNode("rect", {
          x,
          y,
          width,
          height,
          fill: "none",
          stroke: "var(--selection)",
          "stroke-width": 2,
          "vector-effect": "non-scaling-stroke",
        }),
      );
    }
    return group;
  };
}
