import { createId } from "../../shared/id/create-id.js";
export function createAsset({
  name,
  mimeType,
  data,
  size = 0,
  sourceName = name,
}) {
  if (typeof name !== "string" || !name.trim())
    throw new TypeError("Asset name is required.");
  if (typeof mimeType !== "string" || !mimeType.trim())
    throw new TypeError("Asset MIME type is required.");
  if (typeof data !== "string" || !data.startsWith("data:"))
    throw new TypeError("Asset data must be a data URL.");
  const kind =
    mimeType === "image/svg+xml"
      ? "vector"
      : mimeType.startsWith("image/")
        ? "image"
        : mimeType.startsWith("audio/")
          ? "audio"
          : mimeType.startsWith("video/")
            ? "video"
            : "binary";
  return {
    id: createId("asset"),
    name: name.trim(),
    sourceName,
    mimeType,
    kind,
    size,
    data,
    createdAt: new Date().toISOString(),
  };
}
