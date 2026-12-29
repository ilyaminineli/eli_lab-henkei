import {
  SMART_OBJECT_BLEND_MODES,
  TEST_HUB_SCENE_PASSES,
} from "../model/create-test-hub-smart-object.js";
import { COLOR_ROLES, isScenePlateColor } from "./handle-scene-plate-change.js";
import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import { validatePreset } from "../presets/validate-preset.js";
import { validatePresetParameters } from "../presets/validate-preset-parameters.js";
import { createCompositionLayer } from "../model/create-composition-layer.js";
import { TEST_HUB_COUNTDOWN_PRESETS } from "../../render/presets/test-hub-countdown-presets.js";
import { TEST_HUB_COUNTDOWN_SCENE_TEMPLATES } from "../../render/presets/test-hub-countdown-scenes.js";
import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import { validateProject } from "../../core/project/validate-project.js";
import { resolveVectorPresetSmartObject } from "../model/create-vector-preset-smart-object.js";
import { resolveCompositionSmartObject } from "../model/create-composition-smart-object.js";
import {
  resolveSvgComposerVectorSmartObject,
  validateSvgComposerVectorSmartObject,
} from "../model/create-svg-composer-vector-smart-object.js";

const PASS_IDS = new Set(TEST_HUB_SCENE_PASSES.map((pass) => pass.id));

function updateVectorPresetSource(source, key, value) {
  if (key === "name") {
    const name = String(value ?? "").trim();
    if (!name || name.length > 120)
      throw new RangeError("Source name must contain 1–120 characters.");
    const defaults = { ...source.defaults, name };
    validatePreset(defaults);
    return { ...source, name, defaults };
  }

  const defaults = structuredClone(source.defaults);
  if (key === "definition.elements") {
    let elements;
    try {
      elements =
        typeof value === "string" ? JSON.parse(value) : structuredClone(value);
    } catch (error) {
      throw new SyntaxError(
        "Source elements must be valid JSON: " + error.message,
      );
    }
    const candidate = { ...defaults, elements };
    validatePreset(candidate);
    validatePresetParameters(candidate, candidate.defaults);
    defaults.elements = elements;
  } else if (key.startsWith("definition.defaults.")) {
    const property = key.slice("definition.defaults.".length);
    if (!Object.hasOwn(defaults.parameters ?? {}, property)) {
      throw new RangeError("Unknown source parameter: " + property);
    }
    defaults.defaults[property] = value;
    validatePresetParameters(defaults, defaults.defaults);
  } else if (key.startsWith("definition.palette.")) {
    const role = key.slice("definition.palette.".length);
    if (!Object.hasOwn(defaults.palette ?? {}, role))
      throw new RangeError("Unknown source palette role: " + role);
    const color = String(value ?? "").trim();
    if (!isScenePlateColor(color))
      throw new TypeError("Enter a valid CSS color value.");
    defaults.palette[role] = color;
  } else {
    throw new RangeError("Unsupported vector preset source property: " + key);
  }
  const candidate = { ...defaults, id: source.sourcePresetId };
  validatePreset(candidate);
  validatePresetParameters(candidate, candidate.defaults);
  return { ...source, defaults };
}

function updateSvgComposerVectorSource(source, key, value) {
  if (key === "name") {
    const name = String(value ?? "").trim();
    if (!name || name.length > 120)
      throw new RangeError("Source name must contain 1–120 characters.");
    return { ...source, name };
  }
  const property =
    key === "definition.elements"
      ? "elements"
      : key === "definition.definitions" && source.rendererVersion >= 3
        ? "definitions"
        : null;
  if (!property)
    throw new RangeError(
      "Unsupported SVG Composer vector source property: " + key,
    );
  let parsed;
  try {
    parsed =
      typeof value === "string" ? JSON.parse(value) : structuredClone(value);
  } catch (error) {
    throw new SyntaxError(
      "Source " + property + " must be valid JSON: " + error.message,
    );
  }
  const candidate = {
    ...source,
    defaults: { ...structuredClone(source.defaults), [property]: parsed },
  };
  validateSvgComposerVectorSmartObject(candidate);
  return candidate;
}

function updateTestHubSceneSource(source, key, value) {
  if (key === "name") {
    const name = String(value ?? "").trim();
    if (!name || name.length > 120)
      throw new RangeError("Source name must contain 1–120 characters.");
    return { ...source, name };
  }
  const defaults = structuredClone(source.defaults);
  if (key === "paletteId") {
    const paletteId = value === "" || value == null ? null : String(value);
    if (paletteId !== null && !Object.hasOwn(testHubPalettes, paletteId))
      throw new RangeError("Choose a registered Test Hub palette.");
    defaults.paletteId = paletteId;
  } else if (key === "parameters.loopSeconds") {
    const loopSeconds = Number(value);
    if (
      !Number.isFinite(loopSeconds) ||
      loopSeconds < 0.1 ||
      loopSeconds > 3600
    )
      throw new RangeError(
        "Loop duration must be between 0.1 and 3600 seconds.",
      );
    defaults.parameters = { ...defaults.parameters, loopSeconds };
  } else if (key === "grainSeed") {
    const grainSeed = Number(value);
    if (!Number.isInteger(grainSeed) || grainSeed < 0 || grainSeed > 0xffffffff)
      throw new RangeError("Grain seed must be an unsigned 32-bit integer.");
    defaults.grainSeed = grainSeed;
  } else if (key.startsWith("paletteOverrides.")) {
    const role = key.slice("paletteOverrides.".length);
    if (!COLOR_ROLES.has(role))
      throw new RangeError("Unknown palette role: " + role);
    const color = String(value ?? "").trim();
    const paletteOverrides = { ...(defaults.paletteOverrides ?? {}) };
    if (!color) delete paletteOverrides[role];
    else {
      if (!isScenePlateColor(color))
        throw new TypeError("Enter a valid CSS color value.");
      paletteOverrides[role] = color;
    }
    defaults.paletteOverrides = paletteOverrides;
  } else if (key.startsWith("passes.")) {
    const [, passId, property] = key.split(".");
    if (
      !PASS_IDS.has(passId) ||
      !["visible", "opacity", "blendMode"].includes(property)
    )
      throw new RangeError("Unsupported source pass property: " + key);
    const pass = { ...(defaults.passes?.[passId] ?? {}) };
    if (property === "visible") {
      if (typeof value !== "boolean")
        throw new TypeError("Pass visibility must be boolean.");
      pass.visible = value;
    } else if (property === "opacity") {
      const opacity = Number(value);
      if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1)
        throw new RangeError("Pass opacity must be between 0 and 1.");
      pass.opacity = opacity;
    } else {
      const blendMode = String(value);
      if (!SMART_OBJECT_BLEND_MODES.includes(blendMode))
        throw new RangeError("Unsupported Canvas blend mode: " + blendMode);
      pass.blendMode = blendMode;
    }
    defaults.passes = { ...defaults.passes, [passId]: pass };
  } else {
    throw new RangeError("Unsupported smart-object source property: " + key);
  }
  return { ...source, defaults };
}

function setCompositionParameter(parameters, path, value) {
  const parts = path.split(".");
  if (
    parts[0] !== "parameters" ||
    parts.some((part) => !/^[A-Za-z][A-Za-z0-9_-]*$/.test(part))
  )
    throw new RangeError("Unsupported composition source parameter path.");
  let current = parameters;
  for (const part of parts.slice(1, -1)) {
    if (
      !current[part] ||
      typeof current[part] !== "object" ||
      Array.isArray(current[part])
    )
      current[part] = {};
    current = current[part];
  }
  current[parts.at(-1)] = value;
}

function updateCompositionPresetSource(source, key, value) {
  if (key === "name") {
    const name = String(value ?? "").trim();
    if (!name || name.length > 120)
      throw new RangeError("Source name must contain 1–120 characters.");
    return { ...source, name };
  }
  const defaults = structuredClone(source.defaults);
  if (key === "definition.effects") {
    let effects;
    try {
      effects =
        typeof value === "string" ? JSON.parse(value) : structuredClone(value);
    } catch (error) {
      throw new SyntaxError(
        "Source effects must be valid JSON: " + error.message,
      );
    }
    defaults.effects = normalizeRenderEffectStack(effects);
  } else if (key.startsWith("parameters.")) {
    const parameters = structuredClone(defaults.parameters);
    if (
      source.compositionType === "countdown" &&
      key === "parameters.targetUtc"
    ) {
      if (
        !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(
          String(value).trim(),
        )
      )
        throw new RangeError(
          "Target must be ISO-8601 with an explicit Z or UTC offset.",
        );
      const timestamp = Date.parse(value);
      if (!Number.isSafeInteger(timestamp))
        throw new RangeError("Target timestamp is invalid.");
      parameters.targetEpochMs = timestamp;
      parameters.sceneTemplateId = "custom";
    } else if (
      source.compositionType === "countdown" &&
      key === "parameters.sceneTemplateId"
    ) {
      const template = TEST_HUB_COUNTDOWN_SCENE_TEMPLATES[value];
      if (!template)
        throw new RangeError(
          "Unknown Test Hub countdown scene template: " + value,
        );
      Object.assign(parameters, template.parameters, {
        sceneTemplateId: value,
      });
    } else {
      setCompositionParameter(parameters, key, value);
      if (source.compositionType === "countdown")
        parameters.sceneTemplateId = "custom";
    }
    if (
      source.compositionType === "countdown" &&
      key === "parameters.presetId"
    ) {
      const preset = TEST_HUB_COUNTDOWN_PRESETS[value];
      if (!preset)
        throw new RangeError("Unknown Test Hub countdown preset: " + value);
      parameters.paletteId = preset.palette;
      parameters.format = preset.display_format;
      parameters.introSeconds = preset.intro_seconds ?? 0;
      parameters.outroSeconds = preset.outro_seconds ?? 0;
    }
    defaults.parameters = parameters;
  } else {
    throw new RangeError("Unsupported composition source property: " + key);
  }
  createCompositionLayer(source.compositionType, {
    fps: 30,
    parameters: defaults.parameters,
    effects: defaults.effects,
  });
  return { ...source, defaults };
}

export function handleSmartObjectChange({
  project,
  setProject,
  smartObjectId,
  key,
  value,
}) {
  const objects = project?.smartObjects ?? [];
  const index = objects.findIndex((item) => item.id === smartObjectId);
  if (index < 0) throw new RangeError("Linked smart object was not found.");
  const source = objects[index];
  if (source.version !== 1)
    throw new TypeError("Unsupported smart-object source version.");

  let nextSource;
  if (source.kind === "test-hub-scene" && source.sourceLibrary === "test-hub") {
    nextSource = updateTestHubSceneSource(source, key, value);
  } else if (
    source.kind === "vector-preset" &&
    source.sourceLibrary === "henkei-presets"
  ) {
    nextSource = updateVectorPresetSource(source, key, value);
  } else if (
    source.kind === "svg-composer-vector" &&
    source.sourceLibrary === "svg-composer"
  ) {
    nextSource = updateSvgComposerVectorSource(source, key, value);
  } else if (
    source.kind === "composition-preset" &&
    source.sourceLibrary === "test-hub"
  ) {
    nextSource = updateCompositionPresetSource(source, key, value);
  } else {
    throw new TypeError("This smart-object source is not editable here.");
  }

  const smartObjects = objects.map((item, itemIndex) =>
    itemIndex === index ? nextSource : item,
  );
  const sourceProject = { ...project, smartObjects };
  const scenes = sourceProject.scenes.map((scene) => ({
    ...scene,
    layers: scene.layers.map((layer) => {
      if (layer.smartObjectId !== smartObjectId) return layer;
      if (layer.type === "vector") {
        const resolved =
          resolveVectorPresetSmartObject(sourceProject, layer) ??
          resolveSvgComposerVectorSmartObject(sourceProject, layer);
        return resolved ? { ...layer, ...resolved.layer } : layer;
      }
      if (layer.type === "composition") {
        const resolved = resolveCompositionSmartObject(sourceProject, layer);
        return resolved
          ? {
              ...layer,
              parameters: resolved.layer.parameters,
              effects: resolved.layer.effects,
              durationFrames: resolved.layer.durationFrames,
            }
          : layer;
      }
      return layer;
    }),
  }));
  const nextProject = { ...sourceProject, scenes };
  validateProject(nextProject);
  setProject(nextProject);
  return nextSource;
}
