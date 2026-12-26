function validDimension(value, label) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number <= 0)
    throw new RangeError(label + " must be a positive integer.");
  return number;
}

export function measureRasterAlphaBounds(
  imageData,
  { alphaThreshold = 0 } = {},
) {
  if (!imageData || typeof imageData !== "object")
    throw new TypeError("Raster pixel data is required.");
  const width = validDimension(imageData.width, "Image width");
  const height = validDimension(imageData.height, "Image height");
  if (
    !Number.isInteger(alphaThreshold) ||
    alphaThreshold < 0 ||
    alphaThreshold > 255
  )
    throw new RangeError("Alpha threshold must be an integer from 0 to 255.");
  const pixels = imageData.data;
  if (!pixels || pixels.length !== width * height * 4)
    throw new TypeError(
      "RGBA pixel data length does not match its dimensions.",
    );
  let left = width,
    top = height,
    right = -1,
    bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] <= alphaThreshold) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < left || bottom < top) {
    return Object.freeze({
      bounds: null,
      empty: true,
      width,
      height,
      alphaThreshold,
      source: "raster-alpha-scan",
    });
  }
  return Object.freeze({
    bounds: Object.freeze({
      x: left,
      y: top,
      width: right - left + 1,
      height: bottom - top + 1,
    }),
    empty: false,
    width,
    height,
    alphaThreshold,
    source: "raster-alpha-scan",
  });
}
