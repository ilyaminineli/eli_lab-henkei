export async function decodeRasterDimensions(
  file,
  dataUrl,
  {
    createImageBitmapFn = globalThis.createImageBitmap,
    ImageConstructor = globalThis.Image,
  } = {},
) {
  if (typeof createImageBitmapFn === "function") {
    try {
      const bitmap = await createImageBitmapFn(file);
      const dimensions = { width: bitmap.width, height: bitmap.height };
      bitmap.close?.();
      if (isValidDimensions(dimensions)) return dimensions;
    } catch {
      // Fall through to the HTMLImageElement decoder for browsers without bitmap support.
    }
  }
  if (typeof ImageConstructor !== "function")
    throw new Error(
      "This browser cannot decode the selected image dimensions.",
    );
  const image = new ImageConstructor();
  image.src = dataUrl;
  if (typeof image.decode === "function") {
    try {
      await image.decode();
    } catch {
      throw new Error("The selected image could not be decoded.");
    }
  } else {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () =>
        reject(new Error("The selected image could not be decoded."));
    });
  }
  const dimensions = { width: image.naturalWidth, height: image.naturalHeight };
  if (!isValidDimensions(dimensions))
    throw new Error("The selected image has invalid intrinsic dimensions.");
  return dimensions;
}

function isValidDimensions(value) {
  return (
    Number.isFinite(value?.width) &&
    value.width > 0 &&
    Number.isFinite(value?.height) &&
    value.height > 0
  );
}
