import { createId } from "../../shared/id/create-id.js";
import { createAssetSource } from "./create-asset-source.js";
import { createMediaRegistry } from "../media/create-media-registry.js";

const MEDIA_REGISTRY = createMediaRegistry();

function importerDescriptor(descriptor) {
  return descriptor
    ? {
        id: descriptor.id,
        kinds: [descriptor.kind],
        mimeTypes: [...descriptor.mimeTypes],
        capabilities: [...descriptor.capabilities],
      }
    : null;
}

function isJsonData(value, seen = new Set()) {
  if (value === null || typeof value === "string" || typeof value === "boolean")
    return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "object" || seen.has(value)) return false;
  if (
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) !== Object.prototype
  )
    return false;
  seen.add(value);
  const valid = Array.isArray(value)
    ? value.every((item) => isJsonData(item, seen))
    : Object.values(value).every((item) => isJsonData(item, seen));
  seen.delete(value);
  return valid;
}

export function validateMediaMetadata(metadata, assetKind) {
  if (
    !metadata ||
    typeof metadata !== "object" ||
    Array.isArray(metadata) ||
    !isJsonData(metadata) ||
    metadata.version !== 1 ||
    metadata.kind !== assetKind
  )
    throw new TypeError(
      "Media metadata version, kind or JSON data is invalid.",
    );
  if (
    metadata.duration != null &&
    (!Number.isSafeInteger(metadata.duration.numerator) ||
      !Number.isSafeInteger(metadata.duration.denominator) ||
      metadata.duration.numerator < 0 ||
      metadata.duration.denominator <= 0)
  )
    throw new TypeError(
      "Media metadata duration must be a non-negative rational time.",
    );
  for (const key of ["width", "height", "sampleRate", "channels"]) {
    if (
      metadata[key] != null &&
      (!Number.isSafeInteger(metadata[key]) || metadata[key] <= 0)
    )
      throw new RangeError(
        "Media metadata " + key + " must be a positive safe integer.",
      );
  }
  if (
    metadata.frameRate != null &&
    (!Number.isSafeInteger(metadata.frameRate.numerator) ||
      !Number.isSafeInteger(metadata.frameRate.denominator) ||
      metadata.frameRate.numerator <= 0 ||
      metadata.frameRate.denominator <= 0)
  )
    throw new TypeError(
      "Media metadata frameRate must be a positive rational value.",
    );
  if (assetKind === "font") {
    for (const key of ["family", "style", "weight"])
      if (typeof metadata[key] !== "string" || !metadata[key].trim())
        throw new TypeError("Font media metadata requires " + key + ".");
  }
  return true;
}

function rationalMilliseconds(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds < 0)
    throw new RangeError("Media duration must be finite and non-negative.");
  const numerator = Math.round(milliseconds);
  const gcd = (a, b) => (b ? gcd(b, a % b) : a || 1);
  const divisor = gcd(numerator, 1000);
  return { numerator: numerator / divisor, denominator: 1000 / divisor };
}

function validateLocator(locator) {
  if (
    !locator ||
    typeof locator !== "object" ||
    Array.isArray(locator) ||
    !["uri", "relative-path", "absolute-path", "browser-file"].includes(
      locator.type,
    )
  )
    throw new TypeError(
      "Media import requires a supported external source locator.",
    );
  if (locator.type === "uri") {
    let url;
    try {
      url = new URL(locator.uri);
    } catch {
      throw new TypeError("Media source URI is invalid.");
    }
    if (!["http:", "https:"].includes(url.protocol))
      throw new TypeError("Media source URI must use HTTP or HTTPS.");
  }
  if (
    ["relative-path", "absolute-path"].includes(locator.type) &&
    (typeof locator.path !== "string" || !locator.path.trim())
  )
    throw new TypeError("Media source path is required.");
  if (
    locator.type === "relative-path" &&
    locator.path.split(/[\\/]+/).includes("..")
  )
    throw new TypeError("Media source path cannot escape the project root.");
  if (
    locator.type === "browser-file" &&
    (typeof locator.name !== "string" || !locator.name.trim())
  )
    throw new TypeError("Browser-file locator requires a name.");
  return { ...locator };
}

export function listMediaImporterCapabilities() {
  return MEDIA_REGISTRY.list().map((item) => ({
    id: item.id,
    kind: item.kind,
    label: item.label,
    mimeTypes: [...item.mimeTypes],
    extensions: [...item.extensions],
    capabilities: [...item.capabilities],
  }));
}

export function resolveMediaImporter(mimeType) {
  if (typeof mimeType !== "string" || !mimeType.trim()) return null;
  return importerDescriptor(
    MEDIA_REGISTRY.resolve({ mimeType: mimeType.toLowerCase() }),
  );
}

export function inferMediaMimeType(file) {
  if (typeof file?.type === "string" && resolveMediaImporter(file.type))
    return file.type.toLowerCase();
  const extension = /\\.([^.]+)$/.exec(file?.name ?? "")?.[1]?.toLowerCase();
  const byExtension = {
    mp4: "video/mp4",
    m4v: "video/mp4",
    mov: "video/quicktime",
    webm: "video/webm",
    ogv: "video/ogg",
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    wav: "audio/wav",
    ogg: "audio/ogg",
    flac: "audio/flac",
    woff: "font/woff",
    woff2: "font/woff2",
    ttf: "font/ttf",
    otf: "font/otf",
  };
  return byExtension[extension] ?? file?.type ?? "";
}

export function createExternalMediaAsset({
  name,
  mimeType,
  locator,
  metadata = {},
  id = createId("asset"),
  sourceId = createId("source"),
  now = new Date().toISOString(),
} = {}) {
  const importer = resolveMediaImporter(mimeType);
  if (!importer || !["video", "audio", "font"].includes(importer.kinds[0]))
    throw new TypeError(
      "No external media importer supports MIME type: " + mimeType,
    );
  if (typeof name !== "string" || !name.trim())
    throw new TypeError("External media asset requires a name.");
  const typedLocator = validateLocator(locator);
  const kind = importer.kinds[0];
  const mediaMetadata = { version: 1, kind };
  if (metadata.duration != null) {
    const duration = metadata.duration;
    if (
      !duration ||
      !Number.isSafeInteger(duration.numerator) ||
      !Number.isSafeInteger(duration.denominator) ||
      duration.numerator < 0 ||
      duration.denominator <= 0
    )
      throw new TypeError(
        "Media duration must be a non-negative rational time.",
      );
    mediaMetadata.duration = {
      numerator: duration.numerator,
      denominator: duration.denominator,
    };
  }
  for (const key of ["width", "height", "sampleRate", "channels"]) {
    if (metadata[key] != null) {
      if (!Number.isSafeInteger(metadata[key]) || metadata[key] <= 0)
        throw new RangeError(
          "Media metadata " + key + " must be a positive safe integer.",
        );
      mediaMetadata[key] = metadata[key];
    }
  }
  if (metadata.frameRate != null) {
    const rate = metadata.frameRate;
    if (
      !Number.isSafeInteger(rate.numerator) ||
      !Number.isSafeInteger(rate.denominator) ||
      rate.numerator <= 0 ||
      rate.denominator <= 0
    )
      throw new TypeError("Media frameRate must be a positive rational value.");
    mediaMetadata.frameRate = {
      numerator: rate.numerator,
      denominator: rate.denominator,
    };
  }
  if (kind === "font") {
    for (const key of ["family", "style", "weight"]) {
      if (
        metadata[key] != null &&
        (typeof metadata[key] !== "string" || !metadata[key].trim())
      )
        throw new TypeError("Font " + key + " must be a non-empty string.");
      if (metadata[key] != null) mediaMetadata[key] = metadata[key].trim();
    }
    if (!mediaMetadata.family)
      throw new TypeError("Font import requires an explicit family name.");
    mediaMetadata.style ??= "normal";
    mediaMetadata.weight ??= "400";
  }
  validateMediaMetadata(mediaMetadata, kind);
  return {
    id,
    name: name.trim(),
    sourceName: name.trim(),
    kind,
    mimeType: mimeType.toLowerCase(),
    ...(Number.isSafeInteger(metadata.size) && metadata.size >= 0
      ? { size: metadata.size }
      : {}),
    source: createAssetSource({
      id: sourceId,
      kind: "external",
      availability: "unresolved",
      locator: typedLocator,
      mimeType: mimeType.toLowerCase(),
      size:
        Number.isSafeInteger(metadata.size) && metadata.size >= 0
          ? metadata.size
          : null,
      checksum: metadata.checksum ?? null,
      provenance: {
        originalName: name.trim(),
        importedAt: now,
        importerId: importer.id,
        revision: 0,
      },
    }),
    mediaMetadata,
    createdAt: now,
  };
}

/**
 * Read browser-native duration and dimensions for video/audio. This extracts
 * metadata only; it does not decode frames, build waveforms or retain handles.
 */
export async function readBrowserMediaMetadata(file, adapters = {}) {
  if (
    !file ||
    typeof file.type !== "string" ||
    !Number.isFinite(file.size) ||
    file.size < 0
  )
    throw new TypeError("A valid browser media File is required.");
  const mimeType = inferMediaMimeType(file);
  const importer = resolveMediaImporter(mimeType);
  if (!importer || !["video", "audio"].includes(importer.kinds[0]))
    throw new TypeError(
      "Browser metadata reader supports video and audio files only.",
    );
  const createObjectURL = adapters.createObjectURL;
  const revokeObjectURL = adapters.revokeObjectURL;
  const createMediaElement = adapters.createMediaElement;
  if (
    [createObjectURL, revokeObjectURL, createMediaElement].some(
      (fn) => typeof fn !== "function",
    )
  )
    throw new TypeError(
      "Media metadata reader requires object URL and media element adapters.",
    );
  const url = createObjectURL(file);
  try {
    const element = createMediaElement(importer.kinds[0]);
    element.preload = "metadata";
    element.src = url;
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error("Timed out reading media metadata.")),
        adapters.timeoutMs ?? 15000,
      );
      const finish = (error) => {
        clearTimeout(timeout);
        element.removeEventListener("loadedmetadata", onLoaded);
        element.removeEventListener("error", onError);
        error ? reject(error) : resolve();
      };
      const onLoaded = () => finish();
      const onError = () =>
        finish(new Error("Browser could not read media metadata."));
      element.addEventListener("loadedmetadata", onLoaded, { once: true });
      element.addEventListener("error", onError, { once: true });
      if (element.readyState >= 1) finish();
    });
    if (!Number.isFinite(element.duration) || element.duration < 0)
      throw new Error("Media duration is unavailable or invalid.");
    const metadata = {
      kind: importer.kinds[0],
      duration: rationalMilliseconds(element.duration * 1000),
      size: file.size,
      mimeType,
    };
    if (importer.kinds[0] === "video") {
      if (Number.isSafeInteger(element.videoWidth) && element.videoWidth > 0)
        metadata.width = element.videoWidth;
      if (Number.isSafeInteger(element.videoHeight) && element.videoHeight > 0)
        metadata.height = element.videoHeight;
    }
    return Object.freeze(metadata);
  } finally {
    revokeObjectURL(url);
  }
}

/** SHA-256 fingerprint through an injected WebCrypto-compatible digest adapter. */
export async function fingerprintMediaResource(resource, adapters = {}) {
  if (typeof adapters.digest !== "function")
    throw new TypeError("Media fingerprinting requires a digest adapter.");
  let bytes;
  if (resource instanceof ArrayBuffer) bytes = new Uint8Array(resource);
  else if (ArrayBuffer.isView(resource))
    bytes = new Uint8Array(
      resource.buffer,
      resource.byteOffset,
      resource.byteLength,
    );
  else if (resource && typeof resource.arrayBuffer === "function")
    bytes = new Uint8Array(await resource.arrayBuffer());
  else
    throw new TypeError("Media fingerprinting requires binary resource data.");
  const digest = await adapters.digest("SHA-256", bytes);
  const view =
    digest instanceof ArrayBuffer
      ? new Uint8Array(digest)
      : ArrayBuffer.isView(digest)
        ? new Uint8Array(digest.buffer, digest.byteOffset, digest.byteLength)
        : null;
  if (!view || view.length !== 32)
    throw new TypeError("SHA-256 digest adapter must return exactly 32 bytes.");
  return Array.from(view, (value) => value.toString(16).padStart(2, "0")).join(
    "",
  );
}

function rationalEqual(a, b) {
  return (
    BigInt(a.numerator) * BigInt(b.denominator) ===
    BigInt(b.numerator) * BigInt(a.denominator)
  );
}

/** Compare observed importer metadata with the metadata captured at import. */
export function inspectMediaMetadataMismatch(expected = {}, observed = {}) {
  const mismatches = [];
  for (const key of [
    "mimeType",
    "size",
    "width",
    "height",
    "sampleRate",
    "channels",
    "family",
    "style",
    "weight",
  ]) {
    if (
      expected[key] != null &&
      observed[key] != null &&
      expected[key] !== observed[key]
    )
      mismatches.push(
        Object.freeze({
          field: key,
          expected: expected[key],
          observed: observed[key],
        }),
      );
  }
  if (
    expected.duration &&
    observed.duration &&
    !rationalEqual(expected.duration, observed.duration)
  )
    mismatches.push(
      Object.freeze({
        field: "duration",
        expected: expected.duration,
        observed: observed.duration,
      }),
    );
  if (
    expected.frameRate &&
    observed.frameRate &&
    !rationalEqual(expected.frameRate, observed.frameRate)
  )
    mismatches.push(
      Object.freeze({
        field: "frameRate",
        expected: expected.frameRate,
        observed: observed.frameRate,
      }),
    );
  return Object.freeze(mismatches);
}

/** Activate a font only for the current runtime session; release removes it. */
export async function activateFontAsset(asset, file, adapters = {}) {
  if (asset?.kind !== "font" || asset?.mediaMetadata?.kind !== "font")
    throw new TypeError("Font activation requires a font asset record.");
  if (!file)
    throw new TypeError("Font activation requires the resolved font file.");
  if (
    typeof adapters.createFontFace !== "function" ||
    typeof adapters.addFontFace !== "function" ||
    typeof adapters.removeFontFace !== "function"
  )
    throw new TypeError(
      "Font activation requires FontFace and FontFaceSet adapters.",
    );
  const metadata = asset.mediaMetadata;
  const face = await adapters.createFontFace(metadata.family, file, {
    style: metadata.style,
    weight: metadata.weight,
  });
  const loaded = await face.load();
  adapters.addFontFace(loaded);
  let released = false;
  return Object.freeze({
    family: metadata.family,
    face: loaded,
    release() {
      if (released) return false;
      released = true;
      adapters.removeFontFace(loaded);
      return true;
    },
  });
}
