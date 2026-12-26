function parseChannel(value) {
  const token = value.trim();
  const number = Number.parseFloat(token);
  if (!Number.isFinite(number)) return null;
  return token.endsWith("%")
    ? Math.max(0, Math.min(255, number * 2.55))
    : Math.max(0, Math.min(255, number));
}
function parseAlpha(value) {
  if (value == null) return 1;
  const token = value.trim();
  const number = Number.parseFloat(token);
  if (!Number.isFinite(number)) return null;
  return Math.max(0, Math.min(1, token.endsWith("%") ? number / 100 : number));
}
function hslToRgb(h, s, l) {
  const hue = (((h % 360) + 360) % 360) / 360;
  const saturation = Math.max(0, Math.min(1, s));
  const lightness = Math.max(0, Math.min(1, l));
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const segment = hue * 6;
  const x = chroma * (1 - Math.abs((segment % 2) - 1));
  const values =
    segment < 1
      ? [chroma, x, 0]
      : segment < 2
        ? [x, chroma, 0]
        : segment < 3
          ? [0, chroma, x]
          : segment < 4
            ? [0, x, chroma]
            : segment < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const m = lightness - chroma / 2;
  return values.map((value) => Math.round((value + m) * 255));
}
function parseFunctional(color) {
  const match = color.match(/^(rgba?|hsla?)\((.*)\)$/i);
  if (!match) return null;
  const isHsl = match[1].toLowerCase().startsWith("hsl");
  const parts = match[2]
    .trim()
    .replace(/,/g, " ")
    .replace(/\s*\/\s*/, " / ")
    .split(/\s+/);
  const slash = parts.indexOf("/");
  const channels = slash < 0 ? parts.slice(0, 3) : parts.slice(0, slash);
  const alphaToken = slash < 0 ? parts[3] : parts[slash + 1];
  if (channels.length !== 3) return null;
  if (isHsl) {
    const hue = Number.parseFloat(channels[0]);
    const saturation = Number.parseFloat(channels[1]) / 100;
    const lightness = Number.parseFloat(channels[2]) / 100;
    if (![hue, saturation, lightness].every(Number.isFinite)) return null;
    return {
      rgb: hslToRgb(hue, saturation, lightness),
      alpha: parseAlpha(alphaToken),
    };
  }
  const rgb = channels.map(parseChannel);
  if (rgb.some((value) => value == null)) return null;
  return { rgb: rgb.map(Math.round), alpha: parseAlpha(alphaToken) };
}
const named = Object.freeze({
  black: [0, 0, 0],
  white: [255, 255, 255],
  red: [255, 0, 0],
  green: [0, 128, 0],
  blue: [0, 0, 255],
  yellow: [255, 255, 0],
  purple: [128, 0, 128],
  orange: [255, 165, 0],
  gray: [128, 128, 128],
  grey: [128, 128, 128],
  transparent: [0, 0, 0],
});
function parseColor(value) {
  const color = String(value ?? "").trim();
  const hex = color.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hex) {
    let digits = hex[1];
    if (digits.length <= 4)
      digits = [...digits].map((part) => part + part).join("");
    const rgb = [0, 2, 4].map((index) =>
      Number.parseInt(digits.slice(index, index + 2), 16),
    );
    const alpha =
      digits.length === 8 ? Number.parseInt(digits.slice(6, 8), 16) / 255 : 1;
    return { rgb, alpha };
  }
  const functional = parseFunctional(color);
  if (functional) return functional;
  const rgb = named[color.toLowerCase()];
  if (rgb) return { rgb, alpha: color.toLowerCase() === "transparent" ? 0 : 1 };
  return null;
}
/** Apply a two-digit hexadecimal alpha multiplier to any supported CSS color. */
export function withAlpha(color, alphaHex) {
  if (!/^[0-9a-f]{2}$/i.test(String(alphaHex)))
    throw new TypeError("Alpha must be a two-digit hexadecimal value.");
  const factor = Number.parseInt(alphaHex, 16) / 255;
  const raw = String(color ?? "").trim();
  const simpleHex = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (simpleHex) {
    const rgb =
      simpleHex[1].length === 3
        ? [...simpleHex[1]].map((part) => part + part).join("")
        : simpleHex[1];
    return "#" + rgb + String(alphaHex);
  }
  const parsed = parseColor(color);
  if (!parsed)
    return (
      "color-mix(in srgb, " +
      String(color).trim() +
      " " +
      factor * 100 +
      "%, transparent)"
    );
  const alpha =
    Math.round(Math.max(0, Math.min(1, parsed.alpha * factor)) * 100000) /
    100000;
  return "rgba(" + parsed.rgb.join(", ") + ", " + alpha + ")";
}
