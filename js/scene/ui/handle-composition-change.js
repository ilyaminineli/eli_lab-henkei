import { updateLayer } from "../model/update-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { findLayer } from "./find-layer.js";
import { updateActiveScene } from "./update-active-scene.js";
import { validateProject } from "../../core/project/validate-project.js";

function setPath(target, path, value) {
  const parts = path.split(".");
  if (parts[0] !== "parameters" || parts.some((part) => !/^[A-Za-z][A-Za-z0-9_-]*$/.test(part))) {
    throw new RangeError("Unsupported composition property path.");
  }
  let current = target;
  for (const part of parts.slice(0, -1)) {
    if (!current[part] || typeof current[part] !== "object" || Array.isArray(current[part])) current[part] = {};
    current = current[part];
  }
  current[parts.at(-1)] = value;
}

export function handleCompositionChange({ project, setProject, layerId, key, value }) {
  const scene = getActiveScene(project);
  const layer = findLayer(scene, layerId);
  if (!layer || layer.type !== "composition") {
    throw new Error("Select a Test Hub composition layer before editing its parameters.");
  }
  const parameters = structuredClone(layer.parameters ?? {});
  setPath({ parameters }, key, value);
  const patch = { parameters };
  if (key === "parameters.durationSeconds") {
    const seconds = Number(value);
    const maximumDuration = layer.compositionType === "text" ? 120 : 3600;
    if (!Number.isFinite(seconds) || seconds < 2 || seconds > maximumDuration) {
      throw new RangeError("Composition duration must be between 2 and 3600 seconds.");
    }
    patch.durationFrames = Math.max(1, Math.round(seconds * Number(layer.timebase?.fps ?? project.settings.fps)));
  }
  const nextScene = updateLayer(scene, layerId, patch);
  const nextProject = updateActiveScene(project, nextScene);
  validateProject(nextProject);
  setProject(nextProject);
  return findLayer(nextScene, layerId);
}
