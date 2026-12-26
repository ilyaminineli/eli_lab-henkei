import {
  createRenderEffectDescriptor,
  RENDER_EFFECT_STAGES,
} from "./create-render-effect-descriptor.js";

const stageOrder = new Map(
  RENDER_EFFECT_STAGES.map((stage, index) => [stage, index]),
);

/**
 * Validate, clone and order effect descriptors without executing them.
 * Equal-order effects preserve their authored order.
 */
export function normalizeRenderEffectStack(effects = []) {
  if (!Array.isArray(effects)) {
    throw new TypeError("Render effect stack must be an array");
  }
  const ids = new Set();
  const normalized = effects.map((effect, index) => {
    const descriptor = createRenderEffectDescriptor(effect);
    if (ids.has(descriptor.id)) {
      throw new RangeError("Duplicate render effect id: " + descriptor.id);
    }
    ids.add(descriptor.id);
    return { descriptor, index };
  });
  normalized.sort(
    (a, b) =>
      stageOrder.get(a.descriptor.stage) - stageOrder.get(b.descriptor.stage) ||
      a.descriptor.order - b.descriptor.order ||
      a.index - b.index,
  );
  return Object.freeze(normalized.map((entry) => entry.descriptor));
}
