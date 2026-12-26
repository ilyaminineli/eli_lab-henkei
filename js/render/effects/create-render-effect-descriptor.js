function cloneJsonValue(value, path) {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new TypeError(path + " must contain only finite numbers");
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item, index) =>
      cloneJsonValue(item, path + "[" + index + "]"),
    );
  }
  if (
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const copy = {};
    for (const [key, item] of Object.entries(value)) {
      if (!key) throw new TypeError(path + " contains an empty key");
      copy[key] = cloneJsonValue(item, path + "." + key);
    }
    return copy;
  }
  throw new TypeError(path + " must be JSON-compatible data");
}

function freezeDeep(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) freezeDeep(item);
    Object.freeze(value);
  }
  return value;
}

/**
 * Create the serializable, versioned description of one non-destructive effect.
 * Rendering functions live in a registry; project data stores only this descriptor.
 */
export const RENDER_EFFECT_STAGES = Object.freeze([
  "pre-composition",
  "underlay",
  "post-composition",
  "finish",
  "transition",
]);

export function createRenderEffectDescriptor({
  id,
  type,
  version = 1,
  enabled = true,
  order = 0,
  seed = null,
  stage = "finish",
  parameters = {},
} = {}) {
  if (typeof id !== "string" || !id.trim()) {
    throw new TypeError("Render effect id must be a non-empty string");
  }
  if (!/^[a-z][a-z0-9-]*$/.test(type ?? "")) {
    throw new TypeError("Render effect type must be a lowercase kebab-case id");
  }
  if (!Number.isInteger(version) || version < 1) {
    throw new RangeError("Render effect version must be a positive integer");
  }
  if (typeof enabled !== "boolean") {
    throw new TypeError("Render effect enabled must be a boolean");
  }
  if (!Number.isInteger(order)) {
    throw new TypeError("Render effect order must be an integer");
  }
  if (!RENDER_EFFECT_STAGES.includes(stage)) {
    throw new RangeError(
      "Render effect stage must be one of: " + RENDER_EFFECT_STAGES.join(", "),
    );
  }
  if (
    seed !== null &&
    (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
  ) {
    throw new RangeError(
      "Render effect seed must be null or an unsigned 32-bit integer",
    );
  }
  if (
    !parameters ||
    typeof parameters !== "object" ||
    Array.isArray(parameters) ||
    Object.getPrototypeOf(parameters) !== Object.prototype
  ) {
    throw new TypeError("Render effect parameters must be a plain object");
  }
  const copiedParameters = cloneJsonValue(parameters, "parameters");
  return freezeDeep({
    id: id.trim(),
    type,
    version,
    enabled,
    order,
    seed,
    stage,
    parameters: copiedParameters,
  });
}
