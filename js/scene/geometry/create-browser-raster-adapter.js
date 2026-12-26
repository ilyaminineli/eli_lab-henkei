export async function decodeRasterPixelsInBrowser(asset) {
  if (typeof createImageBitmap !== "function" || typeof fetch !== "function")
    throw new Error(
      "This browser does not provide createImageBitmap and fetch.",
    );
  const response = await fetch(asset.data);
  if (!response.ok) throw new Error("Could not read raster asset data.");
  const blob = await response.blob();
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas =
      typeof OffscreenCanvas === "function"
        ? new OffscreenCanvas(bitmap.width, bitmap.height)
        : Object.assign(document.createElement("canvas"), {
            width: bitmap.width,
            height: bitmap.height,
          });
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("A 2D canvas context is unavailable.");
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, bitmap.width, bitmap.height);
  } finally {
    bitmap.close?.();
  }
}
