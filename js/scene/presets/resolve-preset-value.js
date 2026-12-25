export function resolvePresetValue(value, parameters, palette, metrics) {
  if (typeof value !== "string" || !value.startsWith("$")) return value;
  const key = value.slice(1);
  if (Object.hasOwn(parameters, key)) return parameters[key];
  if (Object.hasOwn(palette, key)) return palette[key];
  if (Object.hasOwn(metrics, key)) return metrics[key];
  const sum = key.split("+");
  if (sum.length > 1) {
    const parts = sum.map((part) => {
      if (Object.hasOwn(parameters, part)) return Number(parameters[part]);
      if (Object.hasOwn(metrics, part)) return Number(metrics[part]);
      return NaN;
    });
    if (parts.every(Number.isFinite)) return parts.reduce((total, part) => total + part, 0);
  }
  throw new Error("Unknown preset token: " + value);
}
