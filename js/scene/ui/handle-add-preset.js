import { addLayer } from "../model/add-layer.js";
import { getSceneDefinition } from "../objects/get-scene-definition.js";
import { ensureVectorPresetSmartObject } from "../model/create-vector-preset-smart-object.js";
import { instantiatePreset } from "../presets/instantiate-preset.js";
import { getActiveScene } from "./get-active-scene.js";
import { updateActiveScene } from "./update-active-scene.js";

function initialParametersFor(preset, scene) {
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
  return parameters;
}

export function handleAddPreset({ presetId, project, setProject, onSelect }) {
  const preset = getSceneDefinition(presetId);
  if (!preset) throw new Error("Unknown scene preset: " + presetId);
  const scene = getActiveScene(project);
  const linked = ensureVectorPresetSmartObject(project, preset, {
    initialParameters: initialParametersFor(preset, scene),
  });
  const definition = linked.smartObject.defaults;
  const layer = {
    ...instantiatePreset(definition, {
      x: 0,
      y: 0,
      parameters: definition.defaults,
      palette: definition.palette,
      name:
        definition.name +
        " " +
        String(scene.layers.length + 1).padStart(2, "0"),
    }),
    smartObjectId: linked.smartObject.id,
    instanceOverrides: {},
  };
  setProject(updateActiveScene(linked.project, addLayer(scene, layer)));
  onSelect(layer.id);
  return layer;
}
