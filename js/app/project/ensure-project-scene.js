import { createScene } from "../../scene/model/create-scene.js";
import { createTestHubSceneSmartObject } from "../../scene/model/create-test-hub-smart-object.js";
import { createTestHubSceneEffectStack } from "../../render/presets/test-hub-scene-effects.js";
function legacyInstanceOverrides(layer, smartObject) {
  if (layer.instanceOverrides) return layer.instanceOverrides;
  const defaults = smartObject.defaults;
  const overrides = {};
  if (layer.paletteId != null) overrides.paletteId = layer.paletteId;
  if (Object.keys(layer.paletteOverrides ?? {}).length) overrides.paletteOverrides = structuredClone(layer.paletteOverrides);
  const parameters = { ...(layer.parameters ?? {}) };
  if (parameters.loopSeconds === defaults.parameters.loopSeconds) delete parameters.loopSeconds;
  if (Object.keys(parameters).length) overrides.parameters = parameters;
  if (layer.grainSeed !== defaults.grainSeed) overrides.grainSeed = layer.grainSeed;
  if (Array.isArray(layer.effects) &&
      JSON.stringify(layer.effects) !== JSON.stringify(createTestHubSceneEffectStack())) {
    overrides.effects = structuredClone(layer.effects);
  }
  return overrides;
}
export function ensureProjectScene(project) {
  const scenes = project.scenes.length ? project.scenes : [
    createScene({ width: project.settings.width, height: project.settings.height }),
  ];
  const smartObjects = [...(project.smartObjects ?? [])];
  const scenesWithLinks = scenes.map((scene) => ({
    ...scene,
    layers: (scene.layers ?? []).map((layer) => {
      if (layer?.type !== "scene-plate") return layer;
      const smartObjectId = layer.smartObjectId ?? "smart-object/test-hub/" + layer.sourceSceneId;
      let smartObject = smartObjects.find((item) => item.id === smartObjectId);
      if (!smartObject) {
        smartObject = createTestHubSceneSmartObject(layer.sourceSceneId, { id: smartObjectId });
        smartObjects.push(smartObject);
      }
      return { ...layer, smartObjectId, instanceOverrides: legacyInstanceOverrides(layer, smartObject) };
    }),
  }));
  return { ...project, scenes: scenesWithLinks, smartObjects };
}
