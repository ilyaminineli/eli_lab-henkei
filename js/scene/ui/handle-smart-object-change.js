import { SMART_OBJECT_BLEND_MODES, TEST_HUB_SCENE_PASSES } from "../model/create-test-hub-smart-object.js";
import { COLOR_ROLES, isScenePlateColor } from "./handle-scene-plate-change.js";
import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import { validatePreset } from "../presets/validate-preset.js";
import { validatePresetParameters } from "../presets/validate-preset-parameters.js";

const PASS_IDS = new Set(TEST_HUB_SCENE_PASSES.map((pass) => pass.id));

function updateVectorPresetSource(source, key, value) {
  if (key === "name") {
    const name = String(value ?? "").trim();
    if (!name || name.length > 120) throw new RangeError("Source name must contain 1–120 characters.");
    const defaults = { ...source.defaults, name };
    validatePreset(defaults);
    return { ...source, name, defaults };
  }

  const defaults = structuredClone(source.defaults);
  if (key === "definition.elements") {
    let elements;
    try {
      elements = typeof value === "string" ? JSON.parse(value) : structuredClone(value);
    } catch (error) {
      throw new SyntaxError("Source elements must be valid JSON: " + error.message);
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
    if (!Object.hasOwn(defaults.palette ?? {}, role)) throw new RangeError("Unknown source palette role: " + role);
    const color = String(value ?? "").trim();
    if (!isScenePlateColor(color)) throw new TypeError("Enter a valid CSS color value.");
    defaults.palette[role] = color;
  } else {
    throw new RangeError("Unsupported vector preset source property: " + key);
  }
  const candidate = { ...defaults, id: source.sourcePresetId };
  validatePreset(candidate);
  validatePresetParameters(candidate, candidate.defaults);
  return { ...source, defaults };
}

function updateTestHubSceneSource(source, key, value) {
  if (key === "name") {
    const name = String(value ?? "").trim();
    if (!name || name.length > 120) throw new RangeError("Source name must contain 1–120 characters.");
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
    if (!Number.isFinite(loopSeconds) || loopSeconds < 0.1 || loopSeconds > 3600)
      throw new RangeError("Loop duration must be between 0.1 and 3600 seconds.");
    defaults.parameters = { ...defaults.parameters, loopSeconds };
  } else if (key === "grainSeed") {
    const grainSeed = Number(value);
    if (!Number.isInteger(grainSeed) || grainSeed < 0 || grainSeed > 0xffffffff)
      throw new RangeError("Grain seed must be an unsigned 32-bit integer.");
    defaults.grainSeed = grainSeed;
  } else if (key.startsWith("paletteOverrides.")) {
    const role = key.slice("paletteOverrides.".length);
    if (!COLOR_ROLES.has(role)) throw new RangeError("Unknown palette role: " + role);
    const color = String(value ?? "").trim();
    const paletteOverrides = { ...(defaults.paletteOverrides ?? {}) };
    if (!color) delete paletteOverrides[role];
    else {
      if (!isScenePlateColor(color)) throw new TypeError("Enter a valid CSS color value.");
      paletteOverrides[role] = color;
    }
    defaults.paletteOverrides = paletteOverrides;
  } else if (key.startsWith("passes.")) {
    const [, passId, property] = key.split(".");
    if (!PASS_IDS.has(passId) || !["visible", "opacity", "blendMode"].includes(property))
      throw new RangeError("Unsupported source pass property: " + key);
    const pass = { ...(defaults.passes?.[passId] ?? {}) };
    if (property === "visible") {
      if (typeof value !== "boolean") throw new TypeError("Pass visibility must be boolean.");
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

export function handleSmartObjectChange({ project, setProject, smartObjectId, key, value }) {
  const objects = project?.smartObjects ?? [];
  const index = objects.findIndex((item) => item.id === smartObjectId);
  if (index < 0) throw new RangeError("Linked smart object was not found.");
  const source = objects[index];
  if (source.version !== 1) throw new TypeError("Unsupported smart-object source version.");

  let nextSource;
  if (source.kind === "test-hub-scene" && source.sourceLibrary === "test-hub") {
    nextSource = updateTestHubSceneSource(source, key, value);
  } else if (source.kind === "vector-preset" && source.sourceLibrary === "henkei-presets") {
    nextSource = updateVectorPresetSource(source, key, value);
  } else {
    throw new TypeError("This smart-object source is not editable here.");
  }

  const smartObjects = objects.map((item, itemIndex) => itemIndex === index ? nextSource : item);
  const nextProject = { ...project, smartObjects };
  setProject(nextProject);
  return nextSource;
}
