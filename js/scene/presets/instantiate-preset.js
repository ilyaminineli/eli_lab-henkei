import { createId } from "../../shared/id/create-id.js";
import { validatePreset } from "./validate-preset.js";
import { resolvePresetValue } from "./resolve-preset-value.js";
import { validatePresetParameters } from "./validate-preset-parameters.js";
function calculateMetrics(parameters) {
  const width = Number(parameters.width);
  const height = Number(parameters.height);
  const margin = Number(parameters.margin ?? parameters.inset ?? 0);
  const mark = Number(parameters.mark ?? 0);
  const innerWidth = Math.max(0, width - margin * 2);
  const innerHeight = Math.max(0, height - margin * 2);
  const fieldWidth = innerWidth / 2;
  const fieldHeight = innerHeight / 2;
  return {
    width,
    height,
    margin,
    inset: margin,
    mark,
    centerX: width / 2,
    centerY: height / 2,
    innerWidth,
    innerHeight,
    rightMargin: width - margin,
    bottomMargin: height - margin,
    "right-margin": width - margin,
    "bottom-margin": height - margin,
    "right-inset": width - margin,
    "right-inset-mark": width - margin - mark,
    "bottom-inset": height - margin,
    "bottom-inset-mark": height - margin - mark,
    "inset+mark": margin + mark,
    "center-x": width / 2,
    "center-y": height / 2,
    "inner-width": innerWidth,
    "inner-height": innerHeight,
    "field-width": fieldWidth,
    "field-height": fieldHeight,
    "field-right": margin + fieldWidth,
    "field-bottom": margin + fieldHeight,
    "center-radius": Math.min(fieldWidth, fieldHeight) * 0.32,
    "center-radius-small": Math.min(fieldWidth, fieldHeight) * 0.12,
    "top-rule": margin,
    "index-y": margin + 36,
    "title-y": height / 2 + Number(parameters.fontSize ?? 80) / 3,
    "subtitle-rule": height / 2 + Number(parameters.fontSize ?? 80) / 1.2,
    "subtitle-y": height / 2 + Number(parameters.fontSize ?? 80) / 1.2 + 42,
  };
}
function resolveElement(element, parameters, palette, metrics) {
  const resolved = {};
  for (const [key, value] of Object.entries(element)) {
    if (key === "when") continue;
    if (key === "points") {
      resolved.points = value.map((point) => ({
        x: resolvePresetValue(point.x, parameters, palette, metrics),
        y: resolvePresetValue(point.y, parameters, palette, metrics),
      }));
    } else
      resolved[key] = resolvePresetValue(value, parameters, palette, metrics);
  }
  if (!resolved.role && element.fill === "$ink") resolved.role = "ink-fill";
  if (!resolved.role && element.stroke === "$ink") resolved.role = "ink-stroke";
  return resolved;
}
export function instantiatePreset(preset, options = {}) {
  validatePreset(preset);
  const parameters = { ...preset.defaults, ...(options.parameters ?? {}) };
  validatePresetParameters(preset, parameters);
  const palette = { ...preset.palette, ...(options.palette ?? {}) };
  const metrics = calculateMetrics(parameters);
  const elements = preset.elements
    .filter((element) => !element.when || Boolean(parameters[element.when]))
    .map((element) => resolveElement(element, parameters, palette, metrics));
  return {
    id: createId("layer"),
    type: "vector",
    presetId: preset.id,
    name: options.name ?? preset.name,
    x: Number(options.x ?? 0),
    y: Number(options.y ?? 0),
    width: metrics.width,
    height: metrics.height,
    sourceWidth: metrics.width,
    sourceHeight: metrics.height,
    opacity: 1,
    visible: true,
    locked: false,
    fill: palette.ink ?? "#d9ddd2",
    parameters,
    palette,
    elements,
  };
}
