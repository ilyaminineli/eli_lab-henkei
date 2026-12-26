export function createEventBus() {
  const listeners = new Map();
  return Object.freeze({
    on(type, callback) {
      if (typeof callback !== "function")
        throw new TypeError("Event listener must be a function.");
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(callback);
      return () => {
        listeners.get(type)?.delete(callback);
        if (listeners.get(type)?.size === 0) listeners.delete(type);
      };
    },
    emit(type, detail) {
      for (const callback of [...(listeners.get(type) ?? [])]) callback(detail);
    },
    clear(type) {
      if (type === undefined) listeners.clear();
      else listeners.delete(type);
    },
  });
}
