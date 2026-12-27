export const CURRENT_PROJECT_SCHEMA_VERSION = 2;

function normalizeTimeline(timeline) {
  if (!timeline || typeof timeline !== "object" || Array.isArray(timeline))
    return timeline;
  const durationFrames = timeline.durationFrames;
  if (
    timeline.workRange == null &&
    Number.isSafeInteger(durationFrames) &&
    durationFrames > 0
  ) {
    return {
      ...timeline,
      workRange: { startFrame: 0, endFrameExclusive: durationFrames },
    };
  }
  return timeline;
}

export function migrateProject(project) {
  if (!project || typeof project !== "object" || Array.isArray(project))
    throw new TypeError("Project must be an object.");

  if (project.schemaVersion === CURRENT_PROJECT_SCHEMA_VERSION) {
    return {
      ...project,
      format: project.format ?? "ELIHK",
      formatVersion: 2,
      timeline: normalizeTimeline(project.timeline),
    };
  }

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

  // ELIHK v1 stores every layer in a flat, ordered scene.layers array.
  // The v2 migration deliberately keeps that root order and identity intact.
  // A group is introduced only when a v2 document explicitly contains one.
  return {
    ...project,
    schemaVersion: CURRENT_PROJECT_SCHEMA_VERSION,
    format: "ELIHK",
    formatVersion: 2,
    settings,
    outputProfiles: project.outputProfiles ?? [],
    timeline: normalizeTimeline(project.timeline),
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
