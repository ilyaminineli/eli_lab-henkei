import { validateProject } from "./validate-project.js";

const record = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

export function inspectProject(project) {
  const issues = [];
  try {
    validateProject(project);
  } catch (error) {
    issues.push({
      code: "invalid-project",
      severity: "error",
      message: error.message,
    });
  }
  if (!record(project)) {
    return Object.freeze({
      valid: false,
      summary: Object.freeze({
        errors: issues.length,
        warnings: 0,
        scenes: 0,
        layers: 0,
        assets: 0,
      }),
      issues: Object.freeze(issues),
    });
  }

  const assets = Array.isArray(project.assets) ? project.assets : [];
  const scenes = Array.isArray(project.scenes) ? project.scenes : [];
  const assetIds = new Set();
  for (const asset of assets) {
    if (asset?.id && assetIds.has(asset.id))
      issues.push({
        code: "duplicate-asset-id",
        severity: "error",
        assetId: asset.id,
        message: "Asset IDs must be unique.",
      });
    if (asset?.id) assetIds.add(asset.id);
  }

  const sceneIds = new Set();
  const layerIds = new Set();
  let layerCount = 0;
  for (const scene of scenes) {
    if (!scene?.id)
      issues.push({
        code: "scene-id-missing",
        severity: "error",
        message: "A scene has no stable ID.",
      });
    else if (sceneIds.has(scene.id))
      issues.push({
        code: "duplicate-scene-id",
        severity: "error",
        sceneId: scene.id,
        message: "Scene IDs must be unique.",
      });
    else sceneIds.add(scene.id);

    for (const layer of scene?.layers ?? []) {
      layerCount += 1;
      if (!layer?.id)
        issues.push({
          code: "layer-id-missing",
          severity: "error",
          sceneId: scene?.id ?? null,
          message: "A layer has no stable ID.",
        });
      else if (layerIds.has(layer.id))
        issues.push({
          code: "duplicate-layer-id",
          severity: "error",
          layerId: layer.id,
          sceneId: scene?.id ?? null,
          message: "Layer IDs must be unique across the project.",
        });
      else layerIds.add(layer.id);
    }
  }

  const errors = issues.filter((issue) => issue.severity === "error").length;
  return Object.freeze({
    valid: errors === 0,
    summary: Object.freeze({
      errors,
      warnings: issues.filter((issue) => issue.severity === "warning").length,
      scenes: scenes.length,
      layers: layerCount,
      assets: assets.length,
    }),
    issues: Object.freeze(issues.map((issue) => Object.freeze(issue))),
  });
}
