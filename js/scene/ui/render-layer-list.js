function createLayerAction({
  layer,
  action,
  active,
  label,
  text,
  inheritedState = false,
  onClick,
}) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "layer-tree-action layer-tree-action-" + action;
  button.dataset.layerAction = action;
  button.textContent = text;
  button.title =
    label + (inheritedState ? " · constrained by parent group" : "");
  button.setAttribute(
    "aria-label",
    label + (inheritedState ? " (parent group also applies)" : ""),
  );
  button.setAttribute("aria-pressed", String(active));
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onClick(layer.id);
  });
  return button;
}

function appendLayerRows({
  parent,
  layers,
  depth,
  selectedLayerIds,
  collapsedGroups,
  onSelect,
  onToggleGroup,
  onReparent,
  onReorder,
  onToggleVisibility,
  onToggleLock,
  inheritedVisible = true,
  inheritedLocked = false,
}) {
  for (const layer of [...layers].reverse()) {
    const localVisible = layer.visible !== false;
    const localLocked = layer.locked === true;
    const effectiveVisible = inheritedVisible && localVisible;
    const effectiveLocked = inheritedLocked || localLocked;
    const row = document.createElement("div");
    row.className = "layer-tree-row";
    row.dataset.layerId = layer.id;
    row.dataset.layerType = layer.type;
    row.dataset.layerDepth = String(depth);
    row.dataset.effectiveVisible = String(effectiveVisible);
    row.dataset.effectiveLocked = String(effectiveLocked);
    row.setAttribute("role", "treeitem");
    row.setAttribute("aria-level", String(depth + 1));
    row.style.setProperty("--layer-depth", String(depth));

    if (layer.type === "group") {
      const expanded = !collapsedGroups.has(layer.id);
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "layer-tree-toggle";
      toggle.textContent = expanded ? "▾" : "▸";
      toggle.setAttribute(
        "aria-label",
        (expanded ? "Collapse " : "Expand ") + layer.name,
      );
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.addEventListener("click", (event) => {
        event.stopPropagation();
        onToggleGroup(layer.id);
      });
      row.append(toggle);
    } else {
      const spacer = document.createElement("span");
      spacer.className = "layer-tree-toggle-spacer";
      row.append(spacer);
    }

    const select = document.createElement("button");
    select.type = "button";
    select.className =
      "layer-row" +
      (selectedLayerIds.has(layer.id) ? " is-selected" : "") +
      (layer.type === "group" ? " is-group" : "");
    select.dataset.layerId = layer.id;
    select.textContent = layer.name;
    select.title = layer.name;
    select.setAttribute(
      "aria-selected",
      String(selectedLayerIds.has(layer.id)),
    );
    select.addEventListener("click", (event) =>
      onSelect(layer.id, {
        multi: event.ctrlKey || event.metaKey || event.shiftKey,
      }),
    );
    row.append(select);

    const kind = document.createElement("span");
    kind.className = "layer-tree-kind";
    kind.textContent =
      layer.type === "group" ? "GROUP" : layer.type.toUpperCase();
    row.append(kind);

    // Treat the full row body as a selection target. The explicit buttons above
    // keep their own actions; clicks on the label/type/unused row area select
    // the layer just as they did before the visibility and lock columns existed.
    row.addEventListener("click", (event) => {
      if (event.target.closest?.("button")) return;
      onSelect(layer.id, {
        multi: event.ctrlKey || event.metaKey || event.shiftKey,
      });
    });

    row.append(
      createLayerAction({
        layer,
        action: "visibility",
        active: localVisible,
        label: !inheritedVisible
          ? "Parent group hides " + layer.name
          : (localVisible ? "Hide " : "Show ") + layer.name,
        text: !inheritedVisible ? "GRP" : localVisible ? "ON" : "OFF",
        inheritedState: !inheritedVisible,
        onClick: onToggleVisibility,
      }),
      createLayerAction({
        layer,
        action: "lock",
        active: localLocked,
        label: inheritedLocked
          ? "Parent group locks " + layer.name
          : (localLocked ? "Unlock " : "Lock ") + layer.name,
        text:
          inheritedLocked && !localLocked
            ? "GRP"
            : localLocked
              ? "LOCK"
              : "FREE",
        inheritedState: inheritedLocked,
        onClick: onToggleLock,
      }),
    );

    row.draggable = true;
    row.addEventListener("dragstart", (event) => {
      event.dataTransfer?.setData("text/henkei-layer-id", layer.id);
      if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
    });
    row.addEventListener("dragover", (event) => {
      event.preventDefault();
      row.classList.add("is-drop-target");
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    row.addEventListener("dragleave", () =>
      row.classList.remove("is-drop-target"),
    );
    row.addEventListener("drop", (event) => {
      event.preventDefault();
      row.classList.remove("is-drop-target");
      const sourceId = event.dataTransfer?.getData("text/henkei-layer-id");
      if (!sourceId || sourceId === layer.id) return;
      if (layer.type === "group") {
        onReparent(sourceId, layer.id);
      } else {
        const bounds = row.getBoundingClientRect();
        onReorder(
          sourceId,
          layer.id,
          event.clientY < bounds.top + bounds.height / 2 ? "before" : "after",
        );
      }
    });
    parent.append(row);

    if (
      layer.type === "group" &&
      Array.isArray(layer.children) &&
      !collapsedGroups.has(layer.id)
    ) {
      appendLayerRows({
        parent,
        layers: layer.children,
        depth: depth + 1,
        selectedLayerIds,
        collapsedGroups,
        onSelect,
        onToggleGroup,
        onReparent,
        onReorder,
        onToggleVisibility,
        onToggleLock,
        inheritedVisible: effectiveVisible,
        inheritedLocked: effectiveLocked,
      });
    }
  }
}

export function renderLayerList({
  list,
  empty,
  scene,
  selectedLayerId,
  selectedLayerIds = new Set(selectedLayerId ? [selectedLayerId] : []),
  collapsedGroups = new Set(),
  onSelect,
  onToggleGroup = () => {},
  onReparent = () => {},
  onReorder = () => {},
  onReparentRoot = () => {},
  onToggleVisibility = () => {},
  onToggleLock = () => {},
}) {
  list.replaceChildren();
  list.setAttribute("role", "tree");
  list.setAttribute("aria-label", "Scene layer hierarchy");
  appendLayerRows({
    parent: list,
    layers: scene?.layers ?? [],
    depth: 0,
    selectedLayerIds,
    collapsedGroups,
    onSelect,
    onToggleGroup,
    onReparent,
    onReorder,
    onToggleVisibility,
    onToggleLock,
  });
  list.ondragover = (event) => {
    if (event.target !== list) return;
    event.preventDefault();
  };
  list.ondrop = (event) => {
    if (event.target !== list) return;
    event.preventDefault();
    const sourceId = event.dataTransfer?.getData("text/henkei-layer-id");
    if (sourceId) onReparentRoot(sourceId);
  };
  empty.hidden = Boolean(scene?.layers.length);
}
