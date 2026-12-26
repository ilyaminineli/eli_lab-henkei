import { createScene } from "../../scene/model/create-scene.js";
import { createTestHubSceneSmartObject } from "../../scene/model/create-test-hub-smart-object.js";
import { createVectorPresetSmartObject } from "../../scene/model/create-vector-preset-smart-object.js";
import { createTestHubSceneEffectStack } from "../../render/presets/test-hub-scene-effects.js";
import { getSceneDefinition } from "../../scene/objects/get-scene-definition.js";
import { instantiatePreset } from "../../scene/presets/instantiate-preset.js";
import {
  createCompositionSmartObject,
  getCompositionInstanceOverrides,
} from "../../scene/model/create-composition-smart-object.js";

function legacySceneInstanceOverrides(layer, smartObject) {
  if (layer.instanceOverrides) return layer.instanceOverrides;
  const defaults = smartObject.defaults,
    overrides = {};
  if (layer.paletteId != null) overrides.paletteId = layer.paletteId;
  if (Object.keys(layer.paletteOverrides ?? {}).length)
    overrides.paletteOverrides = structuredClone(layer.paletteOverrides);
  const parameters = { ...(layer.parameters ?? {}) };
  if (parameters.loopSeconds === defaults.parameters.loopSeconds)
    delete parameters.loopSeconds;
  if (Object.keys(parameters).length) overrides.parameters = parameters;
  if (layer.grainSeed !== defaults.grainSeed)
    overrides.grainSeed = layer.grainSeed;
  if (
    Array.isArray(layer.effects) &&
    JSON.stringify(layer.effects) !==
      JSON.stringify(createTestHubSceneEffectStack())
  )
    overrides.effects = structuredClone(layer.effects);
  return overrides;
}

function legacyVectorInstanceOverrides(layer, source) {
  if (layer.instanceOverrides) return structuredClone(layer.instanceOverrides);
  const definition = source.defaults,
    overrides = {};
  const parameters = {};
  for (const [key, value] of Object.entries(layer.parameters ?? {})) {
    if (JSON.stringify(value) !== JSON.stringify(definition.defaults?.[key]))
      parameters[key] = structuredClone(value);
  }
  if (Object.keys(parameters).length) overrides.parameters = parameters;

  const palette = {};
  for (const [key, value] of Object.entries(layer.palette ?? {})) {
    if (JSON.stringify(value) !== JSON.stringify(definition.palette?.[key]))
      palette[key] = structuredClone(value);
  }
  if (Object.keys(palette).length) overrides.palette = palette;

  if (layer.fill != null && layer.fill !== definition.palette?.ink)
    overrides.fill = layer.fill;

  try {
    const generated = instantiatePreset(definition, {
      parameters: { ...definition.defaults, ...parameters },
      palette: { ...definition.palette, ...palette },
    });
    if (
      JSON.stringify(layer.elements ?? []) !==
      JSON.stringify(generated.elements)
    )
      overrides.elements = structuredClone(layer.elements ?? []);
  } catch {
    // Preserve existing source elements verbatim if a historical layer contains
    // a definition that the current preset validator no longer accepts.
    overrides.elements = structuredClone(layer.elements ?? []);
  }
  return overrides;
}

export function ensureProjectScene(project) {
  const scenes = project.scenes.length
    ? project.scenes
    : [
        createScene({
          width: project.settings.width,
          height: project.settings.height,
        }),
      ];
  const smartObjects = [...(project.smartObjects ?? [])];
  const scenesWithLinks = scenes.map((scene) => ({
    ...scene,
    layers: (scene.layers ?? []).map((layer) => {
      if (layer?.type === "scene-plate") {
        const smartObjectId =
          layer.smartObjectId ?? "smart-object/test-hub/" + layer.sourceSceneId;
        let smartObject = smartObjects.find(
          (item) => item.id === smartObjectId,
        );
        if (!smartObject) {
          smartObject = createTestHubSceneSmartObject(layer.sourceSceneId, {
            id: smartObjectId,
          });
          smartObjects.push(smartObject);
        } else if (smartObject.kind !== "test-hub-scene") {
          throw new Error(
            "Scene plate smartObjectId refers to a different source kind.",
          );
        }
        return {
          ...layer,
          smartObjectId,
          instanceOverrides: legacySceneInstanceOverrides(layer, smartObject),
        };
      }

      if (layer?.type === "composition") {
        const smartObjectId =
          layer.smartObjectId ??
          "smart-object/composition/" + layer.compositionType;
        let smartObject = smartObjects.find(
          (item) => item.id === smartObjectId,
        );
        if (!smartObject) {
          smartObject = createCompositionSmartObject(layer, {
            id: smartObjectId,
          });
          smartObjects.push(smartObject);
        } else if (
          smartObject.kind !== "composition-preset" ||
          smartObject.compositionType !== layer.compositionType
        ) {
          throw new Error(
            "Composition smartObjectId refers to an incompatible source.",
          );
        }
        return {
          ...layer,
          smartObjectId,
          instanceOverrides: layer.instanceOverrides
            ? structuredClone(layer.instanceOverrides)
            : getCompositionInstanceOverrides(layer, smartObject),
        };
      }
      if (layer?.type === "vector" && layer.presetId) {
        const preset = getSceneDefinition(layer.presetId);
        if (!preset) return layer;
        const smartObjectId =
          layer.smartObjectId ?? "smart-object/preset/" + preset.id;
        let smartObject = smartObjects.find(
          (item) => item.id === smartObjectId,
        );
        if (!smartObject) {
          smartObject = createVectorPresetSmartObject(preset, {
            id: smartObjectId,
          });
          smartObjects.push(smartObject);
        } else if (
          smartObject.kind !== "vector-preset" ||
          smartObject.sourcePresetId !== preset.id
        ) {
          throw new Error(
            "Vector preset smartObjectId refers to an incompatible source.",
          );
        }
        return {
          ...layer,
          smartObjectId,
          instanceOverrides: legacyVectorInstanceOverrides(layer, smartObject),
        };
      }
      return layer;
    }),
  }));
  return { ...project, scenes: scenesWithLinks, smartObjects };
}
