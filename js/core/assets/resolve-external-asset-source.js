const EXTERNAL_LOCATOR_TYPES = new Set([
  "uri",
  "relative-path",
  "absolute-path",
  "browser-file",
]);

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function metadataFromResource(resource, fallback = {}) {
  const value = resource?.resource ?? resource;
  return {
    name:
      typeof value?.name === "string" ? value.name : (fallback.name ?? null),
    mimeType:
      typeof value?.type === "string" && value.type
        ? value.type
        : (fallback.mimeType ?? null),
    size:
      Number.isSafeInteger(value?.size) && value.size >= 0
        ? value.size
        : (fallback.size ?? null),
    lastModified: Number.isFinite(value?.lastModified)
      ? value.lastModified
      : null,
  };
}

function classifyError(error) {
  const name = error?.name ?? "";
  if (
    [
      "NotAllowedError",
      "NotAuthorizedError",
      "PermissionDeniedError",
      "SecurityError",
    ].includes(name)
  )
    return {
      status: "permission-denied",
      availability: "unresolved",
      reason: "permission-denied",
    };
  if (["NotFoundError", "NotFound"].includes(name))
    return { status: "missing", availability: "missing", reason: "not-found" };
  return {
    status: "read-error",
    availability: "unresolved",
    reason: "read-error",
  };
}

function result(
  status,
  availability,
  reason,
  source,
  resource = null,
  metadata = null,
) {
  return Object.freeze({
    assetId: source.assetId ?? null,
    sourceId: source.id,
    status,
    availability,
    reason,
    resource,
    metadata,
  });
}

function validUri(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function validateLocator(locator) {
  if (!isRecord(locator) || typeof locator.type !== "string")
    return "invalid-locator";
  if (!EXTERNAL_LOCATOR_TYPES.has(locator.type)) return "unsupported-locator";
  if (locator.type === "uri" && !validUri(locator.uri))
    return "unsupported-scheme";
  if (
    ["relative-path", "absolute-path"].includes(locator.type) &&
    (typeof locator.path !== "string" || !locator.path.trim())
  )
    return "invalid-locator";
  if (
    locator.type === "relative-path" &&
    locator.path.split(/[\\/]+/).some((part) => part === "..")
  )
    return "path-escapes-project-root";
  if (
    locator.type === "browser-file" &&
    (typeof locator.name !== "string" || !locator.name.trim())
  )
    return "invalid-locator";
  return null;
}

/**
 * Resolve an external source through explicit host adapters.
 *
 * The returned resource is runtime-only. Callers must never copy it into ELIHK.
 * Local path access is delegated to the host so this module cannot bypass
 * browser permission prompts or a project-root sandbox.
 */
export async function resolveExternalAssetSource(asset, adapters = {}) {
  if (
    !isRecord(asset) ||
    !isRecord(asset.source) ||
    asset.source.kind !== "external"
  )
    throw new TypeError(
      "External source resolution requires an external asset source.",
    );
  const source = { ...asset.source, assetId: asset.id };
  const locator = source.locator;
  const invalid = validateLocator(locator);
  if (invalid) {
    const status =
      invalid === "unsupported-locator" || invalid === "unsupported-scheme"
        ? "unsupported-locator"
        : "invalid-locator";
    return result(status, "unresolved", invalid, source);
  }

  let resource;
  try {
    if (locator.type === "browser-file") {
      if (typeof adapters.getBrowserFile !== "function")
        return result("unresolved", "unresolved", "relink-required", source);
      const selected = await adapters.getBrowserFile(locator, asset);
      resource = selected?.resource ?? selected;
    } else if (
      locator.type === "relative-path" ||
      locator.type === "absolute-path"
    ) {
      if (typeof adapters.resolveFilePath !== "function")
        return result(
          "unresolved",
          "unresolved",
          "file-resolver-unavailable",
          source,
        );
      const selected = await adapters.resolveFilePath(locator, asset);
      resource = selected?.resource ?? selected;
    } else if (locator.type === "uri") {
      if (typeof adapters.fetchResource !== "function")
        return result(
          "unresolved",
          "unresolved",
          "uri-resolver-unavailable",
          source,
        );
      const response = await adapters.fetchResource(locator.uri, asset);
      if (
        response &&
        typeof response.status === "number" &&
        response.ok === false
      ) {
        if (response.status === 404 || response.status === 410)
          return result("missing", "missing", "http-not-found", source);
        if (response.status === 401 || response.status === 403)
          return result(
            "permission-denied",
            "unresolved",
            "http-forbidden",
            source,
          );
        return result(
          "read-error",
          "unresolved",
          "http-" + response.status,
          source,
        );
      }
      resource =
        response?.resource ??
        (typeof response?.blob === "function"
          ? await response.blob()
          : response);
    }
  } catch (error) {
    const failure = classifyError(error);
    return result(
      failure.status,
      failure.availability,
      failure.reason,
      source,
      null,
      {
        message: typeof error?.message === "string" ? error.message : "",
      },
    );
  }

  if (resource == null)
    return result("missing", "missing", "resource-not-found", source);
  if (isRecord(resource) && resource.ok === false) {
    const statusCode = resource.status;
    if (statusCode === 404 || statusCode === 410)
      return result("missing", "missing", "http-not-found", source);
    if (statusCode === 401 || statusCode === 403)
      return result(
        "permission-denied",
        "unresolved",
        "http-forbidden",
        source,
      );
    return result("read-error", "unresolved", "resource-rejected", source);
  }
  const metadata = metadataFromResource(resource, source);
  return result(
    "available",
    "available",
    "resolved",
    source,
    resource,
    metadata,
  );
}

/** Resolve all external project sources without mutating the project. */
export async function resolveProjectExternalAssetSources(
  project,
  adapters = {},
) {
  const assets = (project?.assets ?? []).filter(
    (asset) => asset?.source?.kind === "external",
  );
  return Promise.all(
    assets.map((asset) => resolveExternalAssetSource(asset, adapters)),
  );
}

/** Persist a new locator while retaining both asset and source identities. */
export function relinkExternalAssetSource(
  asset,
  { locator, name, mimeType, size, lastModified = null } = {},
  { now = new Date().toISOString() } = {},
) {
  if (!isRecord(asset) || typeof asset.id !== "string" || !asset.id.trim())
    throw new TypeError("External relinking requires a stable asset ID.");
  const invalid = validateLocator(locator);
  if (invalid)
    throw new TypeError("Invalid external source locator: " + invalid);
  const current = asset.source;
  if (!isRecord(current) || current.kind !== "external")
    throw new TypeError(
      "External relinking requires an external source record.",
    );
  if (size != null && (!Number.isSafeInteger(size) || size < 0))
    throw new RangeError(
      "External source size must be a non-negative safe integer.",
    );
  const revision = Number.isSafeInteger(current.provenance?.revision)
    ? current.provenance.revision + 1
    : 1;
  const source = {
    ...current,
    id: current.id,
    kind: "external",
    availability: "unresolved",
    locator: { ...locator },
    ...(typeof mimeType === "string" && mimeType ? { mimeType } : {}),
    ...(size != null ? { size } : {}),
    provenance: {
      ...(current.provenance ?? {}),
      originalName:
        name ??
        current.provenance?.originalName ??
        asset.sourceName ??
        asset.name ??
        null,
      lastRelinkedAt: now,
      lastRelinkedName: name ?? null,
      lastModified: Number.isFinite(lastModified) ? lastModified : null,
      revision,
    },
  };
  const { data: _embeddedData, ...rest } = asset;
  const kind =
    mimeType === "image/svg+xml"
      ? "vector"
      : mimeType?.startsWith("image/")
        ? "image"
        : mimeType?.startsWith("audio/")
          ? "audio"
          : mimeType?.startsWith("video/")
            ? "video"
            : mimeType?.startsWith("font/")
              ? "font"
              : (asset.kind ?? "binary");
  return {
    ...rest,
    kind,
    sourceName: name ?? asset.sourceName ?? asset.name,
    ...(typeof mimeType === "string" && mimeType ? { mimeType } : {}),
    ...(size != null ? { size } : {}),
    source,
  };
}
