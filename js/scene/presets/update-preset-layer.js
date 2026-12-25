import { instantiatePreset } from "./instantiate-preset.js";
export function updatePresetLayer(layer, preset, changes = {}) {
  const next = instantiatePreset(preset, {
    name: layer.name,
    x: layer.x,
    y: layer.y,
    parameters: { ...layer.parameters, ...(changes.parameters ?? {}) },
    palette: { ...layer.palette, ...(changes.palette ?? {}) }
  });
  return {
    ...next,
    id: layer.id,
    width: layer.width,
    height: layer.height,
    sourceWidth: next.sourceWidth,
    sourceHeight: next.sourceHeight,
    opacity: layer.opacity,
    visible: layer.visible,
    locked: layer.locked,
    fill: changes.palette?.ink ?? layer.fill
  };
}
