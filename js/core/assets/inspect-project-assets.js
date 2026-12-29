import {
  relinkAssetSource,
  resolveAssetSource,
} from "./create-asset-source.js";
import { validateProject } from "../project/validate-project.js";

const MAX_SAFE_BYTES = 64 * 1024 * 1024;
export const MAX_IMAGE_ASSET_BYTES = MAX_SAFE_BYTES;

function estimateDataUrlBytes(value) {
  if (typeof value !== "string") return null;
  const comma = value.indexOf(",");
  if (comma < 0 || !value.startsWith("data:")) return null;
  const header = value.slice(0, comma);
  const payload = value.slice(comma + 1);
  if (/;base64/i.test(header)) {
    const clean = payload.replace(/\s/g, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean) || clean.length % 4 === 1)
      return null;
    const padding = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
    return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
  }
  try {
    return new TextEncoder().encode(decodeURIComponent(payload)).byteLength;
  } catch {
    return null;
  }
}

function collectReferences(project) {
  const references = new Map();
  const layerIds = new Map();
  const add = (assetId, layerId) => {
    if (typeof assetId !== "string" || !assetId) return;
    references.set(assetId, (references.get(assetId) ?? 0) + 1);
    const ids = layerIds.get(assetId) ?? [];
    ids.push(layerId ?? "(unnamed layer)");
    layerIds.set(assetId, ids);
  };
  const visit = (layers) => {
    for (const layer of layers ?? []) {
      if (!layer || typeof layer !== "object") continue;
      if (layer.assetId) add(layer.assetId, layer.id);
      if (layer.type === "composition" && layer.parameters?.artworkAssetId)
        add(layer.parameters.artworkAssetId, layer.id);
      if (layer.type === "group") visit(layer.children);
    }
  };
  for (const scene of project.scenes ?? []) visit(scene.layers);
  return { references, layerIds };
}

/**
 * Build a read-only asset report. Embedded duplicate detection is exact on the
 * stored data URL; differently encoded but byte-equivalent files are not
 * conflated. Group traversal follows the canonical nested scene hierarchy.
 */
export function inspectProjectAssets(
  project,
  { maxAssetBytes = MAX_SAFE_BYTES } = {},
) {
  if (!Number.isSafeInteger(maxAssetBytes) || maxAssetBytes < 1)
    throw new RangeError("maxAssetBytes must be a positive safe integer.");
  validateProject(project);
  const { references, layerIds } = collectReferences(project);
  const idCounts = new Map();
  const contentGroups = new Map();
  for (const asset of project.assets ?? []) {
    idCounts.set(asset.id, (idCounts.get(asset.id) ?? 0) + 1);
    if (typeof asset.data !== "string" || !asset.data.startsWith("data:"))
      continue;
    const group = contentGroups.get(asset.data) ?? [];
    group.push(asset.id);
    contentGroups.set(asset.data, group);
  }

  const assets = [];
  const warnings = [];
  for (const asset of project.assets ?? []) {
    const issues = [];
    const source = resolveAssetSource(asset);
    if (source.kind !== "embedded" && source.availability !== "available")
      issues.push({
        code: "source-" + source.availability,
        severity: source.availability === "missing" ? "error" : "warning",
      });
    if ((idCounts.get(asset.id) ?? 0) > 1)
      issues.push({ code: "duplicate-id", severity: "error" });
    const bytes =
      source.kind === "embedded" ? estimateDataUrlBytes(asset.data) : null;
    if (source.kind === "embedded" && bytes == null)
      issues.push({ code: "invalid-data-url", severity: "error" });
    if (
      (bytes != null && bytes > maxAssetBytes) ||
      (Number.isFinite(asset.size) && asset.size > maxAssetBytes)
    )
      issues.push({
        code: "asset-too-large",
        severity: "warning",
        bytes,
        declaredBytes: Number.isFinite(asset.size) ? asset.size : null,
        limit: maxAssetBytes,
      });
    if (
      Number.isFinite(asset.size) &&
      bytes != null &&
      asset.size > 0 &&
      asset.size !== bytes
    )
      issues.push({
        code: "size-mismatch",
        severity: "warning",
        declaredBytes: asset.size,
        actualBytes: bytes,
      });

    const duplicateIds =
      bytes == null
        ? []
        : (contentGroups.get(asset.data) ?? []).filter((id) => id !== asset.id);
    if (duplicateIds.length)
      issues.push({
        code: "duplicate-content",
        severity: "warning",
        duplicateIds,
      });

    const referenceCount = references.get(asset.id) ?? 0;
    if (referenceCount === 0)
      issues.push({ code: "unused-asset", severity: "info" });

    const record = {
      id: asset.id,
      sourceId: source.id,
      sourceKind: source.kind,
      availability: source.availability,
      locator: source.locator,
      name: asset.name,
      mimeType: asset.mimeType,
      kind: asset.kind,
      mediaMetadata: asset.mediaMetadata ? { ...asset.mediaMetadata } : null,
      imageSequence: asset.source?.imageSequence ?? null,
      bytes,
      referenceCount,
      issues,
      uses: referenceCount,
      declaredBytes: Number.isFinite(asset.size) ? asset.size : null,
      actualBytes: bytes,
      duplicateIds,
      recoverable:
        ["image", "vector"].includes(asset.kind) &&
        typeof asset.mimeType === "string" &&
        asset.mimeType.startsWith("image/"),
      status: issues.some((issue) => issue.severity === "error")
        ? "error"
        : issues.some((issue) => issue.severity === "warning")
          ? "warning"
          : referenceCount
            ? "healthy"
            : "unused",
    };
    assets.push(record);
    for (const issue of issues) warnings.push({ assetId: asset.id, ...issue });
  }

  const knownIds = new Set((project.assets ?? []).map((asset) => asset.id));
  const missingReferences = [];
  for (const [assetId, referenceCount] of references) {
    if (knownIds.has(assetId)) continue;
    const layerReferences = layerIds.get(assetId) ?? [];
    missingReferences.push({ assetId, layerIds: layerReferences });
    warnings.push({
      assetId,
      referenceCount,
      layerIds: layerReferences,
      code: "missing-asset-reference",
      severity: "error",
    });
  }
  const totals = {
    assetCount: assets.length,
    referencedAssets: assets.filter((asset) => asset.referenceCount > 0).length,
    unusedAssets: assets.filter((asset) => asset.referenceCount === 0).length,
    totalEmbeddedBytes: assets.reduce(
      (sum, asset) => sum + (asset.bytes ?? 0),
      0,
    ),
    errors: warnings.filter((item) => item.severity === "error").length,
    warnings: warnings.filter((item) => item.severity === "warning").length,
    duplicateRecords: assets.filter((asset) => asset.duplicateIds.length)
      .length,
    missingSources: assets.filter(
      (asset) =>
        asset.availability !== "available" ||
        asset.issues.some((issue) => issue.code === "invalid-data-url"),
    ).length,
    oversized: assets.filter((asset) =>
      asset.issues.some((issue) => issue.code === "asset-too-large"),
    ).length,
    brokenReferences: missingReferences.length,
  };
  const summary = {
    total: totals.assetCount,
    used: totals.referencedAssets,
    unused: totals.unusedAssets,
    duplicateRecords: totals.duplicateRecords,
    missingSources: totals.missingSources,
    oversized: totals.oversized,
    brokenReferences: totals.brokenReferences,
    issues: totals.errors + totals.warnings,
  };
  return Object.freeze({
    generatedAt: new Date().toISOString(),
    totals: Object.freeze(totals),
    summary: Object.freeze(summary),
    assets: Object.freeze(
      assets.map((asset) =>
        Object.freeze({ ...asset, issues: Object.freeze(asset.issues) }),
      ),
    ),
    warnings: Object.freeze(warnings),
    missingReferences: Object.freeze(
      missingReferences.map((item) =>
        Object.freeze({ ...item, layerIds: Object.freeze([...item.layerIds]) }),
      ),
    ),
  });
}

export function removeUnusedProjectAssets(project) {
  const { references } = collectReferences(project);
  const removedIds = [];
  const assets = (project.assets ?? []).filter((asset) => {
    const keep = (references.get(asset.id) ?? 0) > 0;
    if (!keep) removedIds.push(asset.id);
    return keep;
  });
  return {
    project:
      assets.length === (project.assets ?? []).length
        ? project
        : { ...project, assets },
    removedIds,
  };
}

export function restoreMissingProjectAssetSource(project, assetId, source) {
  if (typeof assetId !== "string" || !assetId.trim())
    throw new TypeError(
      "A missing asset reference requires a stable asset ID.",
    );
  if ((project.assets ?? []).some((asset) => asset.id === assetId))
    throw new Error("Asset source already exists: " + assetId);
  if (
    !source ||
    typeof source.data !== "string" ||
    !source.data.startsWith("data:") ||
    !["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(
      source.mimeType,
    ) ||
    !Number.isSafeInteger(source.size) ||
    source.size < 0 ||
    source.size > MAX_IMAGE_ASSET_BYTES
  )
    throw new TypeError(
      "Replacement must be a valid image source no larger than 64 MiB.",
    );
  const now = new Date().toISOString();
  const asset = {
    id: assetId,
    name: source.name ?? source.sourceName ?? assetId,
    sourceName: source.sourceName ?? source.name ?? assetId,
    mimeType: source.mimeType,
    kind: source.mimeType === "image/svg+xml" ? "vector" : "image",
    size: source.size,
    data: source.data,
    ...(source.intrinsic ? { intrinsic: { ...source.intrinsic } } : {}),
    createdAt: now,
    recoveredAt: now,
  };
  asset.source = {
    id: "source:" + assetId,
    kind: "embedded",
    availability: "available",
    locator: { type: "embedded" },
    mimeType: source.mimeType,
    size: source.size,
    provenance: {
      originalName: asset.sourceName,
      importedAt: now,
      revision: 1,
    },
  };
  return { ...project, assets: [...(project.assets ?? []), asset] };
}

export function replaceProjectAssetSource(project, assetId, source) {
  const index = (project.assets ?? []).findIndex(
    (asset) => asset.id === assetId,
  );
  if (index < 0) throw new Error("Asset source not found: " + assetId);
  if (
    !source ||
    typeof source.data !== "string" ||
    !source.data.startsWith("data:") ||
    !["image/png", "image/jpeg", "image/webp", "image/svg+xml"].includes(
      source.mimeType,
    ) ||
    !Number.isSafeInteger(source.size) ||
    source.size < 0 ||
    source.size > MAX_IMAGE_ASSET_BYTES
  )
    throw new TypeError(
      "Replacement must be a valid image source no larger than 64 MiB.",
    );
  const assets = [...project.assets];
  assets[index] = relinkAssetSource(assets[index], {
    ...source,
    kind: source.mimeType === "image/svg+xml" ? "vector" : "image",
  });
  return { ...project, assets };
}
