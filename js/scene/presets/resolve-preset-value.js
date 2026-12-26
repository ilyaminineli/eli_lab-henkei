import { evaluatePresetExpression } from "./evaluate-preset-expression.js";
export function resolvePresetValue(value, parameters, palette, metrics) {
  if (typeof value !== "string" || !value.startsWith("$")) return value;
  const key = value.slice(1).replaceAll("$", "");
  if (Object.hasOwn(parameters, key)) return parameters[key];
  if (Object.hasOwn(palette, key)) return palette[key];
  if (Object.hasOwn(metrics, key)) return metrics[key];
  return evaluatePresetExpression(key, { ...metrics, ...parameters });
}
