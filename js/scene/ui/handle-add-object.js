import { addLayer } from "../model/add-layer.js";
import { getObject } from "../objects/list-objects.js";
import { instantiatePreset } from "../presets/instantiate-preset.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";
export function handleAddObject({ objectId, project, setProject, onSelect }) {
  const definition = getObject(objectId);
  if (!definition) throw new Error("Unknown scene object: " + objectId);
  const scene = getActiveScene(project);
  const layer = instantiatePreset(definition, {
    x: Math.round((scene.width - definition.defaults.width) / 2),
    y: Math.round((scene.height - definition.defaults.height) / 2),
    name: definition.name + " " + String(scene.layers.length + 1).padStart(2, "0")
  });
  setProject(updateActiveScene(project, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
