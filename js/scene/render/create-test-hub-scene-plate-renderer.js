import { createSvgNode as defaultCreateSvgNode } from "./create-svg-node.js";
import {
  createTestHubGrainTexture,
  renderTestHubSceneFrame,
} from "./test-hub-scene-frame.js";
import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";
import { getTestHubPalette } from "../../material/palettes/test-hub-palettes.js";
import { resolveEditableDefinition } from "../model/resolve-editable-definition.js";

const RENDERER_ID = "test-hub-scene-frame";
const RENDERER_VERSION = 1;
const DEFAULT_LOOP_SECONDS = 24;
const FRAME_CACHE_LIMIT = 64;
const GRAIN_CACHE_LIMIT = 16;

function paletteFor(settings) {
  const registered = settings.paletteId
    ? getTestHubPalette(settings.paletteId)
    : {};
  if (settings.paletteId && !registered) {
    throw new RangeError("Unknown Test Hub palette: " + settings.paletteId);
  }
  const overrides = settings.paletteOverrides ?? {};
  if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) {
    throw new TypeError("Scene plate paletteOverrides must be an object");
  }
  return { ...registered, ...overrides };
}

function remember(cache, key, value, limit) {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  if (cache.size > limit) cache.delete(cache.keys().next().value);
}

/**
 * Create the browser-bound adapter from the deterministic Canvas frame renderer
 * into HENKEI's existing SVG scene graph. Canvas and SVG creation stay injected
 * at the application boundary; project state and frame scheduling stay outside.
 */
export function createTestHubScenePlateRenderer({
  createCanvas,
  createSvgNode = defaultCreateSvgNode,
  renderFrame = renderTestHubSceneFrame,
} = {}) {
  if (typeof createCanvas !== "function") {
    throw new TypeError("A canvas factory is required for scene-plate preview");
  }
  if (
    typeof createSvgNode !== "function" ||
    typeof renderFrame !== "function"
  ) {
    throw new TypeError("SVG node and frame renderer functions are required");
  }

  const grainCache = new Map();
  const frameCache = new Map();

  function grainFor(seed) {
    if (grainCache.has(seed)) return grainCache.get(seed);
    const texture = createTestHubGrainTexture(createCanvas, seed);
    remember(grainCache, seed, texture, GRAIN_CACHE_LIMIT);
    return texture;
  }

  return function renderScenePlateLayer(
    layer,
    selected = false,
    renderOptions = {},
  ) {
    if (!layer || layer.type !== "scene-plate") return null;
    const frameContext = renderOptions.frameContext ?? null;
    const frame = frameContext?.frame ?? renderOptions.frame ?? 0;
    const fps = frameContext?.fps ?? renderOptions.fps ?? 30;
    if (!Number.isInteger(frame) || frame < 0) {
      throw new RangeError(
        "Scene preview frame must be a non-negative integer",
      );
    }
    if (!Number.isFinite(fps) || fps <= 0) {
      throw new RangeError("Scene preview FPS must be positive and finite");
    }
    if (
      layer.sourceLibrary !== "test-hub" ||
      layer.rendererId !== RENDERER_ID ||
      layer.rendererVersion !== RENDERER_VERSION
    ) {
      throw new Error("Unsupported scene-plate source or renderer version");
    }

    const descriptor = testHubScenePresets.find(
      (scene) => scene.id === layer.sourceSceneId,
    );
    if (!descriptor || descriptor.kind !== layer.sourceKind) {
      throw new RangeError(
        "Scene plate source identity does not match the Test Hub registry",
      );
    }

    const x = Number(layer.x);
    const y = Number(layer.y);
    const width = Number(layer.width);
    const height = Number(layer.height);
    if (
      ![x, y, width, height].every(Number.isFinite) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError(
        "Scene plate transform must have finite positive dimensions",
      );
    }

    const startFrame = Number(layer.timebase?.startFrame ?? 0);
    const layerFps = Number(layer.timebase?.fps ?? fps);
    const durationFrames = Number(layer.durationFrames);
    if (
      !Number.isInteger(startFrame) ||
      startFrame < 0 ||
      !Number.isFinite(layerFps) ||
      layerFps <= 0 ||
      !Number.isInteger(durationFrames) ||
      durationFrames < 1
    ) {
      throw new RangeError("Scene plate timebase or duration is invalid");
    }
    const localFrame = frame - startFrame;
    if (localFrame < 0 || localFrame >= durationFrames) return null;

    const linked = resolveEditableDefinition(renderOptions.project, layer);
    const settings =
      linked?.status === "resolved" ? linked.settings : layer;
    const timeSeconds = localFrame / layerFps;
    const loopSeconds = Number(
      settings.parameters?.loopSeconds ?? DEFAULT_LOOP_SECONDS,
    );
    if (!Number.isFinite(loopSeconds) || loopSeconds <= 0) {
      throw new RangeError(
        "Scene plate loopSeconds must be positive and finite",
      );
    }
    const grainSeed = Number(settings.grainSeed);
    if (
      !Number.isInteger(grainSeed) ||
      grainSeed < 0 ||
      grainSeed > 0xffffffff
    ) {
      throw new RangeError(
        "Scene plate grainSeed must be an unsigned 32-bit integer",
      );
    }

    const palette = paletteFor(settings);
    const rasterWidth = Math.max(1, Math.ceil(width));
    const rasterHeight = Math.max(1, Math.ceil(height));
    const normalizedTime =
      ((timeSeconds % loopSeconds) + loopSeconds) % loopSeconds;
    const paletteKey = Object.keys(palette)
      .sort()
      .map((key) => [key, palette[key]]);
    const cacheKey = JSON.stringify([
      descriptor.id,
      rasterWidth,
      rasterHeight,
      normalizedTime,
      loopSeconds,
      paletteKey,
      grainSeed,
      settings.passes ?? null,
      layer.effects ?? null,
    ]);

    let href = frameCache.get(cacheKey);
    if (!href) {
      const canvas = createCanvas();
      if (!canvas || typeof canvas.getContext !== "function") {
        throw new TypeError("Canvas factory must return a canvas-like surface");
      }
      canvas.width = rasterWidth;
      canvas.height = rasterHeight;
      const context = canvas.getContext("2d");
      if (!context) {
        throw new TypeError("Scene plate canvas must provide a 2D context");
      }
      renderFrame(
        context,
        descriptor,
        { width: rasterWidth, height: rasterHeight },
        {
          timeSeconds,
          loopSeconds,
          palette,
          paletteOverrides: settings.paletteOverrides ?? {},
          grainTexture: grainFor(grainSeed),
          effects: layer.effects ?? null,
          scenePasses: settings.passes ?? null,
        },
      );
      if (typeof canvas.toDataURL !== "function") {
        throw new TypeError("Scene plate canvas must support PNG data URLs");
      }
      href = canvas.toDataURL("image/png");
      remember(frameCache, cacheKey, href, FRAME_CACHE_LIMIT);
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
