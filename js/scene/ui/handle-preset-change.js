import { getSceneDefinition } from "../objects/get-scene-definition.js";
import { updatePresetLayer } from "../presets/update-preset-layer.js";
import { updateLayer } from "../model/update-layer.js";
import {
  resolveVectorPresetSmartObject,
  findVectorPresetSmartObject,
} from "../model/create-vector-preset-smart-object.js";
import { validatePresetParameters } from "../presets/validate-preset-parameters.js";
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

  if (layer.smartObjectId) {
    const source = findVectorPresetSmartObject(project, layer.smartObjectId);
    const resolved = resolveVectorPresetSmartObject(project, layer);
    if (!source || !resolved)
      throw new Error("Linked preset source is unavailable.");
    const overrides = structuredClone(layer.instanceOverrides ?? {});
    if (kind === "palette") {
      const palette = { ...(overrides.palette ?? {}) };
      if (value === source.defaults.palette[property]) delete palette[property];
      else palette[property] = value;
      if (Object.keys(palette).length) overrides.palette = palette;
      else delete overrides.palette;
    } else {
      const parameters = { ...resolved.settings.parameters, [property]: value };
      validatePresetParameters(source.defaults, parameters);
      const parameterOverrides = { ...(overrides.parameters ?? {}) };
      if (value === source.defaults.defaults[property])
        delete parameterOverrides[property];
      else parameterOverrides[property] = value;
      if (Object.keys(parameterOverrides).length)
        overrides.parameters = parameterOverrides;
      else delete overrides.parameters;
    }
    setProject(
      updateActiveScene(
        project,
        updateLayer(scene, layerId, {
          instanceOverrides: overrides,
        }),
      ),
    );
    return;
  }

  const changes =
    kind === "palette"
      ? { palette: { [property]: value } }
      : { parameters: { [property]: value } };
  const nextLayer = updatePresetLayer(layer, preset, changes);
  setProject(
    updateActiveScene(project, updateLayer(scene, layerId, nextLayer)),
  );
}
