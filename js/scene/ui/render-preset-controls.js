import { getSceneDefinition } from "../objects/get-scene-definition.js";
import { resolveVectorPresetSmartObject } from "../model/create-vector-preset-smart-object.js";
import { resolveEditableDefinition } from "../model/resolve-editable-definition.js";

function createFieldLabel(text) {
  const label = document.createElement("label");
  label.className = "field-label";
  label.textContent = text.replace(/([A-Z])/g, " $1").toUpperCase();
  return label;
}
function createInput(type, value, key, sourceEditing = false) {
  const input = document.createElement("input");
  input.className =
    type === "color"
      ? "color-field"
      : type === "checkbox"
        ? "preset-checkbox"
        : "text-field";
  input.type = type;
  input.dataset[sourceEditing ? "smartObjectKey" : "presetKey"] = key;
  if (type === "checkbox") input.checked = Boolean(value);
  else input.value = value ?? "";
  return input;
}
function createButton(text, action, onAction) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "quiet-button";
  button.dataset.smartObjectAction = action;
  button.textContent = text;
  button.addEventListener("click", () =>
    onAction({ actionName: action, element: button }),
  );
  return button;
}
function linkedInstanceCount(project, sourceId) {
  return (project?.scenes ?? []).reduce(
    (count, scene) =>
      count +
      (scene.layers ?? []).filter((item) => item.smartObjectId === sourceId)
        .length,
    0,
  );
}
function createElementsEditor(container, elements) {
  container.append(createFieldLabel("Editable source elements / JSON"));
  const textarea = document.createElement("textarea");
  textarea.className = "text-field smart-object-source-json";
  textarea.rows = 12;
  textarea.spellcheck = false;
  textarea.dataset.smartObjectKey = "definition.elements";
  textarea.value = JSON.stringify(elements, null, 2);
  container.append(textarea);
  const note = document.createElement("p");
  note.className = "smart-object-link-note";
  note.textContent =
    "Edits are stored in the project source and update every linked instance. Coordinates and element types remain source-space data.";
  container.append(note);
}

function createDefinitionsEditor(container, definitions) {
  container.append(createFieldLabel("Local SVG definitions / JSON"));
  const textarea = document.createElement("textarea");
  textarea.className = "text-field smart-object-source-json";
  textarea.rows = 10;
  textarea.spellcheck = false;
  textarea.dataset.smartObjectKey = "definition.definitions";
  textarea.value = JSON.stringify(definitions, null, 2);
  container.append(textarea);
  const note = document.createElement("p");
  note.className = "smart-object-link-note";
  note.textContent =
    "Linear/radial gradients, clip paths and alpha/luminance masks. Local references are namespaced per instance at render time.";
  container.append(note);
}

export function renderPresetControls(
  container,
  layer,
  {
    project = null,
    editingSmartObjectId = null,
    onSmartObjectAction = () => {},
  } = {},
) {
  container.replaceChildren();
  container.hidden = layer?.type !== "vector";
  if (!layer || layer.type !== "vector") return;

  const editable = resolveEditableDefinition(project, layer);
  const resolvedSmartObject =
    editable?.status === "resolved" ? editable.definition : null;
  const smartObject = ["vector-preset", "svg-composer-vector"].includes(
    resolvedSmartObject?.kind,
  )
    ? resolvedSmartObject
    : null;
  const svgComposerSource = smartObject?.kind === "svg-composer-vector";
  const linked = svgComposerSource
    ? { smartObject, settings: { elements: smartObject.defaults.elements } }
    : resolveVectorPresetSmartObject(project, layer);
  const sourceEditing = Boolean(
    smartObject && editingSmartObjectId === smartObject.id,
  );
  const registered = getSceneDefinition(layer.presetId);
  const definition = sourceEditing ? smartObject.defaults : registered;
  const settings = sourceEditing
    ? {
        parameters: smartObject.defaults.defaults ?? {},
        palette: smartObject.defaults.palette ?? {},
      }
    : (linked?.settings ?? {
        parameters: layer.parameters ?? {},
        palette: layer.palette ?? {},
      });

  if (smartObject) {
    container.append(
      createFieldLabel(
        sourceEditing
          ? "SMART OBJECT / ORIGINAL PRESET"
          : "LINKED PRESET INSTANCE",
      ),
    );
    container.append(
      createButton(
        sourceEditing ? "BACK TO INSTANCE" : "OPEN ORIGINAL",
        sourceEditing ? "back" : "open",
        onSmartObjectAction,
      ),
    );
    const note = document.createElement("p");
    note.className = "smart-object-link-note";
    note.textContent = sourceEditing
      ? "SOURCE EDIT · CHANGES APPLY TO " +
        linkedInstanceCount(project, smartObject.id) +
        " LINKED INSTANCE(S)"
      : "LINKED SOURCE · " +
        (smartObject.name || layer.presetId) +
        " · INSTANCE OVERRIDES STAY LOCAL";
    container.append(note);
  }

  if (sourceEditing) {
    container.append(createFieldLabel("Source name"));
    container.append(createInput("text", smartObject.name, "name", true));
  }

  if (svgComposerSource) {
    if (sourceEditing) {
      createElementsEditor(container, smartObject.defaults.elements);
      if (smartObject.rendererVersion >= 3)
        createDefinitionsEditor(
          container,
          smartObject.defaults.definitions ?? [],
        );
    } else {
      const note = document.createElement("p");
      note.className = "smart-object-link-note";
      note.textContent =
        "NATIVE SVG VECTOR · " +
        smartObject.defaults.elements.length +
        " ROOT ELEMENT(S) · " +
        (smartObject.defaults.definitions ?? []).length +
        " LOCAL DEFINITION(S) · SOURCE TREE AND IDENTITY ARE RETAINED.";
      container.append(note);
    }
    return;
  }

  for (const [key, field] of Object.entries(definition?.parameters ?? {})) {
    container.append(createFieldLabel(key));
    const type =
      field.type === "number"
        ? "number"
        : field.type === "boolean"
          ? "checkbox"
          : "text";
    const input = createInput(
      type,
      settings.parameters?.[key] ?? definition.defaults?.[key],
      sourceEditing ? "definition.defaults." + key : "parameter:" + key,
      sourceEditing,
    );
    if (type === "number") {
      if (field.min !== undefined) input.min = field.min;
      if (field.max !== undefined) input.max = field.max;
      if (field.step !== undefined) input.step = field.step;
    }
    if (type === "text" && field.maxLength !== undefined)
      input.maxLength = field.maxLength;
    container.append(input);
  }

  for (const [key, value] of Object.entries(settings.palette ?? {})) {
    if (!sourceEditing && key === "ink") continue;
    container.append(createFieldLabel(key));
    container.append(
      createInput(
        "color",
        value,
        sourceEditing ? "definition.palette." + key : "palette:" + key,
        sourceEditing,
      ),
    );
  }

  if (sourceEditing)
    createElementsEditor(container, smartObject.defaults.elements);
}
