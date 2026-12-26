function positiveDimension(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new RangeError("Decoded raster " + label + " must be positive and finite.");
  return number;
}

export async function measureRasterAsset(asset, { decodeImage } = {}) {
  if (!asset || asset.kind !== "image" || typeof asset.mimeType !== "string" || !asset.mimeType.startsWith("image/"))
    throw new TypeError("Raster measurement requires an image asset.");
  if (asset.mimeType === "image/svg+xml") throw new TypeError("SVG assets must use measureSvgAsset.");
  if (typeof decodeImage !== "function") throw new TypeError("A raster decode adapter is required.");
  const decoded = await decodeImage(asset);
  if (!decoded) throw new Error("Raster decode adapter returned no image.");
  const width = positiveDimension(decoded.naturalWidth ?? decoded.videoWidth ?? decoded.width, "width");
  const height = positiveDimension(decoded.naturalHeight ?? decoded.videoHeight ?? decoded.height, "height");
  return Object.freeze({
    sourceBounds: Object.freeze({ x: 0, y: 0, width, height }),
    viewport: Object.freeze({ width, height }),
    aspectRatio: width / height,
    source: "decoded-raster",
    complete: true,
    visualBounds: null,
    note: "Intrinsic pixel dimensions; alpha-trimmed visible bounds require a separate pixel-analysis adapter.",
  });
}
