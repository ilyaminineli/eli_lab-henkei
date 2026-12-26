const supportedElements = new Set([
  "rect",
  "line",
  "circle",
  "ellipse",
  "polygon",
  "path",
  "text",
]);
export function validatePreset(preset) {
  if (
    !preset ||
    typeof preset.id !== "string" ||
    typeof preset.name !== "string"
  )
    throw new TypeError("Preset requires an id and name.");
  if (!Array.isArray(preset.elements) || preset.elements.length === 0)
    throw new TypeError("Preset requires at least one vector element.");
  for (const element of preset.elements) {
    if (!supportedElements.has(element.type))
      throw new TypeError("Unsupported preset element: " + element.type);
    if (element.type === "polygon" && !Array.isArray(element.points))
      throw new TypeError("Polygon elements require points.");
    if (element.type === "path" && typeof element.d !== "string")
      throw new TypeError("Path elements require path data.");
  }
  return true;
}
