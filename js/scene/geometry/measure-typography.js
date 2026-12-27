function segmentGraphemes(text, locale) {
  if (typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });
    return [...segmenter.segment(text)].map((part) => part.segment);
  }
  return Array.from(text);
}
function union(rects) {
  if (!rects.length) return null;
  const left = Math.min(...rects.map((r) => r.x)),
    top = Math.min(...rects.map((r) => r.y));
  const right = Math.max(...rects.map((r) => r.x + r.width)),
    bottom = Math.max(...rects.map((r) => r.y + r.height));
  return Object.freeze({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  });
}
export function measureTypography(element, { textMetrics, locale } = {}) {
  if (!element || element.type !== "text")
    throw new TypeError("Typography measurement requires a text element.");
  const text = String(element.text ?? ""),
    fontSize = Number(element.fontSize ?? 16);
  if (!Number.isFinite(fontSize) || fontSize <= 0)
    throw new RangeError("Font size must be positive and finite.");
  const lineHeight = Number(element.lineHeight ?? fontSize * 1.2);
  if (!Number.isFinite(lineHeight) || lineHeight <= 0)
    throw new RangeError("Line height must be positive and finite.");
  const letterSpacing = Number(element.letterSpacing ?? 0);
  if (!Number.isFinite(letterSpacing))
    throw new TypeError("Letter spacing must be finite.");
  const lines = text.split(/\r\n|\r|\n/);
  const measured = lines.map((line, index) => {
    const graphemeCount = segmentGraphemes(line, locale).length;
    const metrics =
      typeof textMetrics === "function"
        ? textMetrics({
            text: line,
            fontFamily: String(element.fontFamily ?? "sans-serif"),
            fontSize,
            fontWeight: String(element.fontWeight ?? "400"),
            fontStyle: String(element.fontStyle ?? "normal"),
            letterSpacing,
            direction: element.direction ?? "ltr",
            locale,
          })
        : null;
    const hasExactMetrics =
      Number.isFinite(metrics?.width) &&
      Number.isFinite(
        metrics?.actualBoundingBoxAscent ?? metrics?.ascent,
      ) &&
      Number.isFinite(
        metrics?.actualBoundingBoxDescent ?? metrics?.descent,
      );
    const width = Number(
      metrics?.width ??
        graphemeCount * fontSize * 0.62 +
          Math.max(0, graphemeCount - 1) * letterSpacing,
    );
    const ascent = Number(
      metrics?.actualBoundingBoxAscent ?? metrics?.ascent ?? fontSize * 0.8,
    );
    const descent = Number(
      metrics?.actualBoundingBoxDescent ?? metrics?.descent ?? fontSize * 0.2,
    );
    const left = Number(metrics?.actualBoundingBoxLeft ?? 0),
      right = Number(metrics?.actualBoundingBoxRight ?? width);
    if (![width, ascent, descent, left, right].every(Number.isFinite))
      throw new TypeError("Font metrics must contain finite measurements.");
    const anchor = element.textAnchor ?? element["text-anchor"] ?? "start";
    const offset =
      anchor === "middle" ? -width / 2 : anchor === "end" ? -width : 0;
    const baseline = Number(element.y ?? 0) + index * lineHeight;
    const baselineOffset =
      element.dominantBaseline === "middle"
        ? fontSize * 0.35
        : element.dominantBaseline === "hanging"
          ? -fontSize * 0.65
          : 0;
    return Object.freeze({
      line: index,
      text: line,
      graphemeCount,
      approximate: !hasExactMetrics,
      bounds: Object.freeze({
        x: Number(element.x ?? 0) + offset - left,
        y: baseline + baselineOffset - ascent,
        width: Math.max(width, left + right),
        height: ascent + descent,
      }),
    });
  });
  return Object.freeze({
    bounds: union(measured.map((line) => line.bounds)),
    lines: Object.freeze(measured),
    lineCount: lines.length,
    graphemeCount: measured.reduce((sum, line) => sum + line.graphemeCount, 0),
    approximate: measured.some((line) => line.approximate),
    source: "typography-metrics",
  });
}
