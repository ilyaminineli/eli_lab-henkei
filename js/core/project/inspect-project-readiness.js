import { validateProject } from "./validate-project.js";
import { inspectProjectAssets } from "../assets/inspect-project-assets.js";

const record = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

function freezeReport(report) {
  return Object.freeze({
    ...report,
    summary: Object.freeze({ ...report.summary }),
    issues: Object.freeze(
      report.issues.map((issue) => Object.freeze({ ...issue })),
    ),
    assets: Object.freeze(
      report.assets.map((asset) =>
        Object.freeze({
          ...asset,
          issues: Object.freeze(
            asset.issues.map((issue) => Object.freeze({ ...issue })),
          ),
        }),
      ),
    ),
  });
}

/**
 * Build a deterministic, read-only diagnostics snapshot for an ELIHK project.
 *
 * This composes structural validation and asset-integrity checks without
 * changing project data or introducing UI, persistence, or runtime handles.
 * Invalid projects return structural diagnostics; asset checks are skipped
 * because their contract requires a valid project.
 */
export function inspectProjectReadiness(project, { maxAssetBytes } = {}) {
  const issues = [];
  let schemaValid = true;

  try {
    validateProject(project);
  } catch (error) {
    schemaValid = false;
    issues.push({
      code: "invalid-project",
      severity: "error",
      scope: "project",
      message: error.message,
    });
  }

  if (!record(project)) {
    return freezeReport({
      valid: false,
      complete: false,
      summary: {
        errors: issues.length,
        warnings: 0,
        info: 0,
        scenes: 0,
        layers: 0,
        assets: 0,
        referencedAssets: 0,
        unusedAssets: 0,
        totalEmbeddedBytes: 0,
      },
      issues,
      assets: [],
    });
  }

  const assets = Array.isArray(project.assets) ? project.assets : [];
  const scenes = Array.isArray(project.scenes) ? project.scenes : [];
  const sceneIds = new Set();
  const layerIds = new Set();
  const assetIds = new Set();
  let layerCount = 0;

  for (const asset of assets) {
    if (!asset?.id) continue;
    if (assetIds.has(asset.id)) {
      issues.push({
        code: "duplicate-asset-id",
        severity: "error",
        scope: "asset",
        assetId: asset.id,
        message: "Asset IDs must be unique.",
      });
    }
    assetIds.add(asset.id);
  }

  for (const scene of scenes) {
    if (!scene?.id) {
      issues.push({
        code: "scene-id-missing",
        severity: "error",
        scope: "scene",
        message: "A scene has no stable ID.",
      });
    } else if (sceneIds.has(scene.id)) {
      issues.push({
        code: "duplicate-scene-id",
        severity: "error",
        scope: "scene",
        sceneId: scene.id,
        message: "Scene IDs must be unique.",
      });
    } else {
      sceneIds.add(scene.id);
    }

    for (const layer of scene?.layers ?? []) {
      layerCount += 1;
      if (!layer?.id) {
        issues.push({
          code: "layer-id-missing",
          severity: "error",
          scope: "layer",
          sceneId: scene?.id ?? null,
          message: "A layer has no stable ID.",
        });
      } else if (layerIds.has(layer.id)) {
        issues.push({
          code: "duplicate-layer-id",
          severity: "error",
          scope: "layer",
          layerId: layer.id,
          sceneId: scene?.id ?? null,
          message: "Layer IDs must be unique across the project.",
        });
      } else {
        layerIds.add(layer.id);
      }
    }
  }

  let assetReport = null;
  if (schemaValid) {
    assetReport = inspectProjectAssets(
      project,
      maxAssetBytes === undefined ? {} : { maxAssetBytes },
    );
    for (const issue of assetReport.warnings) {
      const { assetId, code, severity, ...details } = issue;
      issues.push({
        code: "asset-" + code,
        severity,
        scope: "asset",
        ...(assetId ? { assetId } : {}),
        ...details,
      });
    }
  }

  const counts = {
    errors: issues.filter((issue) => issue.severity === "error").length,
    warnings: issues.filter((issue) => issue.severity === "warning").length,
    info: issues.filter((issue) => issue.severity === "info").length,
  };
  const totals = assetReport?.totals;
  return freezeReport({
    valid: schemaValid && counts.errors === 0,
    complete: schemaValid,
    summary: {
      ...counts,
      scenes: scenes.length,
      layers: layerCount,
      assets: assets.length,
      referencedAssets: totals?.referencedAssets ?? 0,
      unusedAssets: totals?.unusedAssets ?? 0,
      totalEmbeddedBytes: totals?.totalEmbeddedBytes ?? 0,
    },
    issues,
    assets:
      assetReport?.assets ??
      assets.map((asset) => ({
        id: asset?.id ?? null,
        name: asset?.name ?? null,
        mimeType: asset?.mimeType ?? null,
        kind: asset?.kind ?? null,
        bytes: null,
        referenceCount: 0,
        issues: [],
      })),
  });
}
