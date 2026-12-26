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

export function filterAssetBrowserItems(
  items,
  searchText = "",
  activeCategory = "ALL",
) {
  const term = String(searchText).trim().toLowerCase();
  return items.filter((item) => {
    const categoryMatch =
      activeCategory === "ALL" || item.category === activeCategory;
    const searchMatch =
      !term ||
      item.label.toLowerCase().includes(term) ||
      item.value.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term);
    return categoryMatch && searchMatch;
  });
}

export function renderAssetBrowser(
  categoryRoot,
  itemRoot,
  select,
  { searchText = "", activeCategory = "ALL", onChoose = () => {} } = {},
) {
  const focusedElement = document.activeElement;
  const focusedCategory = categoryRoot.contains(focusedElement)
    ? focusedElement.dataset.category
    : null;
  const focusedItem = itemRoot.contains(focusedElement)
    ? focusedElement.dataset.assetValue
    : null;
  const groups = Array.from(select.querySelectorAll("optgroup"))
    .map((group) => ({
      category: group.label,
      items: Array.from(group.querySelectorAll("option"))
        .filter((option) => option.value)
        .map((option) => ({
          category: group.label,
          value: option.value,
          label: option.textContent.trim(),
        })),
    }))
    .filter((group) => group.items.length);
  const items = groups.flatMap((group) => group.items);
  const categories = ["ALL", ...groups.map((group) => group.category)];
  categoryRoot.replaceChildren();
  for (const category of categories) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "asset-browser-category";
    button.dataset.category = category;
    button.textContent = category;
    button.setAttribute("aria-pressed", String(category === activeCategory));
    button.addEventListener("click", () => onChoose(null, category));
    categoryRoot.append(button);
  }
  const visible = filterAssetBrowserItems(items, searchText, activeCategory);
  itemRoot.replaceChildren();
  for (const item of visible) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "asset-browser-item";
    button.dataset.assetValue = item.value;
    button.textContent = item.label;
    button.setAttribute("aria-label", item.label + " — " + item.category);
    button.addEventListener("click", () => onChoose(item.value));
    itemRoot.append(button);
  }
  if (!visible.length) {
    const empty = document.createElement("p");
    empty.className = "asset-browser-empty";
    empty.textContent = "NO MATCHING ENTRIES";
    itemRoot.append(empty);
  }
  const focusTarget = focusedCategory
    ? Array.from(categoryRoot.children).find(
        (button) => button.dataset.category === focusedCategory,
      )
    : focusedItem
      ? Array.from(itemRoot.children).find(
          (button) => button.dataset.assetValue === focusedItem,
        )
      : null;
  focusTarget?.focus();
  return { total: items.length, visible: visible.length };
}
