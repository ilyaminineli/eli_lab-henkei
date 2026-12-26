import { normalizeRenderEffectStack } from "./normalize-render-effect-stack.js";
import { RENDER_EFFECT_STAGES } from "./create-render-effect-descriptor.js";

/**
 * Execute an ordered effect stack against an injected render surface.
 * Implementations are synchronous and receive only explicit render context.
 */
export function renderEffectStack({
  surface,
  effects = [],
  context,
  registry,
  stage = null,
  resources = {},
} = {}) {
  if (
    !surface ||
    (typeof surface !== "object" && typeof surface !== "function")
  ) {
    throw new TypeError("An injected render surface is required");
  }
  if (
    !context ||
    typeof context !== "object" ||
    typeof context.backend !== "string"
  ) {
    throw new TypeError("A render context with a backend is required");
  }
  if (!registry || typeof registry.get !== "function") {
    throw new TypeError("A render effect registry is required");
  }
  if (stage !== null && !RENDER_EFFECT_STAGES.includes(stage)) {
    throw new RangeError("Unknown render effect stage: " + stage);
  }
  if (!resources || typeof resources !== "object" || Array.isArray(resources)) {
    throw new TypeError("Render effect resources must be an object");
  }
  const applied = [];
  for (const effect of normalizeRenderEffectStack(effects)) {
    if (stage !== null && effect.stage !== stage) continue;
    if (!effect.enabled) continue;
    const definition = registry.get(effect.type);
    if (!definition) {
      throw new RangeError(
        "No renderer registered for effect type: " + effect.type,
      );
    }
    if (definition.version !== effect.version) {
      throw new RangeError(
        "Unsupported " + effect.type + " effect version: " + effect.version,
      );
    }
    if (!definition.backends.includes(context.backend)) {
      throw new RangeError(
        effect.type + " does not support render backend: " + context.backend,
      );
    }
    const parameters = definition.validateParameters(effect.parameters);
    if (parameters === false || parameters == null) {
      throw new TypeError(
        "Invalid parameters for render effect: " + effect.type,
      );
    }
    const result = definition.render({
      surface,
      context,
      effect,
      parameters: parameters === true ? effect.parameters : parameters,
      seed: effect.seed ?? context.seed,
      resources,
    });
    if (result && typeof result.then === "function") {
      throw new TypeError(
        "Render effects must be synchronous and deterministic",
      );
    }
    applied.push(effect.id);
  }
  return Object.freeze(applied);
}
