import { getSceneDefinition } from "../objects/get-scene-definition.js";
function createFieldLabel(text) {
  const label = document.createElement("label");
  label.className = "field-label";
  label.textContent = text.replace(/([A-Z])/g, " $1").toUpperCase();
  return label;
}
function createInput(type, value, key) {
  const input = document.createElement("input");
  input.className =
    type === "color"
      ? "color-field"
      : type === "checkbox"
        ? "preset-checkbox"
        : "text-field";
  input.type = type;
  input.dataset.presetKey = key;
  if (type === "checkbox") input.checked = Boolean(value);
  else input.value = value;
  return input;
}
export function renderPresetControls(container, layer) {
  container.replaceChildren();
  container.hidden = layer?.type !== "vector";
  if (!layer || layer.type !== "vector") return;
  const preset = getSceneDefinition(layer.presetId);
  if (!preset) return;
  for (const [key, definition] of Object.entries(preset.parameters ?? {})) {
    container.append(createFieldLabel(key));
    const type =
      definition.type === "number"
        ? "number"
        : definition.type === "boolean"
          ? "checkbox"
          : "text";
    const input = createInput(type, layer.parameters[key], "parameter:" + key);
    if (type === "number") {
      if (definition.min !== undefined) input.min = definition.min;
      if (definition.max !== undefined) input.max = definition.max;
      if (definition.step !== undefined) input.step = definition.step;
    }
    container.append(input);
  }
  for (const [key, value] of Object.entries(layer.palette ?? {})) {
    if (key === "ink") continue;
    container.append(createFieldLabel(key));
    container.append(createInput("color", value, "palette:" + key));
  }
}
