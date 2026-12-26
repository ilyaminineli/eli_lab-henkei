export function decodeSvgDataUrl(value) {
  if (typeof value !== "string")
    throw new TypeError("SVG source must be a string.");
  if (!value.startsWith("data:")) return value;
  const match = /^data:image\/svg\+xml(?:;[^,]*)?,([\s\S]*)$/i.exec(value);
  if (!match) throw new TypeError("Asset is not an SVG data URL.");
  const header = value.slice(0, value.indexOf(","));
  const payload = match[1];
  if (/;base64(?:;|$)/i.test(header)) {
    if (typeof atob !== "function")
      throw new Error("Base64 decoding is unavailable.");
    const binary = atob(payload.replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    );
    return new TextDecoder().decode(bytes);
  }
  try {
    return decodeURIComponent(payload);
  } catch {
    throw new TypeError("SVG data URL contains invalid percent encoding.");
  }
}
