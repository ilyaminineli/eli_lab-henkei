import { createId } from "../../shared/id/create-id.js";

const SOURCE_KINDS = new Set(["embedded", "external", "generated"]);
const AVAILABILITY = new Set(["available", "missing", "unresolved"]);

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function createAssetSource({
  id = createId("source"),
  kind = "embedded",
  availability = "available",
  locator = { type: "embedded" },
  mimeType,
  size = null,
  checksum = null,
  provenance = {},
  timebase = null,
} = {}) {
  if (typeof id !== "string" || !id.trim())
    throw new TypeError("Asset source requires a stable identity.");
  if (!SOURCE_KINDS.has(kind))
    throw new TypeError("Unsupported asset source kind: " + kind);
  if (!AVAILABILITY.has(availability))
    throw new TypeError(
      "Unsupported asset source availability: " + availability,
    );
  if (
    !isRecord(locator) ||
    typeof locator.type !== "string" ||
    !locator.type.trim()
  )
    throw new TypeError("Asset source locator requires a type.");
  if (size != null && (!Number.isSafeInteger(size) || size < 0))
    throw new RangeError(
      "Asset source size must be a non-negative safe integer.",
    );
  if (
    checksum != null &&
    (typeof checksum !== "string" || !/^[a-f0-9]{64}$/i.test(checksum))
  )
    throw new TypeError("Asset source checksum must be a SHA-256 hex digest.");
  if (!isRecord(provenance))
    throw new TypeError("Asset source provenance must be an object.");
  if (timebase != null) validateSourceTimebase(timebase);

  return {
    id: id.trim(),
    kind,
    availability,
    locator: { ...locator },
    ...(typeof mimeType === "string" && mimeType ? { mimeType } : {}),
    ...(size != null ? { size } : {}),
    ...(checksum ? { checksum: checksum.toLowerCase() } : {}),
    provenance: { ...provenance },
    ...(timebase ? { timebase: structuredClone(timebase) } : {}),
  };
}

export function validateSourceTimebase(timebase) {
  if (
    !isRecord(timebase) ||
    !isRecord(timebase.frameRate) ||
    !Number.isSafeInteger(timebase.frameRate.numerator) ||
    !Number.isSafeInteger(timebase.frameRate.denominator) ||
    timebase.frameRate.numerator <= 0 ||
    timebase.frameRate.denominator <= 0
  )
    throw new TypeError(
      "Source timebase requires a positive rational frameRate.",
    );
  if (
    timebase.duration != null &&
    (!isRecord(timebase.duration) ||
      !Number.isSafeInteger(timebase.duration.numerator) ||
      !Number.isSafeInteger(timebase.duration.denominator) ||
      timebase.duration.numerator < 0 ||
      timebase.duration.denominator <= 0)
  )
    throw new TypeError(
      "Source duration must be a non-negative rational time.",
    );
  return true;
}

/** Read a legacy embedded asset as the new source contract without mutating it. */
export function resolveAssetSource(asset) {
  if (!isRecord(asset))
    throw new TypeError("Asset source resolution requires an asset.");
  if (isRecord(asset.source)) {
    const source = asset.source;
    return createAssetSource({
      ...source,
      locator: source.locator ?? {
        type: source.kind === "external" ? "uri" : "embedded",
      },
      availability:
        source.availability ??
        (source.kind === "external" ? "unresolved" : "available"),
      provenance: source.provenance ?? {},
    });
  }
  const embedded =
    typeof asset.data === "string" && asset.data.startsWith("data:");
  return createAssetSource({
    id: "source:" + asset.id,
    kind: "embedded",
    availability: embedded ? "available" : "missing",
    locator: { type: "embedded" },
    mimeType: asset.mimeType,
    size:
      Number.isSafeInteger(asset.size) && asset.size >= 0 ? asset.size : null,
    provenance: {
      originalName: asset.sourceName ?? asset.name ?? null,
      importedAt: asset.createdAt ?? null,
      migratedFromLegacyAsset: true,
    },
  });
}

/** Relink a source in place: retain both project asset identity and source identity. */
export function relinkAssetSource(
  asset,
  replacement,
  { now = new Date().toISOString() } = {},
) {
  if (!isRecord(asset) || typeof asset.id !== "string" || !asset.id.trim())
    throw new TypeError("Relinking requires an asset with a stable ID.");
  if (
    !isRecord(replacement) ||
    typeof replacement.data !== "string" ||
    !replacement.data.startsWith("data:")
  )
    throw new TypeError(
      "Relink replacement must contain an embedded data URL.",
    );
  const current = resolveAssetSource(asset);
  const source = createAssetSource({
    ...current,
    kind: "embedded",
    availability: "available",
    locator: { type: "embedded" },
    mimeType: replacement.mimeType,
    size: replacement.size,
    provenance: {
      ...current.provenance,
      lastRelinkedAt: now,
      lastRelinkedName: replacement.sourceName ?? replacement.name ?? null,
      revision:
        (Number.isSafeInteger(current.provenance.revision)
          ? current.provenance.revision
          : 0) + 1,
    },
  });
  return {
    ...asset,
    sourceName:
      replacement.sourceName ??
      replacement.name ??
      asset.sourceName ??
      asset.name,
    mimeType: replacement.mimeType,
    kind: replacement.kind ?? asset.kind,
    size: replacement.size,
    data: replacement.data,
    ...(replacement.intrinsic
      ? { intrinsic: { ...replacement.intrinsic } }
      : {}),
    source,
    recoveredAt: now,
  };
}
