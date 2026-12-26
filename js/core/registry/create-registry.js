export function createRegistry(kind = "module") {
  const entries = new Map();
  return Object.freeze({
    register(descriptor) {
      if (
        !descriptor ||
        typeof descriptor.id !== "string" ||
        !descriptor.id.trim()
      )
        throw new TypeError(kind + " descriptor requires a non-empty id.");
      if (entries.has(descriptor.id))
        throw new Error(
          kind + ' "' + descriptor.id + '" is already registered.',
        );
      const value = Object.freeze({ ...descriptor });
      entries.set(value.id, value);
      return value;
    },
    get: (id) => entries.get(id) ?? null,
    list: () => [...entries.values()],
    has: (id) => entries.has(id),
  });
}
