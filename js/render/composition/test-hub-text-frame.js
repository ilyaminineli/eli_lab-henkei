import { colorWithAlpha } from "../core/color-with-alpha.js";
import { renderEffectStack } from "../effects/render-effect-stack.js";
import { createTestHubAnalogueEffectRegistry } from "../effects/canvas2d/test-hub-analogue-effects.js";
import { TEST_HUB_TEXT_PALETTES } from "../palettes/test-hub-text-palettes.js";
import { TEST_HUB_TEXT_LAYOUTS } from "../presets/test-hub-text-layouts.js";

export const TEST_HUB_TEXT_DURATION_SECONDS = 8;
export const TEST_HUB_TEXT_REVEALS = Object.freeze([
  "register",
  "raster",
  "type",
  "mechanical",
  "slide",
  "dissolve",
]);
export const TEST_HUB_TEXT_BACKDROPS = Object.freeze([
  "archive",
  "paper",
  "oxide",
  "scene",
  "transparent",
]);
export const TEST_HUB_TEXT_ALIGNMENTS = Object.freeze([
  "left",
  "center",
  "right",
]);

const effectRegistry = createTestHubAnalogueEffectRegistry();
const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => {
  const v = clamp(value);
  return v * v * (3 - 2 * v);
};
const out = (value) => 1 - Math.pow(1 - clamp(value), 3);
const NO_LINE_START = new Set(
  Array.from("、。，．・：；？！ー〜）」』】〕〉》」』”’）］｝"),
);
const NO_LINE_END = new Set(Array.from("（「『【〔〈《“‘［｛"));

function validate(ctx, dimensions, options) {
  if (
    !ctx ||
    typeof ctx.save !== "function" ||
    typeof ctx.measureText !== "function"
  ) {
    throw new TypeError("A Canvas 2D context is required");
  }
  const width = Number(dimensions?.width);
  const height = Number(dimensions?.height);
  if (
    !Number.isInteger(width) ||
    width < 1 ||
    !Number.isInteger(height) ||
    height < 1
  ) {
    throw new RangeError("Text frame dimensions must be positive integers");
  }
  const durationSeconds =
    options.durationSeconds ?? TEST_HUB_TEXT_DURATION_SECONDS;
  const timeSeconds = options.timeSeconds ?? 0;
  const layoutId = options.layoutId ?? "archive";
  const paletteId = options.paletteId ?? "paper";
  const backdrop = options.backdrop ?? "transparent";
  const reveal = options.reveal ?? "register";
  const alignment = options.alignment ?? "left";
  const position = options.position ?? 61;
  const scale = options.scale ?? 1;
  const grain = options.grain ?? 0.42;
  const frame = options.frame ?? "full";
  if (
    !Number.isFinite(durationSeconds) ||
    durationSeconds < 2 ||
    durationSeconds > 120
  ) {
    throw new RangeError("Text durationSeconds must be between 2 and 120");
  }
  if (!Number.isFinite(timeSeconds) || timeSeconds < 0) {
    throw new RangeError("Text timeSeconds must be non-negative and finite");
  }
  if (!Object.hasOwn(TEST_HUB_TEXT_LAYOUTS, layoutId)) {
    throw new RangeError("Unknown Test Hub text layout: " + layoutId);
  }
  if (!Object.hasOwn(TEST_HUB_TEXT_PALETTES, paletteId)) {
    throw new RangeError("Unknown Test Hub text palette: " + paletteId);
  }
  if (!TEST_HUB_TEXT_BACKDROPS.includes(backdrop)) {
    throw new RangeError("Unknown Test Hub text backdrop: " + backdrop);
  }
  if (!TEST_HUB_TEXT_REVEALS.includes(reveal)) {
    throw new RangeError("Unknown Test Hub text reveal: " + reveal);
  }
  if (!TEST_HUB_TEXT_ALIGNMENTS.includes(alignment)) {
    throw new RangeError("Text alignment must be left, center or right");
  }
  if (!Number.isFinite(position) || position < 25 || position > 78) {
    throw new RangeError("Text position must be between 0 and 100");
  }
  if (!Number.isFinite(scale) || scale < 0.48 || scale > 1.5) {
    throw new RangeError("Text scale must be between 0.25 and 2.5");
  }
  if (!Number.isFinite(grain) || grain < 0 || grain > 1) {
    throw new RangeError("Text grain must be between 0 and 1");
  }
  if (!["none", "corners", "full"].includes(frame)) {
    throw new RangeError("Text frame must be none, corners or full");
  }
  return {
    width,
    height,
    durationSeconds,
    timeSeconds,
    layoutId,
    paletteId,
    backdrop,
    reveal,
    alignment,
    position,
    scale,
    grain,
    frame,
  };
}

function trackedWidth(ctx, text, tracking) {
  const chars = Array.from(text);
  return (
    chars.reduce(
      (sum, character) => sum + ctx.measureText(character).width,
      0,
    ) +
    Math.max(0, chars.length - 1) * tracking
  );
}

/**
 * Conservative fallback line wrapper. It handles whitespace-separated scripts and
 * unspaced CJK text without forcing English word boundaries. Applications that
 * need full Japanese kinsoku/ruby layout should inject MV Titler's layout adapter.
 */
export function wrapTestHubText(ctx, value, maxWidth, font, tracking = 0) {
  ctx.font = font;
  const result = [];
  const paragraphs = String(value ?? "").split("\n");
  const fits = (text) => trackedWidth(ctx, text, tracking) <= maxWidth;
  for (const paragraph of paragraphs) {
    if (paragraph === "") {
      result.push("");
      continue;
    }
    const hasWhitespace = /\s/u.test(paragraph);
    const tokens = hasWhitespace
      ? paragraph.trim().split(/\s+/u)
      : Array.from(paragraph);
    let line = "";
    for (const token of tokens) {
      const candidate = hasWhitespace
        ? line
          ? line + " " + token
          : token
        : line + token;
      if (line && !fits(candidate)) {
        result.push(line);
        line = token;
      } else if (!line && !fits(token)) {
        let chunk = "";
        for (const character of Array.from(token)) {
          if (chunk && !fits(chunk + character)) {
            result.push(chunk);
            chunk = character;
          } else chunk += character;
        }
        line = chunk;
      } else {
        line = candidate;
      }
    }
    if (line) result.push(line);
  }
  // Basic kinsoku correction only; full Japanese line layout is delegated to MV Titler.
  for (let i = 0; i < result.length - 1; i++) {
    const current = Array.from(result[i]);
    const next = Array.from(result[i + 1]);
    if (next.length && NO_LINE_START.has(next[0]) && current.length > 1) {
      next.unshift(current.pop());
      result[i] = current.join("");
      result[i + 1] = next.join("");
    }
    if (current.length && NO_LINE_END.has(current.at(-1)) && next.length > 1) {
      next.unshift(current.pop());
      result[i] = current.join("");
      result[i + 1] = next.join("");
    }
  }
  return result;
}

function drawTracked(ctx, text, x, y, tracking, alignMode) {
  const chars = Array.from(text);
  const width = trackedWidth(ctx, text, tracking);
  const oldAlign = ctx.textAlign;
  const oldSpacing = "letterSpacing" in ctx ? ctx.letterSpacing : null;
  if ("letterSpacing" in ctx) {
    ctx.textAlign = alignMode;
    ctx.letterSpacing = tracking + "px";
    ctx.fillText(text, x, y);
    ctx.letterSpacing = oldSpacing;
    ctx.textAlign = oldAlign;
    return;
  }
  let cursor =
    alignMode === "center"
      ? x - width / 2
      : alignMode === "right"
        ? x - width
        : x;
  for (const character of chars) {
    ctx.fillText(character, cursor, y);
    cursor += ctx.measureText(character).width + tracking;
  }
}

function drawGround(ctx, W, H, backdrop, palette, backgroundCanvas) {
  if (backdrop === "transparent") return;
  if (backdrop === "scene" && backgroundCanvas) {
    ctx.drawImage(backgroundCanvas, 0, 0, W, H);
    return;
  }
  const ground =
    backdrop === "paper"
      ? "#cbc9bd"
      : backdrop === "oxide"
        ? "#120d0d"
        : "#090d0b";
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);
  const gradient = ctx.createRadialGradient(
    W * 0.5,
    H * 0.45,
    0,
    W * 0.5,
    H * 0.45,
    W * 0.78,
  );
  gradient.addColorStop(
    0,
    backdrop === "paper"
      ? "#dedbcf"
      : backdrop === "oxide"
        ? "#281a18"
        : "#172019",
  );
  gradient.addColorStop(1, ground);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = "rgba(190,205,190,.055)";
  ctx.lineWidth = 1;
  const step = Math.max(24, Math.round(Math.min(W, H) / 22.5));
  for (let x = 0; x < W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = colorWithAlpha(palette.accent, "44");
  ctx.strokeRect(W * 0.055, H * 0.06, W * 0.89, H * 0.88);
  for (const [x, y, sx, sy] of [
    [W * 0.055, H * 0.06, 1, 1],
    [W * 0.945, H * 0.06, -1, 1],
    [W * 0.055, H * 0.94, 1, -1],
    [W * 0.945, H * 0.94, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + sx * 24, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * 24);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrame(ctx, W, H, frame, palette) {
  if (frame === "none") return;
  ctx.save();
  ctx.strokeStyle = colorWithAlpha(palette.accent, "66");
  ctx.lineWidth = 2;
  const x = W * 0.055,
    y = H * 0.06,
    w = W * 0.89,
    h = H * 0.88;
  if (frame === "full") ctx.strokeRect(x, y, w, h);
  for (const [cx, cy, sx, sy] of [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * 28, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * 28);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTrack(ctx, track, geometry, config) {
  const text = String(track.text ?? "");
  if (!text) return;
  const {
    x,
    y,
    maxWidth,
    size,
    color,
    reveal,
    phase,
    align,
    tracking,
    lineGap,
    opacity,
    family,
    weight,
    wrapText,
  } = config;
  const font = weight + " " + size + "px " + family;
  if (!TEST_HUB_TEXT_REVEALS.includes(reveal))
    throw new RangeError("Unknown track reveal: " + reveal);
  const lines = wrapText(ctx, text, maxWidth, font, tracking);
  if (!Array.isArray(lines) || lines.some((line) => typeof line !== "string")) {
    throw new TypeError("Text layout adapter must return an array of strings");
  }
  const lineHeight = size * lineGap;
  ctx.save();
  ctx.font = font;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  lines.forEach((line, index) => {
    const local = clamp((phase - index * 0.12) / 0.76);
    if (local <= 0) return;
    const yy = y + (index - (lines.length - 1) / 2) * lineHeight;
    const progress = out(local);
    const width = trackedWidth(ctx, line, tracking);
    const xx =
      align === "center" ? x - width / 2 : align === "right" ? x - width : x;
    if (reveal === "register" && local < 1) {
      ctx.globalAlpha = 0.35 * (1 - local) * opacity;
      ctx.fillStyle = "#b9d8d0";
      drawTracked(ctx, line, xx - 8 * (1 - local), yy, tracking, "left");
      ctx.globalAlpha = 0.25 * (1 - local) * opacity;
      ctx.fillStyle = config.oxide;
      drawTracked(ctx, line, xx + 8 * (1 - local), yy, tracking, "left");
    }
    ctx.globalAlpha = progress * opacity;
    ctx.fillStyle = color;
    if (reveal === "raster") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        xx - 8,
        yy - size * 0.65,
        Math.max(0, width * progress),
        size * 1.3,
      );
      ctx.clip();
      drawTracked(ctx, line, xx, yy, tracking, "left");
      ctx.restore();
      if (local < 1) {
        ctx.globalAlpha = 0.75 * opacity;
        ctx.fillStyle = config.accent;
        ctx.fillRect(
          xx - 8 + width * progress,
          yy - size * 0.66,
          Math.max(3, size * 0.025),
          size * 1.32,
        );
      }
    } else if (reveal === "type") {
      const characters = Array.from(line);
      const count = Math.ceil(characters.length * progress);
      const visible = characters.slice(0, count).join("");
      drawTracked(ctx, visible, xx, yy, tracking, "left");
      if (local > 0.1 && local < 0.96) {
        ctx.globalAlpha = 0.85 * opacity;
        ctx.fillRect(
          xx + Math.min(width, trackedWidth(ctx, visible, tracking)) + 5,
          yy - size * 0.48,
          3,
          size * 0.9,
        );
      }
    } else if (reveal === "mechanical") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(xx - 8, yy - size * 0.68, width * progress + 16, size * 1.36);
      ctx.clip();
      drawTracked(ctx, line, xx, yy, tracking, "left");
      ctx.restore();
    } else if (reveal === "slide") {
      drawTracked(
        ctx,
        line,
        xx,
        yy + (1 - progress) * Math.min(32, size * 0.55),
        tracking,
        "left",
      );
    } else {
      drawTracked(ctx, line, xx, yy, tracking, "left");
    }
  });
  ctx.restore();
}

function drawAnalogueFinish(
  ctx,
  W,
  H,
  sec,
  durationSeconds,
  amount,
  filmPattern,
) {
  if (filmPattern && amount > 0) {
    ctx.save();
    ctx.globalAlpha = amount * 0.075;
    ctx.globalCompositeOperation = "soft-light";
    ctx.fillStyle = filmPattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (amount <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 24; i++) {
    const x = (i * 317 + sec * (4 + (i % 4)) * 9) % W;
    const y = (i * 197 + sec * (2 + (i % 3)) * 5) % H;
    ctx.globalAlpha = amount * (0.08 + (i % 4) * 0.025);
    ctx.fillStyle = "#e9eee6";
    ctx.fillRect(x, y, 1 + (i % 2), 1 + (i % 2));
  }
  for (let i = 0; i < 3; i++) {
    const x = (i * 631 + sec * (8 + i * 2)) % W;
    ctx.globalAlpha = amount * 0.12;
    ctx.fillStyle = "#e8e9df";
    ctx.fillRect(x, 0, 1, H);
  }
  const leak = ctx.createRadialGradient(
    W * 0.02,
    H * 0.1,
    0,
    W * 0.02,
    H * 0.1,
    W * 0.7,
  );
  const leakAlpha = amount * (0.1 + 0.04 * Math.sin(sec * 1.7));
  leak.addColorStop(0, "rgba(212,155,105," + leakAlpha + ")");
  leak.addColorStop(1, "rgba(212,155,105,0)");
  ctx.globalAlpha = 1;
  ctx.fillStyle = leak;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function renderTestHubTextFrame(ctx, dimensions, options = {}) {
  const input = validate(ctx, dimensions, options);
  const {
    width: W,
    height: H,
    durationSeconds,
    timeSeconds,
    layoutId,
    paletteId,
    backdrop,
    reveal,
    alignment,
    position,
    scale,
    grain,
    frame,
  } = input;
  const palette = TEST_HUB_TEXT_PALETTES[paletteId];
  const layout = TEST_HUB_TEXT_LAYOUTS[layoutId];
  const sec = timeSeconds % durationSeconds;
  const phase = clamp((sec - 0.18) / 1.05);
  const exit = clamp((durationSeconds - sec - 0.45) / 0.7);
  const paperSurface = backdrop === "paper";
  const primaryInk = paperSurface ? "#252923" : palette.paper;
  const secondaryInk = paperSurface ? "#596258" : palette.secondary;
  const signalInk = paperSurface ? "#78824c" : palette.accent;
  const framePalette = { ...palette, accent: signalInk };
  const align = layout.forcedAlign ?? alignment;
  const x =
    layoutId === "center"
      ? W * 0.5
      : layoutId === "terminal"
        ? W * 0.13
        : layoutId === "caption"
          ? align === "right"
            ? W * 0.91
            : align === "center"
              ? W * 0.5
              : W * 0.09
          : align === "right"
            ? W * 0.87
            : align === "center"
              ? W * 0.5
              : W * 0.13;
  const y = H * (position / 100);
  const mainMax = W * layout.maxWidth;
  const primarySize = Math.min(W * 0.064, H * 0.12) * scale;
  const secondarySize =
    Math.min(W * 0.022, H * 0.04) * (options.secondaryScale ?? 1);
  const kickerSize =
    Math.min(W * 0.013, H * 0.023) * (options.kickerScale ?? 1);
  const motionOffset = reveal === "slide" ? (1 - out(phase)) * W * 0.035 : 0;
  const textX = x + motionOffset;
  const tracks = options.tracks ?? {};
  const kicker = tracks.kicker ?? {
    text: options.kickerText ?? "",
    opacity: 1,
    tracking: Math.max(1, kickerSize * 0.16),
  };
  const primary = tracks.primary ?? {
    text: options.primaryText ?? "",
    opacity: 1,
    tracking: Math.max(0, primarySize * 0.012),
  };
  const secondary = tracks.secondary ?? {
    text: options.secondaryText ?? "",
    opacity: 0.85,
    tracking: Math.max(1, secondarySize * 0.1),
  };
  const wrapText = options.wrapText ?? wrapTestHubText;
  if (typeof wrapText !== "function")
    throw new TypeError("wrapText must be a function");
  const effects = options.effects ?? [];
  const effectContext = {
    backend: "canvas2d",
    width: W,
    height: H,
    phase: sec,
    progress: sec / durationSeconds,
    seed: options.seed ?? 0,
    palette: { accent: palette.accent },
    sourceId: "test-hub-texts",
  };
  const applyStage = (stage) => {
    if (effects.length)
      renderEffectStack({
        surface: ctx,
        effects,
        context: effectContext,
        registry: options.effectRegistry ?? effectRegistry,
        stage,
        resources: options.resources ?? {},
      });
  };
  const backgroundCanvas =
    options.backgroundCanvas ?? options.resources?.backgroundCanvas ?? null;
  ctx.save();
  ctx.translate(Math.sin(sec * 2.1) * 1.35, Math.sin(sec * 1.7) * 0.8);
  applyStage("pre-composition");
  drawGround(ctx, W, H, backdrop, palette, backgroundCanvas);
  applyStage("underlay");
  if (layoutId === "terminal" || layoutId === "caption") {
    ctx.strokeStyle = colorWithAlpha(palette.accent, "88");
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.09, y - H * 0.17);
    ctx.lineTo(W * 0.91, y - H * 0.17);
    ctx.stroke();
    if (layoutId === "terminal") {
      ctx.beginPath();
      ctx.moveTo(W * 0.09, y + H * 0.19);
      ctx.lineTo(W * 0.91, y + H * 0.19);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#05070699";
      ctx.fillRect(0, y - H * 0.22, W, H * 0.43);
    }
  } else if (layoutId === "lower") {
    ctx.fillStyle = "#05070688";
    ctx.fillRect(0, y - H * 0.19, W, H * 0.38);
    ctx.fillStyle = signalInk;
    ctx.fillRect(W * 0.09, y - H * 0.19, 3, H * 0.38);
    ctx.fillStyle = signalInk + "88";
    ctx.fillRect(W * 0.09, y + H * 0.19, W * 0.82, 2);
  }
  const kickerPhase = clamp((sec - 0.02) / 0.75);
  const secondaryPhase = clamp((sec - 0.55) / 0.9);
  ctx.save();
  ctx.globalAlpha = exit * out(kickerPhase) * (kicker.opacity ?? 1);
  ctx.fillStyle = signalInk;
  ctx.font =
    (kicker.weight ?? "500") +
    " " +
    kickerSize +
    "px " +
    (kicker.fontFamily ||
      options.kickerFontFamily ||
      '"DM Mono","Noto Sans JP",sans-serif');
  ctx.textBaseline = "middle";
  if (kicker.text)
    drawTracked(
      ctx,
      String(kicker.text),
      textX,
      y - H * 0.17,
      kicker.tracking ?? Math.max(1, kickerSize * 0.16),
      align,
    );
  ctx.restore();
  drawTrack(ctx, primary, null, {
    x: textX,
    y,
    maxWidth: mainMax,
    size: primarySize,
    color: primary.color ?? primaryInk,
    reveal: primary.reveal ?? reveal,
    phase,
    align,
    tracking: primary.tracking ?? Math.max(0, primarySize * 0.012),
    lineGap: primary.lineGap ?? 1.18,
    opacity: exit * (primary.opacity ?? 1),
    family:
      primary.fontFamily ||
      options.primaryFontFamily ||
      '"Space Grotesk","Noto Sans JP","Yu Gothic",Arial,sans-serif',
    weight: primary.weight ?? "500",
    wrapText,
    oxide: palette.oxide,
    accent: signalInk,
  });
  ctx.save();
  ctx.globalAlpha =
    exit * 0.85 * out(secondaryPhase) * (secondary.opacity ?? 1);
  ctx.fillStyle = secondary.color ?? secondaryInk;
  ctx.font =
    (secondary.weight ?? "400") +
    " " +
    secondarySize +
    "px " +
    (secondary.fontFamily ||
      options.secondaryFontFamily ||
      '"DM Mono","Noto Sans JP",sans-serif');
  ctx.textBaseline = "middle";
  if (secondary.text) {
    const secondaryLines = wrapText(
      ctx,
      String(secondary.text),
      mainMax,
      ctx.font,
      secondary.tracking ?? Math.max(1, secondarySize * 0.1),
    );
    const tracking = secondary.tracking ?? Math.max(1, secondarySize * 0.1);
    const gap = secondarySize * (secondary.lineGap ?? 1.25);
    if (
      !Array.isArray(secondaryLines) ||
      secondaryLines.some((line) => typeof line !== "string")
    ) {
      throw new TypeError(
        "Text layout adapter must return an array of strings",
      );
    }
    secondaryLines.forEach((line, index) =>
      drawTracked(
        ctx,
        line,
        textX,
        y + H * 0.16 + index * gap,
        tracking,
        align,
      ),
    );
  }
  ctx.restore();
  if (reveal === "raster" && phase < 1) {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = signalInk;
    ctx.fillRect(W * 0.08, y + H * 0.1, W * 0.84, Math.max(1, H * 0.0015));
  }
  drawFrame(ctx, W, H, frame, framePalette);
  ctx.restore();
  applyStage("post-composition");
  drawAnalogueFinish(
    ctx,
    W,
    H,
    sec,
    durationSeconds,
    grain,
    options.filmPattern ?? options.resources?.filmPattern ?? null,
  );
  applyStage("finish");
  ctx.restore();
  return Object.freeze({
    layoutId,
    paletteId,
    backdrop,
    reveal,
    alignment: align,
    phase: sec / durationSeconds,
    progress: phase,
    width: W,
    height: H,
    durationSeconds,
    trackCount: ["kicker", "primary", "secondary"].filter((key) =>
      String(tracks[key]?.text ?? options[key + "Text"] ?? ""),
    ).length,
  });
}
