const BLOCKED = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "audio",
  "video",
  "canvas",
]);
export function sanitizeSvg(source) {
  const parsed = new DOMParser().parseFromString(
    String(source),
    "image/svg+xml",
  );
  if (
    parsed.querySelector("parsererror") ||
    parsed.documentElement.localName !== "svg"
  )
    throw new Error("The selected SVG is invalid.");
  for (const node of [...parsed.querySelectorAll("*")]) {
    if (BLOCKED.has(node.localName.toLowerCase())) {
      node.remove();
      continue;
    }
    for (const attribute of [...node.attributes]) {
      const name = attribute.name.toLowerCase(),
        value = attribute.value.trim(),
        lower = value.toLowerCase();
      if (name.startsWith("on") || lower.includes("javascript:")) {
        node.removeAttribute(attribute.name);
        continue;
      }
      if (
        (name === "href" || name === "xlink:href") &&
        value &&
        !value.startsWith("#")
      )
        node.removeAttribute(attribute.name);
      if (lower.includes("url(") && !/^url\(\s*['"]?#/i.test(value))
        node.removeAttribute(attribute.name);
      if (name === "style" && /@import|expression\s*\(/i.test(value))
        node.removeAttribute(attribute.name);
    }
  }
  for (const style of [...parsed.querySelectorAll("style")])
    if (/@import|url\(\s*['"]?(?!#)/i.test(style.textContent ?? ""))
      style.remove();
  return new XMLSerializer().serializeToString(parsed.documentElement);
}
