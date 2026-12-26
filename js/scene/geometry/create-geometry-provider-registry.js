import { decodeRasterPixelsInBrowser } from "./create-browser-raster-adapter.js";
import { measureRasterAsset } from "./measure-raster-asset.js";
import { measureSvgAsset } from "./measure-svg-asset.js";
import { measureVectorElements } from "./measure-vector-elements.js";
import { measurePresetBounds } from "./measure-preset-bounds.js";
import { measureRendererContentBounds } from "./measure-renderer-content-bounds.js";

export function createGeometryProviderRegistry() {
  const providers = [];
  return Object.freeze({
    register({ id, match, measure, priority = 0 }) {
      if (!id || typeof match !== "function" || typeof measure !== "function")
        throw new TypeError(
          "A geometry provider needs an id, match predicate and measure function.",
        );
      if (providers.some((provider) => provider.id === id))
        throw new RangeError("Geometry provider already registered: " + id);
      providers.push(
        Object.freeze({
          id: String(id),
          match,
          measure,
          priority: Number(priority) || 0,
        }),
      );
      providers.sort(
        (a, b) => b.priority - a.priority || a.id.localeCompare(b.id),
      );
      return () => {
        const index = providers.findIndex((provider) => provider.id === id);
        if (index >= 0) providers.splice(index, 1);
      };
    },
    resolve(target, context = {}) {
      const provider = providers.find((candidate) =>
        candidate.match(target, context),
      );
      return provider
        ? Object.freeze({
            providerId: provider.id,
            measure: (options = {}) =>
              provider.measure(target, { ...context, ...options }),
          })
        : null;
    },
    list() {
      return Object.freeze(
        providers.map(({ id, priority }) => Object.freeze({ id, priority })),
      );
    },
  });
}

export function createDefaultGeometryProviderRegistry({
  rasterDecoder = decodeRasterPixelsInBrowser,
  svgMeasurer,
  textMetrics,
} = {}) {
  const registry = createGeometryProviderRegistry();
  registry.register({
    id: "raster-image",
    priority: 100,
    match: (target) =>
      target?.kind === "image" &&
      /^image\//i.test(target.mimeType ?? "") &&
      target.mimeType !== "image/svg+xml",
    measure: (target, context) =>
      measureRasterAsset(target, {
        decodeImage: context.decodeImage ?? rasterDecoder,
        alphaThreshold: context.alphaThreshold ?? 0,
      }),
  });
  registry.register({
    id: "svg-vector",
    priority: 100,
    match: (target) =>
      target?.kind === "vector" && target.mimeType === "image/svg+xml",
    measure: (target, context) =>
      measureSvgAsset(target, {
        measureDocument: context.measureDocument ?? svgMeasurer,
      }),
  });
  registry.register({
    id: "native-vector-elements",
    priority: 50,
    match: (target) => Array.isArray(target?.elements),
    measure: (target, context) =>
      measureVectorElements(target.elements, {
        textMetrics: context.textMetrics ?? textMetrics,
        locale: context.locale,
      }),
  });
  registry.register({
    id: "native-vector-preset",
    priority: 60,
    match: (target) => Boolean(target?.presetDefinition),
    measure: (target, context) =>
      measurePresetBounds(target.presetDefinition, {
        parameters: target.parameters,
        palette: target.palette,
        textMetrics: context.textMetrics ?? textMetrics,
      }),
  });
  registry.register({
    id: "renderer-content",
    priority: 40,
    match: (target) =>
      typeof target?.getContentBounds === "function" && target?.frame,
    measure: (target) =>
      measureRendererContentBounds(target.getContentBounds, target.frame),
  });
  return registry;
}
