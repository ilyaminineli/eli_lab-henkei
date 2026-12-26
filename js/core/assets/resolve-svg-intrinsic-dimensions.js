const LENGTH_TO_PX = Object.freeze({
  px: 1,
  in: 96,
  cm: 96 / 2.54,
  mm: 96 / 25.4,
  pt: 96 / 72,
  pc: 16,
  q: 96 / 101.6,
});

function readAttribute(source, name) {
  const match = [
    ...source.matchAll(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
  ].find((item) => item[1].toLowerCase() === name.toLowerCase());
  return (match?.[2] ?? match?.[3])?.trim() ?? null;
}

function parseLength(value) {
  if (value == null) return null;
  const match = String(value)
    .trim()
    .match(/^([+]?(?:\d+\.?\d*|\.\d+))(px|in|cm|mm|pt|pc|q)?$/i);
  if (!match) return null;
  const amount = Number(match[1]);
  const unit = (match[2] ?? "px").toLowerCase();
  const result = amount * LENGTH_TO_PX[unit];
  return Number.isFinite(result) && result > 0 ? result : null;
}

export function resolveSvgIntrinsicDimensions(source) {
  const root = String(source).match(/<svg\b([^>]*)>/i);
  if (!root) throw new Error("The sanitized SVG has no root svg element.");
  const attributes = root[1];
  const viewBoxValue = readAttribute(attributes, "viewBox");
  let viewBox = null;
  if (viewBoxValue) {
    const values = viewBoxValue
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (
      values.length === 4 &&
      values.every(Number.isFinite) &&
      values[2] > 0 &&
      values[3] > 0
    )
      viewBox = values;
  }
  const declaredWidth = parseLength(readAttribute(attributes, "width"));
  const declaredHeight = parseLength(readAttribute(attributes, "height"));
  const ratio = viewBox ? viewBox[2] / viewBox[3] : null;
  let width = declaredWidth;
  let height = declaredHeight;
  if (width == null && height == null) {
    width = viewBox?.[2] ?? 300;
    height = viewBox?.[3] ?? 150;
  } else if (width == null) {
    width = ratio ? height * ratio : height * 2;
  } else if (height == null) {
    height = ratio ? width / ratio : width / 2;
  }
  if (![width, height].every((value) => Number.isFinite(value) && value > 0))
    throw new Error("The sanitized SVG has invalid intrinsic dimensions.");
  return { width, height, ...(viewBox ? { viewBox } : {}) };
}
