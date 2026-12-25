export function renderLayerList({
  list,
  empty,
  scene,
  selectedLayerId,
  onSelect,
}) {
  list.replaceChildren();
  for (const layer of [...(scene?.layers ?? [])].reverse()) {
    const button = document.createElement("button");
    button.type = "button";
    button.className =
      "layer-row" + (layer.id === selectedLayerId ? " is-selected" : "");
    button.textContent = layer.name;
    button.addEventListener("click", () => onSelect(layer.id));
    list.append(button);
  }
  empty.hidden = Boolean(scene?.layers.length);
}
