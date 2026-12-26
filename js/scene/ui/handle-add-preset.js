import { addLayer } from "../model/add-layer.js";
import { getSceneDefinition } from "../objects/get-scene-definition.js";
import { instantiatePreset } from "../presets/instantiate-preset.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleAddPreset({ presetId, project, setProject, onSelect }) {
  const preset = getSceneDefinition(presetId);
  if (!preset) throw new Error("Unknown scene preset: " + presetId);
  const scene = getActiveScene(project);
  const layer = instantiatePreset(preset, {
    x: Math.round((scene.width - preset.defaults.width) / 2),
    y: Math.round((scene.height - preset.defaults.height) / 2),
    name: preset.name + " " + String(scene.layers.length + 1).padStart(2, "0"),
  });
  setProject(updateActiveScene(project, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
