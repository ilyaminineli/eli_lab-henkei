import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";
import {
  SMART_OBJECT_BLEND_MODES,
  TEST_HUB_SCENE_PASSES,
  resolveTestHubSceneSmartObject,
} from "../model/create-test-hub-smart-object.js";

const ROLE_KEYS = [
  "background",
  "glow",
  "shade",
  "accent",
  "paper",
  "secondary",
  "grid",
  "register",
  "orbit",
];

function label(text) {
  const node = document.createElement("label");
  node.className = "field-label";
  node.textContent = text;
  return node;
}
function button(text, action, onAction = () => {}, detail = {}) {
  const node = document.createElement("button");
  node.type = "button";
  node.className = "quiet-button";
  node.dataset.smartObjectAction = action;
  node.dataset.actionHandler = onAction.name || "anonymous";
  node.textContent = text;
  node.addEventListener("click", () => {
    document.documentElement.dataset.lastSmartObjectAction = action;
    onAction({ actionName: action, element: node, ...detail });
  });
  return node;
}
function field(type, value, key, sourceEditing, options = {}) {
  const node = document.createElement(type === "select" ? "select" : "input");
  node.className =
    type === "checkbox" ? "smart-object-pass-toggle" : "text-field";
  node.dataset[sourceEditing ? "smartObjectKey" : "scenePlateKey"] = key;
  if (type === "select") {
    for (const [optionValue, text] of options.options ?? []) {
      const option = document.createElement("option");
      option.value = optionValue;
      option.textContent = text;
      node.append(option);
    }
    node.value = value ?? "";
  } else {
    node.type = type;
    node.value = value ?? "";
    if (options.min != null) node.min = options.min;
    if (options.max != null) node.max = options.max;
    if (options.step != null) node.step = options.step;
    if (options.placeholder) node.placeholder = options.placeholder;
  }
  return node;
}
function sourceColor(role, descriptor, palette) {
  const sourceDefaults = {
    background: descriptor?.sky,
    glow: "#171a17",
    shade: "#090c0b",
    accent: descriptor?.accent,
    paper: "#e5e7df",
    secondary: descriptor?.accent,
    grid: "rgba(160,178,164,.055)",
    register: "rgba(160,178,164,.22)",
    orbit: "rgba(214,243,106,.17)",
  };
  return palette?.[role] ?? sourceDefaults[role] ?? "";
}
function pickerHex(value, fallback) {
  const color = String(value ?? fallback ?? "#808080").trim();
  if (/^#[\da-f]{6}$/i.test(color)) return color;
  if (/^#[\da-f]{3}$/i.test(color)) {
    return (
      "#" +
      color
        .slice(1)
        .split("")
        .map((part) => part + part)
        .join("")
    );
  }
  return "#808080";
}
function colorControl(
  container,
  role,
  value,
  inherited,
  sourceEditing,
  onAction,
) {
  const key = "paletteOverrides." + role;
  const wrap = document.createElement("div");
  wrap.className = "scene-color-control";
  const picker = document.createElement("input");
  picker.type = "color";
  picker.className = "scene-color-picker";
  picker.value = pickerHex(value, inherited);
  picker.dataset[sourceEditing ? "smartObjectKey" : "scenePlateKey"] = key;
  const text = field("text", value ?? "", key, sourceEditing, {
    placeholder: inherited || "SOURCE DEFAULT",
  });
  text.classList.add("scene-color-text");
  const reset = document.createElement("button");
  reset.type = "button";
  reset.className = "text-button scene-color-reset";
  reset.dataset.smartObjectAction = "reset-color";
  reset.dataset.colorKey = key;
  reset.textContent = "RESET";
  reset.addEventListener("click", () =>
    onAction({ actionName: "reset-color", key }),
  );
  wrap.append(picker, text, reset);
  container.append(wrap);
}
function passControls(container, settings, sourceEditing, onAction) {
  for (const pass of TEST_HUB_SCENE_PASSES) {
    const passSettings = settings.passes[pass.id];
    const section = document.createElement("section");
    section.className = "smart-object-pass";
    const heading = document.createElement("h4");
    heading.textContent = pass.label;
    section.append(heading);
    const visibility = button(
      passSettings.visible ? "VISIBLE" : "HIDDEN",
      "toggle-pass",
      onAction,
      { passId: pass.id },
    );
    visibility.dataset.passId = pass.id;
    visibility.setAttribute("aria-pressed", String(passSettings.visible));
    visibility.classList.add("smart-object-pass-toggle-button");
    section.append(visibility);
    section.append(label("OPACITY"));
    section.append(
      field(
        "number",
        passSettings.opacity,
        "passes." + pass.id + ".opacity",
        sourceEditing,
        {
          min: 0,
          max: 1,
          step: 0.01,
        },
      ),
    );
    section.append(label("BLEND MODE"));
    section.append(
      field(
        "select",
        passSettings.blendMode,
        "passes." + pass.id + ".blendMode",
        sourceEditing,
        {
          options: SMART_OBJECT_BLEND_MODES.map((mode) => [
            mode,
            mode.toUpperCase(),
          ]),
        },
      ),
    );
    container.append(section);
  }
}
export function renderScenePlateControls(
  container,
  layer,
  {
    project,
    editingSmartObjectId = null,
    instanceCount = 1,
    onSmartObjectAction = () => {},
  } = {},
) {
  container.replaceChildren();
  if (layer?.type !== "scene-plate") {
    container.hidden = true;
    return;
  }
  container.hidden = false;
  const linked = resolveTestHubSceneSmartObject(project, layer);
  const smartObject = linked?.smartObject ?? null;
  const sourceEditing = Boolean(
    smartObject &&
    editingSmartObjectId &&
    smartObject.id === editingSmartObjectId,
  );
  document.documentElement.dataset.scenePlateControlsMode = sourceEditing
    ? "source"
    : "instance";
  document.documentElement.dataset.scenePlateControlsSourceId =
    editingSmartObjectId ?? "none";
  document.documentElement.dataset.scenePlateControlsLayer = layer.id ?? "none";
  const descriptor = testHubScenePresets.find(
    (item) => item.id === layer.sourceSceneId,
  );
  const settings = sourceEditing
    ? smartObject.defaults
    : (linked?.settings ?? layer);
  const palette = settings.paletteId
    ? testHubPalettes[settings.paletteId]
    : null;
  const colors = settings.paletteOverrides ?? {};

  container.append(
    label(sourceEditing ? "SMART OBJECT / ORIGINAL SOURCE" : "SCENE INSTANCE"),
  );
  if (smartObject) {
    container.append(
      button(
        sourceEditing ? "BACK TO INSTANCE" : "OPEN ORIGINAL",
        sourceEditing ? "back" : "open",
        onSmartObjectAction,
      ),
    );
    const linkNote = label(
      sourceEditing
        ? "SOURCE EDIT · CHANGES APPLY TO " +
            instanceCount +
            " LINKED INSTANCE" +
            (instanceCount === 1 ? "" : "S")
        : "LINKED SOURCE · " +
            (smartObject.name || descriptor?.label || layer.sourceSceneId),
    );
    linkNote.classList.add("smart-object-link-note");
    container.append(linkNote);
  }

  if (sourceEditing) {
    container.append(label("SOURCE NAME"));
    container.append(
      field("text", smartObject.name, "name", true, {
        placeholder: "SCENE SOURCE",
      }),
    );
  }

  container.append(label("PALETTE"));
  container.append(
    field("select", settings.paletteId ?? "", "paletteId", sourceEditing, {
      options: [
        ["", "SOURCE DEFAULT"],
        ...Object.keys(testHubPalettes).map((id) => [id, id.toUpperCase()]),
      ],
    }),
  );
  container.append(label("LOOP DURATION / SECONDS"));
  container.append(
    field(
      "number",
      settings.parameters?.loopSeconds ?? 24,
      "parameters.loopSeconds",
      sourceEditing,
      {
        min: 0.1,
        max: 3600,
        step: 0.1,
      },
    ),
  );
  container.append(label("GRAIN SEED"));
  container.append(
    field(
      "number",
      settings.grainSeed ?? layer.grainSeed,
      "grainSeed",
      sourceEditing,
      {
        min: 0,
        max: 4294967295,
        step: 1,
      },
    ),
  );

  container.append(
    label(sourceEditing ? "SOURCE COLOR ROLES" : "INSTANCE COLOR OVERRIDES"),
  );
  for (const role of ROLE_KEYS) {
    container.append(label(role.toUpperCase()));
    const inherited = sourceColor(role, descriptor, palette);
    const value = sourceEditing
      ? (colors[role] ?? "")
      : (layer.instanceOverrides?.paletteOverrides?.[role] ?? "");
    colorControl(
      container,
      role,
      value,
      inherited,
      sourceEditing,
      onSmartObjectAction,
    );
  }

  container.append(
    label(sourceEditing ? "SOURCE RENDER PASSES" : "INSTANCE PASS OVERRIDES"),
  );
  passControls(container, settings, sourceEditing, onSmartObjectAction);
  if (sourceEditing) {
    const note = label(
      "ARCHITECTURE REMAINS THE ORIGINAL PROCEDURAL DRAWER. MATERIAL EFFECTS ARE EDITED PER INSTANCE IN MATERIAL.",
    );
    note.classList.add("smart-object-link-note");
    container.append(note);
  }
}
