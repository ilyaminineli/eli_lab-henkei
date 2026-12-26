import { normalizeRenderEffectStack } from "../../render/effects/normalize-render-effect-stack.js";
import {
  TEST_HUB_COMPOSITION_TYPES,
  createCompositionLayer,
} from "./create-composition-layer.js";

const SOURCE_LIBRARY = "test-hub";
const SOURCE_RENDERER = "test-hub-composition-source";
const SOURCE_RENDERER_VERSION = 1;

function clone(value) {
  return structuredClone(value);
}
function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function mergeRecords(base, override) {
  if (!isRecord(base) || !isRecord(override)) return clone(override ?? base);
  const result = clone(base);
  for (const [key, value] of Object.entries(override)) {
    result[key] =
      isRecord(value) && isRecord(base[key])
        ? mergeRecords(base[key], value)
        : clone(value);
  }
  return result;
}
function difference(value, base) {
  if (isRecord(value) && isRecord(base)) {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (!Object.hasOwn(base, key)) result[key] = clone(item);
      else {
        const nested = difference(item, base[key]);
        if (nested !== undefined) result[key] = nested;
      }
    }
    return Object.keys(result).length ? result : undefined;
  }
  return JSON.stringify(value) === JSON.stringify(base)
    ? undefined
    : clone(value);
}
export function compositionDurationFrames(compositionType, parameters, fps) {
  const seconds =
    compositionType === "countdown"
      ? Number(parameters.introSeconds ?? 0) +
        Number(parameters.countdownSeconds ?? 0) +
        Number(parameters.holdSeconds ?? 0) +
        Number(parameters.outroSeconds ?? 0)
      : Number(parameters.durationSeconds ?? 8);
  if (
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    !Number.isFinite(fps) ||
    fps <= 0
  )
    throw new RangeError(
      "Composition source duration and FPS must be positive and finite.",
    );
  return Math.max(1, Math.round(seconds * fps));
}
function validateSource(source) {
  const descriptor = TEST_HUB_COMPOSITION_TYPES[source.compositionType];
  if (
    !descriptor ||
    source.sourceLibrary !== SOURCE_LIBRARY ||
    source.rendererId !== SOURCE_RENDERER ||
    source.rendererVersion !== SOURCE_RENDERER_VERSION ||
    source.defaults?.rendererId !== descriptor.rendererId ||
    source.defaults?.rendererVersion !== descriptor.rendererVersion
  )
    throw new TypeError("Composition preset source identity is unsupported.");
  const generated = createCompositionLayer(source.compositionType, {
    fps: 30,
    parameters: source.defaults.parameters,
    effects: source.defaults.effects,
  });
  if (
    !isRecord(source.defaults.parameters) ||
    !Array.isArray(source.defaults.effects)
  )
    throw new TypeError("Composition source defaults are incomplete.");
  normalizeRenderEffectStack(source.defaults.effects);
  return generated;
}

export function createCompositionSmartObject(layer, { id } = {}) {
  if (layer?.type !== "composition")
    throw new TypeError(
      "A native composition layer is required for its source.",
    );
  const descriptor = TEST_HUB_COMPOSITION_TYPES[layer.compositionType];
  if (
    !descriptor ||
    descriptor.rendererId !== layer.rendererId ||
    descriptor.rendererVersion !== layer.rendererVersion
  )
    throw new TypeError("Composition source renderer identity is unsupported.");
  const source = {
    id: id ?? "smart-object/composition/" + layer.compositionType,
    type: "smart-object",
    version: 1,
    kind: "composition-preset",
    name: descriptor.label,
    sourceLibrary: SOURCE_LIBRARY,
    compositionType: layer.compositionType,
    rendererId: SOURCE_RENDERER,
    rendererVersion: SOURCE_RENDERER_VERSION,
    defaults: {
      rendererId: layer.rendererId,
      rendererVersion: layer.rendererVersion,
      parameters: clone(layer.parameters ?? {}),
      effects: normalizeRenderEffectStack(layer.effects ?? []),
    },
  };
  validateSource(source);
  return source;
}

export function findCompositionSmartObject(project, id) {
  return (
    (project?.smartObjects ?? []).find(
      (item) => item.id === id && item.kind === "composition-preset",
    ) ?? null
  );
}

export function ensureCompositionSmartObject(project, layer) {
  const id = "smart-object/composition/" + layer.compositionType;
  const existing = findCompositionSmartObject(project, id);
  if (existing) return { project, smartObject: existing };
  const smartObject = createCompositionSmartObject(layer, { id });
  return {
    project: {
      ...project,
      smartObjects: [...(project.smartObjects ?? []), smartObject],
    },
    smartObject,
  };
}

export function getCompositionInstanceOverrides(layer, source) {
  const effectiveParameters = layer.parameters ?? {};
  const parameters = difference(
    effectiveParameters,
    source.defaults.parameters,
  );
  const effects =
    JSON.stringify(layer.effects ?? []) ===
    JSON.stringify(source.defaults.effects)
      ? undefined
      : clone(layer.effects ?? []);
  const durationFrames = Number(layer.durationFrames);
  const expected = compositionDurationFrames(
    layer.compositionType,
    effectiveParameters,
    Number(layer.timebase?.fps ?? 30),
  );
  const overrides = {};
  if (parameters !== undefined) overrides.parameters = parameters;
  if (effects !== undefined) overrides.effects = effects;
  if (durationFrames !== expected) overrides.durationFrames = durationFrames;
  return overrides;
}

export function resolveCompositionSmartObject(project, layer) {
  if (!layer?.smartObjectId || layer.type !== "composition") return null;
  const source = findCompositionSmartObject(project, layer.smartObjectId);
  if (
    !source ||
    source.compositionType !== layer.compositionType ||
    source.defaults.rendererId !== layer.rendererId ||
    source.defaults.rendererVersion !== layer.rendererVersion
  )
    return null;
  validateSource(source);
  const overrides = layer.instanceOverrides ?? {};
  const parameters = mergeRecords(
    source.defaults.parameters,
    overrides.parameters ?? {},
  );
  const effects = overrides.effects ?? source.defaults.effects;
  const durationFrames = Number.isInteger(overrides.durationFrames)
    ? overrides.durationFrames
    : compositionDurationFrames(
        layer.compositionType,
        parameters,
        Number(layer.timebase?.fps ?? 30),
      );
  return {
    smartObject: source,
    settings: { parameters, effects, durationFrames },
    layer: { ...layer, parameters, effects: clone(effects), durationFrames },
  };
}
