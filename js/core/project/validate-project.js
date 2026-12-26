import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validateScenePlateLayer(layer) {
  if (layer.scenePlateVersion !== 1) {
    throw new Error("Scene plate requires scenePlateVersion 1.");
  }
  for (const key of [
    "sourceLibrary",
    "sourceSceneId",
    "sourceKind",
    "rendererId",
  ]) {
    if (typeof layer[key] !== "string" || !layer[key].trim()) {
      throw new Error("Scene plate " + key + " must be a non-empty string.");
    }
  }
  if (!Number.isInteger(layer.rendererVersion) || layer.rendererVersion < 1) {
    throw new Error("Scene plate rendererVersion must be a positive integer.");
  }
  if (!isRecord(layer.parameters) || !isRecord(layer.paletteOverrides)) {
    throw new Error(
      "Scene plate parameters and paletteOverrides must be objects.",
    );
  }
  if (layer.effects != null) {
    try {
      normalizeRenderEffectStack(layer.effects);
    } catch (error) {
      throw new Error("Scene plate effects are invalid: " + error.message);
    }
  }
  if (
    layer.parameters.loopSeconds != null &&
    (!Number.isFinite(layer.parameters.loopSeconds) ||
      layer.parameters.loopSeconds <= 0)
  ) {
    throw new Error("Scene plate loopSeconds must be positive and finite.");
  }
  if (
    layer.paletteId !== null &&
    (typeof layer.paletteId !== "string" || !layer.paletteId.trim())
  ) {
    throw new Error(
      "Scene plate paletteId must be null or a non-empty string.",
    );
  }
  if (
    !Number.isInteger(layer.grainSeed) ||
    layer.grainSeed < 0 ||
    layer.grainSeed > 0xffffffff
  ) {
    throw new Error(
      "Scene plate grainSeed must be an unsigned 32-bit integer.",
    );
  }
  if (!Number.isInteger(layer.durationFrames) || layer.durationFrames < 1) {
    throw new Error("Scene plate durationFrames must be a positive integer.");
  }
  if (
    !isRecord(layer.timebase) ||
    !Number.isFinite(layer.timebase.fps) ||
    layer.timebase.fps <= 0 ||
    !Number.isInteger(layer.timebase.startFrame) ||
    layer.timebase.startFrame < 0
  ) {
    throw new Error(
      "Scene plate timebase requires positive FPS and a non-negative startFrame.",
    );
  }
  for (const key of ["x", "y", "width", "height"]) {
    if (!Number.isFinite(layer[key])) {
      throw new Error("Scene plate " + key + " must be finite.");
    }
  }
  if (layer.width <= 0 || layer.height <= 0) {
    throw new Error("Scene plate dimensions must be positive.");
  }
  if (
    !Number.isFinite(layer.opacity) ||
    layer.opacity < 0 ||
    layer.opacity > 1
  ) {
    throw new Error("Scene plate opacity must be between 0 and 1.");
  }
}

export function validateProject(project) {
  if (!project || typeof project !== "object" || Array.isArray(project))
    throw new TypeError("Project must be an object.");
  if (project.schemaVersion !== 1)
    throw new Error(
      "Unsupported project schema version: " +
        (project.schemaVersion ?? "missing") +
        ".",
    );
  if (typeof project.id !== "string" || !project.id.trim())
    throw new Error("Project id must be a non-empty string.");
  if (typeof project.name !== "string" || !project.name.trim())
    throw new Error("Project name must be a non-empty string.");
  if (!Array.isArray(project.assets) || !Array.isArray(project.scenes))
    throw new Error("Project assets and scenes must be arrays.");
  if (!project.timeline || !Array.isArray(project.timeline.tracks))
    throw new Error("Project timeline.tracks must be an array.");
  for (const scene of project.scenes) {
    if (!Array.isArray(scene?.layers)) continue;
    for (const layer of scene.layers) {
      if (layer?.type === "scene-plate") validateScenePlateLayer(layer);
    }
  }
  const s = project.settings;
  if (
    !s ||
    !Number.isInteger(s.width) ||
    s.width < 1 ||
    !Number.isInteger(s.height) ||
    s.height < 1 ||
    !Number.isFinite(s.fps) ||
    s.fps <= 0
  )
    throw new Error(
      "Project settings require positive dimensions and frame rate.",
    );
  return project;
}
