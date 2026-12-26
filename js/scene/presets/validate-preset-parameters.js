export function validatePresetParameters(preset, parameters) {
  for (const [key, definition] of Object.entries(preset.parameters ?? {})) {
    const value = parameters[key];
    if (definition.type === "number") {
      if (!Number.isFinite(Number(value)))
        throw new TypeError("Preset parameter must be numeric: " + key);
      if (definition.min !== undefined && Number(value) < definition.min)
        throw new RangeError("Preset parameter is below minimum: " + key);
      if (definition.max !== undefined && Number(value) > definition.max)
        throw new RangeError("Preset parameter exceeds maximum: " + key);
      if (definition.step && definition.min !== undefined) {
        const steps = (Number(value) - definition.min) / definition.step;
        if (Math.abs(steps - Math.round(steps)) > 1e-8)
          throw new RangeError(
            "Preset parameter does not match its step: " + key,
          );
      }
    } else if (definition.type === "string") {
      if (typeof value !== "string")
        throw new TypeError("Preset parameter must be text: " + key);
      if (definition.maxLength && value.length > definition.maxLength)
        throw new RangeError("Preset text is too long: " + key);
    } else if (definition.type === "boolean" && typeof value !== "boolean") {
      throw new TypeError("Preset parameter must be boolean: " + key);
    }
  }
  return true;
}
