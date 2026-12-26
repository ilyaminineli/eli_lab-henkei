import { renderEffectStack } from "../effects/render-effect-stack.js";
import { createTestHubAnalogueEffectRegistry } from "../effects/canvas2d/test-hub-analogue-effects.js";
import { TEST_HUB_COUNTDOWN_PALETTES } from "../palettes/test-hub-countdown-palettes.js";
import {
  TEST_HUB_COUNTDOWN_PRESETS,
  TEST_HUB_COUNTDOWN_DEFAULTS,
  TEST_HUB_COUNTDOWN_FORMATS,
  TEST_HUB_COUNTDOWN_RATIOS,
} from "../presets/test-hub-countdown-presets.js";
export {
  TEST_HUB_COUNTDOWN_DEFAULTS,
  TEST_HUB_COUNTDOWN_FORMATS,
  TEST_HUB_COUNTDOWN_RATIOS,
} from "../presets/test-hub-countdown-presets.js";

const effectRegistry = createTestHubAnalogueEffectRegistry();
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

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
    throw new RangeError("Countdown dimensions must be positive integers");
  }
  const presetId = options.presetId ?? TEST_HUB_COUNTDOWN_DEFAULTS.presetId;
  const paletteId = options.paletteId ?? TEST_HUB_COUNTDOWN_DEFAULTS.paletteId;
  const format = options.format ?? TEST_HUB_COUNTDOWN_DEFAULTS.format;
  const targetEpochMs =
    options.targetEpochMs ?? TEST_HUB_COUNTDOWN_DEFAULTS.targetEpochMs;
  const timeZone = options.timeZone ?? TEST_HUB_COUNTDOWN_DEFAULTS.timeZone;
  const countdownSeconds =
    options.countdownSeconds ?? TEST_HUB_COUNTDOWN_DEFAULTS.countdownSeconds;
  const holdSeconds =
    options.holdSeconds ?? TEST_HUB_COUNTDOWN_DEFAULTS.holdSeconds;
  const introSeconds =
    options.introSeconds ?? TEST_HUB_COUNTDOWN_DEFAULTS.introSeconds;
  const outroSeconds =
    options.outroSeconds ?? TEST_HUB_COUNTDOWN_DEFAULTS.outroSeconds;
  const timeSeconds = options.timeSeconds ?? 0;
  const label = options.label ?? TEST_HUB_COUNTDOWN_DEFAULTS.label;
  const showTarget = options.showTarget ?? true;
  if (!Object.hasOwn(TEST_HUB_COUNTDOWN_PRESETS, presetId)) {
    throw new RangeError("Unknown Test Hub countdown preset: " + presetId);
  }
  if (!Object.hasOwn(TEST_HUB_COUNTDOWN_PALETTES, paletteId)) {
    throw new RangeError("Unknown Test Hub countdown palette: " + paletteId);
  }
  if (!TEST_HUB_COUNTDOWN_FORMATS.includes(format)) {
    throw new RangeError(
      "Countdown format must be auto, mmss, hhmmss or ddhhmmss",
    );
  }
  if (
    !Number.isSafeInteger(targetEpochMs) ||
    targetEpochMs <= 0 ||
    targetEpochMs > 8640000000000000
  ) {
    throw new RangeError(
      "Countdown targetEpochMs must be a positive safe integer",
    );
  }
  if (typeof timeZone !== "string" || !timeZone.trim()) {
    throw new TypeError("Countdown timeZone must be a non-empty IANA timezone");
  }
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(
      new Date(targetEpochMs),
    );
  } catch {
    throw new RangeError("Countdown timeZone is not a supported IANA timezone");
  }
  if (
    !Number.isInteger(countdownSeconds) ||
    countdownSeconds < 1 ||
    countdownSeconds > 86400
  ) {
    throw new RangeError(
      "Countdown duration must be an integer from 1 to 86400 seconds",
    );
  }
  if (!Number.isInteger(holdSeconds) || holdSeconds < 1 || holdSeconds > 120) {
    throw new RangeError("Countdown zero hold must be from 1 to 120 seconds");
  }
  if (
    !Number.isInteger(introSeconds) ||
    introSeconds < 0 ||
    introSeconds > 60
  ) {
    throw new RangeError("Countdown intro must be from 0 to 60 seconds");
  }
  if (
    !Number.isInteger(outroSeconds) ||
    outroSeconds < 0 ||
    outroSeconds > 60
  ) {
    throw new RangeError("Countdown outro must be from 0 to 60 seconds");
  }
  if (!Number.isFinite(timeSeconds) || timeSeconds < 0) {
    throw new RangeError(
      "Countdown timeSeconds must be non-negative and finite",
    );
  }
  if (typeof label !== "string" || label.length > 48) {
    throw new RangeError(
      "Countdown label must be a string of at most 48 characters",
    );
  }
  if (typeof showTarget !== "boolean")
    throw new TypeError("Countdown showTarget must be boolean");
  return {
    width,
    height,
    presetId,
    paletteId,
    format,
    targetEpochMs,
    timeZone,
    countdownSeconds,
    holdSeconds,
    introSeconds,
    outroSeconds,
    timeSeconds,
    label,
    showTarget,
    grainTexture:
      options.grainTexture ?? options.resources?.grainTexture ?? null,
  };
}

export function evaluateTestHubCountdownSequence({
  timeSeconds = 0,
  countdownSeconds = TEST_HUB_COUNTDOWN_DEFAULTS.countdownSeconds,
  holdSeconds = TEST_HUB_COUNTDOWN_DEFAULTS.holdSeconds,
  introSeconds = TEST_HUB_COUNTDOWN_DEFAULTS.introSeconds,
  outroSeconds = TEST_HUB_COUNTDOWN_DEFAULTS.outroSeconds,
} = {}) {
  if (!Number.isFinite(timeSeconds) || timeSeconds < 0)
    throw new RangeError("timeSeconds must be non-negative and finite");
  if (
    !Number.isInteger(countdownSeconds) ||
    countdownSeconds < 1 ||
    countdownSeconds > 86400
  )
    throw new RangeError("countdownSeconds is invalid");
  if (!Number.isInteger(holdSeconds) || holdSeconds < 1 || holdSeconds > 120)
    throw new RangeError("holdSeconds is invalid");
  if (!Number.isInteger(introSeconds) || introSeconds < 0 || introSeconds > 60)
    throw new RangeError("introSeconds is invalid");
  if (!Number.isInteger(outroSeconds) || outroSeconds < 0 || outroSeconds > 60)
    throw new RangeError("outroSeconds is invalid");
  const totalDurationSeconds =
    introSeconds + countdownSeconds + holdSeconds + outroSeconds;
  const countdownElapsedSeconds = clamp(
    timeSeconds - introSeconds,
    0,
    countdownSeconds,
  );
  const remainingSeconds = Math.max(
    0,
    countdownSeconds - Math.floor(countdownElapsedSeconds),
  );
  const introProgress =
    introSeconds > 0 && timeSeconds < introSeconds
      ? clamp(timeSeconds / introSeconds)
      : -1;
  const holdElapsedSeconds = clamp(
    timeSeconds - introSeconds - countdownSeconds,
    0,
    holdSeconds,
  );
  const finaleProgress =
    remainingSeconds === 0
      ? clamp(holdElapsedSeconds / Math.min(1.2, holdSeconds))
      : 0;
  const outroElapsedSeconds =
    timeSeconds - introSeconds - countdownSeconds - holdSeconds;
  const outroProgress =
    outroSeconds > 0 && outroElapsedSeconds > 0
      ? clamp(outroElapsedSeconds / outroSeconds)
      : 0;
  return Object.freeze({
    totalDurationSeconds,
    countdownElapsedSeconds,
    remainingSeconds,
    countdownProgress: clamp(
      (countdownSeconds - remainingSeconds) / countdownSeconds,
    ),
    introProgress,
    holdElapsedSeconds,
    finaleProgress,
    outroProgress,
  });
}

export function formatTestHubCountdownTime(seconds, mode = "auto") {
  const s = Math.max(0, Math.floor(seconds));
  let format = mode;
  if (format === "auto")
    format = s >= 86400 ? "ddhhmmss" : s >= 3600 ? "hhmmss" : "mmss";
  if (format === "mmss") {
    return (
      String(Math.floor(s / 60)).padStart(2, "0") +
      ":" +
      String(s % 60).padStart(2, "0")
    );
  }
  if (format === "hhmmss") {
    return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }
  if (format === "ddhhmmss") {
    return [
      Math.floor(s / 86400),
      Math.floor((s % 86400) / 3600),
      Math.floor((s % 3600) / 60),
      s % 60,
    ]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }
  throw new RangeError("Unknown countdown time format: " + mode);
}

function zonedClockParts(epochMs, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(epochMs));
  const value = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
  return { hour: value.hour, minute: value.minute, second: value.second };
}

export function formatTestHubCountdownTarget(epochMs, timeZone) {
  return new Intl.DateTimeFormat("ja-JP-u-ca-japanese", {
    timeZone,
    era: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(epochMs));
}

function background(ctx, W, H, palette) {
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, W, H);
  const gradient = ctx.createRadialGradient(
    W * 0.5,
    H * 0.48,
    0,
    W * 0.5,
    H * 0.48,
    Math.max(W, H) * 0.78,
  );
  gradient.addColorStop(0, palette.glow);
  gradient.addColorStop(0.56, palette.shade);
  gradient.addColorStop(1, palette.background);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  const step = Math.max(32, Math.round(W / 40));
  for (let x = 0; x < W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFrame(ctx, W, H, layout, palette) {
  if (layout === "center") return;
  const x = W * 0.055,
    y = H * 0.06,
    w = W * 0.89,
    h = H * 0.88;
  ctx.save();
  ctx.strokeStyle = palette.register;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  if (layout === "terminal") {
    ctx.moveTo(x, y + H * 0.165);
    ctx.lineTo(x + w, y + H * 0.165);
    ctx.moveTo(x, y + h - H * 0.105);
    ctx.lineTo(x + w, y + h - H * 0.105);
  } else {
    ctx.moveTo(x, y + H * 0.2);
    ctx.lineTo(x + w, y + H * 0.2);
  }
  ctx.stroke();
  ctx.restore();
}

function labelText(ctx, W, H, text, y, palette, align = "center", size = 14) {
  ctx.save();
  ctx.fillStyle = palette.secondary;
  ctx.globalAlpha = 0.88;
  ctx.font = "400 " + size + 'px "DejaVu Sans Mono",Consolas,monospace';
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(
    text,
    align === "left" ? W * 0.11 : align === "right" ? W * 0.89 : W * 0.5,
    y,
  );
  ctx.restore();
}

function fitFont(ctx, text, start, maxWidth) {
  let size = start;
  ctx.font = "700 " + size + 'px "DejaVu Sans Mono",Consolas,monospace';
  while (ctx.measureText(text).width > maxWidth && size > 18) {
    size -= 3;
    ctx.font = "700 " + size + 'px "DejaVu Sans Mono",Consolas,monospace';
  }
  return size;
}

function drawAnalog(
  ctx,
  W,
  H,
  remaining,
  total,
  preset,
  palette,
  targetEpochMs,
  timeZone,
  countdownElapsedSeconds,
) {
  const cx = W * 0.5;
  const cy = H * (preset.layout === "jihanki" ? 0.52 : 0.485);
  const radius = Math.min(
    H * (preset.layout === "jihanki" ? 0.17 : 0.205),
    W * 0.22,
  );
  const progress = clamp((total - remaining) / Math.max(1, total));
  const clockEpoch =
    targetEpochMs -
    total * 1000 +
    Math.min(countdownElapsedSeconds, total) * 1000;
  const clock = zonedClockParts(clockEpoch, timeZone);
  const phase = (((clockEpoch % 1000) + 1000) % 1000) / 1000;
  const sec = clock.second + phase;
  const mins = clock.minute + sec / 60;
  const hours = (clock.hour % 12) + mins / 60;
  const impulse = Math.exp(-9 * phase) * Math.sin(14 * phase);
  const damped =
    1 -
    Math.exp(-9 * phase) *
      (Math.cos(14 * phase) + (9 / 14) * Math.sin(14 * phase));
  const secondAngle =
    (Math.floor(sec) * Math.PI) / 30 + (damped * Math.PI) / 30 - Math.PI / 2;
  ctx.save();
  ctx.strokeStyle = palette.register;
  ctx.lineWidth = Math.max(3, H * 0.003);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = Math.max(5, H * 0.006);
  ctx.lineCap = "round";
  ctx.shadowColor = palette.accent;
  ctx.shadowBlur = H * 0.018;
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    radius + H * 0.012,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * progress,
  );
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = palette.shade;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.91, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 60; i++) {
    const angle = (i * Math.PI) / 30 - Math.PI / 2;
    const major = i % 5 === 0;
    const outer = radius * (major ? 0.84 : 0.88);
    const inner = radius * (major ? 0.73 : 0.82);
    ctx.strokeStyle = major ? palette.paper : palette.secondary;
    ctx.globalAlpha = major ? 0.9 : 0.48;
    ctx.lineWidth = major ? Math.max(3, H * 0.003) : Math.max(1, H * 0.0012);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.paper;
  ctx.font =
    "500 " +
    Math.max(16, radius * 0.13) +
    'px "DejaVu Sans Mono",Consolas,monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 1; i <= 12; i++) {
    const angle = (i * Math.PI) / 6 - Math.PI / 2;
    ctx.fillText(
      String(i),
      cx + Math.cos(angle) * radius * 0.63,
      cy + Math.sin(angle) * radius * 0.63,
    );
  }
  [
    {
      angle:
        (hours * Math.PI) / 6 - Math.PI / 2 + (impulse * 0.025 * Math.PI) / 180,
      length: radius * 0.43,
      width: Math.max(5, H * 0.008),
      color: palette.paper,
    },
    {
      angle:
        (mins * Math.PI) / 30 - Math.PI / 2 + (impulse * 0.12 * Math.PI) / 180,
      length: radius * 0.62,
      width: Math.max(4, H * 0.005),
      color: palette.accent,
    },
    {
      angle: secondAngle,
      length: radius * 0.76,
      width: Math.max(2, H * 0.002),
      color: palette.secondary,
    },
  ].forEach((hand) => {
    ctx.strokeStyle = hand.color;
    ctx.lineWidth = hand.width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(
      cx - Math.cos(hand.angle) * radius * 0.1,
      cy - Math.sin(hand.angle) * radius * 0.1,
    );
    ctx.lineTo(
      cx + Math.cos(hand.angle) * hand.length,
      cy + Math.sin(hand.angle) * hand.length,
    );
    ctx.stroke();
  });
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(6, H * 0.008), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDigits(ctx, W, H, text, preset, palette) {
  if (preset.display === "flap") {
    const chars = Array.from(text);
    const digits = chars.filter((char) => char !== ":").length;
    const separators = chars.length - digits;
    const rawW = Math.min(H * 0.118, W * 0.105);
    const rawH = H * 0.205;
    const rawColon = rawW * 0.46;
    const gap = Math.max(4, rawW * 0.055);
    const scale = Math.min(
      1,
      (W * 0.82) /
        (digits * rawW + separators * rawColon + (chars.length - 1) * gap),
    );
    const cw = rawW * scale,
      ch = rawH * scale,
      colon = rawColon * scale,
      g = gap * scale;
    const totalWidth =
      digits * cw + separators * colon + (chars.length - 1) * g;
    let x = (W - totalWidth) / 2;
    const y = H * 0.39 - ch / 2;
    chars.forEach((character) => {
      if (character === ":") {
        ctx.fillStyle = palette.accent;
        ctx.font =
          "700 " + ch * 0.48 + 'px "DejaVu Sans Mono",Consolas,monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(":", x + colon / 2, y + ch / 2);
        x += colon + g;
        return;
      }
      ctx.fillStyle = "rgba(0,0,0,.55)";
      ctx.fillRect(x + 4, y + 6, cw, ch);
      ctx.fillStyle = palette.shade;
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = palette.register;
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, cw, ch);
      ctx.fillStyle = "rgba(255,255,255,.035)";
      ctx.fillRect(x + 2, y + 2, cw - 4, ch / 2 - 2);
      ctx.fillStyle = palette.paper;
      ctx.font =
        "700 " +
        fitFont(ctx, character, ch * 0.7, cw * 0.82) +
        'px "DejaVu Sans Mono",Consolas,monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(character, x + cw / 2, y + ch / 2);
      ctx.fillStyle = palette.background;
      ctx.fillRect(x + 2, y + ch / 2 - 1, cw - 4, 3);
      ctx.strokeStyle = palette.register;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + ch / 2);
      ctx.lineTo(x + cw - 4, y + ch / 2);
      ctx.stroke();
      x += cw + g;
    });
    return;
  }
  let size = H * 0.205,
    align = "center",
    x = W * 0.5;
  if (preset.layout === "terminal") {
    size = H * 0.17;
    align = "left";
    x = W * 0.11;
  }
  if (preset.layout === "archive") {
    size = H * 0.155;
    align = "left";
    x = W * 0.11;
  }
  ctx.font =
    "700 " +
    fitFont(ctx, text, size, W * 0.78) +
    'px "DejaVu Sans Mono",Consolas,monospace';
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.paper;
  ctx.fillText(
    text,
    x,
    H * (preset.layout === "terminal" ? 0.5 : 0.49),
    W * 0.78,
  );
  ctx.strokeStyle = palette.register;
  ctx.beginPath();
  ctx.moveTo(W * 0.12, H * 0.64);
  ctx.lineTo(W * 0.88, H * 0.64);
  ctx.stroke();
  ctx.fillStyle = palette.accent;
  ctx.fillRect(W * 0.12, H * 0.64, W * 0.22, 2);
}

function crt(ctx, W, H) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.15)";
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  const reflection = ctx.createLinearGradient(W * 0.08, 0, W * 0.82, H);
  reflection.addColorStop(0, "rgba(255,255,255,.035)");
  reflection.addColorStop(0.32, "rgba(255,255,255,.006)");
  reflection.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = reflection;
  ctx.fillRect(0, 0, W, H);
  const vignette = ctx.createRadialGradient(
    W * 0.5,
    H * 0.48,
    Math.min(W, H) * 0.18,
    W * 0.5,
    H * 0.48,
    Math.max(W, H) * 0.76,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,.38)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function drawProgress(ctx, W, H, remaining, total, preset, palette) {
  const progress = clamp((total - remaining) / Math.max(1, total));
  const x = W * 0.11,
    width = W * 0.78;
  const y =
    H *
    (preset.display === "analog"
      ? 0.92
      : preset.layout === "jihanki"
        ? 0.89
        : 0.68);
  const height = Math.max(4, H * 0.004);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = palette.secondary;
  ctx.globalAlpha = 0.34;
  ctx.fillRect(x, y, width, height);
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.accent;
  ctx.shadowColor = palette.accent;
  ctx.shadowBlur = H * 0.018;
  const fillWidth = Math.max(1, width * progress);
  ctx.fillRect(x, y, fillWidth, height);
  ctx.beginPath();
  ctx.arc(
    x + fillWidth,
    y + height / 2,
    Math.max(4, height * 1.7),
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = palette.paper;
  ctx.globalAlpha = 0.78;
  ctx.font =
    "400 " +
    Math.max(10, H * 0.009) +
    'px "DejaVu Sans Mono",Consolas,monospace';
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  ctx.fillText(
    String(Math.round(progress * 100)).padStart(3, "0") + "%",
    x + width,
    y - H * 0.012,
  );
  ctx.restore();
}

function analogFinish(ctx, W, H, preset, palette, timeSeconds, grainTexture) {
  ctx.save();
  const cx = W * 0.5,
    cy = H * (preset.layout === "jihanki" ? 0.52 : 0.485);
  const radius = Math.min(
    H * (preset.layout === "jihanki" ? 0.17 : 0.205),
    W * 0.22,
  );
  const halo = ctx.createRadialGradient(
    cx,
    cy,
    radius * 0.65,
    cx,
    cy,
    radius * 2.15,
  );
  halo.addColorStop(0, "rgba(0,0,0,0)");
  halo.addColorStop(0.55, "rgba(255,178,92,.045)");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);
  const vignette = ctx.createRadialGradient(
    W * 0.5,
    H * 0.48,
    Math.min(W, H) * 0.22,
    W * 0.5,
    H * 0.48,
    Math.max(W, H) * 0.72,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(0.68, "rgba(0,0,0,.08)");
  vignette.addColorStop(1, "rgba(0,0,0,.48)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(0,0,0,.105)";
  for (let y = 1; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  if (grainTexture) {
    ctx.globalCompositeOperation = "soft-light";
    ctx.globalAlpha = 0.22;
    ctx.drawImage(grainTexture, 0, 0, W, H);
  }
  if (preset.layout === "jihanki") {
    ctx.globalCompositeOperation = "source-over";
    for (let i = 0; i < 12; i++) {
      const y = H * (0.085 + i * 0.075);
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = "#070907";
      ctx.fillRect(W * 0.012, y - 8, W * 0.012, 16);
      ctx.fillRect(W * 0.976, y - 8, W * 0.012, 16);
      ctx.strokeStyle = "rgba(230,211,170,.24)";
      ctx.lineWidth = 1;
      ctx.strokeRect(W * 0.012, y - 8, W * 0.012, 16);
      ctx.strokeRect(W * 0.976, y - 8, W * 0.012, 16);
    }
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1;
    for (let i = 0; i < 13; i++) {
      const x = W * (0.14 + i * 0.06);
      ctx.beginPath();
      ctx.moveTo(x, H * 0.045);
      ctx.lineTo(x, H * (i % 3 === 0 ? 0.065 : 0.055));
      ctx.moveTo(x, H * 0.955);
      ctx.lineTo(x, H * (i % 3 === 0 ? 0.935 : 0.945));
      ctx.stroke();
    }
    const scanY = H * ((timeSeconds * 0.14) % 1);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = palette.paper;
    ctx.fillRect(W * 0.035, scanY, W * 0.93, 1);
    ctx.globalAlpha = 0.08 + 0.035 * (0.5 + 0.5 * Math.sin(timeSeconds * 1.8));
    ctx.fillStyle = "#f0b56c";
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

function drawJihankiFireworks(ctx, W, H, progress, palette) {
  const q = clamp(progress);
  if (q <= 0) return;
  const bursts = [
    [0.13, 0.32, 0.0, 0.78],
    [0.84, 0.29, 0.055, 0.82],
    [0.32, 0.68, 0.12, 0.68],
    [0.7, 0.66, 0.18, 0.88],
    [0.48, 0.22, 0.25, 0.76],
    [0.09, 0.55, 0.31, 0.66],
    [0.91, 0.5, 0.37, 0.78],
    [0.27, 0.39, 0.43, 0.92],
    [0.73, 0.37, 0.49, 0.82],
    [0.5, 0.72, 0.55, 0.74],
    [0.17, 0.22, 0.61, 0.92],
    [0.82, 0.72, 0.66, 0.88],
    [0.4, 0.28, 0.7, 1.02],
    [0.62, 0.57, 0.74, 0.98],
    [0.22, 0.7, 0.79, 0.94],
    [0.79, 0.2, 0.83, 1.04],
    [0.5, 0.36, 0.88, 1.55],
    [0.5, 0.36, 0.91, 1.22],
  ];
  const unit = Math.min(W, H);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  bursts.forEach((burst, index) => {
    const span = index >= 16 ? 0.3 : 0.16;
    const age = (q - burst[2]) / span;
    if (age < 0 || age > 1) return;
    const envelope = Math.pow(Math.sin(Math.PI * age), 0.72);
    const finale = index >= 16;
    const radius =
      unit *
      (0.025 + (finale ? 0.3 : 0.235) * Math.sin(Math.PI * age * 0.72)) *
      burst[3];
    const cx = W * burst[0],
      cy = H * burst[1],
      rotation = index * 0.173;
    ctx.globalAlpha = envelope * (finale ? 0.24 : 0.16);
    ctx.strokeStyle = finale ? palette.paper : palette.accent;
    ctx.lineWidth = Math.max(2, unit * (finale ? 0.016 : 0.012));
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = envelope * 0.48;
    ctx.strokeStyle = palette.paper;
    ctx.lineWidth = Math.max(1, unit * 0.002);
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.12, 0, Math.PI * 2);
    ctx.stroke();
    const rays = finale ? 72 : 44;
    for (let ray = 0; ray < rays; ray++) {
      const angle = (ray * Math.PI * 2) / rays + rotation;
      const variation = 0.78 + ((ray * 17 + index * 11) % 13) / 28;
      const inner = radius * (0.1 + (ray % 4) * 0.018),
        outer = radius * variation;
      const color =
        finale || ray % 7 === 0
          ? palette.paper
          : ray % 3 === 0
            ? palette.secondary
            : palette.accent;
      ctx.globalAlpha = envelope * (finale ? 0.68 : 0.34 + (ray % 5) * 0.075);
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(
        1,
        unit * (finale ? 0.0028 : ray % 7 === 0 ? 0.0032 : 0.0018),
      );
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.quadraticCurveTo(
        cx + Math.cos(angle) * outer * 0.78 - Math.sin(angle) * unit * 0.006,
        cy + Math.sin(angle) * outer * 0.78 + Math.cos(angle) * unit * 0.006,
        cx + Math.cos(angle) * outer,
        cy + Math.sin(angle) * outer,
      );
      ctx.stroke();
      ctx.fillStyle = palette.paper;
      ctx.globalAlpha = envelope * 0.72;
      ctx.beginPath();
      ctx.arc(
        cx + Math.cos(angle) * outer,
        cy + Math.sin(angle) * outer,
        Math.max(1, unit * 0.0025),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    for (let ember = 0; ember < (finale ? 20 : 9); ember++) {
      const angle = (ember * Math.PI * 2) / (finale ? 20 : 9) + rotation + 0.12;
      const fall =
        age * unit * (finale ? 0.14 : 0.1) * (0.6 + (ember % 4) * 0.16);
      const ex = cx + Math.cos(angle) * radius * 0.42 + Math.sin(angle) * fall;
      const ey = cy + Math.sin(angle) * radius * 0.42 + fall;
      ctx.globalAlpha = envelope * 0.58;
      ctx.fillStyle = ember % 3 === 0 ? palette.paper : palette.accent;
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(1, unit * 0.0022), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawJihankiSequence(ctx, W, H, mode, progress, palette) {
  const q = clamp(progress),
    cx = W * 0.5,
    cy = H * 0.52;
  ctx.save();
  if (mode === "intro") {
    const alpha = Math.sin(Math.PI * q);
    if (q < 0.22) {
      ctx.fillStyle = "rgba(0,0,0," + 0.45 * (1 - q / 0.22) + ")";
      ctx.fillRect(0, 0, W, H);
    }
    for (let ring = 0; ring < 3; ring++) {
      const radius =
        Math.min(W, H) *
        (0.12 + 0.18 * (1 - Math.pow(1 - q, 3)) + ring * 0.035);
      ctx.globalAlpha = Math.max(0, alpha * (0.72 - ring * 0.14));
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = Math.max(2, H * 0.003);
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = palette.accent;
    ctx.beginPath();
    const y = H * (0.22 + 0.5 * q);
    ctx.moveTo(W * 0.12, y);
    ctx.lineTo(W * 0.88, y);
    ctx.stroke();
    ctx.fillStyle = palette.paper;
    ctx.font =
      "600 " +
      Math.max(14, H * 0.018) +
      'px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("新年", cx, H * 0.285);
    ctx.fillStyle = palette.accent;
    ctx.font =
      "400 " +
      Math.max(11, H * 0.011) +
      'px "DejaVu Sans Mono",Consolas,monospace';
    ctx.fillText("新年", cx, H * 0.91);
  } else {
    ctx.globalAlpha = Math.sin(Math.PI * q) * 0.55;
    ctx.fillStyle = palette.paper;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font =
      "500 " +
      Math.max(12, H * 0.012) +
      'px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
    ctx.fillText("あけましておめでとうございます", cx, H * 0.9);
  }
  ctx.restore();
}

function drawFinale(ctx, W, H, progress, preset, palette) {
  if (progress <= 0) return;
  const cx = W * 0.5,
    cy = H * (preset.layout === "jihanki" ? 0.52 : 0.485);
  const maxRadius = Math.min(W, H) * 0.31;
  const radius = maxRadius * (0.18 + 0.82 * progress);
  const alpha = Math.round(190 * (1 - progress));
  ctx.save();
  ctx.globalAlpha = alpha / 255;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = Math.max(2, H * 0.004);
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  if (!["jihanki", "archive", "terminal"].includes(preset.layout)) {
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.fillStyle = palette.paper;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font =
      "600 " +
      Math.max(13, H * 0.016) +
      'px "DejaVu Sans Mono",Consolas,monospace';
    ctx.fillText("TARGET REACHED", W * 0.5, H * 0.87);
  }
  ctx.restore();
}

export function renderTestHubCountdownFrame(ctx, dimensions, options = {}) {
  const input = validate(ctx, dimensions, options);
  const {
    width: W,
    height: H,
    presetId,
    paletteId,
    format,
    targetEpochMs,
    timeZone,
    countdownSeconds,
    holdSeconds,
    introSeconds,
    outroSeconds,
    timeSeconds,
    label,
    showTarget,
    grainTexture,
  } = input;
  const preset = TEST_HUB_COUNTDOWN_PRESETS[presetId];
  const palette = TEST_HUB_COUNTDOWN_PALETTES[paletteId];
  const sequence = evaluateTestHubCountdownSequence({
    timeSeconds,
    countdownSeconds,
    holdSeconds,
    introSeconds,
    outroSeconds,
  });
  const remaining = sequence.remainingSeconds;
  const effectContext = {
    backend: "canvas2d",
    width: W,
    height: H,
    phase: timeSeconds,
    progress: sequence.countdownProgress,
    seed: options.seed ?? 0,
    palette: { accent: palette.accent },
    sourceId: "test-hub-countdown",
  };
  const applyStage = (stage) => {
    if (options.effects?.length)
      renderEffectStack({
        surface: ctx,
        effects: options.effects,
        context: effectContext,
        registry: options.effectRegistry ?? effectRegistry,
        stage,
        resources: options.resources ?? {},
      });
  };
  ctx.save();
  applyStage("pre-composition");
  background(ctx, W, H, palette);
  applyStage("underlay");
  drawFrame(ctx, W, H, preset.layout, palette);
  if (preset.layout === "jihanki" && preset.display === "analog") {
    drawJihankiFireworks(
      ctx,
      W,
      H,
      sequence.outroProgress > 0
        ? sequence.outroProgress
        : sequence.finaleProgress,
      palette,
    );
  }
  const title = (label || "COUNTDOWN").trim().toUpperCase();
  if (preset.layout === "terminal") {
    labelText(
      ctx,
      W,
      H,
      "eli_lab / TEMPORAL SIGNAL",
      H * 0.115,
      palette,
      "left",
      Math.max(11, H * 0.012),
    );
    labelText(
      ctx,
      W,
      H,
      title,
      H * 0.22,
      palette,
      "left",
      Math.max(13, H * 0.02),
    );
  } else if (preset.layout === "archive") {
    labelText(
      ctx,
      W,
      H,
      "TEMPORAL ARCHIVE / COUNTDOWN",
      H * 0.135,
      palette,
      "left",
      Math.max(11, H * 0.012),
    );
    labelText(
      ctx,
      W,
      H,
      title,
      H * 0.26,
      palette,
      "left",
      Math.max(13, H * 0.02),
    );
  } else if (preset.layout === "jihanki") {
    labelText(
      ctx,
      W,
      H,
      "新年",
      H * 0.165,
      palette,
      "center",
      Math.max(11, H * 0.012),
    );
    labelText(
      ctx,
      W,
      H,
      title,
      H * 0.31,
      palette,
      "center",
      Math.max(13, H * 0.02),
    );
  } else {
    labelText(
      ctx,
      W,
      H,
      title,
      H * 0.22,
      palette,
      "center",
      Math.max(13, H * 0.02),
    );
  }
  if (preset.display === "analog") {
    drawAnalog(
      ctx,
      W,
      H,
      remaining,
      countdownSeconds,
      preset,
      palette,
      targetEpochMs,
      timeZone,
      sequence.countdownElapsedSeconds,
    );
    const clockEpoch =
      targetEpochMs -
      countdownSeconds * 1000 +
      Math.min(sequence.countdownElapsedSeconds, countdownSeconds) * 1000;
    const clockDateLine =
      preset.layout === "jihanki" && showTarget
        ? formatTestHubCountdownTarget(clockEpoch, timeZone)
        : (() => {
            const clock = zonedClockParts(clockEpoch, timeZone);
            return (
              String(clock.hour).padStart(2, "0") +
              ":" +
              String(clock.minute).padStart(2, "0")
            );
          })();
    ctx.save();
    ctx.fillStyle = palette.paper;
    ctx.globalAlpha = 0.97;
    ctx.font =
      (preset.layout === "jihanki" && showTarget ? "500 " : "600 ") +
      Math.max(
        20,
        H * (preset.layout === "jihanki" && showTarget ? 0.032 : 0.039),
      ) +
      (preset.layout === "jihanki" && showTarget
        ? 'px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif'
        : 'px "DejaVu Sans Mono",Consolas,monospace');
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(clockDateLine, W * 0.5, H * 0.82, W * 0.82);
    ctx.restore();
  } else {
    drawDigits(
      ctx,
      W,
      H,
      formatTestHubCountdownTime(remaining, format),
      preset,
      palette,
    );
    if (showTarget) {
      const targetLabel = formatTestHubCountdownTarget(targetEpochMs, timeZone);
      ctx.save();
      ctx.fillStyle = palette.paper;
      ctx.globalAlpha = 0.96;
      ctx.font =
        "600 " +
        Math.max(26, H * 0.039) +
        'px "Yu Gothic","Meiryo","Noto Sans JP",sans-serif';
      ctx.textAlign = preset.layout === "archive" ? "left" : "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        targetLabel,
        preset.layout === "archive" ? W * 0.11 : W * 0.5,
        H * 0.8,
        W * 0.82,
      );
      ctx.restore();
    }
  }
  if (preset.layout === "terminal") {
    labelText(
      ctx,
      W,
      H,
      "T-MINUS / ZERO HOLD",
      H * 0.89,
      palette,
      "left",
      Math.max(10, H * 0.009),
    );
  }
  if (preset.layout === "archive") {
    labelText(
      ctx,
      W,
      H,
      "FRAME-LOCKED SEQUENCE / 001",
      H * 0.89,
      palette,
      "left",
      Math.max(10, H * 0.009),
    );
  }
  if (preset.screen_profile === "crt") crt(ctx, W, H);
  drawProgress(ctx, W, H, remaining, countdownSeconds, preset, palette);
  if (preset.display === "analog")
    analogFinish(ctx, W, H, preset, palette, timeSeconds, grainTexture);
  if (remaining === 0)
    drawFinale(ctx, W, H, sequence.finaleProgress, preset, palette);
  if (preset.layout === "jihanki" && sequence.introProgress >= 0) {
    drawJihankiSequence(ctx, W, H, "intro", sequence.introProgress, palette);
  }
  applyStage("post-composition");
  applyStage("finish");
  ctx.restore();
  return Object.freeze({
    presetId,
    paletteId,
    layout: preset.layout,
    display: preset.display,
    width: W,
    height: H,
    timeSeconds,
    remainingSeconds: remaining,
    countdownElapsedSeconds: sequence.countdownElapsedSeconds,
    introProgress: sequence.introProgress,
    finaleProgress: sequence.finaleProgress,
    outroProgress: sequence.outroProgress,
    totalDurationSeconds: sequence.totalDurationSeconds,
    targetEpochMs,
    timeZone,
    targetLabel: showTarget
      ? formatTestHubCountdownTarget(targetEpochMs, timeZone)
      : "",
  });
}
