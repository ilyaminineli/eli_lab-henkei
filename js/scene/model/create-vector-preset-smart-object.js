import { instantiatePreset } from "../presets/instantiate-preset.js";
import { validatePreset } from "../presets/validate-preset.js";
import { validatePresetParameters } from "../presets/validate-preset-parameters.js";

const SOURCE_LIBRARY = "henkei-presets";
const RENDERER_ID = "henkei-vector-preset";
const RENDERER_VERSION = 1;

function clone(value) {
  return structuredClone(value);
}

function validateDefinition(definition) {
  validatePreset(definition);
  if (
    !definition.defaults ||
    typeof definition.defaults !== "object" ||
    Array.isArray(definition.defaults)
  )
    throw new TypeError("Vector preset source defaults must be an object.");
  if (
    !definition.parameters ||
    typeof definition.parameters !== "object" ||
    Array.isArray(definition.parameters)
  )
    throw new TypeError(
      "Vector preset source parameter schema must be an object.",
    );
  if (
    !definition.palette ||
    typeof definition.palette !== "object" ||
    Array.isArray(definition.palette)
  )
    throw new TypeError("Vector preset source palette must be an object.");
  validatePresetParameters(definition, definition.defaults);
  for (const [role, value] of Object.entries(definition.palette)) {
    if (typeof value !== "string" || !value.trim())
      throw new TypeError(
        "Vector preset palette values must be non-empty strings: " + role,
      );
  }
  return true;
}

export function createVectorPresetSmartObject(
  preset,
  { id, initialParameters } = {},
) {
  validateDefinition(preset);
  const definition = clone(preset);
  if (initialParameters) {
    definition.defaults = {
      ...definition.defaults,
      ...clone(initialParameters),
    };
    validatePresetParameters(definition, definition.defaults);
  }
  return {
    id: id ?? "smart-object/preset/" + preset.id,
    type: "smart-object",
    version: 1,
    kind: "vector-preset",
    name: definition.name,
    sourceLibrary: SOURCE_LIBRARY,
    sourcePresetId: definition.id,
    rendererId: RENDERER_ID,
    rendererVersion: RENDERER_VERSION,
    defaults: definition,
  };
}

export function findVectorPresetSmartObject(project, id) {
  return (
    (project?.smartObjects ?? []).find(
      (item) => item.id === id && item.kind === "vector-preset",
    ) ?? null
  );
}

export function ensureVectorPresetSmartObject(project, preset, options = {}) {
  const id = "smart-object/preset/" + preset.id;
  const existing = findVectorPresetSmartObject(project, id);
  if (existing) return { project, smartObject: existing };
  const smartObject = createVectorPresetSmartObject(preset, { ...options, id });
  return {
    project: {
      ...project,
      smartObjects: [...(project.smartObjects ?? []), smartObject],
    },
    smartObject,
  };
}

export function resolveVectorPresetSmartObject(project, layer) {
  if (!layer?.smartObjectId || layer.type !== "vector") return null;
  const smartObject = findVectorPresetSmartObject(project, layer.smartObjectId);
  if (
    !smartObject ||
    smartObject.sourcePresetId !== layer.presetId ||
    smartObject.rendererId !== RENDERER_ID ||
    smartObject.rendererVersion !== RENDERER_VERSION
  )
    return null;

  const definition = smartObject.defaults;
  const overrides = layer.instanceOverrides ?? {};
  const parameters = {
    ...definition.defaults,
    ...(overrides.parameters ?? {}),
  };
  const palette = { ...definition.palette, ...(overrides.palette ?? {}) };
  const preset = { ...definition, defaults: parameters, palette };
  const generated = instantiatePreset(preset, {
    x: layer.x,
    y: layer.y,
    name: layer.name,
    parameters,
    palette,
  });
  const elements = Array.isArray(overrides.elements)
    ? clone(overrides.elements)
    : generated.elements;
  return {
    smartObject,
    settings: { parameters, palette, elements },
    layer: {
      ...layer,
      parameters,
      palette,
      elements,
      sourceWidth: generated.width,
      sourceHeight: generated.height,
      fill: Object.hasOwn(overrides, "fill")
        ? overrides.fill
        : (palette.ink ?? layer.fill),
    },
  };
}
