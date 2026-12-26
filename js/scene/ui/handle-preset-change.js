import { getSceneDefinition } from "../objects/get-scene-definition.js";
import { updatePresetLayer } from "../presets/update-preset-layer.js";
import { updateLayer } from "../model/update-layer.js";
import { getActiveScene } from "./get-active-scene.js";
import { findLayer } from "./find-layer.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handlePresetChange({
  project,
  setProject,
  layerId,
  key,
  value,
}) {
  const scene = getActiveScene(project);
  const layer = findLayer(scene, layerId);
  if (!layer || layer.type !== "vector") return;
  const preset = getSceneDefinition(layer.presetId);
  if (!preset) return;
  const [kind, property] = key.split(":");
  const changes =
    kind === "palette"
      ? { palette: { [property]: value } }
      : { parameters: { [property]: value } };
  const nextLayer = updatePresetLayer(layer, preset, changes);
  setProject(
    updateActiveScene(project, updateLayer(scene, layerId, nextLayer)),
  );
}
