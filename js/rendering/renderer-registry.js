export function createRendererRegistry() {
  const renderers = new Map();
  return Object.freeze({
    register(renderer) {
      if (
        !renderer?.id ||
        typeof renderer.canRender !== "function" ||
        typeof renderer.render !== "function"
      )
        throw new TypeError("Renderer requires id, canRender and render.");
      if (renderers.has(renderer.id))
        throw new RangeError("Renderer already registered: " + renderer.id);
      const normalized = Object.freeze({
        id: String(renderer.id),
        label: String(renderer.label ?? renderer.id),
        priority: Number(renderer.priority ?? 0),
        mediaKinds: Object.freeze([...(renderer.mediaKinds ?? [])]),
        features: Object.freeze([...(renderer.features ?? [])]),
        canRender: renderer.canRender,
        render: renderer.render,
      });
      renderers.set(normalized.id, normalized);
      return () => renderers.delete(normalized.id);
    },
    resolve(request) {
      const ranked = [...renderers.values()]
        .filter((renderer) => {
          try {
            return Boolean(renderer.canRender(request));
          } catch {
            return false;
          }
        })
        .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
      return ranked[0] ?? null;
    },
    explain(request) {
      const candidates = [...renderers.values()]
        .map((renderer) => {
          let supported = false,
            error = null;
          try {
            supported = Boolean(renderer.canRender(request));
          } catch (reason) {
            error = reason instanceof Error ? reason.message : String(reason);
          }
          return Object.freeze({
            id: renderer.id,
            supported,
            error,
            priority: renderer.priority,
          });
        })
        .sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
      return Object.freeze({
        selected: candidates.find((item) => item.supported)?.id ?? null,
        candidates: Object.freeze(candidates),
        fallbackRequired: !candidates.some((item) => item.supported),
      });
    },
    list() {
      return Object.freeze(
        [...renderers.values()].sort((a, b) => b.priority - a.priority),
      );
    },
  });
}
