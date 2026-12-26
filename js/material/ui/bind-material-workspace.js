import { query } from "../../shared/dom/query.js";
import { createTestHubAnalogueEffectRegistry } from "../../render/effects/canvas2d/test-hub-analogue-effects.js";
import { updateScenePlateEffect } from "../effects/update-scene-plate-effect.js";
import { getActiveScene } from "../../scene/ui/get-active-scene.js";
import { updateLayer } from "../../scene/model/update-layer.js";
import { updateActiveScene } from "../../scene/ui/update-active-scene.js";

const registry = createTestHubAnalogueEffectRegistry();

const controls = {
  "gate-weave": [
    {
      key: "horizontalAmplitude",
      label: "HORIZONTAL AMPLITUDE",
      min: 0,
      max: 100,
      step: 0.1,
    },
    {
      key: "verticalAmplitude",
      label: "VERTICAL AMPLITUDE",
      min: 0,
      max: 100,
      step: 0.1,
    },
  ],
  "optical-haze": [
    { key: "centerX", label: "CENTER X", min: -2, max: 2, step: 0.01 },
    {
      key: "horizontalDrift",
      label: "HORIZONTAL DRIFT",
      min: 0,
      max: 2,
      step: 0.001,
    },
    { key: "centerY", label: "CENTER Y", min: -2, max: 2, step: 0.01 },
    {
      key: "verticalDrift",
      label: "VERTICAL DRIFT",
      min: 0,
      max: 2,
      step: 0.001,
    },
    { key: "innerRadius", label: "INNER RADIUS", min: 0, max: 10000, step: 1 },
    {
      key: "radiusRatio",
      label: "RADIUS RATIO",
      min: 0.001,
      max: 4,
      step: 0.001,
    },
    { key: "coreOpacityHex", label: "CORE ALPHA", text: true },
    { key: "midpoint", label: "MIDPOINT", min: 0.001, max: 0.999, step: 0.001 },
    { key: "midOpacityHex", label: "MID ALPHA", text: true },
  ],
  "registration-drift": [
    { key: "opacity", label: "OPACITY", min: 0, max: 1, step: 0.01 },
    {
      key: "baseLineWidth",
      label: "BASE LINE WIDTH",
      min: 0.1,
      max: 100,
      step: 0.1,
    },
    { key: "lineCount", label: "LINE COUNT", min: 0, max: 200, step: 1 },
    { key: "startRatio", label: "START RATIO", min: -2, max: 2, step: 0.01 },
    { key: "stepRatio", label: "STEP RATIO", min: 0, max: 2, step: 0.001 },
    {
      key: "verticalDrift",
      label: "VERTICAL DRIFT",
      min: 0,
      max: 10000,
      step: 0.1,
    },
    {
      key: "horizontalDrift",
      label: "HORIZONTAL DRIFT",
      min: 0,
      max: 10000,
      step: 0.1,
    },
    { key: "lineOpacityHex", label: "LINE ALPHA", text: true },
    { key: "lineWidth", label: "LINE WIDTH", min: 0.1, max: 100, step: 0.1 },
  ],
  "dust-scratches": [
    { key: "dustCount", label: "DUST COUNT", min: 0, max: 34, step: 1 },
    {
      key: "dustBaseOpacity",
      label: "DUST BASE OPACITY",
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: "dustOpacityRange",
      label: "DUST OPACITY RANGE",
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: "scratchOpacity",
      label: "SCRATCH OPACITY",
      min: 0,
      max: 1,
      step: 0.01,
    },
    { key: "scratchColor", label: "SCRATCH COLOR", text: true },
  ],
  "light-leak": [
    { key: "color", label: "LEAK COLOR", text: true },
    { key: "opacityHex", label: "LEAK ALPHA", text: true },
    {
      key: "widthRatio",
      label: "WIDTH RATIO",
      min: 0.001,
      max: 1,
      step: 0.001,
    },
    {
      key: "verticalReach",
      label: "VERTICAL REACH",
      min: 0.001,
      max: 2,
      step: 0.001,
    },
  ],
  "film-grain": [
    { key: "baseOpacity", label: "BASE OPACITY", min: 0, max: 1, step: 0.01 },
    {
      key: "opacityAmplitude",
      label: "OPACITY AMPLITUDE",
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: "phaseMultiplier",
      label: "PHASE MULTIPLIER",
      min: -100,
      max: 100,
      step: 0.1,
    },
    {
      key: "blendMode",
      label: "BLEND MODE",
      options: ["soft-light", "overlay", "multiply", "screen"],
    },
  ],
  "paper-veil": [
    { key: "opacity", label: "OPACITY", min: 0, max: 1, step: 0.01 },
    { key: "color", label: "PAPER COLOR", text: true },
    { key: "spacing", label: "LINE SPACING", min: 0.1, max: 1000, step: 0.1 },
    { key: "lineHeight", label: "LINE HEIGHT", min: 0.1, max: 100, step: 0.1 },
  ],
  vignette: [
    { key: "centerX", label: "CENTER X", min: 0, max: 1, step: 0.01 },
    {
      key: "innerCenterY",
      label: "INNER CENTER Y",
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: "outerCenterY",
      label: "OUTER CENTER Y",
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: "innerRadiusRatio",
      label: "INNER RADIUS",
      min: 0,
      max: 2,
      step: 0.01,
    },
    {
      key: "outerRadiusRatio",
      label: "OUTER RADIUS",
      min: 0,
      max: 2,
      step: 0.01,
    },
    { key: "edgeColor", label: "EDGE COLOR / RGBA HEX", text: true },
  ],
  "frame-edge": [
    { key: "insetX", label: "INSET X", min: 0, max: 10000, step: 1 },
    { key: "insetY", label: "INSET Y", min: 0, max: 10000, step: 1 },
    { key: "lineWidth", label: "LINE WIDTH", min: 0.1, max: 100, step: 0.1 },
    { key: "accentOpacityHex", label: "ACCENT ALPHA", text: true },
  ],
  scanlines: [
    { key: "spacing", label: "LINE SPACING", min: 0.1, max: 1000, step: 0.1 },
    { key: "lineHeight", label: "LINE HEIGHT", min: 0.1, max: 100, step: 0.1 },
    { key: "startOffset", label: "START OFFSET", min: 0, max: 1000, step: 1 },
    { key: "opacity", label: "OPACITY", min: 0, max: 1, step: 0.01 },
    { key: "color", label: "LINE COLOR", text: true },
  ],
  "screen-reflection": [
    { key: "startX", label: "START X", min: -2, max: 2, step: 0.01 },
    { key: "endX", label: "END X", min: -2, max: 2, step: 0.01 },
    {
      key: "verticalReach",
      label: "VERTICAL REACH",
      min: 0.001,
      max: 4,
      step: 0.001,
    },
    { key: "midpoint", label: "MIDPOINT", min: 0.001, max: 0.999, step: 0.001 },
    { key: "color", label: "REFLECTION COLOR", text: true },
    { key: "startOpacityHex", label: "START ALPHA", text: true },
    { key: "midOpacityHex", label: "MID ALPHA", text: true },
  ],
  halation: [
    { key: "centerX", label: "CENTER X", min: -2, max: 2, step: 0.01 },
    { key: "centerY", label: "CENTER Y", min: -2, max: 2, step: 0.01 },
    {
      key: "heightRadiusRatio",
      label: "HEIGHT RADIUS",
      min: 0.001,
      max: 2,
      step: 0.001,
    },
    {
      key: "widthRadiusRatio",
      label: "WIDTH RADIUS",
      min: 0.001,
      max: 2,
      step: 0.001,
    },
    {
      key: "innerRadiusScale",
      label: "INNER SCALE",
      min: 0,
      max: 4,
      step: 0.01,
    },
    {
      key: "outerRadiusScale",
      label: "OUTER SCALE",
      min: 0.001,
      max: 8,
      step: 0.01,
    },
    { key: "midpoint", label: "MIDPOINT", min: 0.001, max: 0.999, step: 0.001 },
    { key: "color", label: "HALATION COLOR", text: true },
    { key: "opacityHex", label: "HALATION ALPHA", text: true },
  ],
  "exposure-line": [
    { key: "startRatio", label: "START RATIO", min: -2, max: 2, step: 0.01 },
    { key: "travelRatio", label: "TRAVEL RATIO", min: 0, max: 4, step: 0.01 },
    {
      key: "horizontalMargin",
      label: "HORIZONTAL MARGIN",
      min: 0,
      max: 0.5,
      step: 0.001,
    },
    { key: "lineHeight", label: "LINE HEIGHT", min: 0.1, max: 100, step: 0.1 },
    { key: "opacity", label: "OPACITY", min: 0, max: 1, step: 0.01 },
    { key: "color", label: "LINE COLOR", text: true },
  ],
};

function makeField(effect, specification) {
  const label = document.createElement("label");
  label.className = "material-effect-field";
  const caption = document.createElement("span");
  caption.textContent = specification.label;
  label.append(caption);

  const input = document.createElement(
    specification.options ? "select" : "input",
  );
  input.className = "text-field";
  input.dataset.effectId = effect.id;
  input.dataset.effectParameter = specification.key;
  if (specification.options) {
    for (const value of specification.options) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value.toUpperCase();
      input.append(option);
    }
    input.value = effect.parameters[specification.key];
  } else {
    input.type = specification.text ? "text" : "number";
    input.value = effect.parameters[specification.key];
    if (specification.min != null) input.min = specification.min;
    if (specification.max != null) input.max = specification.max;
    if (specification.step != null) input.step = specification.step;
    input.inputMode = specification.text ? "text" : "decimal";
  }
  label.append(input);
  return label;
}

function makeEffectPanel(effect, openIds) {
  const details = document.createElement("details");
  details.className = "material-effect";
  details.dataset.effectId = effect.id;
  details.open = openIds.has(effect.id);

  const summary = document.createElement("summary");
  summary.textContent = effect.type.replaceAll("-", " ").toUpperCase();
  const stage = document.createElement("span");
  stage.className = "material-effect-stage";
  stage.textContent = effect.stage.toUpperCase();
  summary.append(stage);
  details.append(summary);

  const enabledLabel = document.createElement("label");
  enabledLabel.className = "material-effect-enabled";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = effect.enabled;
  checkbox.dataset.effectId = effect.id;
  checkbox.dataset.effectEnabled = "true";
  const enabledText = document.createElement("span");
  enabledText.textContent = "ENABLED";
  enabledLabel.append(checkbox, enabledText);
  details.append(enabledLabel);

  const fields = document.createElement("div");
  fields.className = "material-effect-fields";
  for (const specification of controls[effect.type] ?? []) {
    fields.append(makeField(effect, specification));
  }
  details.append(fields);
  return details;
}

export function bindMaterialWorkspace({
  getProject,
  setProject,
  getSelectedLayer,
}) {
  const selectedLabel = query("#material-selected-layer");
  const list = query("#material-effect-list");
  const status = query("#material-status");

  function render() {
    const openIds = new Set(
      [...list.querySelectorAll("details[open]")].map(
        (node) => node.dataset.effectId,
      ),
    );
    const layer = getSelectedLayer();
    list.replaceChildren();
    if (!layer || layer.type !== "scene-plate") {
      selectedLabel.textContent = "NO SCENE PLATE SELECTED";
      const empty = document.createElement("p");
      empty.className = "material-empty";
      empty.textContent =
        "Select a Test Hub scene plate in SCENE to inspect and edit its analogue effect stack.";
      list.append(empty);
      return;
    }
    selectedLabel.textContent = layer.name + " / " + layer.sourceSceneId;
    for (const effect of layer.effects ?? []) {
      list.append(makeEffectPanel(effect, openIds));
    }
  }

  list.addEventListener("change", (event) => {
    const target = event.target;
    const effectId = target.dataset.effectId;
    if (!effectId) return;
    const layer = getSelectedLayer();
    if (!layer || layer.type !== "scene-plate") return;
    try {
      let change;
      if (target.dataset.effectEnabled) {
        change = { effectId, enabled: target.checked };
      } else if (target.dataset.effectParameter) {
        const specification = controls[
          layer.effects.find((effect) => effect.id === effectId)?.type
        ]?.find((item) => item.key === target.dataset.effectParameter);
        if (!specification) throw new RangeError("Unknown effect parameter");
        const value = specification.options
          ? target.value
          : specification.text
            ? target.value.trim()
            : Number(target.value);
        change = { effectId, parameter: target.dataset.effectParameter, value };
      } else {
        return;
      }
      const updatedLayer = updateScenePlateEffect(layer, change, registry);
      const project = getProject();
      const scene = getActiveScene(project);
      const nextProject = updateActiveScene(
        project,
        updateLayer(scene, updatedLayer.id, updatedLayer),
      );
      setProject(nextProject);
      status.textContent = "EFFECT STACK UPDATED";
      status.dataset.state = "saved";
    } catch (error) {
      status.textContent = error.message;
      status.dataset.state = "error";
      render();
    }
  });

  render();
  return Object.freeze({ render });
}
