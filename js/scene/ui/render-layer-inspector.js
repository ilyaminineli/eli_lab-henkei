import { query } from "../../shared/dom/query.js";
import { renderPresetControls } from "./render-preset-controls.js";
import { renderScenePlateControls } from "./render-scene-plate-controls.js";
import { renderCompositionControls } from "./render-composition-controls.js";
import { resolveEditableDefinition } from "../model/resolve-editable-definition.js";

export function renderLayerInspector(
  inspector,
  layer,
  project = null,
  editingSmartObjectId = null,
  instanceCount = 1,
  onSmartObjectAction = () => {},
) {
  inspector.hidden = !layer;
  document.documentElement.dataset.sceneInspectorLayerType =
    layer?.type ?? "none";
  document.documentElement.dataset.sceneInspectorSourceId =
    editingSmartObjectId ?? "none";
  if (!layer) return;
  const definition = resolveEditableDefinition(project, layer);
  const resolved =
    definition?.status === "resolved" ? definition.effectiveLayer : layer;
  const sourceEditing = Boolean(
    layer.smartObjectId && layer.smartObjectId === editingSmartObjectId,
  );
  const nameInput = query("#layer-name");
  nameInput.value = layer.name;
  nameInput.disabled = sourceEditing;
  for (const key of ["x", "y", "width", "height", "rotation"]) {
    const input = query("#layer-" + key);
    input.value = resolved[key];
    input.disabled =
      sourceEditing || (layer.type === "text" && key === "height");
  }
  const fillInput = query("#layer-fill");
  fillInput.value = resolved.fill ?? "#d9ddd2";
  fillInput.disabled = sourceEditing;
  if (layer.type === "group") {
    const panel = query("#preset-parameters");
    panel.hidden = false;
    panel.replaceChildren();
    const countDescendants = (children) =>
      (children ?? []).reduce(
        (count, child) =>
          count +
          1 +
          (child.type === "group" ? countDescendants(child.children) : 0),
        0,
      );
    const section = document.createElement("section");
    section.className = "property-section";
    section.dataset.groupProperties = layer.id;

    if (layer.masterLayer?.version === 1) {
      const master = layer.masterLayer;
      const heading = document.createElement("p");
      heading.className = "property-section-title";
      heading.textContent = "MASTER LAYER";
      const detail = document.createElement("p");
      detail.className = "smart-object-link-note";
      detail.textContent =
        "LOCAL SCENE MASTER / " +
        (layer.children?.length ?? 0) +
        " DIRECT CHILDREN / " +
        countDescendants(layer.children) +
        " DESCENDANTS. SMART SCENE LINKING IS A SEPARATE NEXT STEP.";
      section.dataset.masterLayerProperties = layer.id;
      section.append(heading, detail);

      const variation = master.variation;
      if (variation?.version === 1) {
        const seedLabel = document.createElement("label");
        seedLabel.className = "field-label";
        seedLabel.textContent = "VARIATION SEED";
        const seedInput = document.createElement("input");
        seedInput.className = "text-field";
        seedInput.type = "number";
        seedInput.min = "0";
        seedInput.max = "4294967295";
        seedInput.step = "1";
        seedInput.value = String(variation.seed);
        seedInput.dataset.masterVariationSeed = "true";
        section.append(seedLabel, seedInput);

        const actions = document.createElement("div");
        actions.className = "layer-order";
        const apply = document.createElement("button");
        apply.type = "button";
        apply.className = "quiet-button";
        apply.dataset.masterAction = "apply-seed";
        apply.textContent = "APPLY SEED";
        const reroll = document.createElement("button");
        reroll.type = "button";
        reroll.className = "quiet-button";
        reroll.dataset.masterAction = "reroll";
        reroll.textContent = "REROLL";
        const isSample =
          project?.extensions?.["henkei.sample"]?.id ===
          "paths-crossing-station";
        apply.disabled = !isSample || !variation.slots?.length;
        reroll.disabled = !isSample || !variation.slots?.length;
        actions.append(apply, reroll);
        section.append(actions);

        if (variation.slots?.length) {
          const slotsHeading = document.createElement("p");
          slotsHeading.className = "property-section-title";
          slotsHeading.textContent = "VARIATION SLOTS";
          section.append(slotsHeading);
          for (const slot of variation.slots) {
            const label = document.createElement("label");
            label.className = "smart-object-pass-visible master-variation-slot";
            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = Boolean(slot.locked);
            input.dataset.masterVariationLock = slot.id;
            const text = document.createElement("span");
            text.textContent =
              slot.label + (slot.locked ? " / LOCKED" : " / VARIES");
            label.append(input, text);
            section.append(label);
          }
        }
      }

      const note = document.createElement("p");
      note.className = "smart-object-link-note";
      note.textContent =
        "REROLL CHANGES UNLOCKED SEEDED SLOTS ONLY. CHILD OBJECT IDS AND MANUAL EDITS REMAIN IN PLACE.";
      section.append(note);
      const demote = document.createElement("button");
      demote.type = "button";
      demote.className = "quiet-button";
      demote.dataset.masterAction = "demote";
      demote.textContent = "CONVERT TO GROUP";
      section.append(demote);
    } else {
      const heading = document.createElement("p");
      heading.className = "property-section-title";
      heading.textContent = "STRUCTURAL GROUP";
      const detail = document.createElement("p");
      detail.className = "smart-object-link-note";
      detail.textContent =
        (layer.children?.length ?? 0) +
        " DIRECT CHILDREN / " +
        countDescendants(layer.children) +
        " DESCENDANTS. A GROUP IS A STRUCTURAL CONTAINER.";
      const note = document.createElement("p");
      note.className = "smart-object-link-note";
      note.textContent =
        "PROMOTE THIS COMPOSITION TO A MASTER LAYER TO EXPOSE ITS HIGH-LEVEL PARAMETERS AND VARIATION PROFILE.";
      const promote = document.createElement("button");
      promote.type = "button";
      promote.className = "quiet-button";
      promote.dataset.masterAction = "promote";
      promote.textContent = "PROMOTE TO MASTER LAYER";
      section.append(heading, detail, note, promote);
    }
    const compositingHeading = document.createElement("p");
    compositingHeading.className = "property-section-title";
    compositingHeading.textContent = "GROUP COMPOSITING";
    section.append(compositingHeading);
    const appendSelect = (labelText, property, value, options) => {
      const label = document.createElement("label");
      label.className = "field-label";
      label.textContent = labelText;
      const select = document.createElement("select");
      select.className = "text-field";
      select.dataset.groupProperty = property;
      select.setAttribute("aria-label", labelText);
      for (const [optionValue, optionLabel] of options) {
        const option = document.createElement("option");
        option.value = optionValue;
        option.textContent = optionLabel;
        select.append(option);
      }
      select.value = value;
      section.append(label, select);
      return select;
    };
    appendSelect("BLEND MODE", "blendMode", layer.blendMode ?? "source-over", [
      ["source-over", "NORMAL"],
      ["multiply", "MULTIPLY"],
      ["screen", "SCREEN"],
      ["overlay", "OVERLAY"],
      ["darken", "DARKEN"],
      ["lighten", "LIGHTEN"],
      ["difference", "DIFFERENCE"],
      ["exclusion", "EXCLUSION"],
      ["color-dodge", "COLOR DODGE"],
      ["color-burn", "COLOR BURN"],
      ["hard-light", "HARD LIGHT"],
      ["soft-light", "SOFT LIGHT"],
    ]);
    appendSelect("GROUP SCOPE", "isolation", layer.isolation ?? "isolated", [
      ["isolated", "ISOLATED"],
      ["pass-through", "PASS THROUGH"],
    ]);
    const clipLabel = document.createElement("label");
    clipLabel.className = "smart-object-pass-visible";
    const clipInput = document.createElement("input");
    clipInput.type = "checkbox";
    clipInput.checked = Boolean(layer.clip);
    clipInput.dataset.groupProperty = "clipToBounds";
    const clipText = document.createElement("span");
    clipText.textContent = "CLIP TO GROUP BOUNDS";
    clipLabel.append(clipInput, clipText);
    section.append(clipLabel);
    appendSelect(
      "VECTOR MASK",
      "maskShape",
      layer.mask?.shape?.type ?? "none",
      [
        ["none", "NONE"],
        ["rect", "RECTANGLE"],
        ["ellipse", "ELLIPSE"],
        ["path", "PATH"],
      ],
    );
    const maskMode = appendSelect(
      "MASK INTERPRETATION",
      "maskMode",
      layer.mask?.mode ?? "alpha",
      [
        ["alpha", "ALPHA"],
        ["luminance", "LUMINANCE"],
      ],
    );
    maskMode.disabled = !layer.mask;
    appendSelect(
      "GROUP EFFECT",
      "effectPreset",
      layer.effects?.[0]?.type ?? "none",
      [
        ["none", "NONE"],
        ["blur", "SOFT BLUR"],
        ["drop-shadow", "INK SHADOW"],
      ],
    );
    const compositingNote = document.createElement("p");
    compositingNote.className = "smart-object-link-note";
    compositingNote.textContent =
      "CLIP, MASK AND EFFECTS APPLY TO THE COMPOSITED GROUP. CHILDREN REMAIN EDITABLE.";
    section.append(compositingNote);
    panel.append(section);
  } else if (layer.type === "scene-plate") {
    renderScenePlateControls(query("#preset-parameters"), layer, {
      project,
      editingSmartObjectId,
      instanceCount,
      onSmartObjectAction,
    });
  } else if (layer.type === "composition") {
    renderCompositionControls(query("#preset-parameters"), resolved, {
      project,
      editingSmartObjectId,
      onSmartObjectAction,
    });
  } else {
    renderPresetControls(query("#preset-parameters"), layer, {
      project,
      editingSmartObjectId,
      onSmartObjectAction,
    });
  }
}
