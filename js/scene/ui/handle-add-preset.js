import { addLayer } from "../model/add-layer.js";
import { getSceneDefinition } from "../objects/get-scene-definition.js";
import { instantiatePreset } from "../presets/instantiate-preset.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleAddPreset({ presetId, project, setProject, onSelect }) {
  const preset = getSceneDefinition(presetId);
  if (!preset) throw new Error("Unknown scene preset: " + presetId);
  const scene = getActiveScene(project);
  const baseWidth = Number(preset.defaults.width ?? scene.width);
  const baseHeight = Number(preset.defaults.height ?? scene.height);
  const scale = Math.min(scene.width / baseWidth, scene.height / baseHeight);
  const parameters = {
    ...preset.defaults,
    width: scene.width,
    height: scene.height,
  };
  for (const [key, value] of Object.entries(preset.defaults)) {
    if (key !== "width" && key !== "height" && typeof value === "number") {
      parameters[key] = Math.max(1, Math.round(value * scale));
    }
  }
  const layer = instantiatePreset(preset, {
    x: 0,
    y: 0,
    parameters,
    name: preset.name + " " + String(scene.layers.length + 1).padStart(2, "0"),
  });
  setProject(updateActiveScene(project, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
