import { validateProject } from "../project/validate-project.js";

const MAX_SAFE_BYTES = 64 * 1024 * 1024;
function estimateDataUrlBytes(value) {
  const comma = value.indexOf(",");
  if (comma < 0) return null;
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

export function inspectProjectAssets(
  project,
  { maxAssetBytes = MAX_SAFE_BYTES } = {},
) {
  if (!Number.isSafeInteger(maxAssetBytes) || maxAssetBytes < 1)
    throw new RangeError("maxAssetBytes must be a positive safe integer.");
  validateProject(project);
  const references = new Map();
  for (const scene of project.scenes ?? []) {
    for (const layer of scene.layers ?? []) {
      if (layer.assetId)
        references.set(layer.assetId, (references.get(layer.assetId) ?? 0) + 1);
      if (layer.type === "composition" && layer.parameters?.artworkAssetId)
        references.set(
          layer.parameters.artworkAssetId,
          (references.get(layer.parameters.artworkAssetId) ?? 0) + 1,
        );
    }
  }
  const seen = new Set(),
    assets = [],
    warnings = [];
  for (const asset of project.assets ?? []) {
    const issues = [];
    if (seen.has(asset.id))
      issues.push({ code: "duplicate-id", severity: "error" });
    seen.add(asset.id);
    const bytes =
      typeof asset.data === "string" && asset.data.startsWith("data:")
        ? estimateDataUrlBytes(asset.data)
        : null;
    if (bytes == null)
      issues.push({ code: "invalid-data-url", severity: "error" });
    if (bytes != null && bytes > maxAssetBytes)
      issues.push({
        code: "asset-too-large",
        severity: "warning",
        bytes,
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
    const referenceCount = references.get(asset.id) ?? 0;
    if (referenceCount === 0)
      issues.push({ code: "unused-asset", severity: "info" });
    assets.push({
      id: asset.id,
      name: asset.name,
      mimeType: asset.mimeType,
      kind: asset.kind,
      bytes,
      referenceCount,
      issues,
    });
    for (const issue of issues) warnings.push({ assetId: asset.id, ...issue });
  }
  const knownIds = new Set((project.assets ?? []).map((asset) => asset.id));
  for (const [assetId, referenceCount] of references) {
    if (!knownIds.has(assetId))
      warnings.push({
        assetId,
        referenceCount,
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
  };
  return Object.freeze({
    generatedAt: new Date().toISOString(),
    totals: Object.freeze(totals),
    assets: Object.freeze(
      assets.map((asset) =>
        Object.freeze({ ...asset, issues: Object.freeze(asset.issues) }),
      ),
    ),
    warnings: Object.freeze(warnings),
  });
}
