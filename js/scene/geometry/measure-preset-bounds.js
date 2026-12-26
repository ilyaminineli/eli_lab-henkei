import { instantiatePreset } from "../presets/instantiate-preset.js";
import { measureVectorElements } from "./measure-vector-elements.js";

export function measurePresetBounds(preset, options = {}) {
  const layer = instantiatePreset(preset, {
    parameters: options.parameters,
    palette: options.palette,
  });
  const geometry = measureVectorElements(layer.elements, {
    textMetrics: options.textMetrics,
  });
  return Object.freeze({
    sourceBounds: Object.freeze({
      x: 0,
      y: 0,
      width: layer.sourceWidth,
      height: layer.sourceHeight,
    }),
    frameBounds: Object.freeze({
      x: 0,
      y: 0,
      width: layer.width,
      height: layer.height,
    }),
    ...geometry,
    presetId: preset.id,
  });
}
