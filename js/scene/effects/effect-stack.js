const record = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
function validateEffect(effect) {
  if (!record(effect) || !effect.id || !effect.type)
    throw new TypeError("Effect entry requires stable id and type.");
  const opacity = Number(effect.opacity ?? 1);
  if (!Number.isFinite(opacity))
    throw new TypeError("Effect opacity must be finite.");
  return Object.freeze({
    id: String(effect.id),
    type: String(effect.type),
    enabled: effect.enabled !== false,
    parameters: Object.freeze({
      ...(record(effect.parameters) ? effect.parameters : {}),
    }),
    blendMode: String(effect.blendMode ?? "normal"),
    opacity: Math.min(1, Math.max(0, opacity)),
  });
}
export function createEffectStack(entries = []) {
  if (!Array.isArray(entries))
    throw new TypeError("Effect stack must be an array.");
  const seen = new Set();
  const effects = entries.map(validateEffect);
  for (const effect of effects) {
    if (seen.has(effect.id))
      throw new RangeError("Effect IDs must be unique within a stack.");
    seen.add(effect.id);
  }
  return Object.freeze(effects);
}
export function updateEffectStack(stack, effectId, patch) {
  let found = false;
  const next = stack.map((effect) => {
    if (effect.id !== effectId) return effect;
    found = true;
    return validateEffect({
      ...effect,
      ...patch,
      id: effect.id,
      parameters: patch.parameters
        ? { ...effect.parameters, ...patch.parameters }
        : effect.parameters,
    });
  });
  if (!found) throw new RangeError("Effect not found: " + effectId);
  return createEffectStack(next);
}
export function reorderEffectStack(stack, effectId, targetIndex) {
  if (
    !Number.isInteger(targetIndex) ||
    targetIndex < 0 ||
    targetIndex >= stack.length
  )
    throw new RangeError("Target effect index is out of range.");
  const currentIndex = stack.findIndex((effect) => effect.id === effectId);
  if (currentIndex < 0) throw new RangeError("Effect not found: " + effectId);
  const next = [...stack],
    [item] = next.splice(currentIndex, 1);
  next.splice(targetIndex, 0, item);
  return createEffectStack(next);
}
export function resolveEffectStack(stack, registry, context = {}) {
  return Object.freeze(
    stack
      .filter((effect) => effect.enabled && effect.opacity > 0)
      .map((effect, index) => {
        const descriptor = registry.resolve(effect.type);
        if (!descriptor)
          return Object.freeze({
            ...effect,
            index,
            available: false,
            reason: "unregistered-effect",
          });
        const parameters = descriptor.normalizeParameters
          ? descriptor.normalizeParameters(effect.parameters)
          : effect.parameters;
        return Object.freeze({
          ...effect,
          index,
          available: true,
          descriptor,
          parameters,
          bounds:
            typeof descriptor.getBounds === "function"
              ? descriptor.getBounds(parameters, context)
              : null,
        });
      }),
  );
}
export function createEffectRegistry() {
  const descriptors = new Map();
  return Object.freeze({
    register(descriptor) {
      if (!descriptor?.type || typeof descriptor.type !== "string")
        throw new TypeError("Effect descriptor requires a type.");
      if (descriptors.has(descriptor.type))
        throw new RangeError(
          "Effect type already registered: " + descriptor.type,
        );
      if (
        descriptor.normalizeParameters != null &&
        typeof descriptor.normalizeParameters !== "function"
      )
        throw new TypeError("normalizeParameters must be a function.");
      if (
        descriptor.getBounds != null &&
        typeof descriptor.getBounds !== "function"
      )
        throw new TypeError("getBounds must be a function.");
      const normalized = Object.freeze({ ...descriptor });
      descriptors.set(normalized.type, normalized);
      return () => descriptors.delete(normalized.type);
    },
    resolve(type) {
      return descriptors.get(type) ?? null;
    },
    list() {
      return Object.freeze([...descriptors.values()]);
    },
  });
}
