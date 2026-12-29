export const CURRENT_PROJECT_SCHEMA_VERSION = 2;

function normalizeTimeline(timeline) {
  if (!timeline || typeof timeline !== "object" || Array.isArray(timeline))
    return timeline;
  const durationFrames = timeline.durationFrames;
  const tracks = (timeline.tracks ?? []).map((track) =>
    track?.type === "media-track" && track.locked == null
      ? { ...track, locked: false }
      : track,
  );
  const normalizedTracks =
    !Array.isArray(timeline.tracks) ||
    tracks.some((track, index) => track !== timeline.tracks[index]);
  const needsWorkRange =
    timeline.workRange == null &&
    Number.isSafeInteger(durationFrames) &&
    durationFrames > 0;
  const needsAnimationTracks = timeline.animationTracks == null;
  if (needsWorkRange || normalizedTracks || needsAnimationTracks) {
    return {
      ...timeline,
      tracks,
      ...(needsAnimationTracks ? { animationTracks: [] } : {}),
      ...(needsWorkRange
        ? { workRange: { startFrame: 0, endFrameExclusive: durationFrames } }
        : {}),
    };
  }
  return timeline;
}

function normalizeAssets(assets = []) {
  return assets.map((asset) => {
    const embedded =
      typeof asset.data === "string" && asset.data.startsWith("data:");
    return {
      ...asset,
      kind:
        asset.kind ??
        (asset.mimeType === "image/svg+xml"
          ? "vector"
          : asset.mimeType?.startsWith("image/")
            ? "image"
            : asset.mimeType?.startsWith("audio/")
              ? "audio"
              : asset.mimeType?.startsWith("video/")
                ? "video"
                : asset.mimeType?.startsWith("font/")
                  ? "font"
                  : "binary"),
      ...(asset.source
        ? {}
        : {
            source: {
              id: "source:" + asset.id,
              kind: "embedded",
              availability: embedded ? "available" : "missing",
              locator: { type: "embedded" },
              mimeType: asset.mimeType ?? null,
              ...(Number.isSafeInteger(asset.size) && asset.size >= 0
                ? { size: asset.size }
                : {}),
              provenance: {
                originalName: asset.sourceName ?? asset.name ?? null,
                importedAt: asset.createdAt ?? null,
                migratedFromLegacyAsset: true,
                revision: 0,
              },
            },
          }),
    };
  });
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
      assets: normalizeAssets(project.assets),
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
    assets: normalizeAssets(project.assets),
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
