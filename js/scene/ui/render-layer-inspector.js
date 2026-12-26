import { query } from "../../shared/dom/query.js";
import { renderPresetControls } from "./render-preset-controls.js";
import { renderScenePlateControls } from "./render-scene-plate-controls.js";
import { renderCompositionControls } from "./render-composition-controls.js";
import { resolveVectorPresetSmartObject } from "../model/create-vector-preset-smart-object.js";
import { resolveCompositionSmartObject } from "../model/create-composition-smart-object.js";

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
  const resolved =
    layer.type === "vector"
      ? (resolveVectorPresetSmartObject(project, layer)?.layer ?? layer)
      : layer.type === "composition"
        ? (resolveCompositionSmartObject(project, layer)?.layer ?? layer)
        : layer;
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
  if (layer.type === "scene-plate") {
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
