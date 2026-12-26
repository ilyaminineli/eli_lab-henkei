import { testHubScenePresets } from "../scenes/test-hub-scene-presets.js";
import { testHubPalettes } from "../../material/palettes/test-hub-palettes.js";
import { createTestHubAnalogueEffectRegistry } from "../../render/effects/canvas2d/test-hub-analogue-effects.js";

const effectRegistry = createTestHubAnalogueEffectRegistry();

export function renderAssetOptions(select, assets) {
  let sceneGroup = select.querySelector("[data-scene-plate-options]");
  if (!sceneGroup) {
    sceneGroup = document.createElement("optgroup");
    sceneGroup.label = "SCENE PLATES";
    sceneGroup.dataset.scenePlateOptions = "true";
    select.append(sceneGroup);
  }
  sceneGroup.replaceChildren();
  for (const preset of testHubScenePresets) {
    const option = document.createElement("option");
    option.value = "scene:" + preset.id;
    option.textContent = preset.label.toUpperCase();
    sceneGroup.append(option);
  }
  let group = select.querySelector("[data-asset-options]");
  if (!group) {
    group = document.createElement("optgroup");
    group.label = "IMPORTED";
    group.dataset.assetOptions = "true";
    select.append(group);
  }
  group.replaceChildren();
  for (const asset of assets.filter((item) =>
    ["image", "vector"].includes(item.kind),
  )) {
    const option = document.createElement("option");
    option.value = "asset:" + asset.id;
    option.textContent = asset.name.toUpperCase();
    group.append(option);
  }
  group.hidden = group.children.length === 0;

  let paletteGroup = select.querySelector("[data-material-palette-options]");
  if (!paletteGroup) {
    paletteGroup = document.createElement("optgroup");
    paletteGroup.label = "MATERIAL / PALETTES";
    paletteGroup.dataset.materialPaletteOptions = "true";
    select.append(paletteGroup);
  }
  paletteGroup.replaceChildren();
  for (const id of Object.keys(testHubPalettes)) {
    const option = document.createElement("option");
    option.value = "material:palette:" + id;
    option.textContent = id.replaceAll("-", " ").toUpperCase();
    paletteGroup.append(option);
  }

  let effectGroup = select.querySelector("[data-material-effect-options]");
  if (!effectGroup) {
    effectGroup = document.createElement("optgroup");
    effectGroup.label = "MATERIAL / EFFECTS";
    effectGroup.dataset.materialEffectOptions = "true";
    select.append(effectGroup);
  }
  effectGroup.replaceChildren();
  for (const type of effectRegistry.list()) {
    const option = document.createElement("option");
    option.value = "material:effect:" + type;
    option.textContent = type.replaceAll("-", " ").toUpperCase();
    effectGroup.append(option);
  }
}

export function filterAssetOptions(select, searchText = "") {
  const term = String(searchText).trim().toLowerCase();
  for (const option of select.querySelectorAll("option")) {
    if (!option.value) {
      option.hidden = false;
      continue;
    }
    const group = option.parentElement;
    const groupMatch =
      group?.tagName === "OPTGROUP" && group.label.toLowerCase().includes(term);
    option.hidden =
      Boolean(term) &&
      !groupMatch &&
      !option.textContent.toLowerCase().includes(term) &&
      !option.value.toLowerCase().includes(term);
  }
  for (const group of select.querySelectorAll("optgroup")) {
    group.hidden = !Array.from(group.children).some((option) => !option.hidden);
  }
}
