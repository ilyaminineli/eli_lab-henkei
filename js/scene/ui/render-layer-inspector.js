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
    panel.replaceChildren();
    const countDescendants = (children) =>
      (children ?? []).reduce(
        (count, child) =>
          count + 1 +
          (child.type === "group" ? countDescendants(child.children) : 0),
        0,
      );
    const section = document.createElement("section");
    section.className = "property-section";
    section.dataset.groupProperties = layer.id;
    const heading = document.createElement("p");
    heading.className = "property-section-title";
    heading.textContent = "STRUCTURAL GROUP";
    const detail = document.createElement("p");
    detail.className = "smart-object-link-note";
    detail.textContent =
      (layer.children?.length ?? 0) +
      " DIRECT CHILDREN / " +
      countDescendants(layer.children) +
      " DESCENDANTS. THIS IS A NATIVE CONTAINER, NOT YET A SMART SCENE SOURCE.";
    const note = document.createElement("p");
    note.className = "smart-object-link-note";
    note.textContent =
      "GROUP TRANSFORM APPLIES TO ITS CHILDREN. EDIT CHILD OBJECTS BY SELECTING THEM IN THE LAYER TREE.";
    section.append(heading, detail, note);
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
