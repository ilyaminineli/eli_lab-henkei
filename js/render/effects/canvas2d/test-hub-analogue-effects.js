import { colorWithAlpha } from "../../core/color-with-alpha.js";
import { createRenderEffectRegistry } from "../create-render-effect-registry.js";

const dustPoints = Object.freeze(
  Array.from({ length: 34 }, (_, index) =>
    Object.freeze({
      x: ((index * 97) % 997) / 997,
      y: ((index * 193) % 991) / 991,
      cycles: 1 + (index % 3),
      phase: index * 1.71,
      size: 1 + (index % 3),
    }),
  ),
);

function addStops(gradient, stops) {
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
}

function drawLine(ctx, points, color, width = 2) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index++) {
    ctx.lineTo(points[index][0], points[index][1]);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawCircle(ctx, x, y, radius, fill, stroke, width = 2) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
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

function frameMetrics(context, effectType) {
  const { width, height, phase, progress } = context;
  if (
    !Number.isFinite(width) ||
    width <= 0 ||
    !Number.isFinite(height) ||
    height <= 0 ||
    !Number.isFinite(phase) ||
    !Number.isFinite(progress) ||
    progress < 0 ||
    progress > 1
  ) {
    throw new TypeError(
      effectType + " requires explicit dimensions, phase and loop progress",
    );
  }
  return { width, height, phase, progress };
}

function parametersWithDefaults(parameters, defaults, validate) {
  const unknown = Object.keys(parameters).filter((key) => !(key in defaults));
  if (unknown.length) {
    throw new TypeError("Unsupported effect parameter: " + unknown.join(", "));
  }
  const merged = { ...defaults, ...parameters };
  validate(merged);
  return merged;
}

function finiteRange(parameters, key, minimum, maximum) {
  const value = parameters[key];
  if (!Number.isFinite(value) || value < minimum || value > maximum) {
    throw new RangeError(
      key + " must be between " + minimum + " and " + maximum,
    );
  }
}

function validateHexColor(value, key) {
  if (typeof value !== "string" || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new TypeError(key + " must be a six-digit hexadecimal color");
  }
}

function validateOpacityHex(value, key) {
  if (typeof value !== "string" || !/^[0-9a-f]{2}$/i.test(value)) {
    throw new TypeError(key + " must be a two-digit hexadecimal alpha");
  }
}

function renderDustAndScratches({ surface: ctx, context, parameters }) {
  const {
    width: W,
    height: H,
    phase: t,
    progress,
  } = frameMetrics(context, "dust-scratches");
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  dustPoints.slice(0, parameters.dustCount).forEach((point) => {
    const x = (point.x * W + progress * point.cycles * W) % W;
    const y = (point.y * H + Math.sin(t * 2 + point.phase) * 28) % H;
    ctx.globalAlpha =
      parameters.dustBaseOpacity +
      parameters.dustOpacityRange * (0.5 + 0.5 * Math.sin(t * 3 + point.phase));
    drawCircle(ctx, x, y, point.size, null, context.palette.accent, 1);
  });
  ctx.globalAlpha = parameters.scratchOpacity;
  drawLine(
    ctx,
    [
      [W * (0.18 + 0.02 * Math.sin(t)), H * 0.08],
      [W * (0.19 + 0.02 * Math.sin(t)), H * 0.32],
    ],
    parameters.scratchColor,
    1,
  );
  ctx.restore();
}

function renderLightLeak({ surface: ctx, context, parameters }) {
  const { width: W, height: H, phase: t } = frameMetrics(context, "light-leak");
  const leakX = (0.5 + 0.5 * Math.sin(t)) * 0.85 - 0.18;
  const leak = ctx.createLinearGradient(
    W * leakX,
    0,
    W * (leakX + parameters.widthRatio),
    H * parameters.verticalReach,
  );
  addStops(leak, [
    [0, colorWithAlpha(parameters.color, "00")],
    [0.5, colorWithAlpha(parameters.color, parameters.opacityHex)],
    [1, colorWithAlpha(parameters.color, "00")],
  ]);
  ctx.fillStyle = leak;
  ctx.fillRect(0, 0, W, H);
}

function renderFilmGrain({ surface: ctx, context, parameters, resources }) {
  const { width: W, height: H, phase: t } = frameMetrics(context, "film-grain");
  const grainTexture = resources.grainTexture ?? null;
  if (!grainTexture) return;
  ctx.globalAlpha =
    parameters.baseOpacity +
    parameters.opacityAmplitude * Math.sin(t * parameters.phaseMultiplier);
  ctx.globalCompositeOperation = parameters.blendMode;
  ctx.drawImage(grainTexture, 0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
}

function renderPaperVeil({ surface: ctx, context, parameters }) {
  const { width: W, height: H } = frameMetrics(context, "paper-veil");
  ctx.globalAlpha = parameters.opacity;
  for (let y = 0; y < H; y += parameters.spacing) {
    ctx.fillStyle = parameters.color;
    ctx.fillRect(0, y, W, parameters.lineHeight);
  }
  ctx.globalAlpha = 1;
}

function renderVignette({ surface: ctx, context, parameters }) {
  const { width: W, height: H } = frameMetrics(context, "vignette");
  const vignette = ctx.createRadialGradient(
    W * parameters.centerX,
    H * parameters.innerCenterY,
    H * parameters.innerRadiusRatio,
    W * parameters.centerX,
    H * parameters.outerCenterY,
    H * parameters.outerRadiusRatio,
  );
  addStops(vignette, [
    [0, "#00000000"],
    [1, parameters.edgeColor],
  ]);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

function renderFrameEdge({ surface: ctx, context, parameters }) {
  const { width: W, height: H } = frameMetrics(context, "frame-edge");
  ctx.strokeStyle = colorWithAlpha(context.palette.accent, parameters.accentOpacityHex);
  ctx.lineWidth = parameters.lineWidth;
  ctx.strokeRect(
    parameters.insetX,
    parameters.insetY,
    W - parameters.insetX * 2,
    H - parameters.insetY * 2,
  );
}

function renderGateWeave({ surface: ctx, context, parameters }) {
  const { phase } = frameMetrics(context, "gate-weave");
  ctx.translate(
    Math.sin(phase) * parameters.horizontalAmplitude,
    Math.sin(phase) * parameters.verticalAmplitude,
  );
}

function renderOpticalHaze({ surface: ctx, context, parameters }) {
  const {
    width: W,
    height: H,
    phase: t,
  } = frameMetrics(context, "optical-haze");
  const accent = context.palette.accent;
  const hx =
    W * (parameters.centerX + parameters.horizontalDrift * Math.sin(t));
  const hy =
    H * (parameters.centerY + parameters.verticalDrift * Math.sin(t * 2));
  const haze = ctx.createRadialGradient(
    hx,
    hy,
    parameters.innerRadius,
    hx,
    hy,
    H * parameters.radiusRatio,
  );
  addStops(haze, [
    [0, colorWithAlpha(accent, parameters.coreOpacityHex)],
    [parameters.midpoint, colorWithAlpha(accent, parameters.midOpacityHex)],
    [1, "#00000000"],
  ]);
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H);
}

function renderRegistrationDrift({ surface: ctx, context, parameters }) {
  const {
    width: W,
    height: H,
    phase: t,
  } = frameMetrics(context, "registration-drift");
  const accent = context.palette.accent;
  ctx.globalAlpha = parameters.opacity;
  ctx.strokeStyle = accent;
  ctx.lineWidth = parameters.baseLineWidth;
  for (let index = 0; index < parameters.lineCount; index++) {
    const y =
      H * (parameters.startRatio + index * parameters.stepRatio) +
      Math.sin(t + index) * parameters.verticalDrift;
    drawLine(
      ctx,
      [
        [0, y],
        [W, y + Math.sin(t + index) * parameters.horizontalDrift],
      ],
      colorWithAlpha(accent, parameters.lineOpacityHex),
      parameters.lineWidth,
    );
  }
  ctx.globalAlpha = 1;
}

function renderScanlines({ surface: ctx, context, parameters }) {
  const { width: W, height: H } = frameMetrics(context, "scanlines");
  ctx.globalAlpha = parameters.opacity;
  ctx.fillStyle = parameters.color;
  for (let y = parameters.startOffset; y < H; y += parameters.spacing) {
    ctx.fillRect(0, y, W, parameters.lineHeight);
  }
  ctx.globalAlpha = 1;
}

function renderScreenReflection({ surface: ctx, context, parameters }) {
  const { width: W, height: H } = frameMetrics(context, "screen-reflection");
  const reflection = ctx.createLinearGradient(
    W * parameters.startX,
    0,
    W * parameters.endX,
    H * parameters.verticalReach,
  );
  addStops(reflection, [
    [0, colorWithAlpha(parameters.color, parameters.startOpacityHex)],
    [parameters.midpoint, colorWithAlpha(parameters.color, parameters.midOpacityHex)],
    [1, colorWithAlpha(parameters.color, "00")],
  ]);
  ctx.fillStyle = reflection;
  ctx.fillRect(0, 0, W, H);
}

function renderExposureLine({ surface: ctx, context, parameters }) {
  const {
    width: W,
    height: H,
    progress,
  } = frameMetrics(context, "exposure-line");
  const y = H * (parameters.startRatio + parameters.travelRatio * progress);
  ctx.globalAlpha = parameters.opacity;
  ctx.fillStyle = parameters.color;
  ctx.fillRect(
    W * parameters.horizontalMargin,
    y,
    W * (1 - parameters.horizontalMargin * 2),
    parameters.lineHeight,
  );
  ctx.globalAlpha = 1;
}

function renderHalation({ surface: ctx, context, parameters }) {
  const { width: W, height: H } = frameMetrics(context, "halation");
  const radius = Math.min(
    H * parameters.heightRadiusRatio,
    W * parameters.widthRadiusRatio,
  );
  const halo = ctx.createRadialGradient(
    W * parameters.centerX,
    H * parameters.centerY,
    radius * parameters.innerRadiusScale,
    W * parameters.centerX,
    H * parameters.centerY,
    radius * parameters.outerRadiusScale,
  );
  addStops(halo, [
    [0, "#00000000"],
    [parameters.midpoint, colorWithAlpha(parameters.color, parameters.opacityHex)],
    [1, "#00000000"],
  ]);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);
}

export function createTestHubAnalogueEffectRegistry() {
  return createRenderEffectRegistry([
    {
      type: "dust-scratches",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            dustCount: 34,
            dustBaseOpacity: 0.1,
            dustOpacityRange: 0.13,
            scratchOpacity: 0.12,
            scratchColor: "#e6dcc0",
          },
          (value) => {
            if (
              !Number.isInteger(value.dustCount) ||
              value.dustCount < 0 ||
              value.dustCount > 34
            ) {
              throw new RangeError("dustCount must be an integer from 0 to 34");
            }
            finiteRange(value, "dustBaseOpacity", 0, 1);
            finiteRange(value, "dustOpacityRange", 0, 1);
            finiteRange(value, "scratchOpacity", 0, 1);
            validateHexColor(value.scratchColor, "scratchColor");
          },
        );
      },
      render: renderDustAndScratches,
    },
    {
      type: "light-leak",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            color: "#d7b27a",
            opacityHex: "0b",
            widthRatio: 0.22,
            verticalReach: 0.8,
          },
          (value) => {
            validateHexColor(value.color, "color");
            validateOpacityHex(value.opacityHex, "opacityHex");
            finiteRange(value, "widthRatio", 0.001, 1);
            finiteRange(value, "verticalReach", 0.001, 2);
          },
        );
      },
      render: renderLightLeak,
    },
    {
      type: "film-grain",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            baseOpacity: 0.075,
            opacityAmplitude: 0.025,
            phaseMultiplier: 3,
            blendMode: "soft-light",
          },
          (value) => {
            finiteRange(value, "baseOpacity", 0, 1);
            finiteRange(value, "opacityAmplitude", 0, 1);
            if (!Number.isFinite(value.phaseMultiplier)) {
              throw new TypeError("phaseMultiplier must be finite");
            }
            if (
              !["soft-light", "overlay", "multiply", "screen"].includes(
                value.blendMode,
              )
            ) {
              throw new RangeError("Unsupported film-grain blendMode");
            }
          },
        );
      },
      render: renderFilmGrain,
    },
    {
      type: "paper-veil",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          { opacity: 0.035, color: "#e7dfcf", spacing: 6, lineHeight: 1 },
          (value) => {
            finiteRange(value, "opacity", 0, 1);
            validateHexColor(value.color, "color");
            if (!Number.isFinite(value.spacing) || value.spacing <= 0) {
              throw new RangeError("spacing must be positive and finite");
            }
            if (!Number.isFinite(value.lineHeight) || value.lineHeight <= 0) {
              throw new RangeError("lineHeight must be positive and finite");
            }
          },
        );
      },
      render: renderPaperVeil,
    },
    {
      type: "vignette",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            centerX: 0.5,
            innerCenterY: 0.48,
            outerCenterY: 0.5,
            innerRadiusRatio: 0.2,
            outerRadiusRatio: 0.78,
            edgeColor: "#030403b8",
          },
          (value) => {
            for (const key of ["centerX", "innerCenterY", "outerCenterY"]) {
              finiteRange(value, key, 0, 1);
            }
            finiteRange(value, "innerRadiusRatio", 0, 2);
            finiteRange(value, "outerRadiusRatio", 0, 2);
            if (value.outerRadiusRatio < value.innerRadiusRatio) {
              throw new RangeError(
                "outerRadiusRatio must be at least innerRadiusRatio",
              );
            }
            if (
              typeof value.edgeColor !== "string" ||
              !/^#[0-9a-f]{8}$/i.test(value.edgeColor)
            ) {
              throw new TypeError(
                "edgeColor must be an eight-digit hexadecimal color",
              );
            }
          },
        );
      },
      render: renderVignette,
    },
    {
      type: "frame-edge",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            insetX: 54,
            insetY: 48,
            lineWidth: 2,
            accentOpacityHex: "55",
          },
          (value) => {
            finiteRange(value, "insetX", 0, 10000);
            finiteRange(value, "insetY", 0, 10000);
            finiteRange(value, "lineWidth", 0.1, 100);
            validateOpacityHex(value.accentOpacityHex, "accentOpacityHex");
          },
        );
      },
      render: renderFrameEdge,
    },
    {
      type: "gate-weave",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          { horizontalAmplitude: 2.2, verticalAmplitude: 1.3 },
          (value) => {
            finiteRange(value, "horizontalAmplitude", 0, 100);
            finiteRange(value, "verticalAmplitude", 0, 100);
          },
        );
      },
      render: renderGateWeave,
    },
    {
      type: "optical-haze",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            centerX: 0.7,
            horizontalDrift: 0.05,
            centerY: 0.28,
            verticalDrift: 0.035,
            innerRadius: 5,
            radiusRatio: 0.72,
            coreOpacityHex: "28",
            midpoint: 0.55,
            midOpacityHex: "0b",
          },
          (value) => {
            finiteRange(value, "centerX", -2, 2);
            finiteRange(value, "horizontalDrift", 0, 2);
            finiteRange(value, "centerY", -2, 2);
            finiteRange(value, "verticalDrift", 0, 2);
            finiteRange(value, "innerRadius", 0, 10000);
            finiteRange(value, "radiusRatio", 0.001, 4);
            finiteRange(value, "midpoint", 0.001, 0.999);
            validateOpacityHex(value.coreOpacityHex, "coreOpacityHex");
            validateOpacityHex(value.midOpacityHex, "midOpacityHex");
          },
        );
      },
      render: renderOpticalHaze,
    },
    {
      type: "registration-drift",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            opacity: 0.18,
            baseLineWidth: 2,
            lineCount: 13,
            startRatio: 0.08,
            stepRatio: 0.067,
            verticalDrift: 3,
            horizontalDrift: 4,
            lineOpacityHex: "18",
            lineWidth: 1,
          },
          (value) => {
            finiteRange(value, "opacity", 0, 1);
            finiteRange(value, "baseLineWidth", 0.1, 100);
            if (
              !Number.isInteger(value.lineCount) ||
              value.lineCount < 0 ||
              value.lineCount > 200
            ) {
              throw new RangeError(
                "lineCount must be an integer from 0 to 200",
              );
            }
            finiteRange(value, "startRatio", -2, 2);
            finiteRange(value, "stepRatio", 0, 2);
            finiteRange(value, "verticalDrift", 0, 10000);
            finiteRange(value, "horizontalDrift", 0, 10000);
            validateOpacityHex(value.lineOpacityHex, "lineOpacityHex");
            finiteRange(value, "lineWidth", 0.1, 100);
          },
        );
      },
      render: renderRegistrationDrift,
    },
    {
      type: "scanlines",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            spacing: 4,
            lineHeight: 1,
            startOffset: 0,
            opacity: 0.13,
            color: "#000000",
          },
          (value) => {
            finiteRange(value, "spacing", 0.1, 1000);
            finiteRange(value, "lineHeight", 0.1, 100);
            finiteRange(value, "startOffset", 0, 1000);
            finiteRange(value, "opacity", 0, 1);
            validateHexColor(value.color, "color");
          },
        );
      },
      render: renderScanlines,
    },
    {
      type: "screen-reflection",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            startX: 0.08,
            endX: 0.82,
            verticalReach: 1,
            midpoint: 0.32,
            color: "#ffffff",
            startOpacityHex: "09",
            midOpacityHex: "02",
          },
          (value) => {
            finiteRange(value, "startX", -2, 2);
            finiteRange(value, "endX", -2, 2);
            finiteRange(value, "verticalReach", 0.001, 4);
            finiteRange(value, "midpoint", 0.001, 0.999);
            validateHexColor(value.color, "color");
            validateOpacityHex(value.startOpacityHex, "startOpacityHex");
            validateOpacityHex(value.midOpacityHex, "midOpacityHex");
          },
        );
      },
      render: renderScreenReflection,
    },
    {
      type: "exposure-line",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            startRatio: 0.12,
            travelRatio: 0.76,
            horizontalMargin: 0.035,
            lineHeight: 1,
            opacity: 0.12,
            color: "#e6d5ad",
          },
          (value) => {
            finiteRange(value, "startRatio", -2, 2);
            finiteRange(value, "travelRatio", 0, 4);
            finiteRange(value, "horizontalMargin", 0, 0.5);
            finiteRange(value, "lineHeight", 0.1, 100);
            finiteRange(value, "opacity", 0, 1);
            validateHexColor(value.color, "color");
          },
        );
      },
      render: renderExposureLine,
    },
    {
      type: "halation",
      version: 1,
      backends: ["canvas2d"],
      validateParameters(parameters) {
        return parametersWithDefaults(
          parameters,
          {
            centerX: 0.5,
            centerY: 0.485,
            heightRadiusRatio: 0.205,
            widthRadiusRatio: 0.22,
            innerRadiusScale: 0.65,
            outerRadiusScale: 2.15,
            midpoint: 0.55,
            color: "#ffb25c",
            opacityHex: "0b",
          },
          (value) => {
            finiteRange(value, "centerX", -2, 2);
            finiteRange(value, "centerY", -2, 2);
            finiteRange(value, "heightRadiusRatio", 0.001, 2);
            finiteRange(value, "widthRadiusRatio", 0.001, 2);
            finiteRange(value, "innerRadiusScale", 0, 4);
            finiteRange(value, "outerRadiusScale", 0.001, 8);
            finiteRange(value, "midpoint", 0.001, 0.999);
            validateHexColor(value.color, "color");
            validateOpacityHex(value.opacityHex, "opacityHex");
          },
        );
      },
      render: renderHalation,
    },
  ]);
}
