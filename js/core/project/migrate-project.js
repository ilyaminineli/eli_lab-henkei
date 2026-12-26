export function migrateProject(project) {
  if (!project || typeof project !== "object" || Array.isArray(project))
    throw new TypeError("Project must be an object.");
  if (project.schemaVersion !== 1) return project;
  const settings = { ...project.settings };
  if (!settings.aspectRatio) {
    const ratio = settings.width / settings.height;
    settings.aspectRatio =
      Math.abs(ratio - 16 / 9) < 0.002
        ? "16:9"
        : Math.abs(ratio - 4 / 3) < 0.002
          ? "4:3"
          : Math.abs(ratio - 1) < 0.002
            ? "1:1"
            : "custom";
  }
  return {
    ...project,
    format: "ELIHK",
    formatVersion: 1,
    settings,
    outputProfiles: project.outputProfiles ?? [],
    assets: (project.assets ?? []).map((asset) => ({
      ...asset,
      kind:
        asset.kind ?? (asset.mimeType?.includes("svg") ? "vector" : "image"),
    })),
    scenes: (project.scenes ?? []).map((scene) => ({
      ...scene,
      layers: (scene.layers ?? []).map((layer) => ({
        rotation: 0,
        ...layer,
        assetId: layer.assetId ?? null,
        ...(layer.type === "composition" &&
        layer.compositionType === "countdown" &&
        !layer.parameters?.sceneTemplateId
          ? { parameters: { ...layer.parameters, sceneTemplateId: "custom" } }
          : {}),
      })),
    })),
  };
}
