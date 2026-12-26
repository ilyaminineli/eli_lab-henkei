/**
 * Create an immutable registry of renderer implementations.
 * The registry is runtime-only; project files persist effect descriptors only.
 */
export function createRenderEffectRegistry(definitions = []) {
  if (!Array.isArray(definitions)) {
    throw new TypeError("Render effect definitions must be an array");
  }
  const entries = new Map();
  for (const definition of definitions) {
    if (!definition || typeof definition !== "object") {
      throw new TypeError("Render effect definition must be an object");
    }
    const {
      type,
      version = 1,
      backends,
      validateParameters,
      render,
    } = definition;
    if (!/^[a-z][a-z0-9-]*$/.test(type ?? "")) {
      throw new TypeError(
        "Registered effect type must be a lowercase kebab-case id",
      );
    }
    if (!Number.isInteger(version) || version < 1) {
      throw new RangeError(
        "Registered effect version must be a positive integer",
      );
    }
    if (
      !Array.isArray(backends) ||
      backends.length === 0 ||
      backends.some((backend) => typeof backend !== "string" || !backend.trim())
    ) {
      throw new TypeError("Registered effect must declare supported backends");
    }
    if (typeof render !== "function") {
      throw new TypeError("Registered effect requires a render function");
    }
    if (
      validateParameters !== undefined &&
      typeof validateParameters !== "function"
    ) {
      throw new TypeError("Effect parameter validator must be a function");
    }
    if (entries.has(type)) {
      throw new RangeError("Duplicate registered render effect: " + type);
    }
    entries.set(
      type,
      Object.freeze({
        type,
        version,
        backends: Object.freeze([...new Set(backends)]),
        validateParameters: validateParameters ?? ((parameters) => parameters),
        render,
      }),
    );
  }
  return Object.freeze({
    has(type) {
      return entries.has(type);
    },
    get(type) {
      return entries.get(type) ?? null;
    },
    list() {
      return Object.freeze([...entries.keys()]);
    },
  });
}
