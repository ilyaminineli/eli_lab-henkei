const NAMED_COLORS = Object.freeze({
  black: [0, 0, 0, 1],
  white: [255, 255, 255, 1],
  red: [255, 0, 0, 1],
  green: [0, 128, 0, 1],
  blue: [0, 0, 255, 1],
  yellow: [255, 255, 0, 1],
  purple: [128, 0, 128, 1],
  orange: [255, 165, 0, 1],
  gray: [128, 128, 128, 1],
  grey: [128, 128, 128, 1],
  transparent: [0, 0, 0, 0],
  currentcolor: [0, 0, 0, 1],
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function parseAlpha(value) {
  if (value == null || value === "") return 1;
  const parsed = String(value).trim();
  const number = parsed.endsWith("%")
    ? Number(parsed.slice(0, -1)) / 100
    : Number(parsed);
  return Number.isFinite(number) ? clamp(number, 0, 1) : null;
}

function parseRgbChannel(value) {
  const parsed = String(value).trim();
  const number = parsed.endsWith("%")
    ? Number(parsed.slice(0, -1)) * 2.55
    : Number(parsed);
  return Number.isFinite(number) ? clamp(number, 0, 255) : null;
}

function hueDegrees(value) {
  const parsed = String(value).trim().toLowerCase();
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad|turn)?$/.exec(parsed);
  if (!match) return null;
  const amount = Number(match[1]);
  const degrees = match[2] === "rad"
    ? amount * 180 / Math.PI
    : match[2] === "turn"
      ? amount * 360
      : amount;
  return ((degrees % 360) + 360) % 360;
}

function hslToRgb(hue, saturation, lightness) {
  const h = hue / 360;
  const s = saturation;
  const l = lightness;
  if (s === 0) {
    const value = l * 255;
    return [value, value, value];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t) => {
    let v = t;
    if (v < 0) v += 1;
    if (v > 1) v -= 1;
    if (v < 1 / 6) return p + (q - p) * 6 * v;
    if (v < 1 / 2) return q;
    if (v < 2 / 3) return p + (q - p) * (2 / 3 - v) * 6;
    return p;
  };
  return [channel(h + 1 / 3), channel(h), channel(h - 1 / 3)].map((v) => v * 255);
}

function components(body) {
  return body.trim().replace(/,/g, " ").replace(/\s*\/\s*/g, " / ")
    .split(/\s+/).filter(Boolean);
}

function parseFunctionalColor(value) {
  const match = /^(rgb|rgba|hsl|hsla)\((.*)\)$/i.exec(value);
  if (!match) return null;
  const kind = match[1].toLowerCase();
  const values = components(match[2]);
  const slash = values.indexOf("/");
  let alphaValue = null;
  if (slash >= 0) {
    alphaValue = values[slash + 1];
    values.splice(slash);
  } else if (values.length === 4) {
    alphaValue = values.pop();
  }
  if (values.length !== 3) return null;

  if (kind.startsWith("rgb")) {
    const rgb = values.map(parseRgbChannel);
    const alpha = parseAlpha(alphaValue);
    return rgb.every(Number.isFinite) && alpha != null ? [...rgb, alpha] : null;
  }

  const hue = hueDegrees(values[0]);
  const saturation = values[1].endsWith("%") ? Number(values[1].slice(0, -1)) / 100 : NaN;
  const lightness = values[2].endsWith("%") ? Number(values[2].slice(0, -1)) / 100 : NaN;
  const alpha = parseAlpha(alphaValue);
  if (![hue, saturation, lightness, alpha].every(Number.isFinite)) return null;
  const rgb = hslToRgb(hue, clamp(saturation, 0, 1), clamp(lightness, 0, 1));
  return [...rgb, alpha];
}

function parseCssColor(value) {
  const color = String(value ?? "").trim().toLowerCase();
  if (Object.hasOwn(NAMED_COLORS, color)) return NAMED_COLORS[color];
  const hex = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.exec(original);
  if (hex) {
    let digits = hex[1];
    if (digits.length <= 4) digits = [...digits].map((part) => part + part).join("");
    const channels = [
      Number.parseInt(digits.slice(0, 2), 16),
      Number.parseInt(digits.slice(2, 4), 16),
      Number.parseInt(digits.slice(4, 6), 16),
    ];
    const alpha = digits.length === 8 ? Number.parseInt(digits.slice(6, 8), 16) / 255 : 1;
    return [...channels, alpha];
  }
  return parseFunctionalColor(color);
}

/**
 * Apply an additional 8-bit alpha multiplier to a CSS color.
 *
 * Test Hub's original scene architecture uses appended hex alpha bytes. Source
 * editors also accept rgba()/hsla() values, so concatenation is not sufficient:
 * it creates invalid colors such as "rgba(... )28". Normalize supported CSS
 * colors to rgba() while preserving their authored alpha.
 */
export function colorWithAlpha(color, alphaHex) {
  const alphaText = String(alphaHex ?? "");
  if (!/^[\da-f]{2}$/i.test(alphaText))
    throw new TypeError("Alpha multiplier must be a two-digit hexadecimal byte.");
  const original = String(color ?? "").trim();
  const hex = /^#([\\da-f]{3,4}|[\\da-f]{6}|[\\da-f]{8})$/i.exec(original);
  if (hex) {
    let digits = hex[1];
    if (digits.length <= 4) digits = [...digits].map((part) => part + part).join("");
    const rgb = digits.slice(0, 6).toLowerCase();
    if (digits.length === 6) return "#" + rgb + alphaText.toLowerCase();
    const baseAlpha = Number.parseInt(digits.slice(6, 8), 16) / 255;
    const multiplier = Number.parseInt(alphaText, 16) / 255;
    const combined = Math.round(baseAlpha * multiplier * 255)
      .toString(16).padStart(2, "0");
    return "#" + rgb + combined;
  }

  const parsed = parseCssColor(original);
  if (!parsed) {
    // Preserve legacy treatment for a future CSS color syntax we do not yet parse.
    return original + alphaText;
  }
  const [red, green, blue, baseAlpha] = parsed;
  const alpha = clamp(baseAlpha * (Number.parseInt(alphaText, 16) / 255), 0, 1);
  const rounded = (number) => Math.round(number * 1000) / 1000;
  return "rgba(" + Math.round(red) + ", " + Math.round(green) + ", " +
    Math.round(blue) + ", " + rounded(alpha) + ")";
}
