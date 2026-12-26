export function renderAssetOptions(select, assets) {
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
}
