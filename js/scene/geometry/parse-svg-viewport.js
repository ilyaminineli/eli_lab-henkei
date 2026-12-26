const UNIT_TO_PX = Object.freeze({
  "": 1,
  px: 1,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  pt: 96 / 72,
  pc: 16,
});

function parseLength(value) {
  if (typeof value !== "string" || /%$/.test(value.trim())) return null;
  const match =
    /^\s*([+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-z]*)\s*$/i.exec(value);
  if (!match) return null;
  const number = Number(match[1]),
    unit = match[2].toLowerCase();
  if (
    !Number.isFinite(number) ||
    number <= 0 ||
    !Object.hasOwn(UNIT_TO_PX, unit)
  )
    return null;
  return number * UNIT_TO_PX[unit];
}

function attributesFromRoot(source) {
  const root = /<svg\b([^>]*)>/i.exec(source);
  if (!root) throw new TypeError("SVG root element was not found.");
  const attributes = {};
  const pattern = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match;
  while ((match = pattern.exec(root[1])))
    attributes[match[1].toLowerCase()] = match[2] ?? match[3];
  return attributes;
}

export function parseSvgViewport(source) {
  if (typeof source !== "string" || !source.trim())
    throw new TypeError("SVG source is required.");
  const attributes = attributesFromRoot(source);
  const viewBoxRaw = attributes.viewbox;
  let viewBox = null;
  if (viewBoxRaw != null) {
    const values = viewBoxRaw
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (
      values.length !== 4 ||
      !values.every(Number.isFinite) ||
      values[2] <= 0 ||
      values[3] <= 0
    )
      throw new TypeError(
        "SVG viewBox must contain four finite values with positive dimensions.",
      );
    viewBox = Object.freeze({
      x: values[0],
      y: values[1],
      width: values[2],
      height: values[3],
    });
  }
  const widthPx = parseLength(attributes.width);
  const heightPx = parseLength(attributes.height);
  if (!viewBox && (!widthPx || !heightPx))
    throw new TypeError(
      "SVG requires resolvable width and height or a valid viewBox.",
    );
  const width = widthPx ?? viewBox.width;
  const height = heightPx ?? viewBox.height;
  return Object.freeze({
    viewport: Object.freeze({ width, height }),
    sourceBounds: viewBox ?? Object.freeze({ x: 0, y: 0, width, height }),
    viewBox,
    widthUnit: attributes.width?.match(/[a-z]+$/i)?.[0]?.toLowerCase() ?? "px",
    heightUnit:
      attributes.height?.match(/[a-z]+$/i)?.[0]?.toLowerCase() ?? "px",
    dimensionsFromViewBox: widthPx == null || heightPx == null,
    aspectRatio: width / height,
  });
}
