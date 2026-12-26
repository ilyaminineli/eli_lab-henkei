// Deterministic Test Hub scene-frame composition.
// Source: ilyaminineli/eli_lab-test-hub/index.html, main, draw(now) and
// paperTexture()/dust setup (inspected 2026-12-26).
// Browser scheduling, DOM state, recording and scene selection are deliberately
// excluded. The caller supplies time, dimensions, palette overrides and any
// cached grain texture; preview and export can call the same function.
import { renderTestHubSceneArchitecture } from "./test-hub-scene-architecture.js";
import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";
import { getTestHubPalette } from "../../material/palettes/test-hub-palettes.js";
import { renderEffectStack } from "../../render/effects/render-effect-stack.js";
import { createTestHubAnalogueEffectRegistry } from "../../render/effects/canvas2d/test-hub-analogue-effects.js";
import { TEST_HUB_SCENE_EFFECT_STACK } from "../../render/presets/test-hub-scene-effects.js";
import { colorWithAlpha } from "../../render/core/color-with-alpha.js";

const sceneKinds = new Set(testHubScenePresets.map((scene) => scene.kind));
const snowKinds = new Set([
  "archive",
  "station",
  "city",
  "tram",
  "mountain",
  "japan",
  "road",
  "morning",
  "glasshouse",
  "canal",
  "lantern",
  "field",
  "gallery",
  "bus",
  "rooftop",
  "winterroad",
  "trainwindow",
]);
const fogKinds = new Set([
  "coast",
  "mountain",
  "boiler",
  "harbour",
  "underpass",
  "kiln",
  "deck",
  "winterroad",
]);
const TAU = Math.PI * 2;
const sceneAnalogueEffectRegistry = createTestHubAnalogueEffectRegistry();
const sceneEffects = TEST_HUB_SCENE_EFFECT_STACK;

/** Build the source's deterministic 320×180 emulsion tile using an injected canvas factory. */
export function createTestHubGrainTexture(createCanvas, seed = 912731) {
  if (typeof createCanvas !== "function") {
    throw new TypeError(
      "A canvas factory is required to create the grain texture",
    );
  }
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError("Grain seed must be an unsigned 32-bit integer");
  }
  const canvas = createCanvas();
  if (!canvas || typeof canvas.getContext !== "function") {
    throw new TypeError("Canvas factory must return a canvas-like surface");
  }
  canvas.width = 320;
  canvas.height = 180;
  const grainContext = canvas.getContext("2d");
  if (
    !grainContext ||
    typeof grainContext.createImageData !== "function" ||
    typeof grainContext.putImageData !== "function"
  ) {
    throw new TypeError("Canvas factory must provide a Canvas 2D context");
  }
  const imageData = grainContext.createImageData(320, 180);
  let state = seed >>> 0;
  for (let i = 0; i < imageData.data.length; i += 4) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const value = 105 + ((state >>> 24) % 120);
    imageData.data[i] = value;
    imageData.data[i + 1] = value;
    imageData.data[i + 2] = value;
    imageData.data[i + 3] = 255;
  }
  grainContext.putImageData(imageData, 0, 0);
  return canvas;
}

function addStop(gradient, stops) {
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
}

function circle(ctx, x, y, radius, fill, stroke, width = 2) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function rect(ctx, x, y, width, height, fill, stroke, lineWidth = 2) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, y, width, height);
  }
}

function drawScenePass(ctx, passes, id, draw) {
  const pass = passes?.[id];
  if (pass?.visible === false) return;
  const opacity = pass?.opacity ?? 1;
  const blendMode = pass?.blendMode ?? "source-over";
  if (opacity === 1 && blendMode === "source-over") return draw();
  ctx.save();
  try {
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = blendMode;
    return draw();
  } finally {
    ctx.restore();
  }
}

/**
 * Render the complete text-free Test Hub scene plate at one explicit time.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {{kind:string, accent:string, sky:string}} descriptor
 * @param {{width:number,height:number}} dimensions
 * @param {{
 *   timeSeconds?:number, loopSeconds?:number,
 *   palette?:{accent?:string,sky?:string,middle?:string,shade?:string},
 *   grainTexture?:CanvasImageSource|null,
 *   transition?:{previousFrame:CanvasImageSource,progress:number}|null
 * }} options
 */
export function renderTestHubSceneFrame(
  ctx,
  descriptor,
  dimensions,
  {
    timeSeconds = 0,
    loopSeconds = 24,
    palette = {},
    paletteOverrides = {},
    grainTexture = null,
    transition = null,
    effects = null,
    scenePasses = null,
  } = {},
) {
  if (!ctx || typeof ctx.save !== "function") {
    throw new TypeError("A Canvas 2D rendering context is required");
  }
  if (!descriptor || !sceneKinds.has(descriptor.kind)) {
    throw new RangeError("Unknown Test Hub scene kind: " + descriptor?.kind);
  }
  if (
    typeof descriptor.accent !== "string" ||
    typeof descriptor.sky !== "string"
  ) {
    throw new TypeError("Scene descriptor must provide accent and sky colors");
  }
  const W = Number(dimensions?.width);
  const H = Number(dimensions?.height);
  if (!(Number.isFinite(W) && W > 0 && Number.isFinite(H) && H > 0)) {
    throw new RangeError("Scene dimensions must be positive finite numbers");
  }
  if (
    !Number.isFinite(timeSeconds) ||
    !Number.isFinite(loopSeconds) ||
    loopSeconds <= 0
  ) {
    throw new RangeError(
      "Scene time must be finite and loopSeconds must be positive",
    );
  }
  if (transition != null) {
    if (
      !transition.previousFrame ||
      !Number.isFinite(transition.progress) ||
      transition.progress < 0 ||
      transition.progress > 1
    ) {
      throw new RangeError(
        "Transition requires a previous frame and progress from 0 to 1",
      );
    }
  }
  const paletteRoles =
    typeof palette === "string" ? getTestHubPalette(palette) : palette;
  if (typeof palette === "string" && !paletteRoles) {
    throw new RangeError("Unknown Test Hub palette: " + palette);
  }
  if (
    !paletteRoles ||
    typeof paletteRoles !== "object" ||
    Array.isArray(paletteRoles)
  ) {
    throw new TypeError(
      "Palette must be a registered palette id or a role override object",
    );
  }
  if (
    !paletteOverrides ||
    typeof paletteOverrides !== "object" ||
    Array.isArray(paletteOverrides)
  ) {
    throw new TypeError("Scene color overrides must be an object");
  }
  const s = {
    ...descriptor,
    accent: paletteRoles.accent ?? descriptor.accent,
    sky: paletteRoles.background ?? paletteRoles.sky ?? descriptor.sky,
  };
  const middle = paletteRoles.glow ?? paletteRoles.middle ?? "#171a17";
  const shade = paletteRoles.shade ?? "#090c0b";
  const effectStack = effects ?? sceneEffects;
  const progress =
    (((timeSeconds % loopSeconds) + loopSeconds) % loopSeconds) / loopSeconds;
  const t = progress * TAU;
  const gate = Math.sin(t) * 2.2;
  const breath = 0.5 + 0.5 * Math.sin(t * 2);

  ctx.save();
  drawScenePass(ctx, scenePasses, "background", () => {
    renderEffectStack({
      surface: ctx,
      effects: effectStack,
      context: {
        backend: "canvas2d",
        width: W,
        height: H,
        phase: t,
        progress,
        palette: { ...paletteRoles, accent: s.accent },
        sceneKind: s.kind,
      },
      registry: sceneAnalogueEffectRegistry,
      stage: "pre-composition",
    });
  
    const bg = ctx.createLinearGradient(0, 0, W, H);
    addStop(bg, [
      [0, s.sky],
      [0.58, middle],
      [1, shade],
    ]);
    ctx.fillStyle = bg;
    ctx.fillRect(-8, -8, W + 16, H + 16);
  
    // Reusable optical underlay treatments retain their source position.
    renderEffectStack({
      surface: ctx,
      effects: effectStack,
      context: {
        backend: "canvas2d",
        width: W,
        height: H,
        phase: t,
        progress,
        palette: { ...paletteRoles, accent: s.accent },
        sceneKind: s.kind,
      },
      registry: sceneAnalogueEffectRegistry,
      stage: "underlay",
    });
  });

  drawScenePass(ctx, scenePasses, "architecture", () => {
    renderTestHubSceneArchitecture(
      ctx,
      s,
      { width: W, height: H },
      {
        timeSeconds: t,
        progress,
        gate: gate * 0.45,
      },
    );
  });

  drawScenePass(ctx, scenePasses, "atmosphere", () => {
    // Snow / airborne flecks on the source's designated environments.
    if (snowKinds.has(s.kind)) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let i = 0; i < 110; i++) {
        const x = (i * 83.17 + progress * (1 + (i % 4)) * W) % W;
        const y = (i * 47.31 + progress * (1 + (i % 3)) * H) % H;
        ctx.globalAlpha = 0.18 + (i % 5) * 0.045;
        circle(
          ctx,
          x + Math.sin(t * 2 + i * 1.3) * 13,
          y,
          1 + (i % 3) * 0.7,
          null,
          paletteOverrides.paper ?? "#e5e7df",
          1,
        );
      }
      ctx.restore();
    }
  
    // Low horizontal fog on the source's coastal / industrial environments.
    if (fogKinds.has(s.kind)) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const secondary = paletteOverrides.secondary;
      for (let band = 0; band < 3; band++) {
        const fy = H * (0.48 + band * 0.12) + Math.sin(t + band) * 18;
        const fog = ctx.createLinearGradient(0, fy - 70, 0, fy + 70);
        addStop(fog, [
          [0, "#d8ded800"],
          [0.5, secondary ?? colorWithAlpha(s.accent, "0d")],
          [1, "#d8ded800"],
        ]);
        // The source descriptor's color already carries its original alpha;
        // explicit palette-role colors use context alpha instead.
        ctx.globalAlpha = secondary ? 0.028 : 0.55;
        rect(ctx, 0, fy - 70, W, 140, fog);
      }
      ctx.restore();
    }
  });

  drawScenePass(ctx, scenePasses, "finish", () => {
    // Reusable analogue finish effects retain the source's original draw order.
    renderEffectStack({
      surface: ctx,
      effects: effectStack,
      context: {
        backend: "canvas2d",
        width: W,
        height: H,
        phase: t,
        progress,
        palette: { ...paletteRoles, accent: s.accent },
        sceneKind: s.kind,
      },
      registry: sceneAnalogueEffectRegistry,
      stage: "finish",
      resources: { grainTexture },
    });
  });

  // Explicit optical dissolve; the caller owns previous-frame capture and timing.
  if (transition && transition.progress < 1) {
    ctx.globalAlpha = 1 - transition.progress;
    ctx.drawImage(transition.previousFrame, 0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
  return Object.freeze({
    kind: s.kind,
    progress,
    phase: t,
    gateOffset: gate,
    breath,
    dimensions: Object.freeze({ width: W, height: H }),
  });
}
