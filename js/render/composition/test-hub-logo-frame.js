import { createTestHubAnalogueEffectRegistry } from "../effects/canvas2d/test-hub-analogue-effects.js";
import { renderEffectStack } from "../effects/render-effect-stack.js";
import { TEST_HUB_LOGO_VIEWBOX } from "../sources/test-hub/logo-path-data.js";

export const TEST_HUB_LOGO_MODES = Object.freeze([
  "lock",
  "trace",
  "phase",
  "drift",
  "orbit",
  "comet",
  "raster",
  "fragment",
  "cascade",
  "identity",
]);
export const TEST_HUB_LOGO_PALETTES = Object.freeze({
  paper: Object.freeze({ mark: "#edf1eb", accent: "#c8d1c9", echo: "#dbe5dc" }),
  signal: Object.freeze({
    mark: "#d6f36a",
    accent: "#a3c7bb",
    echo: "#d6f36a",
  }),
  oxide: Object.freeze({ mark: "#e4a18e", accent: "#cbbab3", echo: "#e4a18e" }),
});
export const TEST_HUB_LOGO_DURATION_SECONDS = 8;

const OFFSETS = Object.freeze([
  [-210, 132],
  [185, -142],
  [-250, -20],
  [168, 120],
  [-112, 185],
  [0, -210],
]);
const CASCADE_ORDER = Object.freeze([5, 2, 4, 0, 1, 3]);
const effectRegistry = createTestHubAnalogueEffectRegistry();

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}
function smooth(value) {
  value = clamp(value);
  return value * value * (3 - 2 * value);
}
function ease(value) {
  return 1 - Math.pow(1 - clamp(value), 3);
}
function validateInput(ctx, paths, dimensions, options) {
  if (!ctx || typeof ctx.save !== "function") {
    throw new TypeError("A Canvas 2D rendering context is required");
  }
  if (!Array.isArray(paths) || paths.length !== 6) {
    throw new TypeError("Test Hub logo renderer requires six SVG path objects");
  }
  const width = Number(dimensions?.width);
  const height = Number(dimensions?.height);
  if (
    !Number.isInteger(width) ||
    width < 1 ||
    !Number.isInteger(height) ||
    height < 1
  ) {
    throw new RangeError("Logo frame dimensions must be positive integers");
  }
  const mode = options.mode ?? "lock";
  const palette = options.palette ?? "paper";
  const speed = options.speed ?? 1;
  const power = options.power ?? 1;
  const timeSeconds = options.timeSeconds ?? 0;
  const durationSeconds =
    options.durationSeconds ?? TEST_HUB_LOGO_DURATION_SECONDS;
  if (!TEST_HUB_LOGO_MODES.includes(mode))
    throw new RangeError("Unknown Test Hub logo mode: " + mode);
  if (!Object.hasOwn(TEST_HUB_LOGO_PALETTES, palette))
    throw new RangeError("Unknown Test Hub logo palette: " + palette);
  if (!Number.isFinite(speed) || speed <= 0)
    throw new RangeError("Logo speed must be positive and finite");
  if (!Number.isFinite(power) || power < 0)
    throw new RangeError("Logo power must be non-negative and finite");
  if (!Number.isFinite(timeSeconds) || timeSeconds < 0)
    throw new RangeError("Logo timeSeconds must be non-negative and finite");
  if (
    !Number.isFinite(durationSeconds) ||
    durationSeconds <= 0 ||
    durationSeconds > 3600
  )
    throw new RangeError(
      "Logo durationSeconds must be positive and no greater than 3600",
    );
  return {
    width,
    height,
    mode,
    palette,
    speed,
    power,
    timeSeconds,
    durationSeconds,
  };
}

export function renderTestHubLogoFrame(ctx, paths, dimensions, options = {}) {
  const input = validateInput(ctx, paths, dimensions, options);
  const {
    width: W,
    height: H,
    mode,
    palette,
    speed,
    power,
    timeSeconds,
    durationSeconds,
  } = input;
  const p = TEST_HUB_LOGO_PALETTES[palette];
  const phase = (timeSeconds * speed) % durationSeconds;
  const progress = phase / TEST_HUB_LOGO_DURATION_SECONDS;
  const scale = (W * 0.71) / TEST_HUB_LOGO_VIEWBOX.width;
  const x0 = (W - TEST_HUB_LOGO_VIEWBOX.width * scale) / 2;
  const y0 = (H - TEST_HUB_LOGO_VIEWBOX.height * scale) / 2;
  const effects = options.effects ?? [];
  const effectContext = {
    backend: "canvas2d",
    width: W,
    height: H,
    phase,
    progress,
    seed: options.seed ?? 0,
    palette: { accent: p.accent },
    sourceId: "test-hub-logo",
  };
  const applyStage = (stage) => {
    if (!effects.length) return;
    renderEffectStack({
      surface: ctx,
      effects,
      context: effectContext,
      registry: options.effectRegistry ?? effectRegistry,
      stage,
      resources: options.resources ?? {},
    });
  };

  ctx.save();
  applyStage("pre-composition");
  if (!options.transparentBackground) {
    const bg = ctx.createRadialGradient(
      W * 0.5,
      H * 0.46,
      H * 0.04,
      W * 0.5,
      H * 0.5,
      W * 0.72,
    );
    bg.addColorStop(0, "#19211b");
    bg.addColorStop(0.7, "#0c100d");
    bg.addColorStop(1, "#090b0a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.strokeStyle = "rgba(139,154,141,.035)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= W; gx += 48) {
      ctx.beginPath();
      ctx.moveTo(gx + 0.5, 0);
      ctx.lineTo(gx + 0.5, H);
      ctx.stroke();
    }
    for (let gy = 0; gy <= H; gy += 48) {
      ctx.beginPath();
      ctx.moveTo(0, gy + 0.5);
      ctx.lineTo(W, gy + 0.5);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(184,201,189,.08)";
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 0);
    ctx.lineTo(W * 0.5, H);
    ctx.moveTo(0, H * 0.5);
    ctx.lineTo(W, H * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  applyStage("underlay");
  ctx.save();
  ctx.translate(
    x0 + Math.sin((timeSeconds * Math.PI) / 3) * 0.55,
    y0 + Math.cos((timeSeconds * Math.PI) / 3) * 0.35,
  );
  ctx.scale(scale, scale);

  const drawSolid = (index, alpha = 1, dx = 0, dy = 0, localScale = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(dx, dy);
    if (localScale !== 1) {
      ctx.translate(
        TEST_HUB_LOGO_VIEWBOX.width / 2,
        TEST_HUB_LOGO_VIEWBOX.height / 2,
      );
      ctx.scale(localScale, localScale);
      ctx.translate(
        -TEST_HUB_LOGO_VIEWBOX.width / 2,
        -TEST_HUB_LOGO_VIEWBOX.height / 2,
      );
    }
    ctx.fillStyle = p.mark;
    ctx.fill(paths[index]);
    ctx.restore();
  };
  const drawStroke = (
    index,
    alpha = 1,
    dash = 0,
    offset = 0,
    color = p.accent,
    width = 2.4,
  ) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (dash) ctx.setLineDash([dash, dash * 0.72]);
    ctx.lineDashOffset = offset;
    ctx.stroke(paths[index]);
    ctx.restore();
  };

  if (mode === "lock" || mode === "identity") {
    paths.forEach((path, i) => {
      const v = smooth(
        (phase * speed - (0.08 + i * 0.09)) /
          (mode === "identity" ? 1.9 : 1.55),
      );
      const d = mode === "identity" ? 1 : power;
      const dx = OFFSETS[i][0] * (1 - ease(v)) * d;
      const dy = OFFSETS[i][1] * (1 - ease(v)) * d;
      if (v < 0.99) drawStroke(i, 0.2 + 0.7 * ease(v), 0, 0, p.accent, 2.4);
      drawSolid(i, 0.2 + 0.8 * ease(v), dx, dy, 0.88 + 0.12 * ease(v));
    });
    const exposure = Math.max(0, 1 - Math.abs(phase - 2.45) / 0.52);
    if (exposure > 0) {
      ctx.save();
      ctx.globalAlpha = exposure * 0.4;
      ctx.fillStyle = p.accent;
      ctx.fillRect(
        -80,
        TEST_HUB_LOGO_VIEWBOX.height *
          (0.18 + 0.64 * smooth((phase - 1.95) / 1)),
        TEST_HUB_LOGO_VIEWBOX.width + 160,
        2 / scale,
      );
      ctx.restore();
    }
  } else if (mode === "trace") {
    paths.forEach((path, i) => {
      const v = clamp((phase * speed - i * 0.11) / 1.65);
      const dash = 1600 * (1 - ease(v)) + 0.1;
      drawStroke(i, v < 1 ? 0.95 : 0, dash, -dash * ease(v), p.accent, 3);
      drawSolid(i, ease((phase * speed - 0.85 - i * 0.11) / 0.55));
    });
  } else if (mode === "phase") {
    const fade = 1 - smooth((phase - 1.7) / 1.1);
    paths.forEach((path, i) =>
      drawSolid(i, fade * 0.55, Math.sin(phase * 2 + i) * 12, 0),
    );
    paths.forEach((path) => {
      ctx.save();
      ctx.globalAlpha = fade * 0.55;
      ctx.translate(-13, 0);
      ctx.fillStyle = "#a3c7bb";
      ctx.fill(path);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = fade * 0.4;
      ctx.translate(13, 0);
      ctx.fillStyle = "#d3a0a7";
      ctx.fill(path);
      ctx.restore();
    });
    paths.forEach((path, i) => drawSolid(i, smooth((phase - 0.35) / 1.25)));
  } else if (mode === "drift") {
    paths.forEach((path, i) => {
      const dx = Math.sin(phase * 0.85 + i * 1.7) * power * 8;
      const dy = Math.cos(phase * 0.7 + i * 1.2) * power * 6;
      drawSolid(i, 0.82, dx, dy, 1 + Math.sin(phase + i) * 0.003);
    });
  } else if (mode === "orbit") {
    paths.forEach((path, i) => {
      const v = clamp((phase - i * 0.12) / 1.9);
      const dash = 1700 * (1 - ease(v)) + 0.1;
      drawStroke(i, 0.9, dash, -dash * ease(v), p.accent, 3);
      drawSolid(i, ease((phase - 0.8 - i * 0.1) / 0.6));
    });
    ctx.save();
    ctx.strokeStyle = p.accent;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.2;
    ctx.translate(
      TEST_HUB_LOGO_VIEWBOX.width / 2,
      TEST_HUB_LOGO_VIEWBOX.height / 2,
    );
    ctx.rotate(phase * 0.28);
    for (const radius of [260, 315, 370]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (mode === "comet") {
    paths.forEach((path, i) => {
      drawSolid(i, 0.28);
      const v = (phase * speed * 0.75 + i * 0.17) % 2.8;
      drawStroke(i, 0.9, 230, -v * 600, p.echo, 4);
    });
  } else if (mode === "raster") {
    const reveal = clamp((phase * speed) / 2.5);
    const cut = TEST_HUB_LOGO_VIEWBOX.height * reveal;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, -10, TEST_HUB_LOGO_VIEWBOX.width + 20, cut + 10);
    ctx.clip();
    paths.forEach((path, i) => drawSolid(i, 1));
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = p.accent;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-40, cut);
    ctx.lineTo(TEST_HUB_LOGO_VIEWBOX.width + 40, cut);
    ctx.stroke();
    ctx.restore();
  } else if (mode === "fragment") {
    paths.forEach((path, i) => {
      const v = clamp((phase * speed - i * 0.08) / 2.2);
      const dash = 220 * (1 - v) + 1;
      drawStroke(i, 1 - v * 0.45, dash, -phase * 95, p.accent, 3);
      drawSolid(i, smooth((v - 0.55) / 0.45));
    });
  } else if (mode === "cascade") {
    CASCADE_ORDER.forEach((i, j) => {
      const v = clamp((phase * speed - j * 0.28) / 1.15);
      drawStroke(i, 1 - ease(v), 90, -phase * 180, p.accent, 3);
      drawSolid(i, ease(v), 0, 0, 0.84 + 0.16 * ease(v));
    });
  }
  ctx.restore();

  applyStage("post-composition");
  ctx.save();
  ctx.strokeStyle = "rgba(185,201,181,.17)";
  ctx.lineWidth = 1;
  ctx.strokeRect(18.5, 18.5, W - 37, H - 37);
  ctx.strokeStyle = p.accent;
  ctx.globalAlpha = 0.2;
  for (const x of [24, W - 24]) {
    for (let y = 34; y < H - 24; y += Math.round(H / 14)) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (x < W / 2 ? 18 : -18), y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = p.accent;
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 5; i++) {
    const x =
      W * (0.12 + ((i * 37) % 75) / 100) +
      Math.sin(timeSeconds * 1.2 + i) * 1.5;
    const y = H * (((i * 29) % 89) / 100);
    ctx.fillRect(x, y, 1.2, 1.2);
  }
  ctx.strokeStyle = p.accent;
  ctx.globalAlpha = 0.12;
  const scan =
    H * (0.12 + 0.76 * ((timeSeconds / TEST_HUB_LOGO_DURATION_SECONDS) % 1));
  ctx.beginPath();
  ctx.moveTo(W * 0.08, scan);
  ctx.lineTo(W * 0.92, scan);
  ctx.stroke();
  ctx.restore();

  applyStage("finish");
  ctx.restore();
  return Object.freeze({
    mode,
    palette,
    phase,
    progress,
    width: W,
    height: H,
    durationSeconds,
  });
}
