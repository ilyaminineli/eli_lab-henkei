import { resolveExternalAssetSource } from "./resolve-external-asset-source.js";

const IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/tiff",
]);

function record(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function rational(value, label) {
  if (
    !record(value) ||
    !Number.isSafeInteger(value.numerator) ||
    !Number.isSafeInteger(value.denominator) ||
    value.numerator <= 0 ||
    value.denominator <= 0
  )
    throw new TypeError(label + " must be a positive rational value.");
  return { numerator: value.numerator, denominator: value.denominator };
}

function validateFrameLocator(locator) {
  if (!record(locator) || typeof locator.type !== "string")
    throw new TypeError("Image sequence frame requires a typed locator.");
  if (
    !["uri", "relative-path", "absolute-path", "browser-file"].includes(
      locator.type,
    )
  )
    throw new TypeError(
      "Unsupported image sequence frame locator: " + locator.type,
    );
  if (locator.type === "uri") {
    let url;
    try {
      url = new URL(locator.uri);
    } catch {
      throw new TypeError("Image sequence URI is invalid.");
    }
    if (!["http:", "https:"].includes(url.protocol))
      throw new TypeError("Image sequence URI must use HTTP or HTTPS.");
  }
  if (
    ["relative-path", "absolute-path"].includes(locator.type) &&
    (typeof locator.path !== "string" || !locator.path.trim())
  )
    throw new TypeError("Image sequence path locator requires a path.");
  if (
    locator.type === "relative-path" &&
    locator.path.split(/[\\/]+/).includes("..")
  )
    throw new TypeError(
      "Image sequence relative paths cannot escape the project root.",
    );
  if (
    locator.type === "browser-file" &&
    (typeof locator.name !== "string" || !locator.name.trim())
  )
    throw new TypeError("Browser-file frame locator requires a file name.");
  return { ...locator };
}

function deriveGaps(frames) {
  const gaps = [];
  for (let i = 1; i < frames.length; i += 1) {
    const previous = frames[i - 1].frameNumber;
    const next = frames[i].frameNumber;
    if (next - previous > 1)
      gaps.push({
        startFrameNumber: previous + 1,
        endFrameNumberExclusive: next,
        count: next - previous - 1,
      });
  }
  return gaps;
}

export function validateImageSequenceManifest(manifest) {
  if (
    !record(manifest) ||
    manifest.type !== "image-sequence" ||
    manifest.version !== 1
  )
    throw new TypeError(
      "Image sequence manifest requires type image-sequence and version 1.",
    );
  rational(manifest.frameRate, "Image sequence frame rate");
  if (!Array.isArray(manifest.frames) || manifest.frames.length === 0)
    throw new TypeError("Image sequence manifest requires at least one frame.");
  let previous = -1;
  for (let index = 0; index < manifest.frames.length; index += 1) {
    const frame = manifest.frames[index];
    if (
      !record(frame) ||
      !Number.isSafeInteger(frame.frameNumber) ||
      frame.frameNumber < 0 ||
      frame.frameNumber <= previous
    )
      throw new TypeError(
        "Image sequence frame numbers must be unique, non-negative and strictly increasing.",
      );
    if (frame.index !== index)
      throw new TypeError(
        "Image sequence frame indices must be contiguous and ordered.",
      );
    if (typeof frame.name !== "string" || !frame.name.trim())
      throw new TypeError("Image sequence frame name is required.");
    if (!IMAGE_TYPES.has(frame.mimeType))
      throw new TypeError(
        "Unsupported image sequence frame MIME type: " + frame.mimeType,
      );
    validateFrameLocator(frame.locator);
    if (
      frame.size != null &&
      (!Number.isSafeInteger(frame.size) || frame.size < 0)
    )
      throw new RangeError(
        "Image sequence frame size must be a non-negative safe integer.",
      );
    if (
      frame.checksum != null &&
      (typeof frame.checksum !== "string" ||
        !/^[a-f0-9]{64}$/i.test(frame.checksum))
    )
      throw new TypeError(
        "Image sequence frame checksum must be a SHA-256 hex digest.",
      );
    previous = frame.frameNumber;
  }
  if (manifest.missingFramePolicy !== "preserve-gaps")
    throw new TypeError(
      "Image sequence missingFramePolicy must be preserve-gaps.",
    );
  const expectedGaps = deriveGaps(manifest.frames);
  if (JSON.stringify(manifest.gaps) !== JSON.stringify(expectedGaps))
    throw new TypeError(
      "Image sequence gap index does not match its frame numbers.",
    );
  return true;
}

/**
 * Build a portable JSON manifest from numbered source files. The manifest
 * records only locators and metadata; selected File objects remain runtime-only.
 */
export function createImageSequenceManifest({
  frames,
  frameRate = { numerator: 24, denominator: 1 },
  missingFramePolicy = "preserve-gaps",
} = {}) {
  if (!Array.isArray(frames) || frames.length === 0)
    throw new TypeError("Image sequence requires at least one source frame.");
  if (missingFramePolicy !== "preserve-gaps")
    throw new TypeError("Only preserve-gaps is currently supported.");
  const sorted = frames
    .map((frame) => {
      if (
        !record(frame) ||
        !Number.isSafeInteger(frame.frameNumber) ||
        frame.frameNumber < 0
      )
        throw new TypeError(
          "Every image sequence frame requires a non-negative frameNumber.",
        );
      if (typeof frame.name !== "string" || !frame.name.trim())
        throw new TypeError("Every image sequence frame requires a name.");
      if (!IMAGE_TYPES.has(frame.mimeType))
        throw new TypeError(
          "Unsupported image sequence frame MIME type: " + frame.mimeType,
        );
      if (
        frame.size != null &&
        (!Number.isSafeInteger(frame.size) || frame.size < 0)
      )
        throw new RangeError(
          "Image sequence frame size must be a non-negative safe integer.",
        );
      return {
        frameNumber: frame.frameNumber,
        name: frame.name,
        mimeType: frame.mimeType,
        locator: validateFrameLocator(frame.locator),
        ...(frame.size != null ? { size: frame.size } : {}),
        ...(frame.checksum ? { checksum: frame.checksum.toLowerCase() } : {}),
      };
    })
    .sort((a, b) => a.frameNumber - b.frameNumber);
  for (let i = 1; i < sorted.length; i += 1)
    if (sorted[i - 1].frameNumber === sorted[i].frameNumber)
      throw new TypeError(
        "Image sequence contains duplicate frame number " +
          sorted[i].frameNumber +
          ".",
      );
  const normalizedRate = rational(frameRate, "Image sequence frame rate");
  if (sorted[sorted.length - 1].frameNumber >= Number.MAX_SAFE_INTEGER)
    throw new RangeError(
      "Image sequence last frame number leaves no safe exclusive out-point.",
    );
  const frameCount =
    sorted[sorted.length - 1].frameNumber - sorted[0].frameNumber + 1;
  if (!Number.isSafeInteger(frameCount))
    throw new RangeError(
      "Image sequence frame span exceeds safe integer bounds.",
    );
  const manifest = {
    type: "image-sequence",
    version: 1,
    frameRate: normalizedRate,
    firstFrameNumber: sorted[0].frameNumber,
    lastFrameNumber: sorted[sorted.length - 1].frameNumber,
    frameCount,
    presentFrameCount: sorted.length,
    missingFramePolicy,
    frames: sorted.map((frame, index) => ({ index, ...frame })),
    gaps: deriveGaps(sorted),
  };
  validateImageSequenceManifest(manifest);
  return manifest;
}

/** Infer a numbered sequence from filenames, rejecting mixed naming families. */
export function createImageSequenceManifestFromFiles(
  files,
  { frameRate = { numerator: 24, denominator: 1 }, locatorForFile } = {},
) {
  if (!Array.isArray(files) || files.length === 0)
    throw new TypeError("Select at least one numbered image file.");
  if (typeof locatorForFile !== "function")
    throw new TypeError(
      "A locatorForFile adapter is required; File objects are not persisted.",
    );
  const parsed = files.map((file) => {
    const match = /^(.*?)(\d+)(\.[^.]+)$/.exec(file.name ?? "");
    if (!match)
      throw new TypeError(
        "Image sequence filename must contain a frame number: " +
          (file.name ?? "unnamed"),
      );
    return {
      file,
      prefix: match[1],
      digits: match[2],
      suffix: match[3],
      frameNumber: Number(match[2]),
    };
  });
  const family = parsed[0];
  if (
    parsed.some(
      (item) =>
        item.prefix !== family.prefix ||
        item.suffix.toLowerCase() !== family.suffix.toLowerCase() ||
        item.digits.length !== family.digits.length,
    )
  )
    throw new TypeError(
      "Selected files do not share one numbered image-sequence naming pattern.",
    );
  return createImageSequenceManifest({
    frameRate,
    frames: parsed.map(({ file, frameNumber }) => ({
      frameNumber,
      name: file.name,
      mimeType: file.type,
      size: file.size,
      locator: locatorForFile(file),
    })),
  });
}

/** Resolve every present frame while preserving frame numbers and explicit gaps. */
export async function resolveImageSequenceSource(asset, adapters = {}) {
  const manifest = asset?.source?.imageSequence;
  validateImageSequenceManifest(manifest);
  const frames = await Promise.all(
    manifest.frames.map(async (frame) => {
      const frameAsset = {
        id: asset.id + ":frame:" + frame.frameNumber,
        name: frame.name,
        mimeType: frame.mimeType,
        source: {
          id: asset.source.id + ":frame:" + frame.frameNumber,
          kind: "external",
          availability: "unresolved",
          locator: frame.locator,
          mimeType: frame.mimeType,
          size: frame.size,
          provenance: {
            sequenceSourceId: asset.source.id,
            frameNumber: frame.frameNumber,
          },
        },
      };
      const resolution = await resolveExternalAssetSource(frameAsset, adapters);
      return Object.freeze({
        index: frame.index,
        frameNumber: frame.frameNumber,
        name: frame.name,
        status: resolution.status,
        availability: resolution.availability,
        resource: resolution.resource,
        reason: resolution.reason,
        metadata: resolution.metadata,
      });
    }),
  );
  const missing = frames.filter((frame) => frame.status === "missing");
  const failed = frames.filter((frame) => frame.status !== "available");
  return Object.freeze({
    sourceId: asset.source.id,
    status: failed.length ? "partial" : "available",
    availability: failed.length ? "unresolved" : "available",
    frameRate: Object.freeze({ ...manifest.frameRate }),
    frameCount: manifest.frameCount,
    presentFrameCount: manifest.presentFrameCount,
    gaps: manifest.gaps,
    missingFrames: Object.freeze(missing),
    failedFrames: Object.freeze(failed),
    frames: Object.freeze(frames),
  });
}
